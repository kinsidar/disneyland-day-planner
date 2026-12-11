#!/usr/bin/env python3
"""Build a single self-contained offline HTML file (dist/disneyland-day-planner-offline.html)
with CSS, JS, JSON catalog, and all 400x400 images inlined as base64 data URIs.

Great for AirDropping to your phone or opening with zero Wi-Fi / cell signal in park queues.
"""
import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
DIST.mkdir(exist_ok=True)

catalog = json.loads((ROOT / "data" / "catalog.json").read_text(encoding="utf-8"))
config = json.loads((ROOT / "data" / "config.json").read_text(encoding="utf-8"))
html = (ROOT / "index.html").read_text(encoding="utf-8")
css = (ROOT / "assets" / "styles.css").read_text(encoding="utf-8")
js = (ROOT / "assets" / "app.js").read_text(encoding="utf-8")

inlined_catalog = []
for it in catalog:
    copy = dict(it)
    img_bytes = (ROOT / it["img"]).read_bytes()
    copy["img"] = "data:image/jpeg;base64," + base64.b64encode(img_bytes).decode("ascii")
    inlined_catalog.append(copy)

bootstrap = (
    f"<script>\n"
    f"window.__INLINE_CATALOG__ = {json.dumps(inlined_catalog, ensure_ascii=False)};\n"
    f"window.__INLINE_CONFIG__ = {json.dumps(config, ensure_ascii=False)};\n"
    f"</script>\n"
)

out_html = html.replace('<link rel="stylesheet" href="assets/styles.css">', f"<style>\n{css}\n</style>")
out_html = out_html.replace('<link rel="manifest" href="manifest.webmanifest">\n', "")
out_html = out_html.replace('<script src="assets/app.js"></script>', bootstrap + f"<script>\n{js}\n</script>")

out_path = DIST / "disneyland-day-planner-offline.html"
out_path.write_text(out_html, encoding="utf-8")
print(f"Built {out_path} ({out_path.stat().st_size / 1024 / 1024:.2f} MB, {len(inlined_catalog)} inline photos)")
