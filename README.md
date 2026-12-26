# Academic homepage

A static website for researchers, built with Python and Jinja. A single BibTeX file powers the selected papers on the homepage, the searchable publication list, and the citations readers can copy. The research page pairs papers with interactive examples that run in the browser.

[Live site](https://lei-qian.com/) · [Research demos](https://lei-qian.com/research/) · [Publications](https://lei-qian.com/publications/)

## Preview locally

Use Python 3.12. [Download the source](https://github.com/leiqianstat/leiqianstat.github.io/archive/refs/heads/master.zip) or clone this repository, then run these commands from the project root:

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python build.py
```

On Windows, use `.venv\Scripts\activate.bat` in Command Prompt instead of `source .venv/bin/activate`. After setup, [preview.cmd](preview.cmd) builds and opens the site in one step.

Open `_site/index.html` in a browser. No web server is required. Run `python build.py` after each edit; the build replaces `_site/`.

## Make it your own

| Content | Source |
| --- | --- |
| Name, affiliation, contact links, biography, news and teaching | [content/home.yml](content/home.yml) |
| Publications and research topics | [content/papers.bib](content/papers.bib) |
| Portrait, tab icon and CV | [assets/img/](assets/img/), [assets/penn-tab.png](assets/penn-tab.png) and [assets/pdf/CV.pdf](assets/pdf/CV.pdf) |
| Research examples | [templates/research.html](templates/research.html) and [assets/research.js](assets/research.js) |
| Typography, colors and layout | [assets/site.css](assets/site.css) and [templates/](templates/) |

The biography and news entries accept Markdown. The homepage shows the three newest announcements. The Chinese name and quotation are optional.

Before publishing a copy, replace the personal content and institutional icon, remove unused PDFs and figures, and clear the `analytics` field or supply your own Google Analytics ID. Analytics runs only in production builds.

### Add a paper

Add a BibTeX entry with a unique key, title, authors and year. This example shows how the existing `qian2026LM` entry connects a paper to its interactive illustration:

```bibtex
@inproceedings{qian2026LM,
  title     = {Likelihood Matching for Diffusion Models},
  author    = {Lei Qian and Wu Su and Yanqi Huang and Song Xi Chen},
  booktitle = {Proceedings of the 43rd International Conference on Machine Learning},
  year      = {2026},
  url       = {https://proceedings.mlr.press/v306/qian26h.html},
  abbr      = {ICML},
  topic     = {Generative Models},
  selected  = {true},
  demo      = {diffusion}
}
```

- `selected` adds the paper to the homepage. The full list can be grouped by year or by `topic`. A new topic creates a new group automatically.
- `pdf` accepts a URL or a filename in [assets/pdf/](assets/pdf/). Add `abstract`, `arxiv`, `doi` or `code` to expose those resources.
- To show a thumbnail, put an SVG named after the citation key in `assets/figures/`, such as `qian2026LM.svg`.
- `demo` links to a section ID on the research page. Omit it for papers without an interactive example. Site-specific fields are excluded from the exported citation.

### Publish a post

Create `content/posts/YYYY-MM-DD-slug.md` with a YAML header followed by Markdown:

```markdown
---
title: Reading a control chart
description: How smoothing affects the first alarm.
---

A control chart tracks a process over time.
```

The Blog link appears when the first post is published. Set `draft: true` to exclude a post from the site and Atom feed. Draft files remain visible in a public repository.

## Deploy to GitHub Pages

The production build uses root-relative URLs. Use a user site named `<username>.github.io` or a custom domain served at the root.

1. For a default GitHub Pages address, remove `CNAME`. For a custom domain, replace its contents with your hostname and [configure DNS and Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).
2. Run [Deploy site](.github/workflows/deploy.yml) from **Actions** on `main` or `master`. The workflow builds the site, checks internal links and publishes the output to `gh-pages`.
3. In **Settings → Pages**, choose **Deploy from a branch**, then `gh-pages` and `/(root)`. Subsequent pushes that change site content or code trigger the workflow automatically.

To check a production build locally, run `python build.py --production` followed by `python test/check_site.py`. The [browser checks](.github/workflows/visual-regression.yml) exercise navigation, publication filters, research demos and mobile layouts.

## License

The site code is distributed under the [MIT License](LICENSE). Bundled fonts have their own [licenses](assets/fonts/). Use your own photographs, documents and branding when adapting the site.
