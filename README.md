<div align="center">

![Folder Lens social preview](assets/og-image.jpg)

**Open a local folder. See your project clearly.**

A single HTML file that turns any folder on your disk into a dark, interactive project browser for source code in almost any language, plus CSV, XML, config, Markdown, and PDFs. No build step, no backend, nothing uploaded.

![Single file](https://img.shields.io/badge/build-none-2ea44f)
![No backend](https://img.shields.io/badge/backend-none-0ea5e9)
![Local only](https://img.shields.io/badge/files-stay%20local-8b5cf6)

**[Open the hosted app →](https://folder-lens.pages.dev/)** · [Daily workflow](#using-the-hosted-app-for-daily-work) · [Features](#features) · [Supported files](#supported-files) · [Run locally](#run-it-locally) · [Browser support](#browser-support-and-permissions)

</div>

---

Folder Lens is a static web app for looking at a project without opening an editor. Pick a folder, click a file, and get a purpose-built view: a CSS token palette, a JavaScript call graph, SQL tables, a JSON tree, rendered Markdown, or page-by-page PDF pages. Files are read directly by your browser — there is no upload endpoint, account, analytics, or server-side processing.

It handles C, C++, Java, Python, Ruby, Go, Rust, TypeScript, shell, SQL, XML/HTML, YAML/TOML, CSV and dozens more, with rich visualizers for the formats that deserve one and syntax-highlighted code for everything else.

The repository is deliberately small: [`index.html`](index.html) contains the entire application (markup, styles, and logic), and [`assets/`](assets) holds the favicons, web app manifest, and social preview images used by the page and its metadata.

## Using the hosted app for daily work

The live deployment is the easiest way to use Folder Lens every day — nothing to install, and it works in the browser you already have open.

**Live URL: <https://folder-lens.pages.dev/>**

### First-time setup (one minute)

1. Open <https://folder-lens.pages.dev/> in **desktop Chrome or Edge** (other Chromium browsers usually work too).
2. Click **Open Folder** and select your project root, or drag a folder onto the page.
3. Approve the browser's folder-access prompt. Folder Lens scans nested folders and remembers the handle plus a snapshot of the tree.

That's it. On later visits it restores the last folder and file from IndexedDB, so you land back where you left off.

### A typical working session

1. Open the app and pick the project you are working on (or just refresh the page if it was already open).
2. Use the sidebar tree to navigate, or press <kbd>/</kbd> and type to filter files by name.
3. Switch between **Visual Preview** and **Raw Source Code** in the toolbar. In JavaScript and shell graphs, click a node to inspect that function's callers, callees, and source.
4. Edit a text file in **Raw Source Code** and press <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>S</kbd> (or **Save**) to write the change straight back to disk.
5. After pulling a branch, generating files, or editing outside the browser, click **Refresh** to rescan the folder — new and renamed files appear without reloading the page.
6. Use **Export HTML** to hand someone a standalone snapshot of the current text preview.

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

Everything happens on your machine: a folder is read through the File System Access API and never transmitted. That makes the hosted URL safe for private, client, and internal code. Your folder snapshots and preferences live in your browser's IndexedDB/localStorage for that origin, not on the web. **Close** or clearing site data removes them.

## Features

### Purpose-built previews (Supported Files)

| Format | Visual preview |
| --- | --- |
| **CSS** | Color and design-token palette, parsed rules, selector highlighting, and live style samples |
| **JavaScript** | Function call graph, clickable nodes, callers/callees, and full function source |
| **Shell** (`.sh`, `.bash`) | Function graph, variables, commands, and a clickable function inspector beneath the graph |
| **SQL** | Tables, column types, primary/foreign keys, constraints, defaults, and `INSERT` rows |
| **JSON** | Collapsible box hierarchy for nested objects and arrays, with typed leaf values |
| **Markdown** | GitHub-flavored rendering with headings, tables, task lists, quotes, and syntax-highlighted code |
| **PDF** | Page-by-page canvas rendering with zoom, fit-to-width, page labels, and lazy loading |
| **CSV / TSV** | Delimited table preview with sticky headers, numeric alignment, and row/column counts |
| **Python, Go, C, C++, Ruby, Rust** | Function call graph in the same style as the shell previewer, with a clickable inspector |
| **Java** | Connected method graph where clicking a method shows its code beneath the graph |
| **YAML** | Flattened key/path/value/type table with indentation |
| **Dockerfile / Makefile** | Stacked build-layer boxes per stage, target, and recipe |
| **XML** | Colour-coded collapsible-style element tree with attributes and inline text |
| **HTML** | Live render inside a sandboxed iframe, including the file's inline CSS and JavaScript |
| **SCSS** | Variable palette plus the nested rule tree and declarations |
| **Jupyter notebooks** (`.ipynb`) | Markdown cells, highlighted code cells with execution counts, and saved outputs |
| **Any other code file** (TypeScript, Kotlin, Swift, shells of other kinds, config, …) | Syntax-highlighted source with a line-number gutter and file stats |

Functions named `main` are highlighted in amber and marked with a `MAIN` badge in JavaScript and shell graphs. JavaScript, shell scripts, and SQL are parsed and displayed, never executed.

### A real folder browser

- Opens local folders with the File System Access API, with a folder-upload/`webkitdirectory` fallback elsewhere.
- Scans nested folders recursively, skipping `node_modules`, `.git`, and `vendor`.
- Filters the tree as you type and shows file counts and total size.
- Drag and drop a folder anywhere on the page.
- Resizable sidebar via pointer, keyboard arrows, or double-click to reset; a drawer on mobile.
- Remembers the open folder, selected file, expanded directories, active view, and sidebar width across refreshes.
- **Refresh** rescans the folder; **Close** clears the session.

### Preview and edit

- Toggle between **Visual Preview** and **Raw Source Code**, with syntax highlighting and synchronized line numbers in raw mode.
- Edit text files inline with live line and byte counts; **Save**, **Copy**, or **Cancel** from the icon toolbar.
- **Save** writes through the folder handle where supported; fallback sessions download an edited copy instead.
- **Export HTML** downloads the current text preview as a self-contained page (not available for PDFs).
- Progress modal reports real scan and parse stages, with reduced-motion support and a responsive layout down to phone widths.

## Run it locally

No install, package manager, or build step is required.

```bash
git clone https://github.com/Istiaq-Alam/Draft-Repo.git
cd Draft-Repo
python3 -m http.server 8080
```

Open <http://localhost:8080>, then click **Open Folder** or drag a folder in. Serving over `localhost` (or HTTPS) gives the most reliable folder picker and persistence; opening `index.html` directly as a `file://` URL falls back to limited behavior in some browsers.

To try a preview mode, point the picker at any folder containing supported files — this repository's `assets/` folder, a project of yours, or a scratch folder with a test `.css`/`.json`/`.md` file.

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
| Inspect a function | Click a node in a JavaScript or shell graph |

## Supported files

Folder Lens discovers files by extension, plus a few well-known extensionless build files. Everything below opens in the visual preview; entries with a dedicated view are noted.

| Group | Extensions | Preview |
| --- | --- | --- |
| Stylesheets | `css`, `scss`, `sass`, `less`, `styl` | CSS palette for `.css`; highlighted code otherwise |
| JavaScript / TypeScript | `js`, `mjs`, `cjs`, `jsx`, `ts`, `tsx` | Call graph for `.js`/`.mjs`/`.cjs`; highlighted code otherwise |
| Shell | `sh`, `bash`, `zsh`, `fish`, `ps1`, `bat`, `cmd` | Shell overview for `.sh`/`.bash`; highlighted code otherwise |
| Query | `sql` | Schema, keys, constraints, and rows |
| Systems & compiled | `c`, `h`, `cpp`, `cc`, `cxx`, `hpp`, `hh`, `hxx`, `cs`, `java`, `kt`, `kts`, `scala`, `groovy`, `gradle`, `go`, `rs`, `swift`, `m`, `mm`, `dart`, `lua`, `pl`, `pm`, `r`, `jl`, `hs`, `erl`, `ex`, `exs`, `clj`, `cljs`, `php`, `rb`, `py`, `pyw`, `nim`, `zig`, `asm`, `s`, `sol`, `f`, `f90`, `vb`, `pas` | Syntax-highlighted code |
| Markup & templates | `html`, `htm`, `xhtml`, `xml`, `svg`, `xsl`, `xslt`, `xsd`, `vue`, `svelte`, `astro`, `hbs`, `ejs`, `pug`, `twig` | Syntax-highlighted code |
| Data & config | `json`, `jsonc`, `json5`, `yaml`, `yml`, `toml`, `ini`, `cfg`, `conf`, `properties`, `graphql`, `gql`, `proto`, `diff`, `patch`, `txt`, `log` | JSON tree for `.json`; highlighted code otherwise |
| Typesetting | `tex` | Syntax-highlighted LaTeX |
| Spreadsheets | `csv`, `tsv` | Table preview (delimiter auto-detected) |
| Documentation | `md`, `markdown`, `mdx` | Rendered Markdown |
| Notebooks | `ipynb` | Cell-by-cell Jupyter preview |
| PDF | `pdf` | Page-by-page preview |
| Build files | `mk`, `Makefile`, `GNUmakefile`, `Dockerfile`, `CMakeLists.txt`, `Rakefile`, `Gemfile`, `Vagrantfile`, `Brewfile`, `Jenkinsfile`, `Procfile` | Syntax-highlighted code |

Files with any other extension are not listed in the tree. Binary formats (images, archives, office documents) are intentionally excluded, and PDFs are the only binary format previewed.

## Browser support and permissions

| Environment | Open a local folder | Save back to the file | Notes |
| --- | --- | --- | --- |
| **Desktop Chrome / Edge** | Native folder picker | Yes | Recommended; full feature set |
| **Other Chromium desktop browsers** | Native folder picker | Usually | Depends on File System Access API support |
| **Firefox / Safari desktop** | Folder/file picker fallback | No, downloads an edited copy | Previewing and exporting still work |
| **Mobile browsers** | File picker fallback | No | Fine for a quick preview; use desktop for editing |

- Folder access requires a secure context (HTTPS or `localhost`) and an explicit user gesture; a page cannot open a folder on load.
- The folder handle and a snapshot are stored in IndexedDB (database `folder-lens`); the sidebar width lives in localStorage. Both can be cleared by the browser or by using **Close**.

## Dependencies and connectivity

The app is one HTML file, but several renderers are fetched from [jsDelivr](https://www.jsdelivr.com/) the first time they are needed, then cached by the browser:

- [Acorn](https://github.com/acornjs/acorn) — JavaScript parsing for the call graph
- [Mermaid](https://mermaid.js.org/) — graph rendering
- [marked](https://marked.js.org/) — Markdown
- [highlight.js](https://highlightjs.org/) — syntax highlighting
- [PDF.js](https://mozilla.github.io/pdf.js/) — PDF rendering (`pdfjs-dist@3.11.174`)

An internet connection is needed until those libraries are cached. There is no library installation or build step, and no library receives your file contents beyond what is rendered locally.

## Contributing

Issues and pull requests are welcome. Keep changes inside `index.html` plus the static files in `assets/` where possible — the project intentionally has no framework, bundler, or build pipeline.
