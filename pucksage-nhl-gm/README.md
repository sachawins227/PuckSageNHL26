# PuckSage NHL 26 GM

A roster analyzer for NHL 26 Franchise Mode. Scan your team, get a deterministic strategic report (grade, tier, chemistry, weaknesses, trade targets, and tactical guidance) — all from a bundled database of ~830 NHL 26 players. No API keys, no network calls, no rate limits.

## What it does

- **Search & add players** from the local NHL 26 database (all 32 teams).
- **Manual override** for prospects or call-ups not in the database.
- **Strategic analysis** in milliseconds: overall grade, competitive tier, chemistry score, line/pair-aware weakness detection, and tailored trade targets pulled from the same database.
- **Save/load** multiple franchise rosters via `localStorage`.

## Run locally

Prerequisites: Node.js 18+

```
npm install
npm run dev
```

Open http://localhost:3000.

## Editing player ratings

All ratings live in `src/data/players.ts` as plain TypeScript objects. Adjust any player's `ovr`, `role`, `capHit`, or skill ratings in-place; the search and analysis pick up your changes on next reload.
