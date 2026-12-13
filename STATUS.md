# Hockeyettan Stats — status

Updated: 2026-11-30

## What it is
Stats and pre-game briefings for Hockeyettan Södra broadcasts (Grästorp IK), with Bitfocus Companion and vMix integration.

## Where it lives
- Live: published in Lovable (address not in the portal yet) (check) — own login (Supabase Auth), not Cloudflare Access
- Repo: Lilling587/hockeyettan-stats (formerly origin-point-play-0cae653e) — Lovable project "Origin Point Play"
- Hosting: Lovable (TanStack Start, Cloudflare Workers) + Supabase
- Note: the GitHub repo is public (check that this is intended)

## Current state
- Matchgenomgång (pre-game briefing), /schema season schedule, /spelare player browser
- JSON API /api/briefing + Companion module with ~30 variables; installable as a PWA
- Stats scraped from stats.swehockey.se; 2 Firecrawl calls per briefing

## Decisions
- All numbers use deterministic HTML parsing — the AI gateway is wired up but intentionally not used for stats (no guessing on air)
- Swedish UI texts (Matchgenomgång, Matchsammanfattning, Loggbok, Hälsa)
- Code changes via the GitHub web editor, never rewrite git history

## How to release
- Raise `"version"` in `version.json` in the same commit as the change, and set `"status"` to `"beta"` or `"ready"`
- The SPD Tools portal (spdtools.dev) reads this every night at 04:17 and updates the app catalog. Never edit `version`, `status` or `updated` in spdtools-portal's `apps.json` by hand

## Open / next
- [ ] Add the published address to the portal
- [ ] If moving to a spdtools.dev address: add it to Supabase Auth → URL Configuration (Site URL / Redirect URLs)
- [ ] Ideas from earlier review: more stats cards (goal differential, home/away win %, overtime record)

## Notes
- Not meant for other users of the portal — built for his own productions
