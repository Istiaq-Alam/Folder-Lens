<div align="center">


<img width="900" height="506" alt="Folder Lens tour" src="assets/demo-tour.gif" />


**Open a local folder. See your project clearly.**

A single HTML file that turns any folder on your disk into an interactive project browser for source code in almost any language, plus LaTeX, CSV, XML, config, Markdown, and PDFs. No build step, no backend, nothing uploaded.

![Single file](https://img.shields.io/badge/build-none-2ea44f)
![No backend](https://img.shields.io/badge/backend-none-0ea5e9)
![Local only](https://img.shields.io/badge/files-stay%20local-8b5cf6)

**[Open the hosted app →](https://folder-lens.pages.dev/)** · [Daily workflow](#using-the-hosted-app-for-daily-work) · [Preview Demo](#preview-demo) · [Features](#features) · [Supported files](#supported-files) · [Run locally](#run-it-locally) · [Browser support](#browser-support-and-permissions)

</div>

---

Folder Lens is a static web app for looking at a project without opening an editor. Pick a folder, click a file, and get a purpose-built view: a CSS token palette, a JavaScript call graph, SQL tables, a JSON tree, rendered Markdown, page-by-page PDFs, or a LaTeX document laid out like a paper. Files are read directly by your browser — there is no upload endpoint, account, analytics, or server-side processing.

It handles C, C++, Java, Python, Ruby, Go, Rust, TypeScript, Swift, shell, SQL, XML/HTML, YAML/TOML, CSV and dozens more, with rich visualizers for the formats that deserve one and syntax-highlighted code for everything else.

The repository is deliberately small: [`index.html`](index.html) contains the entire application (markup, styles, and logic), [`assets/`](assets) holds the favicons, web app manifest, social preview images, and the demo tour GIF, and [`supported-files/`](supported-files) is the sample project used by the demo.

## Using the hosted app for daily work

The live deployment is the easiest way to use Folder Lens every day — nothing to install, and it works in the browser you already have open.

**Live URL: <https://folder-lens.pages.dev/>**

### First-time setup (one minute)

1. Open <https://folder-lens.pages.dev/> in **desktop Chrome or Edge** (other Chromium browsers usually work too).
2. Click **Open Folder** and select your project root, or drag a folder onto the page.
3. Approve the browser's folder-access prompt. Folder Lens scans nested folders and remembers the handle plus a snapshot of the tree.

That's it. On later visits it restores the last folder and file from IndexedDB, so you land back where you left off.

### The welcome screen

The welcome screen is a two-column page on desktop: the product pitch, the three-step workflow, and a short animated tour on the left; the **Supported files** panel on the right, grouped by purpose, with every format tag from the registry. On phones and narrow tablets it becomes a single column, and the supported-files panel sits **below** the tour GIF so the page reads top to bottom: what it is, how it works, then what it opens.

You can start from the welcome screen three ways: **Open Folder**, **Preview Demo**, or drag a folder or a single file anywhere on the page. Drag and drop works on the welcome screen as well as inside a loaded folder.

### Preview Demo

The welcome screen offers **Open Folder** and **Preview Demo**. The demo is a live tour of the repository's [`supported-files/`](supported-files) folder — the sample project used to show off every previewer — and it tracks that folder automatically instead of shipping a frozen copy.

- **Every file in the folder is listed.** On each click of **Preview Demo**, the app asks GitHub for the current file tree of the public [`Istiaq-Alam/Folder-Lens`](https://github.com/Istiaq-Alam/Folder-Lens) repository on `main` and filters it to `supported-files/`, including nested subfolders. Files are downloaded individually from `raw.githubusercontent.com` when you open them, so even large PDFs are only fetched on demand.
- **New files appear without touching `index.html`.** Drop a file into `supported-files/`, commit and push to `main`, and the next **Preview Demo** lists it. You do not need to rebuild, redeploy, or regenerate anything for the live demo to see it. While the demo is open, the **Refresh** button in the folder header re-lists the folder on demand; it keeps the current file, view, expanded folders, and filter when they still exist.
- **Only supported extensions appear.** The live listing runs through the same filter as a real folder scan, so unsupported binary formats stay hidden. See [Supported files](#supported-files).
- **The demo is not saved as your session.** It opens the first listed file, then clears the stored folder and UI session, so a demo visit never becomes the workspace restored on your next visit. That also means any project you had open is forgotten — you will land on the welcome screen and reopen it with **Open Folder**. Your files on disk are never modified.
- **It still works offline.** An embedded snapshot of `supported-files/` ships inside `index.html` as a fallback. If the GitHub API is unreachable or rate-limited (unauthenticated requests are capped per IP per hour), the demo loads that snapshot and tells you so in a toast. The snapshot is generated separately and does not yet include newer files such as [`research-paper.tex`](supported-files/research-paper.tex); that only affects the fallback, not the normal live demo.

Because the live folder is read from `main`, changes to `supported-files/` only show up in the demo after they are pushed.

### Preview a GitHub repository without cloning

Paste a public GitHub repository URL into the field in the header and press **Open** (or open the app with `?repo=<url>`). Folder Lens lists the repository's supported files through the GitHub API, downloads each file on demand from `raw.githubusercontent.com`, and previews it exactly like a local folder. Links that point at a subfolder (`/tree/<branch>/<path>`) are supported, and the default branch is used when none is given. **Clear** returns you to local files. Nothing is saved to your browser's folder session for this mode.

### A typical working session

1. Open the app and pick the project you are working on (or just refresh the page if it was already open).
2. Use the sidebar tree to navigate, or press <kbd>/</kbd> and type to filter files by name.
3. Switch between **Visual Preview** and **Raw Source Code** in the toolbar. In JavaScript, shell, and other function-graph views, click a node to inspect that function's callers, callees, and source. In JSON, switch between **Tree** and **Stack** to change how nested values are laid out.
4. Edit a text file in **Raw Source Code** and press <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>S</kbd> (or **Save**) to write the change straight back to disk.
5. After pulling a branch, generating files, or editing outside the browser, click **Refresh** to rescan the folder — new and renamed files appear without reloading the page.
6. Use **Export HTML** to hand someone a standalone snapshot of the current preview.

### Make it part of your desktop

- **Bookmark it** or pin the tab for one-click access.
- **Pin it as a shortcut:** Chrome/Edge can install the page as an app window (via the address bar install icon or *Menu → Cast, save, and share → Install page as app*), and other browsers can create a desktop shortcut. A manifest with icons is included, so an installed window uses the Folder Lens icon.
- **Switch projects deliberately:** use **Close** before opening a different folder. Saved session state is per origin and shared by open tabs, so several tabs pointing at different projects can overwrite each other's restore state.

### Habits that avoid surprises

- Browsers cannot reopen a folder silently after a full restart. Folder Lens restores the cached snapshot and shows **Refresh**; one click re-requests access and rescans.
- Changes made outside the browser (git checkout, a build, another editor) are not watched live — press **Refresh**.
- The file tree lists supported files only — see [Supported files](#supported-files). `node_modules`, `.git`, and `vendor` are skipped. Images, office documents, and archives will not appear.
- Editing through the browser writes real files. There is no undo beyond your editor's or VCS's history, so commit or stash before bulk edits.
- On a phone or tablet you can still open files for a quick look (via the file picker), but saving back to disk and folder-wide access are desktop-only.

### Privacy at work

Everything happens on your machine: a folder is read through the File System Access API and never transmitted. That makes the hosted URL safe for private, client, and internal code. Your folder snapshots and preferences live in your browser's IndexedDB/localStorage for that origin, not on the web. **Close** or clearing site data removes them. The only network traffic is the library downloads listed under [Dependencies and connectivity](#dependencies-and-connectivity) and, for GitHub import or the demo, the repository requests described above.

## Features

### Purpose-built previews (Supported Files)

| Format | Visual preview |
| --- | --- |
| **CSS** | Color and design-token palette, parsed rules, selector highlighting, and live style samples |
| **JavaScript / TypeScript** | Function call graph, clickable nodes, callers/callees, and full function source |
| **Shell** (`.sh`, `.bash`) | Function graph, variables, commands, and a clickable function inspector beneath the graph |
| **SQL** | Tables, column types, primary/foreign keys, constraints, defaults, and `INSERT` rows |
| **JSON** | Collapsible box hierarchy for nested objects and arrays, with typed leaf values; toggle between **Tree** and **Stack** layouts |
| **Markdown** | GitHub-flavored rendering with headings, tables, task lists, quotes, syntax-highlighted code, and relative images from the folder |
| **PDF** | Page-by-page canvas rendering with zoom, fit-to-width, page labels, and lazy loading |
| **LaTeX** (`.tex`) | Paper-style pages rendered with KaTeX, a package list in a sticky sidebar, and automatic page breaks — see [LaTeX previewer](#latex-previewer) |
| **CSV / TSV** | Delimited table preview with sticky headers, numeric alignment, and row/column counts |
| **Python, Go, C, C++, Ruby, Rust, Swift, Kotlin, Dart** | Function call graph in the same style as the shell previewer, with a clickable inspector |
| **Java** | Connected method graph where clicking a method shows its code beneath the graph |
| **PHP** (`.php`) | **Block View** (nested collapsible class, method and control-flow blocks with cyclomatic complexity), **Class Map** (pan-and-zoom UML graph of classes, interfaces, traits, enums, injections and calls across the loaded folder) and **Data Flow** (two-row payload pipeline from route and FormRequest through controller, service, model, table and resource). See `supported-files/php-demo/`. |
| **YAML** | Flattened key/path/value/type table with indentation |
| **Dockerfile / Makefile / CMakeLists.txt** | Stacked build-layer boxes per stage, target, and recipe |
| **XML** | Colour-coded collapsible-style element tree with attributes and inline text |
| **HTML** | Live render inside a sandboxed iframe, including inline CSS/JavaScript and linked local stylesheets and scripts |
| **SCSS** | Variable palette plus the nested rule tree and declarations |
| **Jupyter notebooks** (`.ipynb`) | Markdown cells, highlighted code cells with execution counts, and saved outputs |
| **Any other code file** | Syntax-highlighted source with a line-number gutter and file stats |

Functions named `main` are highlighted in amber and marked with a `MAIN` badge in the JavaScript, TypeScript, Kotlin, Dart, Swift and shell graphs.

Colour literals such as `#38bdf8`, `rgb(129, 140, 248)` and `hsl(199 89% 60%)` render in their own colour in Markdown, CSS, JSON, source code and every other visual preview. JavaScript, shell scripts, SQL, and LaTeX are parsed and displayed, never executed.

### LaTeX previewer

A `.tex` file opens as a set of document pages rather than as code:

- **Pages, not a scroll of source.** The document is split into sheets with a serif, paper-like typography. Sections, abstracts, titles, lists, tables, figures, verbatim blocks, and bibliographies each keep their LaTeX structure.
- **Math with KaTeX.** Inline and display math (`$…$`, `\[…\]`, and equation environments) is rendered with [KaTeX](https://katex.org/). An equation KaTeX cannot parse is shown in KaTeX's error colour with the raw source, so nothing is silently dropped.
- **Theorem environments.** `theorem`, `lemma`, `corollary`, `proposition`, `definition`, `example`, `remark`, `claim`, `assumption`, and `conjecture` get labelled boxes; `proof` ends with a QED mark.
- **Package sidebar.** The `\usepackage` list sits in a sticky panel on the left, so you can see which packages a document relies on while you read.
- **Pagination.** Page breaks are estimated from the content (a sheet holds roughly 34 text lines) and footnotes are numbered continuously across pages. Explicit `\newpage` and `\clearpage` commands start a new sheet.
- **Themes and export.** The LaTeX view follows the light/dark theme, and **Export HTML** includes the KaTeX stylesheet so math still renders in the standalone file.

The sample [`supported-files/research-paper.tex`](supported-files/research-paper.tex) exercises all of the above: a title block, abstract, table of contents, theorem and proof environments, a table, a figure placeholder, footnotes, and a bibliography.

A quick note on accuracy: the previewer is a readable renderer, not a TeX engine. It handles the common article-style subset of LaTeX and shows unknown commands as plain text rather than failing. Page breaks are an estimate, so they will not match a real PDF exactly.

Graph boxes use blue borders with visible coloured edges, and `main` boxes are amber. Hovering a node in a graph does not change the graph layout.

### A real folder browser

- Opens local folders with the File System Access API, with a folder-upload/`webkitdirectory` fallback elsewhere.
- Scans nested folders recursively, skipping `node_modules`, `.git`, and `vendor`.
- Filters the tree as you type and shows file counts and total size.
- Drag and drop a folder or a single file anywhere on the page, including the welcome screen.
- Loads a public GitHub repository by URL (see [Preview a GitHub repository](#preview-a-github-repository-without-cloning)).
- Resizable sidebar via pointer, keyboard arrows, or double-click to reset; a drawer on mobile.
- Remembers the open folder, selected file, expanded directories, active view, theme, and sidebar width across refreshes.
- **Refresh** rescans the folder; **Close** clears the session.

### Theme

**Light** and **Dark** are switched with the toggle in the header and remembered for your next visit. Exported HTML follows the theme you were using, and local images referenced by a Markdown file are embedded in the export so the snapshot stands on its own.

### Preview and edit

- Toggle between **Visual Preview** and **Raw Source Code**, with syntax highlighting and synchronized line numbers in raw mode.
- Edit text files inline with live line and byte counts; **Save**, **Copy**, or **Cancel** from the icon toolbar.
- **Save** writes through the folder handle where supported; fallback sessions download an edited copy instead.
- **Export HTML** downloads the current preview as a self-contained page (not available for PDFs).
- Progress modal reports real scan and parse stages, with reduced-motion support.

### Responsive design

The whole interface is designed for phones, tablets, and desktops:

- The header wraps onto two rows on tablets and hides the path on small phones so the actions stay reachable.
- The sidebar becomes a drawer below 820 px, with a backdrop and <kbd>Esc</kbd> to close.
- The LaTeX view switches to a single column, with the package list moving above the document.
- The welcome screen is one column below 1180 px, with the supported-files panel after the tour GIF.
- Type, padding, and grid columns step down at 600 px and 420 px.

Breakpoints are checked at 390, 600, 1024, and 1440 px wide for horizontal overflow.

## Run it locally

No install, package manager, or build step is required.

```bash
git clone https://github.com/Istiaq-Alam/Folder-Lens.git
cd Folder-Lens
python3 -m http.server 8080
```

Open <http://localhost:8080>, then click **Open Folder** or drag a folder in. Serving over `localhost` (or HTTPS) gives the most reliable folder picker and persistence; opening `index.html` directly as a `file://` URL falls back to limited behavior in some browsers.

To try a preview mode, point the picker at any folder containing supported files — this repository's `supported-files/` folder, a project of yours, or a scratch folder with a test `.css`/`.json`/`.md` file. Alternatively, click **Preview Demo** to load every file in [`supported-files/`](supported-files) from the public repository; see [Preview Demo](#preview-demo).

## Hosting and deployment

The canonical deployment is **Cloudflare Pages** at <https://folder-lens.pages.dev/>. Cloudflare Pages serves the repository as-is: no build command, no output directory, no environment variables. Pushing to `main` redeploys the site, and the page's canonical URL, Open Graph, Twitter Card, and JSON-LD metadata all point at that origin.

Static hosts such as GitHub Pages, Netlify, or Vercel work the same way:

1. Push this repository to GitHub.
2. Create a static site (GitHub: **Settings → Pages → Deploy from a branch → `main` → `/ (root)`**).
3. Open the resulting HTTPS URL.

Two deployment notes:

- If you host under a different domain, update the canonical URL and the absolute `og:image`/`twitter:image` URLs in `index.html`, or social previews will point at the old origin.
- Browser storage is scoped to the origin, not the path. Multiple copies of Folder Lens on the same host share saved folder state.

## Keyboard and interaction tips

| Action | Shortcut |
| --- | --- |
| Filter files | <kbd>/</kbd> (when not typing in a field) |
| Save an edit | <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>S</kbd> |
| Cancel an edit / close the mobile drawer | <kbd>Esc</kbd> |
| Resize the sidebar | Drag the divider, or focus it and use <kbd>←</kbd>/<kbd>→</kbd> |
| Reset sidebar width | Double-click the divider (or <kbd>Home</kbd> while focused) |
| Inspect a function | Click a node in a graph view (JavaScript, shell, Python, Java and others) |

## Supported files

Folder Lens discovers files by extension, plus a few well-known build filenames (`Makefile`, `GNUmakefile`, `Dockerfile`, `CMakeLists.txt`, `Rakefile`, `Gemfile`, `Vagrantfile`, `Brewfile`, `Jenkinsfile`, `Procfile`). The welcome screen's **Supported files** panel shows the same list, grouped by purpose. Everything below opens in the visual preview; the **Preview** column names the dedicated view where there is one.

| Group | Extensions | Preview |
| --- | --- | --- |
| Stylesheets | `css`, `scss`, `sass`, `less`, `styl` | CSS palette for `.css`, rule tree for `.scss`; highlighted code otherwise |
| JavaScript / TypeScript | `js`, `mjs`, `cjs`, `ts`, `tsx`, `mts`, `cts` | Call graph for `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`, `.cts`; highlighted code otherwise |
| Shell | `sh`, `bash` | Shell overview with a function inspector |
| Query | `sql` | Schema, keys, constraints, and rows |
| Systems & compiled | `c`, `h`, `cpp`, `cc`, `cxx`, `hpp`, `hh`, `hxx`, `cs`, `java`, `kt`, `kts`, `scala`, `groovy`, `gradle`, `go`, `rs`, `swift`, `m`, `mm`, `dart`, `lua`, `pl`, `pm`, `r`, `jl`, `hs`, `erl`, `ex`, `exs`, `clj`, `cljs`, `php`, `rb`, `py`, `pyw`, `nim`, `zig`, `asm`, `s`, `sol`, `f`, `f90`, `vb`, `pas` | Function graph for C/C++, Java, Kotlin, Dart, Go, Rust, Swift, Ruby and Python; PHP Block View, Class Map and Data Flow for `.php`; highlighted code otherwise |
| Markup & templates | `html`, `htm`, `xhtml`, `xml`, `svg`, `xsl`, `xslt`, `xsd`, `vue`, `svelte`, `astro`, `hbs`, `ejs`, `pug`, `twig` | HTML live render for `.html`/`.htm`/`.xhtml`; XML tree for `.xml`; highlighted code otherwise |
| Data & config | `json`, `jsonc`, `json5`, `yaml`, `yml`, `toml`, `ini`, `cfg`, `conf`, `properties`, `graphql`, `gql`, `proto`, `diff`, `patch`, `txt`, `log` | JSON tree for `.json`; YAML table for `.yaml`/`.yml`; highlighted code otherwise |
| Typesetting | `tex` | LaTeX page preview with KaTeX math and a package sidebar |
| Spreadsheets | `csv`, `tsv` | Table preview (delimiter auto-detected) |
| Documentation | `md`, `markdown`, `mdx` | Rendered Markdown |
| Notebooks | `ipynb` | Cell-by-cell Jupyter preview |
| PDF | `pdf` | Page-by-page preview |
| Build files | `mk`, `makefile`, `dockerfile`, `cmake` | Stacked build-layer view for Dockerfile and Makefile; highlighted code otherwise |

Files with any other extension are not listed in the tree. Binary formats (images, archives, office documents) are intentionally excluded, and PDFs are the only binary format previewed.

## Browser support and permissions

| Environment | Open a local folder | Save back to the file | Notes |
| --- | --- | --- | --- |
| **Desktop Chrome / Edge** | Native folder picker | Yes | Recommended; full feature set |
| **Other Chromium desktop browsers** | Native folder picker | Usually | Depends on File System Access API support |
| **Firefox / Safari desktop** | Folder/file picker fallback | No, downloads an edited copy | Previewing and exporting still work |
| **Mobile browsers** | File picker fallback | No | Fine for a quick preview; use desktop for editing |

- Folder access requires a secure context (HTTPS or `localhost`) and an explicit user gesture; a page cannot open a folder on load.
- The folder handle and a snapshot are stored in IndexedDB (database `folder-lens`); the sidebar width and theme live in localStorage. Both can be cleared by the browser or by using **Close**.

## Dependencies and connectivity

The app is one HTML file, but several renderers are fetched from [jsDelivr](https://www.jsdelivr.com/) the first time they are needed, then cached by the browser:

- [Acorn](https://github.com/acornjs/acorn) — JavaScript parsing for the call graph
- [Mermaid](https://mermaid.js.org/) — graph rendering
- [marked](https://marked.js.org/) — Markdown
- [highlight.js](https://highlightjs.org/) — syntax highlighting
- [PDF.js](https://mozilla.github.io/pdf.js/) — PDF rendering (`pdfjs-dist@3.11.174`)
- [KaTeX](https://katex.org/) — LaTeX math (`katex@0.16.11`); its stylesheet is loaded with the page and the script is fetched the first time a `.tex` file is opened

An internet connection is needed until those libraries are cached. There is no library installation or build step, and no library receives your file contents beyond what is rendered locally.

**Preview Demo** and **GitHub import** additionally talk to `api.github.com` (to list files) and `raw.githubusercontent.com` (to download individual files) when you use them. No file from your own folders is sent anywhere; those requests only fetch published repository files.

## Contributing

Issues and pull requests are welcome. Keep changes inside `index.html` plus the static files in `assets/` and `supported-files/` where possible — the project intentionally has no framework, bundler, or build pipeline.

When you add a new file type or change the welcome screen, update three places in `index.html` together: the `EXT_META` registry (which drives the tree filter, the supported-files panel, and the format count), the matching preview branch, and the README table above.

The demo tour GIF in `assets/demo-tour.gif` is a recording of the welcome screen, a folder, the JSON, PDF, and LaTeX previews, and the PHP Block View, Class Map and Data Flow previews, with a cursor overlay for each click. It is not generated by the app, so regenerate it by hand when the UI changes: record a Playwright walkthrough at roughly 1440 px wide, trim it to start at the folder view, and encode it with `ffmpeg` (`fps=6`, `scale=800:-1`, a 64-colour palette) to keep the file under about 2 MB.
