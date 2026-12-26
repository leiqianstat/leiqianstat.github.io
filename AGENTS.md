# Lei Qian's personal site

The current site uses Python, Jinja and static HTML. See [README.md](README.md) for
the editing guide. The site sources are `content/home.yml`, `content/papers.bib`,
`content/posts/`, `templates/` and `assets/`. The generated `_site/` is disposable.
The local checks are `python build.py`, `python test/check_site.py` and the browser
checks in `.github/workflows/visual-regression.yml`. Deployment uses `python build.py --production`.
