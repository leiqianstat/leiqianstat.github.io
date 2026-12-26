"""Generate a double-clickable preview, or clean URLs with --production."""
import argparse
from datetime import date, datetime, timezone
import os
from pathlib import Path
import re
import shutil
from xml.etree import ElementTree as ET

import bibtexparser
import frontmatter
from jinja2 import Environment, FileSystemLoader, StrictUndefined
import markdown
from markupsafe import Markup
import yaml

ROOT = Path(__file__).resolve().parent
CONTENT = ROOT / "content"
OUT = ROOT / "_site"
CNAME = ROOT / "CNAME"
OWNER = os.environ.get("GITHUB_REPOSITORY_OWNER")
DOMAIN = CNAME.read_text().strip() if CNAME.is_file() else ""
BASE = "https://" + DOMAIN if DOMAIN else (f"https://{OWNER}.github.io" if OWNER else "http://localhost")
VIEWS = Environment(loader=FileSystemLoader(ROOT / "templates"), autoescape=True,
                    undefined=StrictUndefined, trim_blocks=True, lstrip_blocks=True)
VIEWS.filters["md"] = lambda s: Markup(markdown.markdown(s, extensions=["extra", "sane_lists"]))


def read_papers():
    source = (CONTENT / "papers.bib").read_text(encoding="utf-8")
    db = bibtexparser.loads(source)
    # bibtexparser can silently omit a malformed entry. Never publish a partial list.
    keys = re.findall(r"(?im)^\s*@(?!string\b|comment\b|preamble\b)\w+\s*[{(]", source)
    if len(keys) != len(db.entries) or len(db.entries_dict) != len(db.entries):
        raise ValueError("Check content/papers.bib for a missing comma, brace or duplicate key.")

    papers = []
    for p in db.entries:
        for field in ("title", "author", "year"):
            if not p.get(field):
                raise ValueError(f"{p['ID']}: missing {field}")
        data = bibtexparser.bibdatabase.BibDatabase()
        private = {"abbr", "abstract", "arxiv", "code", "html", "pdf", "selected", "preview", "topic", "demo"}
        data.entries = [{k: v for k, v in p.items() if k not in private}]
        paper = {k: v.replace(r"\&", "&") for k, v in p.items()}
        paper["citation"] = bibtexparser.dumps(data).strip()
        paper["topic"] = paper.get("topic", "").strip() or "Other Papers"
        paper["selected"] = p.get("selected", "").lower() == "true"
        paper["authors"] = [" ".join(reversed(a.split(", ", 1)))
                            for a in re.split(r"\s+and\s+", p["author"])]
        fig = f"assets/figures/{p['ID']}.svg"
        paper["image"] = fig if (ROOT / fig).is_file() else None
        papers.append(paper)
    return sorted(papers, key=lambda p: p["year"], reverse=True)


def read_posts():
    posts = []
    for path in sorted((CONTENT / "posts").glob("*.md"), reverse=True):
        post = frontmatter.loads(path.read_text(encoding="utf-8"))
        if post.get("draft"):
            continue
        day = date.fromisoformat(path.stem[:10])
        posts.append(dict(post.metadata, body=post.content, date=day,
                          path=f"blog/{day.year}/{path.stem[11:]}/"))
    return posts


def write_xml(site, pages, posts):
    sitemap = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    for path in pages:
        ET.SubElement(ET.SubElement(sitemap, "url"), "loc").text = BASE + "/" + path
    ET.ElementTree(sitemap).write(OUT / "sitemap.xml", encoding="utf-8", xml_declaration=True)
    (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n")

    feed = ET.Element("feed", xmlns="http://www.w3.org/2005/Atom")
    ET.SubElement(feed, "title").text = site["name"]
    ET.SubElement(feed, "id").text = BASE + "/blog/"
    ET.SubElement(feed, "link", href=BASE + "/feed.xml", rel="self")
    ET.SubElement(ET.SubElement(feed, "author"), "name").text = site["name"]
    ET.SubElement(feed, "updated").text = datetime.now(timezone.utc).isoformat()
    for post in posts:
        entry = ET.SubElement(feed, "entry")
        url = BASE + "/" + post["path"]
        ET.SubElement(entry, "title").text = post["title"]
        ET.SubElement(entry, "link", href=url)
        ET.SubElement(entry, "id").text = url
        ET.SubElement(entry, "updated").text = post["date"].isoformat() + "T00:00:00Z"
        ET.SubElement(entry, "content", type="html").text = str(VIEWS.filters["md"](post["body"]))
    ET.ElementTree(feed).write(OUT / "feed.xml", encoding="utf-8", xml_declaration=True)


def build(production):
    site = yaml.safe_load((CONTENT / "home.yml").read_text(encoding="utf-8"))
    anchors = set()
    for item in site["news"]:
        item["date"] = date.fromisoformat(str(item["date"]))
        anchor = f"news-{item['date']}"
        item["anchor"] = anchor
        n = 1
        while item["anchor"] in anchors:
            n += 1
            item["anchor"] = f"{anchor}-{n}"
        anchors.add(item["anchor"])
    site["news"].sort(key=lambda item: item["date"], reverse=True)
    papers, posts = read_papers(), read_posts()
    pages = []
    if OUT.exists():
        if not (OUT / ".nojekyll").is_file() or OUT.is_symlink():
            raise ValueError("Please move the existing _site directory before building.")
        shutil.rmtree(OUT)
    OUT.mkdir()
    (OUT / ".nojekyll").touch()
    if DOMAIN:
        shutil.copy(CNAME, OUT)
    for folder in ("fonts", "pdf"):
        shutil.copytree(ROOT / "assets" / folder, OUT / "assets" / folder)
    if (ROOT / "assets/figures").is_dir():
        shutil.copytree(ROOT / "assets/figures", OUT / "assets/figures")
    (OUT / "assets/img").mkdir()
    for asset in ("site.css", "site.js", "research.js", "penn-tab.png", "img/" + site["photo"]):
        shutil.copy(ROOT / "assets" / asset, OUT / "assets" / asset)

    def render(path, title, template, **context):
        def link(target):
            if target.startswith(("https://", "http://", "mailto:")):
                return target
            if production:
                return "/" + target
            dest, sep, fragment = target.partition("#")
            if not dest or dest.endswith("/"):
                dest += "index.html"
            return "../" * path.count("/") + dest + sep + fragment

        file = OUT / (path + "index.html" if not path or path.endswith("/") else path)
        file.parent.mkdir(parents=True, exist_ok=True)
        html = VIEWS.get_template(template + ".html").render(
            site=site, papers=papers, posts=posts, path=path, title=title, link=link,
            base=BASE, year=date.today().year, production=production, **context)
        file.write_text(html, encoding="utf-8")
        if template != "redirect" and path != "404.html":
            pages.append(path)

    render("", "About", "home")
    render("research/", "Research", "research")
    render("publications/", "Publications", "publications")
    render("teaching/", "Teaching", "teaching")
    render("news/", "News", "news")
    render("cv/", "CV", "redirect", target="assets/pdf/CV.pdf")
    render("404.html", "Page not found", "404")
    if posts:
        render("blog/", "Blog", "blog")
        for post in posts:
            render(post["path"], post["title"], "blog", post=post)
    else:
        render("blog/", "News", "redirect", target="news/")

    # Preserve links to the original announcements and the starter blog archives.
    for n, day in enumerate(["2023-08-07", "2026-03-12", "2026-05-01", "2026-07-04"], 2):
        target = f"news/#news-{day}" if f"news-{day}" in anchors else "news/"
        render(f"news/announcement_{n}/", "News", "redirect", target=target)
    for slug in ("2026", "category/miscellanea", "tag/ai", "tag/math", "tag/llms", "tag/stat",
                 "2026/some-thoughts-on-recent-developments-in-ai"):
        if f"blog/{slug}/" not in pages:
            render(f"blog/{slug}/", "Archive", "redirect", target="blog/" if posts else "news/")
    write_xml(site, pages, posts)
    print(f"Built {len(papers)} papers and {len(posts)} posts: {OUT / 'index.html'}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--production", action="store_true")
    build(parser.parse_args().production)
