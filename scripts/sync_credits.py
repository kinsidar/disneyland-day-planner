#!/usr/bin/env python3
"""Regenerate credits.csv cleanly from data/catalog.json."""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
catalog = json.loads((ROOT / "data" / "catalog.json").read_text(encoding="utf-8"))

with (ROOT / "credits.csv").open("w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["id", "name", "season", "source_page_url", "credit", "typical(yes/no)"])
    for it in catalog:
        w.writerow([
            it["id"],
            it["name"],
            it["season"],
            it["source"],
            it["credit"],
            "yes" if it.get("typical") else "no",
        ])

print(f"Synced credits.csv with {len(catalog)} entries.")
