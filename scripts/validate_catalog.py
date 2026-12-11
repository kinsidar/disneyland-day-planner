#!/usr/bin/env python3
"""Validate data/catalog.json, data/config.json, credits.csv, and all 400x400 JPEGs in img/.

Run before committing or in GitHub Actions CI:
    python3 scripts/validate_catalog.py
"""
import csv
import hashlib
import json
import sys
from collections import defaultdict
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    print("ERROR: Pillow is required (`pip install pillow`).", file=sys.stderr)
    sys.exit(2)

ROOT = Path(__file__).resolve().parent.parent
CATALOG_PATH = ROOT / "data" / "catalog.json"
CONFIG_PATH = ROOT / "data" / "config.json"
CREDITS_PATH = ROOT / "credits.csv"

VALID_CATS = {"rides", "food", "shows", "flex"}
VALID_PARKS = {"DL", "DCA", "Resort"}
REQUIRED_FIELDS = {"id", "cat", "name", "where", "park", "land", "season", "lat", "lng", "img", "source", "credit", "typical"}

# Bounding box for Disneyland Resort (Anaheim, CA)
LAT_MIN, LAT_MAX = 33.798, 33.822
LNG_MIN, LNG_MAX = -117.935, -117.910


def main() -> int:
    errors = []
    warnings = []

    if not CATALOG_PATH.exists():
        print(f"ERROR: Missing {CATALOG_PATH}", file=sys.stderr)
        return 1
    if not CONFIG_PATH.exists():
        print(f"ERROR: Missing {CONFIG_PATH}", file=sys.stderr)
        return 1

    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    config = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))

    if not isinstance(catalog, list) or not catalog:
        errors.append("data/catalog.json must be a non-empty JSON array.")
        return report(errors, warnings, 0)

    seen_ids = set()
    img_hashes = defaultdict(list)

    for idx, it in enumerate(catalog):
        iid = it.get("id", f"<row {idx}>")
        missing = REQUIRED_FIELDS - set(it.keys())
        if missing:
            errors.append(f"{iid}: missing required fields {sorted(missing)}")
            continue

        if iid in seen_ids:
            errors.append(f"{iid}: duplicate item id")
        seen_ids.add(iid)

        if it["cat"] not in VALID_CATS:
            errors.append(f"{iid}: invalid cat '{it['cat']}'")
        if it["park"] not in VALID_PARKS:
            errors.append(f"{iid}: invalid park '{it['park']}'")
        if not (LAT_MIN <= float(it["lat"]) <= LAT_MAX and LNG_MIN <= float(it["lng"]) <= LNG_MAX):
            errors.append(f"{iid}: GPS ({it['lat']}, {it['lng']}) is outside Disneyland Resort Anaheim bounds")
        if not str(it["source"]).startswith("http"):
            errors.append(f"{iid}: source must be an https/http URL")
        if not str(it["credit"]).strip():
            errors.append(f"{iid}: credit cannot be empty")

        img_path = ROOT / it["img"]
        if not img_path.exists():
            errors.append(f"{iid}: missing image file {it['img']}")
            continue

        raw = img_path.read_bytes()
        img_hashes[hashlib.md5(raw).hexdigest()].append(iid)
        kb = len(raw) / 1024
        if kb > 65:
            warnings.append(f"{iid}: image is {kb:.1f} KB (recommended 20–40 KB)")

        try:
            with Image.open(img_path) as im:
                if im.size != (400, 400):
                    errors.append(f"{iid}: image size is {im.size}, expected (400, 400)")
                if im.mode != "RGB":
                    errors.append(f"{iid}: image mode is {im.mode}, expected RGB")
                if im.format != "JPEG":
                    errors.append(f"{iid}: image format is {im.format}, expected JPEG")
        except Exception as exc:
            errors.append(f"{iid}: unreadable image ({exc})")

    # Check duplicate images across items
    for h, ids in img_hashes.items():
        if len(ids) > 1:
            errors.append(f"Duplicate image hash {h[:10]} shared by: {', '.join(ids)}")

    # Check config samplePicks exist
    for sid in config.get("samplePicks", []):
        if sid not in seen_ids:
            errors.append(f"data/config.json samplePicks references unknown id '{sid}'")

    # Check credits.csv parity
    if not CREDITS_PATH.exists():
        errors.append("Missing credits.csv (run `python3 scripts/sync_credits.py`)")
    else:
        with CREDITS_PATH.open(encoding="utf-8") as f:
            credit_ids = {r["id"] for r in csv.DictReader(f)}
        missing_cr = seen_ids - credit_ids
        extra_cr = credit_ids - seen_ids
        if missing_cr:
            errors.append(f"credits.csv missing {len(missing_cr)} id(s): {sorted(missing_cr)[:5]} (run scripts/sync_credits.py)")
        if extra_cr:
            errors.append(f"credits.csv has {len(extra_cr)} stale id(s): {sorted(extra_cr)[:5]} (run scripts/sync_credits.py)")

    return report(errors, warnings, len(catalog))


def report(errors, warnings, count) -> int:
    for w in warnings:
        print(f"WARN:  {w}")
    for e in errors:
        print(f"ERROR: {e}", file=sys.stderr)
    if errors:
        print(f"\nFAILED: {len(errors)} error(s), {len(warnings)} warning(s) across {count} items.", file=sys.stderr)
        return 1
    print(f"OK: Validated {count} catalog items, 400x400 RGB JPEGs, GPS bounds, unique hashes, and credits.csv ({len(warnings)} warning(s)).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
