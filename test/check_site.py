"""Check internal links and fragments in either build without a server."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree as ET

root = Path(__file__).resolve().parents[1] / "_site"
files = {f.relative_to(root).as_posix() for f in root.rglob("*") if f.is_file()}
assert {"index.html", ".nojekyll", "assets/pdf/CV.pdf", "404.html"} <= files
domain = root.parent / "CNAME"
if domain.is_file() and domain.read_text().strip():
    assert (root / "CNAME").read_text().strip() == domain.read_text().strip()
for filename in ("feed.xml", "sitemap.xml"):
    ET.parse(root / filename)


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.links = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            assert attrs["id"] not in self.ids, f"Duplicate ID: {attrs['id']}"
            self.ids.add(attrs["id"])
        for key in ("href", "src"):
            if key in attrs:
                self.links.append(attrs[key])


pages = {}
for name in sorted(files):
    if name.endswith(".html"):
        pages[name] = Links()
        pages[name].feed((root / name).read_text(encoding="utf-8"))
for name, page in pages.items():
    for ref in page.links:
        url = urlsplit(urljoin("/" + name, ref))
        if url.scheme or url.netloc:
            continue
        file = unquote(url.path[1:]) + ("index.html" if url.path.endswith("/") else "")
        assert file in files, f"{name}: missing {ref}"
        if url.fragment and file in pages:
            assert unquote(url.fragment) in pages[file].ids, f"{name}: missing anchor {ref}"
print(f"Checked {len(pages)} HTML pages, assets, anchors, sitemap and Atom feed.")
