# ✨ Disneyland & California Adventure Day Planner (Anaheim / LA, CA)

[![Validate & Deploy](https://github.com/kinsidar/disneyland-day-planner/actions/workflows/validate-and-deploy.yml/badge.svg)](https://github.com/kinsidar/disneyland-day-planner/actions/workflows/validate-and-deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

An open-source, phone-first visual pick list, GPS walking-route map, and conflict-aware day scheduler for **Disneyland Park & Disney California Adventure (DCA)** in **Anaheim / Greater Los Angeles, California** *(not Walt Disney World in Florida — though you can easily fork it for WDW, Tokyo, or Paris using `AGENTS.md`!)*. Built with zero runtime dependencies and designed so **anyone (or their AI coding agent) can fork and keep the park database fresh every season**.

👉 **Live Web App (try it on your phone):** **https://kinsidar.github.io/disneyland-day-planner/**

---

## Why This Exists

Planning a 1-day or Park Hopper trip to Disneyland Resort usually means juggling 15 tabs of foodie guides, ride lists, showtimes, and park maps.

**Disneyland Day Planner** puts everything into one fast, offline-ready mobile web app:

1. **Visual Pick List (245 items with real Disneyland Resort photos)** — Browse rides (63), seasonal & classic food/drinks (131), shows (24), and park-day extras (27) with real 400×400 California reference photos, Single Rider / Mobile Order / Walk-Up tags, and full photo credits.
2. **Instant Map & Schedule Generator** — Tap what you want to do, choose **DCA First**, **Disneyland First**, or **Single Park**, set your arrival time, and get:
   - A **GPS-projected interactive resort map** plotting *only your picks* with numbered walking-route stops and one-tap **Google Maps** pins.
   - A **clockwise land-by-land walking schedule** that minimizes backtracking and puts early-closing headliners (like *Rise of the Resistance*) before they close.
   - **Conflict-Aware Option Cards** — When nighttime shows or hotel detours overlap (e.g., *World of Color* in DCA vs. *Shadows of Memory* / Fireworks / Snowfall in Disneyland, or *Trader Sam's* vs. *Mariachi Alegría*), everything stays on your schedule as tappable **Option A / B / C** choices so you decide on the fly.
   - **Smart Day-Of Alerts** — Automatically reminds you about the **12:00 PM World of Color Virtual Queue**, Single Rider shortcuts, Walk-Up Lists, and the Festival booth order-at-once hack based on what you actually picked.
3. **Shareable Zero-Backend Plan Links** — Click **🔗 Copy Shareable Link** to encode your picks and trip settings into the URL (`#picks=...&mode=dca-first`) and text it to your group or open on your phone.
4. **Offline-Ready PWA** — Add to Home Screen on iOS/Android; browsed photos and your checked-off progress save locally even when cell service drops inside queues.
5. **AI-Agent Maintainable Database** — Ships with [`AGENTS.md`](./AGENTS.md), [`CLAUDE.md`](./CLAUDE.md), image cropping tools, and a strict CI validator so your own AI agent can refresh seasonal foodie guides, refurbishments, and showtimes in minutes.

---

## Quick Start

### Use It Right Now (No Install)
1. Open **[kinsidar.github.io/disneyland-day-planner](https://kinsidar.github.io/disneyland-day-planner/)** on your phone or laptop.
2. Tap items you want to do (or tap **🎲 Sample Trip** to preview right away).
3. Tap **🗺️ Build Plan** → pick your starting park & arrival time → check items off as you go!
4. On iPhone/Android: tap **Share → Add to Home Screen** (or **Install app**) for an app-like experience in the parks.

### Run Locally
No Node build step required — any static HTTP server works:

```bash
git clone https://github.com/kinsidar/disneyland-day-planner.git
cd disneyland-day-planner
python3 -m http.server 8000
# Open http://localhost:8000
```

### Build a Single-File Offline HTML (AirDrop to Phone)
```bash
pip install pillow
python3 scripts/build_offline.py
# Generates dist/disneyland-day-planner-offline.html with all photos embedded inline
```

---

## 🤖 Keep It Updated With Your Own AI Agent

Disneyland menus, festivals, ride refurbishments, and showtimes change every few months. This repo includes **[`AGENTS.md`](./AGENTS.md)** (and [`CLAUDE.md`](./CLAUDE.md)) with the exact schema, photo rules, and validation scripts so any AI coding agent (Antigravity, Claude Code, Codex, Cursor, Gemini CLI) can update your fork cleanly.

### Example Prompts You Can Give Your Agent
- **Refresh for a new season (Lunar New Year, Food & Wine, Halloween Time, Holidays):**
  > *"Read `AGENTS.md` and update `data/catalog.json` + `data/config.json` for Disneyland Resort's current seasonal festival. Retire out-of-season items with `"active": false`, fetch verified 400×400 Disneyland CA photos for new dishes/shows, visually inspect them, sync `credits.csv`, and run `scripts/validate_catalog.py`."*
- **Tailor for your exact trip date:**
  > *"Read `AGENTS.md`. I'm visiting Disneyland on [DATE]. Check ride refurbishments, park hours, and nighttime showtimes for that date, update `data/config.json` and affected ride tips, and validate."*
- **Fork for another park (Walt Disney World, Tokyo Disney, Universal):**
  > *"Read `AGENTS.md` section 5 and adapt this planner for [RESORT NAME]."*

### Included CLI Tools
```bash
# 1. Crop & optimize any new photo to 400x400 RGB JPEG (~20-40 KB)
python3 scripts/crop_photo.py raw_photo.jpg img/f-new-treat.jpg

# 2. Build a visual QA contact sheet to verify new photos before committing
python3 scripts/crop_photo.py --sheet img/f-new-treat.jpg img/r-new-ride.jpg -o /tmp/qa.jpg

# 3. Sync credits.csv from data/catalog.json
python3 scripts/sync_credits.py

# 4. Validate schema, GPS bounds, 400x400 JPEGs, unique image hashes, and credits parity
python3 scripts/validate_catalog.py
```

---

## Project Structure

```text
disneyland-day-planner/
├── index.html                  # Mobile-first Pick List + Planner UI
├── assets/
│   ├── app.js                  # Filterable catalog, dynamic route & conflict scheduler, SVG GPS map
│   └── styles.css              # Dark-mode mobile-first theme
├── data/
│   ├── catalog.json            # 245 items (rides, food, shows, extras) with GPS, flags, tips, credits
│   └── config.json             # Active season metadata, default park hours, sample trip
├── img/                        # 245 verified 400x400 px Disneyland Resort JPEGs
├── scripts/
│   ├── validate_catalog.py     # CI & pre-commit data + image integrity validator
│   ├── crop_photo.py           # Smart 400x400 cropper + QA contact sheet builder
│   ├── sync_credits.py         # Regenerates credits.csv from data/catalog.json
│   └── build_offline.py        # Builds standalone single-file offline HTML
├── credits.csv                 # Full source URLs & attributions for all 245 photos
├── sw.js & manifest.webmanifest# Offline PWA support
├── AGENTS.md & CLAUDE.md       # Playbook for AI agents updating the database
└── .github/workflows/          # Automated validation + GitHub Pages deployment
```

---

## Contributing

Seasonal menu updates, refurbishment flags, showtime corrections, new park forks, and UX improvements are warmly welcome! See **[CONTRIBUTING.md](./CONTRIBUTING.md)** and **[AGENTS.md](./AGENTS.md)**. Every PR automatically runs `scripts/validate_catalog.py` via GitHub Actions.

---

## License & Image Attribution

- **Code & Data Schema:** Licensed under the **[MIT License](./LICENSE)**.
- **Reference Photos (`img/`):** Third-party reference photos remain the property of their respective copyright holders (Disney Parks / Disneyland Resort press & blog photography, Wikimedia Commons CC-licensed contributors, and credited theme-park blogs — see [`credits.csv`](./credits.csv) for full per-photo attribution and source URLs). Photos are included strictly for non-commercial personal trip planning. This project is an independent fan-made tool and is not affiliated with or endorsed by The Walt Disney Company.
