from __future__ import annotations

import html
import sys
from pathlib import Path

import fitz
from PIL import Image


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python scripts/extract_book.py <book.pdf>")

    source = Path(sys.argv[1])
    public = Path(__file__).resolve().parents[1] / "public"
    pages_dir = public / "book"
    thumbs_dir = pages_dir / "thumbs"
    pages_dir.mkdir(parents=True, exist_ok=True)
    thumbs_dir.mkdir(parents=True, exist_ok=True)

    document = fitz.open(source)
    extracted: list[str] = []

    for index, page in enumerate(document, start=1):
        pixmap = page.get_pixmap(matrix=fitz.Matrix(2.4, 2.4), alpha=False)
        image = Image.frombytes("RGB", [pixmap.width, pixmap.height], pixmap.samples)
        image.save(pages_dir / f"page-{index:02}.webp", "WEBP", quality=91, method=6)

        thumb = image.copy()
        thumb.thumbnail((220, 320), Image.Resampling.LANCZOS)
        thumb.save(thumbs_dir / f"page-{index:02}.webp", "WEBP", quality=82, method=6)

        text = page.get_text("text").strip()
        extracted.append(text or "لا تتوفر طبقة نصية لهذه الصفحة.")

        if index == 1:
            # The two genuine marks printed on the cover; no substitute or generated logo.
            logo = image.crop((int(image.width * .54), 0, image.width, int(image.height * .15)))
            logo.thumbnail((640, 220), Image.Resampling.LANCZOS)
            logo.save(public / "association-logo.webp", "WEBP", quality=92, method=6)

    sections = []
    for index, text in enumerate(extracted, start=1):
        safe = html.escape(text).replace("\n", "<br>")
        sections.append(f'<section id="page-{index}"><h2>الصفحة {index}</h2><p>{safe}</p></section>')

    text_document = f"""<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>النص القابل للقراءة - متطوعون بلا حدود</title><style>
body{{font-family:Tahoma,Arial,sans-serif;line-height:2;color:#321018;background:#fffaf1;margin:0;padding:20px}}
section{{padding:16px 0;border-bottom:1px solid #eadcc8}}h2{{color:#7b1830;font-size:1rem}}
p{{white-space:normal;font-size:1rem}}@media(prefers-reduced-motion:reduce){{*{{scroll-behavior:auto!important}}}}
</style></head><body><h1>النص القابل للقراءة</h1>{''.join(sections)}</body></html>"""
    (pages_dir / "book-text.html").write_text(text_document, encoding="utf-8")

    print(f"Extracted {len(document)} pages from {source.name}")


if __name__ == "__main__":
    main()
