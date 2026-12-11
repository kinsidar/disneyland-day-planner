# AGENTS.md — AI Agent Guide for Updating Disneyland Day Planner

This repository is designed to be **effortlessly maintained by AI coding agents** (Antigravity, Claude Code, Codex, Cursor, Gemini CLI, etc.) whenever Disneyland Resort changes seasonal menus, opens new rides, retires entertainment, or updates showtimes.

Follow every rule below when updating the database or extending this project.

---

## 1. Repository Map

| Path | Purpose |
|---|---|
| `data/catalog.json` | Single source of truth for all rides, food & drinks, shows, and park-day extras (GPS coordinates, season tags, tips, flags, photo credits). |
| `data/config.json` | Active season label, default park hours, park-hopping time, and `samplePicks`. |
| `img/<id>.jpg` | 400×400 px RGB JPEG reference photos (~20–40 KB each). Every entry in `data/catalog.json` must have a matching unique JPEG here. |
| `credits.csv` | Auto-generated attribution table synced from `data/catalog.json` via `python3 scripts/sync_credits.py`. |
| `index.html`, `assets/app.js`, `assets/styles.css` | Zero-dependency phone-first UI (Pick List + Dynamic GPS Map + Conflict-Aware Schedule Builder + URL Hash Sharing). |
| `scripts/validate_catalog.py` | Strict schema, GPS bounds, 400×400 JPEG, duplicate-hash, and `credits.csv` validator. **Must pass with exit code 0 before committing.** |
| `scripts/crop_photo.py` | Crops raw photos to 400×400 RGB JPEG (~20–40 KB) and builds QA contact sheets (`--sheet`). |
| `scripts/sync_credits.py` | Regenerates `credits.csv` from `data/catalog.json`. |
| `scripts/build_offline.py` | Builds a single self-contained offline HTML file (`dist/disneyland-day-planner-offline.html`) with all photos embedded as base64. |

---

## 2. Hard Rules (Never Violate)

1. **Never rename or delete existing `id`s.**
   - Users' saved `localStorage` picks and `#picks=...` shareable URLs reference exact IDs (`r-*`, `f-*`, `s-*`, `x-*`).
   - When a seasonal dish or retired attraction leaves the parks, set `"active": false` on its entry instead of deleting or renaming it.
2. **Disneyland Resort (Anaheim, CA) photos ONLY.**
   - **Never** use Walt Disney World (Florida), Disneyland Paris, Tokyo Disney Resort, Hong Kong Disneyland, or Shanghai Disneyland look-alikes (especially for Peter Pan's Flight, Star Tours, Buzz Lightyear, Astro Orbitor, Tiana's Bayou Adventure, Haunted Mansion, Mad Tea Party, or Pirates).
   - **Never** use logos, wordmarks, promotional posters with heavy text overlays, or watermarked stock images.
3. **Verify every photo visually.**
   - Generate a contact sheet with `python3 scripts/crop_photo.py --sheet img/<new1>.jpg ... -o /tmp/qa.jpg` and inspect every tile with your vision/file-read tool before committing.
   - If only a generic photo of a food/drink exists (not Disney's actual serving), set `"typical": true` so the UI displays a `Typical` badge. If no trustworthy photo exists, omit the item and tell the user rather than substituting a near miss.
4. **Keep GPS coordinates accurate.**
   - Every item's `lat`/`lng` must sit inside Disneyland Resort Anaheim bounds (`lat: 33.798..33.822`, `lng: -117.935..-117.910`) at its real attraction/restaurant/booth location.
5. **Always validate before committing.**
   ```bash
   python3 scripts/sync_credits.py
   python3 scripts/validate_catalog.py
   ```

---

## 3. Data Schema (`data/catalog.json`)

Each entry is a JSON object:

```json
{
  "id": "f-birria-tacos",
  "cat": "food",
  "name": "QuesaBirria Tacos",
  "where": "Cocina Cucamonga, Disney California Adventure · Classics, year-round",
  "park": "DCA",
  "land": "San Fransokyo Square",
  "season": "year-round",
  "active": true,
  "lat": 33.8062,
  "lng": -117.9202,
  "img": "img/f-birria-tacos.jpg",
  "source": "https://disneyland.disney.go.com/dining/disney-california-adventure/cocina-cucamonga-mexican-grill/",
  "directImageUrl": "https://...",
  "credit": "Disneyland Resort (Official)",
  "typical": false,
  "flags": {
    "singleRider": false,
    "lightningLane": false,
    "individualLL": false,
    "mobileOrder": true,
    "walkUpOrRes": false,
    "closesEarly": false,
    "festivalBooth": false
  },
  "tip": "Mobile Order in Disneyland app"
}
```

### ID Conventions
- Rides / Attractions: `r-<short-slug>`
- Food & Drinks: `f-<short-slug>`
- Shows & Entertainment: `s-<short-slug>`
- Park-Day Extras / Photo Ops / Experiences: `x-<short-slug>`

### Optional `schedule` Field (Shows & Nighttime Moments)
```json
"schedule": {
  "window": "night",
  "typicalTimes": ["9:00 PM", "10:15 PM"],
  "virtualQueue": "12:00 PM in Disneyland app",
  "daysNote": "Often Fri–Sun only in non-peak weeks",
  "conflictGroup": "night-spectacular"
}
```
Setting `"conflictGroup": "night-spectacular"` or `"evening-dca"` causes the dynamic planner (`assets/app.js`) to automatically detect cross-park evening overlaps and render interactive **Option A / Option B / Option C** conflict cards!

---

## 4. Seasonal Update Playbook (Step-by-Step for Agents)

When a user asks you to update this repo for a new season (e.g., **Lunar New Year**, **DCA Food & Wine Festival**, **Season of the Force**, **Pixar Fest**, **Halloween Time**, or **Holidays**):

1. **Retire previous seasonal items safely:**
   - In `data/catalog.json`, set `"active": false` on items whose `season` is no longer running (keep `"season": "year-round"` items `"active": true`).
2. **Gather official new seasonal menus, shows, and refurbishments:**
   - Check the official **Disney Parks Blog** Foodie Guide & Season Guide for Disneyland Resort (`disneyparksblog.com/dlr/`), plus `disneyland.disney.go.com` attraction/entertainment pages and refurbishment calendars.
   - Check if any year-round rides are currently under refurbishment on the user's visit date — if updating for a specific trip, note refurbishments in `tip` or set `"active": false` temporarily.
3. **Add new items & fetch verified photos:**
   - Prefer official Disney Parks Blog Foodie Guide images (each image's alt text names the exact dish), official `disneyland.disney.go.com` assets, or Wikimedia Commons (`commons.wikimedia.org` — use a descriptive `User-Agent` and ≥1s delay between requests).
   - Process every image with:
     ```bash
     python3 scripts/crop_photo.py /tmp/raw.jpg img/<id>.jpg
     ```
     Use `--center x,y` (e.g. `--center 0.5,0.25`) if the subject is off-center.
   - Generate a QA contact sheet and visually inspect every new photo:
     ```bash
     python3 scripts/crop_photo.py --sheet img/f-new1.jpg img/f-new2.jpg -o /tmp/qa.jpg
     ```
4. **Update `data/config.json`:**
   - Update `activeSeason`, `activeSeasonLabel`, `lastUpdated`, `parks.*.defaultOpen/defaultClose`, and `samplePicks`.
   - Also update the seasonal `<option>` label in `index.html` (`#seasonFilter`) if switching from `holidays` to a new season tag (e.g. `food-and-wine`, `halloween`, `lunar-new-year`).
5. **Sync credits & run full validation:**
   ```bash
   python3 scripts/sync_credits.py
   python3 scripts/validate_catalog.py
   ```
6. **Commit & push:**
   - GitHub Actions (`.github/workflows/validate-and-deploy.yml`) automatically re-runs `validate_catalog.py` and deploys the updated site to GitHub Pages.

---

## 5. Adapting This Repo to Another Theme Park

To fork this project for **Walt Disney World**, **Tokyo Disney Resort**, **Universal Studios**, or **Six Flags**:
1. Replace `data/catalog.json` and `data/config.json` with your resort's items and GPS coordinates.
2. Update `LANDS`, `BOUNDS`, `DCA_LAND_ROUTE`, and `DL_LAND_ROUTE` in `assets/app.js` to match your park's geographic bounding box and land walking order.
3. Update `LAT_MIN/LAT_MAX/LNG_MIN/LNG_MAX` in `scripts/validate_catalog.py`.
4. Run `python3 scripts/validate_catalog.py` and deploy to GitHub Pages!

---

## 6. Copy-Paste Prompts for Users

Hand any of these prompts directly to your AI coding agent inside a fork of this repo:

- **Refresh for a new Disney season:**
  > Read `AGENTS.md`. Update `data/catalog.json` and `data/config.json` for Disneyland Resort's current seasonal event (retire out-of-season food/shows with `"active": false`, scrape the official Disney Parks Blog Foodie Guide for new dishes, crop verified 400×400 photos into `img/`, inspect them on a contact sheet, run `scripts/sync_credits.py` and `scripts/validate_catalog.py`, and summarize changes).
- **Check refurbishments & showtimes for my exact visit date:**
  > Read `AGENTS.md`. I'm visiting Disneyland Resort on [DATE]. Check current ride refurbishments, park hours, and nighttime showtimes for that date, update `data/config.json` and any closed rides' `tip` / `active` status, and run `scripts/validate_catalog.py`.
- **Add missing snacks or restaurants:**
  > Read `AGENTS.md`. Add [ITEM NAMES] at Disneyland Resort with accurate Anaheim GPS coordinates, tips, verified 400×400 Disneyland CA photos, and credits, then run `scripts/sync_credits.py` and `scripts/validate_catalog.py`.
