#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
docs_dir="$repo_root/docs"
source_file="$docs_dir/PROJECT_DOCUMENTATION.md"
pdf_file="$docs_dir/NDUBCC-WEBAPP-DOCUMENTATION.pdf"
build_dir="$(mktemp -d "${TMPDIR:-/tmp}/ndubcc-documentation.XXXXXX")"
trap 'rm -rf "$build_dir"' EXIT

python3 - "$repo_root" "$source_file" "$build_dir" <<'PY'
from pathlib import Path
import json
import re
import sys
from html import escape

root, aggregate, build = map(Path, sys.argv[1:])
docs = root / "docs"
manual = docs / "PROJECT_WORKFLOW_ADMIN_MANUAL.md"
readme = root / "README.md"


def natural_key(path):
    return tuple((1, int(part)) if part.isdigit() else (0, part.casefold())
                 for part in re.split(r"(\d+)", path.relative_to(docs).as_posix()))


# Include only the root README and Markdown files under docs/. The operator
# manual is handled separately in Part II; project-specific Markdown outside
# those locations (e.g. under Computer-Club/) is intentionally excluded.
sources = [readme, *sorted(
    (path for path in docs.rglob("*.md")
     if path != manual and path != aggregate and path.name != aggregate.name),
    key=natural_key,
)]
missing = [str(path) for path in [manual, *sources] if not path.is_file()]
if missing:
    raise SystemExit("Missing documentation source(s): " + ", ".join(missing))

bodies = [(path, path.read_text(encoding="utf-8")) for path in sources]
manual_text = manual.read_text(encoding="utf-8").rstrip()
intro = (
    "\n\n<div class=\"pagebreak\"></div>\n\n"
    "# Part III — Existing Project Documentation\n\n"
    "The following sources are reproduced in filename order. Audit documents "
    "are historical records; check their dates and scope.\n\n"
)
contents = "\n\n".join(
    f"- [Source document {index}: `{path.relative_to(root).as_posix()}`](#source-document-{index}-destination)"
    for index, (path, _body) in enumerate(bodies, 1)
)
source_anchor_placeholders = "\n\n".join(
    f'<a id="source-document-{index}-destination"></a>'
    for index in range(1, len(sources) + 1)
)
source_toc = contents + "\n\n" + source_anchor_placeholders


def topic_title(path, body):
    if path == readme:
        return "Project README"
    for line in body.splitlines():
        match = re.match(r"^#\s+(.+?)\s*#*\s*$", line.strip())
        if match:
            title = re.sub(r"<[^>]*>", "", match.group(1))
            title = re.sub(r"[`*_~]", "", title).strip()
            return title or path.stem
    return path.stem.replace("-", " ").replace("_", " ").title()


topics = [
    {"title": "Part I — Project Overview and Workflow", "anchor": "part-i-project-overview-and-workflow", "kind": "manual"},
    {"title": "Part II — Admin User Manual", "anchor": "part-ii-admin-user-manual", "kind": "manual"},
    *[
        {"title": topic_title(path, body), "anchor": f"source-document-{index}-destination", "kind": "source"}
        for index, (path, body) in enumerate(bodies, 1)
    ],
]


def contents_table(page_numbers):
    rows = "\n".join(
        f'<tr><td><a href="#{escape(topic["anchor"], quote=True)}">{escape(topic["title"])}</a></td>'
        f'<td class="page-number">{page}</td></tr>'
        for topic, page in zip(topics, page_numbers)
    )
    return (
        '<table class="contents-table"><colgroup><col style="width:88%"><col style="width:12%"></colgroup>'
        '<thead><tr><th>Topic</th><th>Page</th></tr></thead><tbody>'
        + rows + '</tbody></table>'
    )


toc_markup = (
    "# Table of Contents {.unnumbered}\n\n"
    "<!-- CONTENTS_TABLE_START -->" + contents_table(["000"] * len(topics))
    + "<!-- CONTENTS_TABLE_END -->"
)
(build / "topics.json").write_text(json.dumps(topics), encoding="utf-8")
cover_markup = """<div class=\"cover-page\">
<div class=\"cover-brand\">
  <img class=\"cover-logo\" src=\"__NDUBCC_LOGO_URI__\" alt=\"Notre Dame University Bangladesh Computer Club logo\">
  <div class=\"cover-brand-name\">Notre Dame University Bangladesh<br><strong>Computer Club</strong></div>
</div>
<div class=\"cover-title-block\">
  <p class=\"cover-eyebrow\">Project documentation · October 2026 edition</p>
  <h1>NDUBCC Webapplication<br><span>Project Documentation</span></h1>
  <div class=\"cover-rule\"></div>
  <p class=\"cover-subtitle\">Project overview, workflows, admin user manual<br>and the complete documentation library</p>
</div>
<div class=\"cover-footer\">
  <span>Notre Dame University Bangladesh Computer Club</span>
  <span>OFFICIAL PROJECT GUIDE</span>
</div>
</div>
"""

# Used later to convert browser-link anchor destinations into document-wide page links.
manual_anchor_names = ["part-i-project-overview-and-workflow", "part-ii-admin-user-manual"]
source_anchor_names = [f"source-document-{index}" for index in range(1, len(sources) + 1)]
(build / "anchors.json").write_text(json.dumps({
    "manual": manual_anchor_names,
    "sources": source_anchor_names,
}), encoding="utf-8")

aggregate_parts = [
    cover_markup.replace("__NDUBCC_LOGO_URI__", "../Computer-Club/assets/img/NDUBCC-WLogo.png"),
    "\n\n<div class=\"pagebreak\"></div>\n\n",
    manual_text,
    intro,
    source_toc,
]
for index, (path, body) in enumerate(bodies, 1):
    relative = path.relative_to(root).as_posix()
    aggregate_parts.append(
        f"\n\n<div class=\"pagebreak\"></div>\n\n"
        f"<a id=\"source-document-{index}\"></a>\n\n"
        f"# Source document {index}: `{relative}`\n\n{body.rstrip()}"
    )
aggregate.write_text("\n".join(aggregate_parts).rstrip() + "\n", encoding="utf-8")

cover = build / "cover.md"
cover.write_text(
    toc_markup + "\n\n" + source_anchor_placeholders
    + "\n\n<div class=\"pagebreak\"></div>\n\n"
    + manual_text + intro + contents + "\n",
    encoding="utf-8",
)
cover_page = build / "cover-page.md"
logo_uri = (root / "Computer-Club/assets/img/NDUBCC-WLogo.png").resolve().as_uri()
cover_page.write_text(cover_markup.replace("__NDUBCC_LOGO_URI__", logo_uri), encoding="utf-8")
cover_css = build / "cover-page.css"
cover_css.write_text(
    "@page { size: A4; margin: 18mm 17mm 20mm; }\n"
    "@page :first { size: A4; margin: 0; }\n"
    + (docs / "documentation.css").read_text(encoding="utf-8"),
    encoding="utf-8",
)
(build / "sources.json").write_text(
    json.dumps([path.relative_to(root).as_posix() for path in sources]), encoding="utf-8")
print(f"Assembled {len(sources) + 1} Markdown sources; rendering {len(sources) + 1} PDF parts.")
for index, (path, body) in enumerate(bodies, 1):
    relative = path.relative_to(root).as_posix()
    (build / f"source-{index:03}.md").write_text(
        f"<a id=\"source-document-{index}\"></a>\n\n"
        f"# Source document {index}: {relative}\n\n{body.rstrip()}\n",
        encoding="utf-8",
    )
PY
# Chromium resolves each HTML part's relative <img src> against the scratch
# build directory, so the shared screenshots folder must exist there for the
# docs images to print at all.
#
# The screenshots are re-encoded to JPEG at their native pixel size before
# rendering. Chromium embeds PNGs losslessly (Flate), which is why the
# assembled PDF used to reach ~55 MB for 33 MB of screenshots; the JPEGs pass
# through untouched, so the deliverable keeps every screenshot pixel and lands
# near the size budget without a lossy post-pass. Quality is NDUBCC_IMG_QUALITY
# (default 88 with chroma subsampling off, ~43 dB PSNR against the source PNGs)
# — raise it for more headroom in the screenshots, lower it to shrink the file.
if [[ -d "$docs_dir/screenshots" ]]; then
  python3 - "$repo_root" "$build_dir" "${NDUBCC_IMG_QUALITY:-88}" <<'PY'
from pathlib import Path
import shutil
import sys

root, build, quality = Path(sys.argv[1]), Path(sys.argv[2]), int(sys.argv[3])
source = root / "docs" / "screenshots"
target = build / "screenshots"
target.mkdir(exist_ok=True)

try:
    from PIL import Image
except ImportError:
    for path in source.iterdir():
        if path.is_file():
            shutil.copy2(path, target / path.name)
    print("Pillow not installed — screenshots copied as-is; the final Ghostscript "
          "pass would have to shrink them lossily.")
    raise SystemExit(0)

renamed = {}
for path in sorted(source.iterdir()):
    if not path.is_file():
        continue
    if path.suffix.lower() in {".png", ".jpg", ".jpeg"}:
        try:
            with Image.open(path) as image:
                rgba = image.convert("RGBA")
            # Screenshots can carry transparency; JPEG has no alpha channel, so
            # flatten onto white instead of letting it turn black.
            flat = Image.new("RGB", rgba.size, (255, 255, 255))
            flat.paste(rgba, mask=rgba.split()[-1])
            out = target / f"{path.stem}.jpg"
            flat.save(out, "JPEG", quality=quality, optimize=True, subsampling=0)
            renamed[path.name] = out.name
            continue
        except Exception as exc:  # noqa: BLE001 - fall back to a plain copy
            print(f"warning: could not re-encode {path.name}: {exc}", file=sys.stderr)
    shutil.copy2(path, target / path.name)

if renamed:
    import re
    from urllib.parse import quote

    # Markdown may reference a screenshot literally or URL-encoded (e.g.
    # "id card page.png" as "id%20card%20page.png"), so map both forms.
    substitutions = {}
    for old_name, new_name in renamed.items():
        substitutions[old_name] = new_name
        substitutions[quote(old_name)] = quote(new_name)
    pattern = re.compile(
        "(?<=screenshots/)(?:" + "|".join(
            re.escape(name) for name in sorted(substitutions, key=len, reverse=True)
        ) + ")"
    )
    for markdown in build.glob("*.md"):
        text = markdown.read_text(encoding="utf-8")
        updated = pattern.sub(lambda match: substitutions[match.group(0)], text)
        if updated != text:
            markdown.write_text(updated, encoding="utf-8")
print(f"Re-encoded {len(renamed)} screenshots as JPEG q{quality} at native resolution.")
PY
fi

pandoc "$build_dir/cover-page.md" \
  --from markdown+raw_html --to=html5 --standalone \
  --resource-path="$repo_root:$docs_dir" \
  --css="$build_dir/cover-page.css" \
  --output="$build_dir/cover-page.html"
if ! chromium --headless --no-sandbox --disable-gpu --disable-dev-shm-usage \
    --no-pdf-header-footer --print-to-pdf="$build_dir/cover-page.pdf" \
    --print-to-pdf-backgrounds \
    "file://$build_dir/cover-page.html" >"$build_dir/cover-page.log" 2>&1; then
  cat "$build_dir/cover-page.log" >&2
  exit 1
fi
if [[ ! -s "$build_dir/cover-page.pdf" ]]; then
  cat "$build_dir/cover-page.log" >&2
  echo "Renderer produced no cover page PDF" >&2
  exit 1
fi
if [[ "$(pdfinfo "$build_dir/cover-page.pdf" | awk -F: '/^Pages:/ {gsub(/ /, "", $2); print $2}')" != "1" ]]; then
  pdfinfo "$build_dir/cover-page.pdf" >&2
  echo "Designed cover must fit on one PDF page" >&2
  exit 1
fi
pdftotext "$build_dir/cover-page.pdf" "$build_dir/cover-page.txt"
if ! grep -q "Project Documentation" "$build_dir/cover-page.txt"; then
  echo "Cover page title missing from rendered PDF" >&2
  exit 1
fi

source_count=$(python3 -c 'import json,pathlib; print(len(json.loads(pathlib.Path("'"$build_dir"'/sources.json").read_text())))')
for ((part = 0; part <= source_count; part++)); do
  markdown_file="$build_dir/cover.md"
  if (( part > 0 )); then
    markdown_file=$(printf '%s/source-%03d.md' "$build_dir" "$part")
  fi
  html_file="$build_dir/part-${part}.html"
  part_pdf="$build_dir/part-${part}.pdf"
  log_file="$build_dir/part-${part}.log"
  resource_path="$repo_root:$docs_dir"
  if (( part > 0 )); then
    source_relative=$(python3 - "$build_dir/sources.json" "$part" <<'PY'
import json, sys
from pathlib import Path
print(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))[int(sys.argv[2]) - 1])
PY
)
    source_parent="$repo_root/$(dirname "$source_relative")"
    resource_path="$source_parent:$resource_path"
  fi

  options=(
    "$markdown_file"
    --from markdown+raw_html --to=html5 --standalone
    --resource-path="$resource_path"
    --css="$docs_dir/documentation.css"
    --output="$html_file"
  )
  if (( part == 0 )); then
    options+=(--number-sections)
  fi
  pandoc "${options[@]}"

  if ! chromium --headless --no-sandbox --disable-gpu --disable-dev-shm-usage \
      --no-pdf-header-footer --print-to-pdf="$part_pdf" "file://$html_file" \
      >"$log_file" 2>&1; then
    cat "$log_file" >&2
    exit 1
  fi
  if [[ ! -s "$part_pdf" ]]; then
    cat "$log_file" >&2
    echo "Renderer produced no PDF for $markdown_file" >&2
    exit 1
  fi
  pdftotext -layout "$part_pdf" "$build_dir/part-${part}.txt"
done

# Populate the first-page contents table from the page counts of the actual
# rendered sections, then rerender that first documentation part with final values.
/usr/bin/python3 - "$build_dir" <<'PY'
from pathlib import Path
import json
import re
import sys
from pypdf import PdfReader

build = Path(sys.argv[1])
topics = json.loads((build / "topics.json").read_text(encoding="utf-8"))
sources = json.loads((build / "sources.json").read_text(encoding="utf-8"))
part_zero = PdfReader(str(build / "part-0.pdf"))
part_zero_pages = len(part_zero.pages)
cover_pages = len(PdfReader(str(build / "cover-page.pdf")).pages)

def display_pages():
    manual_pages = []
    for title in (topics[0]["title"], topics[1]["title"]):
        needle = " ".join(re.findall(r"[^\W_]+", title.casefold(), flags=re.UNICODE))
        matches = []
        for page_index, page in enumerate(part_zero.pages):
            text = " ".join(re.findall(r"[^\W_]+", (page.extract_text() or "").casefold(), flags=re.UNICODE))
            if needle in text:
                matches.append(page_index)
        if len(matches) < 2:
            raise SystemExit(f"Could not locate both the contents entry and manual heading for {title!r}: {matches}")
        manual_pages.append(cover_pages + matches[-1] + 1)

    source_pages = []
    preceding = 0
    for number in range(1, len(sources) + 1):
        source_pages.append(cover_pages + part_zero_pages + preceding + 1)
        preceding += len(PdfReader(str(build / f"part-{number}.pdf")).pages)
    return manual_pages + source_pages

pages = display_pages()
rows = "\n".join(
    f'<tr><td><a href="#{topic["anchor"]}">{topic["title"]}</a></td>'
    f'<td class="page-number">{page}</td></tr>'
    for topic, page in zip(topics, pages)
)
table = (
    '<table class="contents-table"><colgroup><col style="width:88%"><col style="width:12%"></colgroup>'
    '<thead><tr><th>Topic</th><th>Page</th></tr></thead><tbody>'
    + rows + '</tbody></table>'
)
cover_md = build / "cover.md"
text = cover_md.read_text(encoding="utf-8")
text, replacements = re.subn(
    r"<!-- CONTENTS_TABLE_START -->.*?<!-- CONTENTS_TABLE_END -->",
    lambda _match: table,
    text,
    count=1,
    flags=re.DOTALL,
)
if replacements != 1:
    raise SystemExit("Could not find the contents table placeholder")
cover_md.write_text(text, encoding="utf-8")
(build / "contents-pages.json").write_text(json.dumps(pages), encoding="utf-8")
print(f"Calculated page numbers for {len(topics)} contents topics.")
PY

pandoc "$build_dir/cover.md" \
  --from markdown+raw_html --to=html5 --standalone \
  --resource-path="$repo_root:$docs_dir" \
  --css="$docs_dir/documentation.css" \
  --number-sections \
  --output="$build_dir/part-0.html"
if ! chromium --headless --no-sandbox --disable-gpu --disable-dev-shm-usage \
    --no-pdf-header-footer --print-to-pdf="$build_dir/part-0.pdf" "file://$build_dir/part-0.html" \
    >"$build_dir/part-0.log" 2>&1; then
  cat "$build_dir/part-0.log" >&2
  exit 1
fi
pdftotext -layout "$build_dir/part-0.pdf" "$build_dir/part-0.txt"

part_pdfs=("$build_dir/cover-page.pdf" "$build_dir/part-0.pdf")
for ((part = 1; part <= source_count; part++)); do
  part_pdfs+=("$build_dir/$(printf 'part-%d.pdf' "$part")")
done
combined_pdf="$build_dir/combined.pdf"
pdfunite "${part_pdfs[@]}" "$combined_pdf"
pdftotext -layout "$combined_pdf" "$build_dir/combined.txt"

/usr/bin/python3 - "$repo_root" "$build_dir/sources.json" "$combined_pdf" "$build_dir" <<'PY'
from pathlib import Path
import json
import re
import subprocess
import sys
import unicodedata
from html import unescape
from pypdf import PdfReader, PdfWriter
from pypdf.generic import ArrayObject, NameObject

root, source_manifest, pdf, build_dir = map(Path, sys.argv[1:])
sources = [root / relative for relative in json.loads(source_manifest.read_text(encoding="utf-8"))]
anchors = json.loads((build_dir / "anchors.json").read_text(encoding="utf-8"))


def tokens(value):
    value = unescape(value)
    value = unicodedata.normalize("NFKC", value).casefold()
    return re.findall(r"[^\W_]+", value, flags=re.UNICODE)


def normalize(value):
    value = re.sub(r"!\[([^\]]*)\]\([^)]*\)", r"\1", value)
    value = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", value)
    value = re.sub(r"<[^>]*>", " ", value)
    value = re.sub(r"[`*_~]", "", value)
    return " ".join(tokens(value))


def page_count(path):
    info = subprocess.check_output(["pdfinfo", str(path)], text=True)
    return int(next(line.split(":", 1)[1].strip() for line in info.splitlines()
                    if line.startswith("Pages:")))


failures = []
toc_words = normalize((build_dir / "part-0.txt").read_text(encoding="utf-8", errors="replace"))
topics = json.loads((build_dir / "topics.json").read_text(encoding="utf-8"))
contents_pages = json.loads((build_dir / "contents-pages.json").read_text(encoding="utf-8"))
for topic in topics:
    topic_words = " ".join(tokens(topic["title"]))
    if topic_words not in toc_words:
        failures.append(f"topic missing from PDF table of contents: {topic['title']}")

part_zero_words = normalize((build_dir / "part-0.txt").read_text(encoding="utf-8", errors="replace"))
for number, path in enumerate(sources, 1):
    source_entry = normalize(f"Source document {number}: {path.relative_to(root).as_posix()}")
    if source_entry not in part_zero_words:
        failures.append(f"Part III source list entry missing from rendered PDF: Source document {number}: {path.relative_to(root).as_posix()}")
if "000" in (build_dir / "part-0.txt").read_text(encoding="utf-8", errors="replace"):
    failures.append("unresolved page-number placeholder in PDF table of contents")

source_page_indexes = []
for number in range(1, len(sources) + 1):
    part_text = normalize((build_dir / f"part-{number}.txt").read_text(encoding="utf-8", errors="replace"))
    if " ".join(tokens(f"Source document {number}")) not in part_text:
        failures.append(f"source heading missing from rendered PDF part {number}")
    source_page_indexes.append(
        page_count(build_dir / "cover-page.pdf")
        + page_count(build_dir / "part-0.pdf")
        + sum(page_count(build_dir / f"part-{index}.pdf")
              for index in range(1, number))
    )

for number, path in enumerate(sources, 1):
    relative = path.relative_to(root).as_posix()
    part_text = (build_dir / f"part-{number}.txt").read_text(encoding="utf-8", errors="replace")
    pdf_words = normalize(part_text)
    candidates = []
    for line in path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if len(stripped) < 60 or stripped.startswith(("#", "|", "-", "*", ">", "`", "!", "<")):
            continue
        words = tokens(normalize(stripped))
        if len(words) >= 12:
            candidates.append(words)
    if not candidates:
        failures.append(f"could not select body validation text: {relative}")
        continue
    missing_markers = []
    for sample_index in sorted(set((0, len(candidates) // 2, len(candidates) - 1))):
        candidate = candidates[sample_index]
        found = any(" ".join(candidate[offset:offset + 6]) in pdf_words
                    for offset in range(max(1, len(candidate) - 5)))
        if len(candidate) < 6:
            found = " ".join(candidate) in pdf_words
        if not found:
            missing_markers.append(" ".join(candidate[:8]))
    if len(missing_markers) > 1:
        failures.append(f"PDF body markers missing from {relative}: {missing_markers}")

if failures:
    raise SystemExit("PDF completeness validation failed:\n - " + "\n - ".join(failures))

reader = PdfReader(str(pdf))
writer = PdfWriter(clone_from=reader)
cover_reader = PdfReader(str(build_dir / "part-0.pdf"))
named_destinations = {}
for name, destination in cover_reader.named_destinations.items():
    try:
        named_destinations[name] = (
            page_count(build_dir / "cover-page.pdf")
            + cover_reader.get_destination_page_number(destination), destination)
    except (KeyError, ValueError):
        continue

# Source markers are placeholders on the contents page during rendering. Override
# their local page with the corresponding first page in the merged document.
for number, target_page in enumerate(source_page_indexes, 1):
    named_destinations[f"/source-document-{number}-destination"] = (target_page, None)

fixed_links = 0
for page in writer.pages:
    for annotation_ref in (page.get("/Annots") or []):
        annotation = annotation_ref.get_object()
        destination = annotation.get("/Dest")
        if annotation.get("/Subtype") != "/Link" or not isinstance(destination, str):
            continue
        target = named_destinations.get(destination)
        if target is None:
            source_match = re.fullmatch(r"/source-document-(\d+)(?:-.*)?", destination)
            if source_match:
                source_index = int(source_match.group(1)) - 1
                if 0 <= source_index < len(source_page_indexes):
                    target = (source_page_indexes[source_index], None)
        if target is None:
            continue
        target_index, local_destination = target
        page_destination = ArrayObject([
            writer.pages[target_index].indirect_reference,
            NameObject(str(local_destination.get("/Type", "/Fit")))
            if local_destination is not None else NameObject("/Fit"),
        ])
        if local_destination is not None:
            for key in ("/Left", "/Bottom", "/Right", "/Top", "/Zoom"):
                if key in local_destination:
                    page_destination.append(local_destination[key])
        annotation[NameObject("/Dest")] = page_destination
        fixed_links += 1

linked_pdf = build_dir / "linked.pdf"
with linked_pdf.open("wb") as stream:
    writer.write(stream)
linked = PdfReader(str(linked_pdf))
expected_pages = set(source_page_indexes)
actual_pages = set()
for page in linked.pages:
    for annotation_ref in (page.get("/Annots") or []):
        annotation = annotation_ref.get_object()
        destination = annotation.get("/Dest")
        if annotation.get("/Subtype") != "/Link" or not isinstance(destination, ArrayObject) or not destination:
            continue
        target_page = linked.get_page_number(destination[0])
        if target_page in expected_pages:
            actual_pages.add(target_page)
if expected_pages != actual_pages:
    raise SystemExit(f"Not all source document TOC links resolve to their start pages: missing {sorted(expected_pages - actual_pages)}")
if fixed_links < len(sources):
    raise SystemExit(f"Expected at least {len(sources)} repaired clickable links, found {fixed_links}")

# Add one continuous, centered page number after every independently rendered
# part has been merged. This avoids Chromium restarting its CSS page counter.
import io
from reportlab.lib.colors import HexColor, white
from reportlab.pdfgen import canvas

for page_index, page in enumerate(writer.pages):
    width = float(page.mediabox.width)
    height = float(page.mediabox.height)
    overlay_stream = io.BytesIO()
    overlay = canvas.Canvas(overlay_stream, pagesize=(width, height))
    overlay.setFillColor(white if page_index == 0 else HexColor("#475569"))
    overlay.setFont("Helvetica", 9)
    overlay.drawCentredString(width / 2, 28.35, str(page_index + 1))
    overlay.save()
    overlay_stream.seek(0)
    page.merge_page(PdfReader(overlay_stream).pages[0])

linked_pdf = build_dir / "linked.pdf"
with linked_pdf.open("wb") as stream:
    writer.write(stream)
linked = PdfReader(str(linked_pdf))

# Contents must be exactly the second PDF page, with the manual starting on page 3.
if len(PdfReader(str(build_dir / "cover-page.pdf")).pages) != 1:
    raise SystemExit("Cover page is not exactly one page")
part_zero_reader = PdfReader(str(build_dir / "part-0.pdf"))
if not part_zero_reader.pages or "Table of Contents" not in (part_zero_reader.pages[0].extract_text() or ""):
    raise SystemExit("The second PDF page is not the table of contents")
if len(part_zero_reader.pages) < 2 or "Part I" not in " ".join(
        page.extract_text() or "" for page in part_zero_reader.pages[1:]):
    raise SystemExit("Manual content is missing after the table of contents")
page_total = len(linked.pages)
if page_total != len(reader.pages) or len(contents_pages) != len(topics):
    raise SystemExit("Final page count or contents page-number data is inconsistent")

for page_index, page in enumerate(linked.pages):
    found = []
    def collect_text(text, cm, tm, font_dict, font_size):
        if text.strip() == str(page_index + 1) and abs(tm[4] - float(page.mediabox.width) / 2) < 1 and abs(tm[5] - 28.35) < 1:
            found.append(text.strip())
    page.extract_text(visitor_text=collect_text)
    # Validate the actual text draw command so both white-on-cover and dark
    # numbers are covered, even if the PDF text extractor skips an overlay.
    overlay_text = page.get_contents().get_data().decode("latin-1", errors="ignore")
    if re.search(rf"\({page_index + 1}\)\s*Tj", overlay_text):
        found.append(str(page_index + 1))
    if not found:
        raise SystemExit(f"Centered page number {page_index + 1} missing from PDF page {page_index + 1}")

# Check that each displayed contents page agrees with the page holding its link target.
for topic, expected_page in zip(topics, contents_pages):
    if topic["kind"] == "source":
        source_index = int(re.search(r"source-document-(\d+)", topic["anchor"]).group(1)) - 1
        actual_page = source_page_indexes[source_index] + 1
    else:
        title_tokens = tokens(topic["title"])
        local_matches = [index for index, page in enumerate(part_zero_reader.pages)
                         if " ".join(title_tokens) in normalize(page.extract_text() or "")]
        if not local_matches:
            raise SystemExit(f"Could not verify contents destination for {topic['title']!r}")
        actual_page = 2 + local_matches[-1]
    if actual_page != expected_page:
        raise SystemExit(f"Contents page mismatch for {topic['title']!r}: {expected_page} != {actual_page}")

page_total = page_count(linked_pdf)
if page_total < 2:
    raise SystemExit(f"Unexpectedly short documentation PDF: {page_total} page(s)")
print(f"Verified {len(topics)} contents entries, all {len(sources)} source links, continuous centered numbering on {page_total} pages, and the manual chapter links.")

with linked_pdf.open("rb") as stream:
    sys.stdout.flush()
PY

mv "$build_dir/linked.pdf" "$pdf_file"

# Final weight passes.
#
# Chromium embeds each screenshot losslessly and pdfunite leaves every part's
# objects uncompressed and duplicated, so the assembled file carries roughly
# double its real content (~28 MB for ~11 MB of screenshots on this document).
# Screenshots are pre-encoded to JPEG above, so the pipeline is:
#   1. a lossless structural pass (mutool clean / qpdf) that drops duplicate
#      objects and compresses the container. Images are copied byte-for-byte —
#      an extracted screenshot is identical to the pre-encoded JPEG.
#   2. Ghostscript only if the file is still over NDUBCC_PDF_TARGET_MB. It may
#      downsample but is never allowed to upsample.
#
# Measured behaviour behind these defaults (re-check before changing them):
#   * /printer, /prepress and the preset-less defaults make Ghostscript
#     upsample screenshots to the target resolution (UpsampleColorImages
#     defaults to true) and split each into thousands of 1-7 px JPEG strips:
#     a 55 MB artifact became 69 MB across 52,763 objects, with one 4.3 MB
#     certificate design turned into 2,585 strips.
#   * /ebook avoids the split but re-encodes every image at its low internal
#     JPEG quality (a 1.2 MB screenshot became a 124 KB JPEG), which is what
#     makes the compressed build look soft — use it only as a last resort.
#   * ColorImageDict/QFactor cannot be tuned per build (setdistillerparams and
#     setpagedevice are ignored for the image dict).
pdf_page_total() {
  pdfinfo "$1" | awk -F: '/^Pages:/ {gsub(/ /, "", $2); print $2}'
}

pdf_image_total() {
  pdfimages -list "$1" 2>/dev/null | tail -n +3 | wc -l
}

# Accept a rewritten PDF only when it keeps every page, never splits images
# into extra objects, and actually shrinks the file.
pdf_is_acceptable() {  # $1 = candidate, $2 = reference
  [[ -s "$1" ]] \
    && [[ "$(pdf_page_total "$1")" == "$(pdf_page_total "$2")" ]] \
    && (( $(pdf_image_total "$1") <= $(pdf_image_total "$2") )) \
    && (( $(wc -c < "$1") < $(wc -c < "$2") ))
}

budget_mb="${NDUBCC_PDF_TARGET_MB:-15}"
assembled_pdf="$build_dir/PROJECT_DOCUMENTATION-assembled.pdf"
assembled_mb=$(du -m "$pdf_file" | cut -f1)
cp "$pdf_file" "$assembled_pdf"

struct_out="$build_dir/PROJECT_DOCUMENTATION-struct.pdf"
struct_ok=0
if command -v mutool >/dev/null 2>&1; then
  mutool clean -gggg -z "$assembled_pdf" "$struct_out" >/dev/null 2>&1 || true
  struct_ok=1
elif command -v qpdf >/dev/null 2>&1; then
  qpdf --object-streams=generate --compress-streams=y --recompress-flate --stream-data=compress "$assembled_pdf" "$struct_out" >/dev/null 2>&1 || true
  struct_ok=1
fi
if [[ "$struct_ok" == "1" ]] && pdf_is_acceptable "$struct_out" "$assembled_pdf"; then
  mv "$struct_out" "$pdf_file"
  echo "Structural pass: ${assembled_mb} MB -> $(du -m "$pdf_file" | cut -f1) MB (lossless: images and pages untouched)."
else
  echo "warning: mutool/qpdf structural pass unavailable or failed — keeping the assembled PDF at ${assembled_mb} MB" >&2
fi

if (( $(wc -c < "$pdf_file") / 1048576 <= budget_mb )); then
  echo "Size check: $(du -m "$pdf_file" | cut -f1) MB at native screenshot resolution — within the ${budget_mb} MB budget, no lossy pass applied."
elif [[ "${NDUBCC_PDF_HEAVY:-0}" == "1" ]]; then
  echo "NDUBCC_PDF_HEAVY=1 — no lossy pass applied ($(du -m "$pdf_file" | cut -f1) MB, ${budget_mb} MB budget ignored)" >&2
elif ! command -v gs >/dev/null 2>&1; then
  echo "warning: documentation PDF is $(du -m "$pdf_file" | cut -f1) MB, above the ${budget_mb} MB budget, and gs is not installed — install ghostscript or raise NDUBCC_PDF_TARGET_MB" >&2
else
  # Screenshot resolution floor for the fallback pass. Upsampling is disabled,
  # so an image already below this is never stretched up to it:
  #   NDUBCC_PDF_DPI=500 bash build-project-documentation.sh
  ndubcc_dpi="${NDUBCC_PDF_DPI:-500}"
  gs_best=""
  # Each attempt writes its own candidate, so a failed retry can never be
  # promoted over an output that already passed verification.
  try_gs_dpi() {  # $1 = dpi, $2 = candidate path
    gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.7 -dPDFSETTINGS=/ebook -dUpsampleColorImages=false -dUpsampleGrayImages=false -dColorImageResolution="$1" -dGrayImageResolution="$1" -dNOPAUSE -dBATCH -dQUIET -sOutputFile="$2" "$pdf_file" >/dev/null 2>&1 || return 1
    pdf_is_acceptable "$2" "$pdf_file"
  }
  if try_gs_dpi "$ndubcc_dpi" "$build_dir/PROJECT_DOCUMENTATION-dpi$ndubcc_dpi.pdf"; then
    gs_best="$build_dir/PROJECT_DOCUMENTATION-dpi$ndubcc_dpi.pdf"
    if (( $(du -m "$gs_best" | cut -f1) > budget_mb )); then
      echo "Downsampled PDF is $(du -m "$gs_best" | cut -f1) MB, still above the ${budget_mb} MB budget — retrying at 150 dpi." >&2
      if try_gs_dpi 150 "$build_dir/PROJECT_DOCUMENTATION-dpi150.pdf"; then
        gs_best="$build_dir/PROJECT_DOCUMENTATION-dpi150.pdf"
        ndubcc_dpi=150
      fi
    fi
    mv "$gs_best" "$pdf_file"
    echo "Budget pass: $(du -m "$assembled_pdf" | cut -f1) MB -> $(du -m "$pdf_file" | cut -f1) MB, screenshots downsampled to at most ${ndubcc_dpi} dpi (lossy)."
  else
    echo "Ghostscript output rejected (page count changed, images split, or it did not shrink) — keeping the higher-quality PDF at $(du -m "$pdf_file" | cut -f1) MB" >&2
  fi
fi
printf 'Created %s\n' "$pdf_file"
