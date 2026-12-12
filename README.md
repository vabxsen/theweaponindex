# THE WEAPON INDEX — Interactive 3D Weapons Database

A dark, cinematic encyclopedia of firearms and missile systems. Every record is sourced, and 3D models appear only where a genuinely licensed model exists.

Next.js 16 (App Router, fully static) · React 19 · TypeScript · Tailwind 4 · Motion · three.js / React Three Fiber / Drei · Radix UI · Fuse.js · Zod.

## Quick start

```bash
npm install          # also copies the Draco decoder and flags into /public
npm run dev          # http://localhost:3000
```

No environment variables are needed. By default the site reads the JSON seed files in `data/seed/`.

## Scripts

| Script | What it does |
| --- | --- |
| `dev` / `build` / `start` | Next.js. `build` first runs `validate` (as `prebuild`). |
| `validate` | Zod schema, referential integrity, unique slugs, ≥1 source per record, licence allowlist, model files present. |
| `typecheck` / `lint` / `test` | `tsc`, ESLint, Vitest (data integrity, derived stats, search/explore, Wikimedia URLs). |
| `smoke -- --base <url>` | Crawls every generated route (≈283) and expects 200, plus 404 for unknown routes. |
| `research:resolve` / `research:verify` / `research:links` | Wikipedia → Wikidata + Commons image metadata; cross-check against Wikidata; check source links. |
| `models:discover` | Public Sketchfab search → `data/reports/model-candidates.md` shortlist for **human** review (no download). |
| `models:fetch -- <uid> <slug> --identity "…"` | Downloads a reviewed CC0 / CC BY / CC BY-SA model, optimises it, and records full attribution. |
| `db:seed` | Loads the validated seed into PostgreSQL / Supabase. |
| `attribution` | Regenerates `ATTRIBUTION.md`. |
| `globe:points` | Regenerates the hero globe's land dots (Natural Earth). |

## Data

- **Authoring.** One JSON file per category lives in `data/seed/weapons/`, with categories, countries, manufacturers, images and models alongside. Components never contain records: everything goes through `getArchive()` (`src/lib/data`).
- **Verification.** `verified` means country plus at least 2 core fields match Wikidata, with no undocumented mismatches and at least one independent (non-Wikipedia/Wikidata) source. `partial` means at least one field matches. Disputed values are flagged, never silently picked. The method is explained on `/about#methodology`.
- **Scope.** The data holds only public, non-operational facts: no performance figures, construction, targeting or employment details.
- **Current totals:** 157 records (88 firearms, 69 missiles): 36 verified, 121 partial. 19 countries, 75 manufacturers, 353 sources, 156 photos.

### PostgreSQL / Supabase

1. Create a database (Supabase → Project Settings → Database → connection string).
2. Put `DATABASE_URL=…` in `.env.local`, then run `npm run db:seed`. This applies `db/schema.sql` and replaces all data in one transaction.
3. Set `DATA_SOURCE=postgres` (locally and/or on Vercel) to serve from the database. `POSTGRES_URL`, as injected by Vercel Marketplace integrations, is also accepted.

The seed script has not yet been run against a live database.

## 3D models

There are **no 3D models yet.** Every record shows its photograph with a "3D model unavailable" notice and a link to the contribution guide. Generic or stand-in models are never shown.

To add models:

1. Put `SKETCHFAB_API_TOKEN=…` in `.env.local` (from sketchfab.com → Settings → Password & API). It is used only by local scripts. **Never add it to Vercel or commit it.**
2. Run `npm run models:discover` and review `data/reports/model-candidates.md` against reference photos. The candidate list is automated and noisy, so it needs a human pass.
3. Run `npm run models:fetch -- <uid> <slug> --identity "compared receiver, stock and sights with reference photos"`, optionally with `--rotation x,y,z`.
4. Run `npm run validate && npm run attribution`.

Only CC0, CC BY and CC BY-SA models are accepted. Game rips, stylised models and toys are rejected by keyword. Optimised files land in `public/models/` (aim for ≤5 MB each).

## Deploying to Vercel

The site is fully static in JSON mode, so it costs almost nothing on the Hobby plan (which is non-commercial only).

```bash
npx vercel login                         # once, in your own terminal
npx vercel link                          # create/link the project
npx vercel deploy --environment preview  # say "preview" explicitly: a plain `vercel deploy` can target production
npx vercel deploy --prod                 # public production deployment
```

Previews sit behind Vercel Authentication. To crawl one, create a share link in the dashboard and run `npm run smoke -- --base <preview-url> --share <_vercel_share token>`.

You can also push to GitHub and import the repo in the Vercel dashboard. Security and cache headers live in `next.config.ts`; `.vercelignore` keeps `.env*.local`, `.model-cache/` and reports out of uploads.

## Notes

- **exFAT drives.** Turbopack can't create junctions on exFAT, so `pg` is loaded through a non-literal dynamic import (`src/lib/data/adapters/postgres.ts`). If dev fails with "failed to create junction point", delete `.next` and restart.
- **Node.** Node ≥ 22 is required; Vercel builds on Node 24.
- **Credits.** Media credits are on every record page, on `/credits`, and in `ATTRIBUTION.md`.
