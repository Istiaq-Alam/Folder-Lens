# Folder Lens Demo

A small, self-contained folder for trying every preview mode in **Folder Lens**.

> Everything is read locally in the browser. Nothing is uploaded anywhere.

## What to try

- [x] Open this folder with **Open Folder**
- [x] Preview `app.js` as a call graph
- [x] Inspect `theme.css` variables and live style samples
- [ ] Expand the JSON tree in `data.json`
- [ ] Zoom the pages in `sample.pdf`
- [ ] Edit a file from **Raw Source Code**

## Colour preview

Colour literals render in their own colour. Try scanning this table:

| Token | Light | Dark | Accent |
| --- | --- | --- | --- |
| `--bg` | `#ffffff` | `#0a0a0a` | `#38bdf8` |
| `--accent-soft` | `rgb(129, 140, 248)` | `hsl(199 89% 60%)` | `#f80` |

## Project layout

| File | Preview | Purpose |
| --- | --- | --- |
| `app.js` | Call graph | Small user-loading application |
| `taskboard.ts` | Call graph | TypeScript task board with classes and async helpers |
| `Bank.kt` | Function graph | Kotlin banking domain with inheritance and top-level helpers |
| `shop.dart` | Function graph | Dart checkout flow with classes, getters and async work |
| `inventory.rs` | Function graph | Rust inventory, orders and trait implementations |
| `Library.swift` | Highlighted source | Swift library system with protocols and date handling |
| `theme.css` | Palette + rules | Dark UI tokens and components |
| `data.json` | Box hierarchy | Nested project configuration |
| `sample.pdf` | Page canvas | Two-page PDF rendered with PDF.js |
| `deploy.sh` | Shell overview | Build and release helper |
| `backup.bash` | Shell overview | Local backup helper |

## Quick start

```bash
# From the project root
python3 -m http.server 8080
```

Then open the visualizer and choose this `demo` folder.

### A tiny JavaScript sample

```js
const greeting = 'Hello from Folder Lens';
console.log(greeting);
```

### A tiny shell sample

```bash
#!/usr/bin/env bash
set -euo pipefail
echo "Previewing $(pwd)"
```

### A tiny CSS sample

```css
:root {
  --accent: #38bdf8;
}

.card {
  border: 1px solid #303845;
  border-radius: 12px;
}
```

## Notes

1. Nested folders are scanned automatically.
2. `node_modules`, `.git`, and `vendor` are skipped.
3. Supported files: `.css`, `.js`, `.ts`, `.kt`, `.dart`, `.sh`, `.bash`, `.sql`, `.json`, `.md`, and `.pdf` (plus many more).

---

Made for testing the previewer. Have fun.
