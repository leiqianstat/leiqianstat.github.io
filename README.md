# Lei Qian · [lei-qian.com](https://lei-qian.com)

## 平时改哪里？

| 想改什么 | 打开这个文件 |
| --- | --- |
| 自我介绍（含教育经历）、邮箱、研究兴趣、动态、教学 | [content/home.yml](content/home.yml) |
| 论文、研究主题、作者、录用状态、摘要、链接 | [content/papers.bib](content/papers.bib) |
| 简历 | 用同名文件替换 [assets/pdf/CV.pdf](assets/pdf/CV.pdf) |
| 照片 | 放到 [assets/img](assets/img)，再改 `home.yml` 里的 `photo` 文件名 |
| 博客 | 在 [content/posts](content/posts) 里复制一篇 Markdown，用 `年-月-日-英文标题.md` 命名 |

在 GitHub 上点开文件，点铅笔就能改。**不用改网页代码，也不用编辑 `_site`。** 改动合并到 `master` 后，Actions 中的 **Deploy site** 会检查链接，再更新 `gh-pages`。自定义域名由 [CNAME](CNAME) 指定。

### 加一条动态

在 `home.yml` 的 `news:` 下加两行，缩进照抄。日期新的排在前面，首页显示最近 3 条，News 页保留全部。

```yaml
  - date: 2026-05-01
    text: "Our paper [Likelihood Matching for Diffusion Models](https://proceedings.mlr.press/v306/qian26h.html) was accepted at **ICML 2026**!"
```

简介用普通 Markdown 写。换段时空一行，段首保留两个空格。`[文字](网址)` 是链接，`**文字**` 是加粗。

### 加一篇论文

把 BibTeX 直接粘贴到 `papers.bib`。每篇要有独立的引用键以及 `title`、`author` 和 `year`。同一年按文件里的顺序显示。按需加下列字段，不要忘记字段之间的英文逗号：

- `selected = {true}`：同时出现在首页；删除此行就只在 Publications 页显示。
- `topic = {Generative Models}`：填一个主要研究方向。现有方向还有 `Causal Inference`、`Industrial Statistics`。写新名称会自动新增分组；不填则归入 `Other Papers`。**By year** 和 **By topic** 用同一份论文列表，组内按年份倒序。
- `abbr = {ICML}`：会议或期刊简称。`note = {Major revision}`：修稿等状态；状态变化时记得修改。
- `pdf = {文件名.pdf}`：PDF 放到 [assets/pdf](assets/pdf)，也可以填完整网址。
- `arxiv = {2508.03636}`、`doi`、`url`、`code`、`abstract`：提供哪个就显示哪个。
- 可选插图：在 [assets/figures](assets/figures) 放一张与引用键同名的 SVG，例如 `qian2026LM.svg`。没有插图时排版自动铺满。
- 可选互动演示：只有想关联 Research 页已有示例时才加 `demo`。可用值是 `diffusion`、`confounding` 或 `monitoring`。普通新论文不需要这一行。`topic` 和 `demo` 都不会出现在读者复制的 BibTeX 里。

### 发博客

示例文章默认是草稿。写好正文并把 `draft: true` 改为 `draft: false` 后，导航会自动出现 Blog。支持 Markdown、代码块和 MathJax 的 `$$...$$` 公式。草稿不进网站，但源文件在公开仓库中仍然可见。

## 如何在本地预览？

已生成的预览：双击 `_site/index.html`。在 Windows 上，修改内容后双击 `preview.cmd` 即可重新生成并打开，不会上传。

新电脑首次使用时，在仓库目录安装一次依赖（Python 3.12）：

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

也可以手动运行 `.\.venv\Scripts\python.exe build.py`，然后打开 `_site/index.html`。macOS / Linux 使用 `.venv/bin/python build.py`。本地预览不会加载 Google Analytics。

<details>
<summary>维护网站样式或部署时才需要</summary>

- [templates](templates) 是 Jinja 模板；[assets/site.css](assets/site.css) 管外观；[assets/site.js](assets/site.js) 管搜索、深色模式和论文按钮。
- [Research](templates/research.html) 上的图是教学示意，使用 [research.js](assets/research.js) 中的高斯混合分布和模拟数据，不是论文的实证结果。修改主页或论文列表不需要改这个脚本。
- [build.py](build.py) 生成静态 HTML。默认使用可双击的相对路径；`python build.py --production` 生成正式网址。两者都可以运行 `python test/check_site.py` 检查站内链接。重新生成会覆盖 `_site`。
- [部署配置](.github/workflows/deploy.yml) 保留原有 GitHub Pages 发布分支。原来的 RenderCV 和 Google Scholar 数据更新是独立任务，分别维护 `_data/cv.yml` 和 `_data/citations.yml`，不会替换访客下载的 `CV.pdf`。
- 之前的 al-folio 模板可在版本历史中查看。本站现在不需要 Jekyll、Ruby、Docker 或 npm 构建。浏览器测试单独使用 Playwright。
- 英文字体 Newsreader 和 Source Sans 3 来自 Fontsource；中文签名沿用志莽行书子集。授权文件见 [assets/fonts](assets/fonts)。

</details>
