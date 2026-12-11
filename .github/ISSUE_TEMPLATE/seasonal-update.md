---
name: Seasonal Database Update
about: Request or track a Disneyland Resort seasonal menu / entertainment refresh
title: "[Season] Update catalog for <Season Name> <Year>"
labels: seasonal-update
---

## Season / Event
- Event name (e.g., Lunar New Year, Food & Wine, Halloween Time, Holidays):
- Official date range:

## Official Guides / Sources
- Disney Parks Blog Foodie Guide URL:
- Entertainment / Park Guide URL:

## Checklist (see `AGENTS.md`)
- [ ] Mark retired seasonal items `"active": false` (do not rename/delete IDs)
- [ ] Add new items to `data/catalog.json` with accurate Anaheim GPS coords
- [ ] Add verified 400×400 Disneyland CA photos to `img/<id>.jpg`
- [ ] Update `data/config.json` (`activeSeason`, `activeSeasonLabel`, `lastUpdated`)
- [ ] Run `python3 scripts/sync_credits.py` and `python3 scripts/validate_catalog.py`
