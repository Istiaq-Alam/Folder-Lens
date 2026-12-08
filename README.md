<div align="center">

# Folder Lens

**Open a local folder. See your project clearly.**

A single-file, no-build visualizer for CSS, JavaScript, shell scripts, SQL, JSON, Markdown, and PDFs.

![Single file](https://img.shields.io/badge/build-none-2ea44f)
![No backend](https://img.shields.io/badge/backend-none-0ea5e9)
![Local only](https://img.shields.io/badge/files-stay%20local-8b5cf6)

[Features](#features) · [Quick start](#quick-start) · [GitHub Pages](#host-on-github-pages) · [Browser support](#browser-support-and-notes)

</div>

![OG-Image](assets/og-image.jpg)

---

Folder Lens turns a folder on your computer into a dark, interactive project browser. Pick a folder, choose a supported file, and get a purpose-built preview instead of a wall of text. Nothing is uploaded, there is no backend, and the whole application lives in [`index.html`](index.html).

> [!TIP]
> Want to try it right away? Open the app, click **Open Folder**, and select any of your folder.

## Features

### Purpose-built previews

| Format | Visual preview |
| --- | --- |
| **CSS** | Color and design-token palette, parsed rules, selector highlighting, and live style samples |
| **JavaScript** | Function call graph, clickable nodes, callers/callees, and full function source |
| **Shell** (`.sh`, `.bash`) | Function graph, variables, commands, and a clickable function inspector beneath the graph |
| **SQL** | Tables, column types, primary/foreign keys, constraints, defaults, and `INSERT` rows |
| **JSON** | Collapsible box hierarchy for nested objects and arrays, with typed leaf values |
| **Markdown** | GitHub-flavored rendering with headings, tables, task lists, quotes, and syntax-highlighted code |
| **PDF** | Page-by-page canvas rendering with zoom, fit-to-width, page labels, and lazy loading |

Functions named `main` are highlighted in amber and marked with a `MAIN` badge in JavaScript and shell graphs.

### A real folder browser

- Opens local folders with the File System Access API.
- Scans nested folders recursively and builds an expandable file tree.
- Skips `node_modules`, `.git`, and `vendor` automatically.
- Filters the file tree as you type.
- Drag and drop a folder anywhere on the page.
- Resizable sidebar with pointer, keyboard, and double-click-to-reset support.
- Remembers your open folder, selected file, expanded directories, active view, and sidebar width across refreshes.
- **Refresh** rescans the open folder so newly added files appear.
- **Close** clears the current folder session.

### Preview and edit

- Switch between **Visual Preview** and **Raw Source Code**.
- Raw source includes syntax highlighting and synchronized line numbers.
- Edit text files directly in the browser with live line and byte counts.
- **Save** writes through the local folder handle where supported; fallback sessions download an edited copy.
- Copy the source, or cancel an edit without saving.
- **Export HTML** downloads the current text preview as a standalone, self-contained HTML snapshot.
- Lightweight entrance animations, hover states, status pulses, and reduced-motion support.
- Responsive layout for narrow screens and mobile.

JavaScript, shell scripts, and SQL are parsed and displayed, never executed.

## Quick start

No install, package manager, or build step is required.

1. Clone or download this repository.
2. Serve the folder over HTTP (or localhost):

   ```bash
   python3 -m http.server 8080
   ```

3. Open <http://localhost:8080>.
4. Click **Open Folder**, or drag a folder onto the page.

To explore the built-in examples, select the `cont/` folder from the picker. It contains a JavaScript call graph, CSS theme, nested JSON, two-page PDF, Markdown notes, a SQL dump, and shell scripts.

> You can also open `index.html` directly, but serving it over `localhost` or HTTPS gives the most reliable folder-picker and persistence behavior.

## Host on GitHub Pages

Folder Lens is a static page, so GitHub Pages is enough. You do not need a backend, build action, or database.

1. Push this repository to GitHub.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the `main` branch and the **`/ (root)`** folder, then save.
5. Open `https://<username>.github.io/<repository>/`.

GitHub Pages serves the app over HTTPS, which is required for local folder access. When you click **Open Folder**, the browser reads the folder from your computer. **The folder is not uploaded to GitHub or any server.**

### Notes for a GitHub Pages deployment

- Use **desktop Chrome or Edge** for the full folder-picker and save-to-disk experience.
- Browsers require a click and an explicit permission grant before a page can read a folder.
- A page cannot silently open a folder on load. The first visit always needs **Open Folder**.
- Browser storage is scoped to the whole `username.github.io` origin, not the repository path. If you host multiple unrelated copies of Folder Lens under the same account, they share saved browser state. Use a separate custom domain or clear the folder before switching if that matters.

## Browser support and notes

| Environment | Open a local folder | Save back to the file | Notes |
| --- | --- | --- | --- |
| **Desktop Chrome / Edge** | Native folder picker | Yes | Recommended; full feature set |
| **Other Chromium desktop browsers** | Native folder picker | Usually | Depends on File System Access API support |
| **Firefox / Safari desktop** | Folder upload fallback | No, downloads an edited copy | Previewing and exporting still work |
| **Mobile browsers** | Limited | No | A desktop browser is recommended for local folders |

### Permissions and persistence

- Full folder access uses the **File System Access API** and requires a secure context: HTTPS or `localhost`.
- The app stores the folder handle and a local snapshot in **IndexedDB** so a refresh can restore your session.
- Browsers may require permission again after a restart. Folder Lens then restores the cached snapshot and shows the **Refresh** button to re-request access. Browsers do not allow a page to reauthorize folder access without user interaction.
- In the folder-upload fallback, the page has only the files selected at that moment. It cannot see files added later, so reopen the folder to refresh the listing.
- **Close** clears the saved folder session.

### Local-first privacy

- Files are read directly in your browser. There is no upload endpoint, account, analytics, or server-side processing.
- Edited content is written only when you click **Save**.
- Folder snapshots and UI preferences stay in your browser storage.

### Dependencies and connectivity

The app itself is one HTML file, but several rendering libraries load on demand from jsDelivr:

- [PDF.js](https://mozilla.github.io/pdf.js/) for PDF pages
- [Mermaid](https://mermaid.js.org/) for function graphs
- [marked](https://marked.js.org/) for Markdown
- [highlight.js](https://highlightjs.org/) for syntax highlighting
- [Acorn](https://github.com/acornjs/acorn) for JavaScript parsing

An internet connection is needed the first time one of these renderers is used. No library installation or build step is required.

Standalone HTML export is available for text-based previews. It is intentionally unavailable for PDFs because a PDF is a binary document rather than an HTML preview.

## Project structure

```text
.
├── index.html      # The complete Folder Lens application
├── cont/           # Sample folder for trying every preview mode
│   ├── app.js
│   ├── theme.css
│   ├── data.json
│   ├── sample.pdf
│   ├── deploy.sh
│   └── backup.bash
└── README.md
```

## Keyboard and interaction tips

- Drag the divider beside the sidebar to resize it; double-click to reset.
- Use the left/right arrow keys on the divider for keyboard resizing.
- Click a JavaScript or shell graph node to inspect its function.
- In Raw Source Code, use **Save**, **Copy**, or **Cancel** from the icon toolbar.
- Press **Escape** to cancel an active edit or close the mobile sidebar.

---

Built as a single HTML file, with no framework, bundler, or backend. Ideas and fixes are welcome through issues and pull requests.
