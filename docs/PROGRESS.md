# Progress, Decisions & Open Questions

> Update this file at the end of every build step: tick the checklist, add to the decision log,
> and move answered questions out of "Open questions". The full design lives in [DESIGN.md](DESIGN.md).

## Where we are

**Step 1 — Project setup: ✅ done (2026-12-05).**
**Next: Step 2 — Database (Postgres + Drizzle), staff login, roles, audit log.**
Before Step 2, we need a Postgres database → answer Q5 (default: free Neon project).

## Phase 1 checklist

- [x] **Step 1** — Monorepo, PWA shell, English + Tagalog _(deploy pipeline deferred until hosting accounts exist)_
- [ ] **Step 2** — Database (Postgres + Drizzle), staff auth + roles, audit log
- [ ] **Step 3** — Facilities (evac centers + relief points): admin CRUD + offline resident list; Hotlines page
- [ ] **Step 4** — Resident onboarding (consent, barangay, household) + I'm Safe + share via SMS/share sheet
- [ ] **Step 5** — Help request + outbox/sync (the hard part)
- [ ] **Step 6** — Responder view: claim, status updates, offline-capable
- [ ] **Step 7** — Admin dashboard: table, filters, counts, basic map
- [ ] **Step 8** — SMS inbound (SAFE/HELP/STATUS/EVAC) + replies + unparsed inbox
- [ ] **Step 9** — SMS broadcast to registered numbers (preview → confirm)
- [ ] **Step 10** — k6 load test, privacy notice, pilot prep

## Step 1 — what was built

**Structure:** npm workspaces — `apps/web`, `apps/api`, `packages/shared`.

**`packages/shared`** — domain vocabulary used by both apps (`constants.ts`: staff roles, help-request types and
statuses, facility kinds, record sources, languages, `API_PREFIX`) and the `HealthResponse` Zod schema.
Exports TypeScript source directly (no build step).

**`apps/web`** (React + Vite PWA)

- Home screen (formal restyle, see [DESIGN.md §9](DESIGN.md#9-visual-style)): Request Help (solid red), I'm Safe
  (outlined green), and an "Information" list (Evacuation Centers, Hotlines); placeholders behind them.
- Navy header with logo, app name, subtitle, language switch. Lucide line icons — no emoji.
- Fixed **Emergency hotline 911 · Call** strip on every screen (`tel:911`).
- Language switch EN / Tagalog, remembered in `localStorage`, follows phone language on first open;
  `<html lang>` kept in sync. Translation keys are type-checked against `en.json`.
- **Connectivity banner** driven by a real `/api/v1/health` ping, not just `navigator.onLine`.
- **Service worker** (vite-plugin-pwa, `generateSW`): precaches the whole app shell; any page URL opened offline
  falls back to the cached shell; `/api/*` is never served from cache.
- "Ready to use even without internet" banner (first install) and "New version — Update / Later" banner
  (we never auto-reload).
- Asks for persistent storage so the phone doesn't wipe offline data.
- Icons generated from `public/logo.svg` (`npm run icons -w @barangay/web`).

**`apps/api`** (Express 5)

- `GET /api/v1/health` → `{ ok, serverTime, version }`, `Cache-Control: no-store`.
- helmet, CORS (origins from env), gzip, 32 KB JSON body limit.
- Env validated with Zod at startup; `.env` loaded with Node's built-in `process.loadEnvFile()`.
- Same JSON shape for every error: `{ error, message }` (404, 400 bad JSON, 413 too large, 500).
- Graceful shutdown on SIGTERM/SIGINT. `createApp()` separated from `server.ts` for testing later.
- Production bundle: tsdown → `dist/server.mjs` (shared package bundled in, npm deps external).

**Verified 2026-12-05**

- `npm run typecheck` passes in all 3 packages; a deliberate translation-key typo fails it ("Did you mean 'home.imSafe'?").
- `npm run build` succeeds for web and API.
- `/health` → 200; bad JSON → 400; >32 KB body → 413; unknown route → JSON 404.
- Web dev server proxies `/api` to the API (health → 200 through port 5173).
- Built PWA precaches 20 files (~420 KB).
- **API stopped** → app loads, shows the "no connection" banner even though the browser reports online.
- **API and web server both stopped** → deep link `/help` still opens (from service-worker cache), in Tagalog.
- Mobile viewport (375 px) checked in English and Tagalog — before and after the formal restyle
  (app name and hotline label fit on one line in both languages).

## Open questions (defaults in use until answered)

| #   | Question                                                                            | Default we're using                                                                                             |
| --- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Q1  | What stack did your previous full-stack app use?                                    | React + Vite / Express / Postgres (DESIGN §8) — already built on this                                           |
| Q2  | How many weeks and hours/week? Capstone/thesis with deadline or panel requirements? | 10–12 weeks at ~15 h/week                                                                                       |
| Q3  | Pilot barangay/LGU and municipality?                                                | None yet — sample seed data                                                                                     |
| Q4  | Third language?                                                                     | Cebuano/Bisaya (`ceb`), keys reserved, UI not translated yet                                                    |
| Q5  | Dev database: Docker locally or cloud?                                              | **Neon** (cloud Postgres) — Docker is not installed. Needed for Step 2                                          |
| Q6  | Spare Android phone + SIM for the SMS gateway?                                      | Needed by Step 8                                                                                                |
| Q7  | Real app name?                                                                      | "Project Barangay" placeholder (one place: `vite.config.ts` manifest + `i18n/*.json` `app.name` + `index.html`) |

## Decision log

| Date       | Decision                                                                      | Why                                                                         |
| ---------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 2026-12-04 | Design review adopted as baseline ([DESIGN.md](DESIGN.md))                    | Roadmap, schema, API, SMS format, sync strategy                             |
| 2026-12-05 | Started building before Q1–Q7 were answered, on recommended defaults          | User asked to proceed                                                       |
| 2026-12-05 | npm workspaces monorepo; shared package exports TS source                     | One install, shared types/validation; Vite and tsx compile it directly      |
| 2026-12-05 | API production bundle with **tsdown**, not tsup                               | tsup's README says it's no longer maintained and points to tsdown           |
| 2026-12-05 | PWA `registerType: 'prompt'`                                                  | An automatic reload could wipe a half-typed help request                    |
| 2026-12-05 | Connectivity = `navigator.onLine` **and** a `/health` ping                    | `navigator.onLine` is true on Wi-Fi with no internet                        |
| 2026-12-05 | Red reserved for "Request Help"; system fonts; 18 px base; pinch-zoom allowed | Usable by elderly users under stress; no web-font download on 2G            |
| 2026-12-05 | Language codes `en`, `tl`, `ceb`; UI ships `en` + `tl` first                  | Matches roadmap (Bisaya UI in Phase 2)                                      |
| 2026-12-05 | Translation keys type-checked against `en.json`                               | Missing/typo'd keys fail the build instead of showing raw keys to residents |
| 2026-12-05 | `@types/node` pinned to v24                                                   | Matches installed Node 24 (npm defaulted to v26 types)                      |
| 2026-12-05 | `.env` loaded via `process.loadEnvFile()`                                     | Built into Node; one less dependency                                        |
| 2026-12-05 | Dev database will be Neon unless Q5 says otherwise                            | Docker not installed                                                        |
| 2026-12-05 | **UI restyled: formal public-service look** (DESIGN §9)                       | User found the first version too childish (emoji, bright blocks)            |
| 2026-12-05 | Lucide line icons instead of emoji                                            | Formal, consistent across Android versions; ~3 KB gzip for all icons        |
| 2026-12-05 | Only Request Help is a solid red block; I'm Safe outlined; info as a list     | Clear priority under stress without everything shouting                     |
| 2026-12-05 | Language switch shows EN/TL on phones, full names on wider screens            | Full names cut off the app name at 375 px; screen readers still hear names  |
| 2026-12-05 | New navy logo; no red cross anywhere                                          | Matches header; red cross is a legally protected emblem (RA 10072)          |

## Follow-ups noted (not urgent)

- [ ] Native-speaker review of Tagalog strings — `apps/web/src/i18n/tl.json`.
- [ ] Bundle size: JS is **129 KB gzipped**. Lazy-load staff/admin screens when they arrive (Steps 6–7) so
      residents never download them; consider `zod/mini` in the browser if Zod turns out to be a big share.
- [ ] Deploy pipeline (Cloudflare Pages + API host + Neon) — needs accounts; must happen before any pilot.
- [ ] `npm audit`: 4 moderate findings, all in build-only tooling (workbox-build → glob/minimatch).
      Production dependencies: 0. Re-check when upgrading.
- [ ] Add ESLint (currently TypeScript strict + Prettier only).
- [ ] Replace placeholder app name and logo.

## Versions at setup (2026-12-05)

Node 24.15 · npm 11.12 · TypeScript 7.0 · Vite 8.4 · React 19.3 · React Router 8.5 · Tailwind CSS 4.3 ·
vite-plugin-pwa 2.0 · i18next 27 / react-i18next 18 · Express 5.3 · Zod 4.6 · tsdown 0.23 · tsx 4.23
