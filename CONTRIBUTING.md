# Contributing to Disneyland Day Planner

Thanks for helping keep this planner accurate and helpful for park guests!

## Ways to Contribute
- **Seasonal Menu & Show Updates:** Lunar New Year, DCA Food & Wine Festival, Season of the Force, Pixar Fest, Halloween Time, and Holidays.
- **Attraction & Dining Metadata:** Updated Single Rider / Lightning Lane / Mobile Order flags, early-closing notes, and accurate Anaheim GPS coordinates.
- **Planner Improvements:** Better route heuristics, accessibility improvements, or park forks.

## Workflow
1. Fork this repo and create a branch (e.g., `season/food-and-wine-2027`).
2. Read **[AGENTS.md](./AGENTS.md)** for the `data/catalog.json` schema and photo rules (Disneyland Resort California only, 400×400 RGB JPEG ~20–40 KB, zero duplicates, real source URL + credit).
3. Use `scripts/crop_photo.py` for any new photos and visually verify them before committing.
4. Run the sync and validation suite:
   ```bash
   pip install pillow
   python3 scripts/sync_credits.py
   python3 scripts/validate_catalog.py
   ```
5. Open a Pull Request — GitHub Actions will automatically run `validate_catalog.py` to verify your changes.
