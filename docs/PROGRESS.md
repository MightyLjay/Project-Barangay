# Progress, Decisions & Open Questions

> Update this file at the end of every build step: tick the checklist, add to the decision log,
> and move answered questions out of "Open questions". The full design lives in [DESIGN.md](DESIGN.md).

## Where we are

Phase 1 is being built on the **`phase-1`** branch, one commit per step (not pushed). `main` stays at the
Step 1 commit until you review and merge.

**Phase 1 is complete (Steps 1–10, 2026-12-08).** Step 10 added the load test, security headers, the
privacy notice pass and the deployment guide.
**Next:** review the `phase-1` branch and merge it into `main`; then the pilot preparation in
[DEPLOYMENT.md](DEPLOYMENT.md) (hosting accounts, gateway phone, Semaphore check, DPO and Tagalog review).

## Phase 1 checklist

- [x] **Step 1** — Monorepo, PWA shell, English + Tagalog _(deploy pipeline deferred until hosting accounts exist)_
- [x] **Step 2** — Database (Postgres + Drizzle), staff auth + roles, audit log
- [x] **Step 3** — Facilities (evac centers + relief points): admin CRUD + offline resident list; Hotlines page
      _(their admin screens were built in Step 7)_
- [x] **Step 4** — Resident onboarding (consent, barangay, household) + I'm Safe + share via SMS/share sheet
      _(the outbox and `/sync/push` were built here, a step early, because I'm Safe needs them offline)_
- [x] **Step 5** — Help request + outbox/sync (the hard part)
- [x] **Step 6** — Responder view: claim, status updates, offline-capable
- [x] **Step 7** — Admin dashboard: table, filters, counts, basic map
      _(plus the admin settings screens for Steps 2–3 and headcount updates for responders)_
- [x] **Step 8** — SMS inbound (SAFE/HELP/STATUS/EVAC) + replies + unparsed inbox
      _(plus CANCEL, REG, STOP, the send queue and worker, and a development-only "try a text" box)_
- [x] **Step 9** — SMS broadcast to registered numbers (preview → confirm)
      _(plus alerts on the residents' home screen, offline, and withdrawing a wrong alert)_
- [x] **Step 10** — k6 load test, privacy notice, pilot prep
      _(plus a strict Content-Security-Policy, a cheaper `/bootstrap`, the first-organization setup command
      and [DEPLOYMENT.md](DEPLOYMENT.md); deploying itself waits for hosting accounts)_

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

## Step 2 — what was built

**Database** (`apps/api/src/db/schema.ts`, Drizzle ORM)

- All Phase 1 tables from DESIGN §4 in one migration (`apps/api/drizzle/0000_init.sql`): organizations,
  barangays, users, user_barangays, staff_sessions, incidents, residents, household_members, check_ins,
  help_requests, help_request_events, facilities, hotlines, broadcasts, sms_messages, audit_logs.
- Enum values come from `packages/shared/src/constants.ts`, so the database, API and UI can never disagree.
- Rules enforced by the database itself: one active incident per organization; `people_count` 1–500; unique
  provider message id per SMS (gateway retries can't create duplicates); help-request reference codes start at
  1001 and are unique.
- `audit_logs` is **append-only**: a trigger (`0001_audit_log_append_only.sql`) rejects UPDATE, DELETE and
  TRUNCATE — even from someone with direct database access.
- **Two database drivers, same code**: `DATABASE_URL` set → real Postgres (`pg`, pool of 10). Not set →
  **PGlite** (real Postgres compiled to WASM) in `apps/api/.data/pglite`. Tests use an in-memory PGlite.
- Migrations run automatically on startup. In development an empty database is seeded with a demo
  municipality (5 barangays, 4 evacuation centers, 2 relief points, 911 hotline, an active "Demo Typhoon",
  one admin and one responder). Logins: `SEED_*` values in `apps/api/.env` (see `.env.example`).
- `npm run db:reset -w @barangay/api` deletes the local dev database; `db:seed` seeds without starting the server;
  `db:generate` writes a new migration after a schema change.

**Staff auth & roles**

- `POST /auth/login` (rate-limited 20 per 15 min per IP), `POST /auth/logout`, `GET /auth/me`.
- Passwords hashed with **scrypt** (Node built-in), minimum 10 characters. Unknown email and wrong password
  return the same error and take the same time (dummy hash), so emails can't be probed.
- Opaque session tokens (only their SHA-256 is stored), 14-day sliding expiry. Deactivating a user or changing
  their password deletes their sessions immediately.
- Roles: `admin` (whole organization), `responder` (only assigned barangays — `barangayScope()`).
- Admin-only: `GET/POST /users`, `PATCH /users/:id` (an admin can't deactivate or demote themselves),
  `GET /audit-logs`.
- Residents' device tokens (`X-Device-Token`) are already recognised by the auth middleware; the endpoints
  that create them come in Step 4.

**Audit log** — every sign-in (and failed sign-in), sign-out and user change is recorded with actor, IP,
before/after (passwords and hashes never included).

**Tests** — `npm test` (Vitest): 12 API tests run against a fresh in-memory database each time
(login, case-insensitive email, same error for wrong password/unknown email, validation errors, roles,
user management, deactivation ends sessions, self-lockout, audit log content, audit log can't be changed).

**Verified 2026-12-05**: typecheck passes; 12/12 tests pass; dev server boots on PGlite, auto-seeds, and the
`.env` admin can sign in and call `/auth/me`.

## Step 3 — what was built

**API**

- `GET /bootstrap` (public): organization, barangays, facilities, hotlines, active incident — everything a
  phone needs offline, ~2 KB gzipped for the demo data. `Cache-Control: public, max-age=60,
stale-while-revalidate=600`, an ETag (unchanged data → 304 with no body), and a 30-second in-memory cache
  that every staff edit clears. Archived rows are left out.
- Facilities: `GET/POST /facilities`, `PATCH /facilities/:id` with **optimistic concurrency** — the edit must
  send the `version` it started from; if someone saved in between the answer is 409 `version_conflict` with
  the current facility, so nothing is silently overwritten. `POST /facilities/:id/headcount { delta }` for
  registration desks — applied atomically, never below zero.
- Responders can change only headcount, status, schedule and available items, and only in their barangays.
- Barangays, hotlines (`GET/POST/PATCH`, archive instead of delete), incidents (`GET/POST/PATCH`,
  `POST /incidents/:id/close`, only one active at a time), `PATCH /organization` (name, SMS number).
- Every change is audited (`facility.create/update/headcount`, `barangay.*`, `hotline.*`, `incident.*`,
  `organization.update`).
- Shared: `effectiveFacilityStatus()` — a center at or over capacity shows as **Full** even if staff
  forgot to change its status. `distanceKm()` (haversine) for nearest-first sorting (and later, duplicates).

**Web**

- **Dexie (IndexedDB)** database on the phone (`apps/web/src/lib/db.ts`). Screens read only from it, so they
  look the same online and offline.
- **Sync engine** (`lib/sync.ts`): refreshes reference data on app open, when the connection comes back, every
  5 minutes while on screen, and on the Refresh button. Replaces the saved copy in one transaction.
- **Connectivity** is now one shared monitor (`lib/connectivity.ts`); every real API call also reports
  whether it reached the server, so the offline banner reacts immediately.
- `apiFetch()` helper: JSON, 20 s timeout (2G), `NetworkError` vs `ApiError` (with the server's error code).
- **Evacuation Centers screen**: Evacuation centers / Relief points tabs with counts, barangay filter,
  status badge (Open green · Full amber · Closed grey — red stays reserved for emergencies), occupancy bar,
  schedule and available items, **Directions** (opens Google Maps), **Call** when there's a contact number,
  "Updated 5 minutes ago" per facility. "Show nearest first" asks for location only when pressed
  (GPS works without mobile data).
- **Hotlines screen**: 911 built in (shows even before the first download), then local and per-barangay
  hotlines, each a large Call button.
- "Saved on this phone · updated X ago" + Refresh on both screens; a clear "Not downloaded yet" message
  if the phone has never had signal.
- Home shows the **current emergency** (from the active incident) above the main buttons.

**Verified 2026-12-05**

- 27/27 API tests (15 new: bootstrap shape/no staff data/304/unknown org, facility create/permissions,
  version conflict, responder scope and allowed fields, concurrent headcount, archive, effective status,
  one active incident, duplicate barangay, hotline, SMS number normalisation, audit entries).
- Browser at 375 px, English and Tagalog: centers list, relief tab, nearest-first (location stubbed — the
  preview browser blocks GPS; the "couldn't get location" message also checked), hotlines.
- Admin added 185 arrivals via the API → resident pressed Refresh → card showed "305 of 300 · Full".
- **API stopped** → reloaded the centers screen: offline banner, saved list still shown, Refresh hidden.

## Step 4 — what was built

**Outbox protocol (API + web)** — the core of offline-first, built now because I'm Safe needs it:

- `POST /sync/push { ops: [{ opId, type, data }] }` (max 25 per batch) → per-op `applied` | `duplicate` |
  `rejected` + reason. Ops run in order, each checked on its own; unknown op types are rejected one by one
  (an old server never breaks a newer phone). Rate limit 30 batches/min per device.
- Op `resident.upsert`: registers the phone the first time (the `X-Device-Token` id must match; only the
  SHA-256 of the secret is stored; an id already taken by another secret → `device_mismatch`), afterwards
  replaces profile + household (member ids kept, so past check-ins still point at the right person).
- Op `check_in.create`: one per person; server fills in name, barangay, active incident; idempotent on the
  client UUID (a retry answers `duplicate`); phone clock times are never stored later than "now".
- `DELETE /residents/me` ("Remove my information"): erases names and phone numbers in residents, check-ins and
  help requests, deletes the household, retires the device token, audits `resident.erase`. Anonymous counts stay.
- Web `lib/outbox.ts`: everything is written to IndexedDB first, together with its op, in one transaction.
  Flushes on app open, reconnect, return to the app, every 5 min, and right after a new action. Failed
  batches back off exponentially (5 s → 5 min) **with ±50 % random jitter**; when the signal returns, retries are
  pulled forward to within 0–4 s (also jittered) so a barangay's phones don't all hit the server at once.
  A scheduled retry doubles as the "is the server back?" check.
- 502/503/504 from a proxy now count as "server unreachable" (found in testing: the offline banner disappeared
  when the API was down behind the Vite proxy; hosting load balancers behave the same).

**Resident screens**

- **Register this phone** (`/setup`): 1) plain-language privacy notice (EN/TL) + "I agree"; 2) name, barangay,
  optional mobile number (normalised to +63…), SMS alerts (only offered with a number), household members
  with age group (child / adult / senior). No password or email. Works offline.
- **I'm Safe** (`/safe`, asks to register first): "At home / safe place" or "At an evacuation center" (choose
  which; own barangay's centers first), tick who is safe (you + household, all ticked), one big green Send.
  Shows the last update with an honest status — "Saved on this phone — will be sent when there is signal" vs
  "Sent to your barangay". **Tell your family** opens the phone's share sheet (falls back to an SMS draft).
  Offline and still unsent: **"No data? Send by SMS"** pre-fills `SAFE <count> <name> <barangay>` (LIGTAS in
  Tagalog) to the LGU's SMS number, when one is set.
- **My information** (`/me`, also on Home): edit everything; shows whether the change has reached the
  barangay; link to the privacy notice; **Remove my information** (two-step confirm, needs internet) →
  back to Home with "Your information has been removed."
- **Privacy notice** page (`/privacy`). Notice version `2026-12-v1` is stored with each registration.
- Banner on every screen: "N updates saved on this phone, waiting for signal" (hidden for the first 15 s
  while online, so a normal send doesn't flash a warning).

**Verified 2026-12-07**

- 35/35 API tests (8 new: register + check-ins in one batch, retry → duplicate, per-op rejections in order,
  impostor device, missing token / oversized batch, household replace, SMS alerts need a number, erase).
- Browser (375 px): validation messages; register with a household member → I'm Safe at an evacuation center
  → "Sent to your barangay". **API stopped** → sent again → "Saved on this phone…" + both banners → API
  restarted → delivered automatically **18 s later** without reloading. Remove my information: server-registered
  profile and a never-sent profile both cleared from the phone (evacuation center list kept) → Home with
  confirmation.

## Step 10 — what was built

**Load test** (`loadtest/`)

- The scenario from DESIGN §7: **5,000 phones reconnect within 60 s** after a typhoon. Each phone fetches
  the reference data (80 % already have a copy and send `If-None-Match`), 70 % send I'm Safe, 10 % a help
  request, then pull updates. `reconnect-storm.js` is the k6 version (for staging, before the pilot);
  `run.mjs` runs the same scenario with plain Node, nothing to install. **Never against production:**
  they create fake residents and help requests.
- Pass = under 1 % errors, p95 under 500 ms (reference data), 2 s (push), 1 s (pull).
- Results on the development laptop (API and PGlite in one Node process — the weakest setup):

  | Load                          | Requests       | p95 data / push / pull | Result                                |
  | ----------------------------- | -------------- | ---------------------- | ------------------------------------- |
  | 5,000 phones in 60 s (target) | 9,480 (158/s)  | 12 / 18 / 11 ms        | Pass, no errors                       |
  | 7,000 phones in 60 s          | 13,315 (222/s) | 501 / 412 / 412 ms     | No errors, just over the 500 ms bar   |
  | 5,000 phones in 15 s          | —              | seconds                | Fail: overloaded, connections refused |

  Clean limit ≈ **110 phones/s**, 30 % above the target. Production (separate Postgres, CDN in front of
  `/bootstrap`) should do better; DEPLOYMENT.md §7 says how to measure it on staging.

**Cheaper `/bootstrap`:** the in-memory cache now keeps the serialized JSON and its ETag, so a phone that
already has the data gets `304` with no database query, no `JSON.stringify` and no hashing (79 % of the
reference-data requests in the test). Org slugs are looked up once. Found while testing: `fetch()` adds
`Cache-Control: no-cache` to hand-made `If-None-Match` requests and Express then never answers 304; the
runner sends `max-age=0` like a browser does. The app itself is unaffected.

**Security headers:** the web build writes `dist/_headers` (Cloudflare Pages / Netlify) and `vite preview`
sends the same: strict CSP without `'unsafe-inline'` (API and tile hosts from `VITE_API_URL` /
`VITE_MAP_TILE_URL`), `nosniff`, `Referrer-Policy`, `Permissions-Policy` (location only), `X-Frame-Options`,
HSTS; `/assets/*` cached a year, `sw.js` always revalidated. To make that possible the dashboard map's CSS
is now a normal staff-only stylesheet (Leaflet used to inject a `<style>` tag) and its markers are built
with the DOM. Staff stylesheets get the `staff-` prefix too, so the service worker doesn't precache them.
Checked with the headers on: dashboard + map, alerts, centers, settings, texts, and the resident screens —
no CSP violations.

**Privacy notice pass** (notice version **`2026-12-v2`**)

- New text (EN/TL): help requests may include health details; texts sent to the LGU number are kept;
  sending alerts is a purpose; the companies that host the app and deliver texts handle data for the LGU
  under an agreement; a **Text alerts** section (how to stop them: STOP or untick the box); an **On this
  phone** section (saved for offline use, visible to anyone using the phone, removed by "Remove my
  information").
- **DPO contact:** new organization setting (Settings → Organization, migration `0004`), sent in
  `/bootstrap` and shown in the notice when set. Empty box = none; leaving the field out of a `PATCH` keeps it.
- **Asking again:** someone who agreed to an older version sees "The privacy notice has changed" on the
  home screen, below Request Help and I'm Safe; the notice page then has the "I agree" box. Agreeing
  re-sends the profile with the new version and time through the outbox (works offline). Nothing is blocked
  while they haven't. People who texted REG are recorded as `sms:<version>`.

**First organization in production:** `npm run db:setup -w @barangay/api -- --slug … --name … --admin-name …
--admin-email …` creates the organization and its first admin with a generated password shown once,
audited as `organization.setup`, refusing taken slugs and emails. Before this there was no way to start a
production API: it needs its organization, and the demo seed refuses production.

**Smaller fixes:** a new screen now opens at the top (the router kept the previous screen's scroll
position, so a tap low on the home screen could land in the middle of a form; Back still restores).

**[DEPLOYMENT.md](DEPLOYMENT.md):** what runs where, Neon, the setup command, API settings, Cloudflare
Pages, checks after deploying, the gateway phone and Semaphore checks, the load test on staging, backups
and monitoring, and the **pilot checklist** (privacy, language, phones and people, data).

**Tests:** 4 new (privacy contact; setup creates a working admin, audits without the password, refuses
duplicates and bad slugs). **90 API tests in all.**

**Checked in the browser:** registered a test resident (notice v2 shown in Setup), set its consent back to
v1 → reminder on home → notice page → agreed → saved as v2 and sent, reminder gone; set the DPO contact as
admin → audited with before/after → shown in the notice in English and Tagalog; signed out.

**Sizes:** resident bundle 190.7 KB gzip (+1.2 KB: the longer notice and the reminder).

## Step 9 — what was built

**What an admin does:** Alerts → write the message (English, optional Tagalog) → everyone or chosen
barangays → "Also send as a text message" → **Check before sending** → sees exactly who gets it, the text
as phones will show it, SMS count and cost → **Send alert**. A wrong alert can be **withdrawn**.

**Shared** (`packages/shared/src/api/broadcasts.ts`)

- `BroadcastInput` (`bodyEn`, `bodyTl?`, `targetBarangayIds` — empty = everyone, `sendSms`), max 450
  characters (three SMS). `BroadcastPreview`, `Broadcast` (staff view with delivery counts) and `Alert`
  (the public copy residents get: text, barangays, time — no names, numbers or counts).
- `/bootstrap` now carries `alerts`: not withdrawn, from the last 72 h, newest 5.

**API** (`apps/api/src/broadcasts/`, `routes/broadcasts.ts`; migration `0003`)

- **Who gets a text:** numbers with SMS alerts on (app checkbox or REG) in the chosen barangays, **one
  text per number** — a family phone shared by several profiles gets one, in the language of the profile
  updated last. A number where any profile texted **STOP** is left out, even if someone ticked "SMS alerts"
  in the app later: STOP came from the phone itself. Texting **REG** lifts STOP for every profile on that number.
- **The text** is `<org name>: <message>`, run through `toGsm7` (curly quotes, accents, emoji replaced so
  it stays in 160-character SMS). The preview says when something was replaced and how many SMS each is.
- **Cost** = numbers × SMS each × `SMS_COST_PER_SEGMENT` (blank until that's set on the server).
- `POST /broadcasts/preview` (admin) sends nothing. `POST /broadcasts` (admin) works out the recipients
  again **inside the transaction** (people keep registering during a disaster), saves the alert, queues one
  `sms_messages` row per number for `SMS_BULK_PROVIDER`, writes the audit entry (text, barangays, counts —
  **no phone numbers**) and clears the `/bootstrap` cache. `GET /broadcasts` (all staff): latest 50 with
  sent / waiting / not-sent counts. `POST /broadcasts/:id/withdraw` (admin): off residents' screens, texts
  not yet sent marked failed "Withdrawn before sending", audited; doing it twice is harmless.
- **Queue changes** (`sms/queue.ts`): each provider claims its own rows; a bulk provider (Semaphore) gets up
  to 500 at a time and is called **once per distinct text** with up to 500 numbers (their limit is 1,000 per
  call and 120 calls a minute — one call per number would take hours for a town). **Replies to people who
  texted us always go before queued alerts.** `SemaphoreSmsProvider.sendToMany` reads the per-number result.
- New column `broadcasts.withdrawn_at`; index on `sms_messages (broadcast_id, status)` for the counts.
- Tests: 7 new (`test/broadcasts.test.ts` — preview counts incl. shared phone, STOP over app checkbox,
  Tagalog text, GSM-7 replacement, cost; admin-only + validation; send → texts, bootstrap, audit without
  numbers; bulk batching with replies first; withdraw; app-only; REG lifting STOP). **86 API tests in all.**
  Also fixed a 1-in-16 flaky signature test from Step 8.

**Web**

- **Staff:** a new **Alerts** tab (`/staff/alerts`) for all staff — responders see what was sent so they
  can repeat it on the ground; admins also get the form, the review step and **Withdraw** (with a
  confirmation that explains sent texts can't be recalled). Delivery counts refresh every 10 s while texts
  are still going out. 3.7 KB gzip, loaded on first use.
- **Residents:** the home screen shows the newest alert under the emergency banner (blue — red stays
  reserved), older ones folded under "N earlier alerts", in Tagalog when the app is in Tagalog and the LGU
  wrote a Tagalog version. Registered residents see alerts for everyone and their own barangay; a phone
  that isn't registered sees all, each labelled with its barangays. Alerts arrive with the reference data,
  so they're readable offline, and expire on the phone after 72 h even if it never reconnects.

**Checked in the browser (admin, 1024 px; phone 375 px in Tagalog):** registered 3 numbers with REG via
the test box → wrote an English + Tagalog alert → review showed 4 numbers, the exact 112-character text,
1 SMS each, "cost not set" → sent → all 4 printed by the worker, list went from "4 waiting" to "4 sent" →
resident home showed it (English, then Tagalog) → withdrew it on a phone → gone from the home screen.
Not browser-tested: Semaphore for real (needs a key), a Tagalog-language recipient (API tests cover it).

**Sizes:** resident bundle 189.5 KB gzip (+0.9 KB: the alert card and its text).

## Step 8 — what was built

**How a text flows:** resident's phone → the LGU's number (an Android phone running _SMS Gateway for
Android_) → `POST /webhooks/sms/inbound` → stored, read, carried out, reply queued (one transaction) →
the worker sends the reply back through the gateway phone.

**Shared** (`packages/shared`)

- `parseSms(text, barangays)` in `sms.ts`, next to `buildHelpSms` / `buildSafeSms` — the app's pre-filled
  texts and the parser use one keyword table, and a test round-trips every help type in English and
  Tagalog. Case, spacing and punctuation don't matter; barangay names are matched with small typos and
  short forms ("sn isidro", "Brgy. Pob", "sto nino"); what's left becomes the landmark or the name.
  **Anything starting with a help word is a HELP** (type `other` if nothing else could be read). `SOS` and
  `SAKLOLO` were added as HELP words. "SAVE US" is deliberately _not_ SAFE.
- `gsm.ts`: `toGsm7` (curly quotes, dashes and accents GSM-7 lacks are replaced, so a reply never switches
  to the 70-character alphabet) and `countSmsSegments` (Step 9's cost estimate will use it).
- `api/sms.ts`: webhook shapes (the gateway's envelope and a plain `{ from, message }`), the staff
  `SmsMessage`, inbox / log / simulate responses. SMS statuses moved into `constants.ts`.

**API** (`apps/api/src/sms/`, `routes/sms.ts`)

- **Webhook** — accepts `?token=` (or `X-Webhook-Token`) or the gateway's HMAC signature (raw body +
  timestamp, ±5 min, constant-time compare). Without either configured it only works outside production.
  Handles `sms:received`, `sms:batch:received`, delivery reports (`sms:failed` marks a reply failed), and
  acknowledges other events so the phone stops retrying. The same gateway message id is handled once.
- **Commands** (`inbound.ts`):
  - **HELP** → a help request (`source sms`; `verified` only if the number is registered), the original
    text in its notes, flagged as a possible duplicate like any other. A second text within 15 min that's
    the same emergency fills in what was missing; a different need or place is a new, flagged request.
    No barangay → the reply asks "Where are you?" with an example.
  - **SAFE** → a check-in. Unknown number: a minimal SMS-only resident and one check-in for the group
    (`check_ins.people_count`, new column — so "LIGTAS 4 …" counts as 4 people on the dashboard). A
    registered household: everyone on it. Repeats within 15 min are not recorded twice.
  - **STATUS / CANCEL** → only this number's own requests (merged ones answer with the main request).
    Cancel works while `new`/`acknowledged`; later the responders get a "cancel requested" note.
  - **EVAC** → up to 3 open centers, the person's barangay first, with free spaces.
  - **REG** → alerts on, consent recorded (`sms:<notice version>`); needs a barangay. **STOP** → opted out.
  - Anything else → one short "our staff will read this" reply, and the staff inbox.
  - Replies: English or Tagalog by keyword (Bisaya keywords → English for now), always with the ref,
    GSM-7, ≤ 2 SMS. Capped per number per hour (`SMS_REPLY_LIMIT_PER_HOUR`, default 10) — the command still
    runs, only the reply is skipped. Texts from non-mobile senders are stored as ignored.
- **Send queue** (`queue.ts`): rows in `sms_messages`; one worker per API instance every 2 s, 20 at a time,
  `SKIP LOCKED`, 2-minute lease, backoff 30 s → 4 min, 5 attempts, permanent errors (4xx) fail at once.
- **Providers** (`providers.ts`): `console` (development — prints with the number partly hidden),
  `android-gateway` (the official `android-sms-gateway` client with a 15 s timeout; our row id is the
  gateway's message id, so a retry isn't sent twice; priority 100 to skip the phone's send delays) and
  `semaphore` (form POST to `/api/v4/messages`, unverified against a real account). The API refuses to start
  if a configured provider has no credentials.
- **Staff endpoints:** `GET /sms/inbox` (all staff), `POST /sms/:id/handled` (audited), `GET /sms/messages`
  (admins), `POST /sms/simulate` (admins, development only). `GET /help-requests` now also returns
  `textsWaiting`.
- **Responders now also see requests with no barangay** (an SMS that named no place). Before, only admins
  could see those.
- Tests: 10 parser tests + 12 SMS API tests (webhook auth incl. signature replay, every command, repeats,
  cap, inbox, queue retries / permanent failure / delivery report, simulator) — 79 API tests in all.

**Web** (staff area only)

- **Request list:** "N texts could not be read and need a person" banner → **Texts to read** (`/staff/texts`):
  each text with the number, time, the words as sent; texts with help words first, marked "May be asking
  for help" (amber — red stays reserved). Buttons: **Make a help request** (opens the log form pre-filled
  with the number and the text; saving links the text to the request), **Call**, **Mark as done**.
- **Settings → Text messages** (`/staff/manage/texts`, admins): every text in and out, filter by number,
  "Show older", what each became ("Read as HELP · Request #1166", "Not sent after 5 tries: …").
- **Try a text (development only):** type a text as if from a phone (example buttons included) and see
  the reply. The server refuses this in production and the box isn't shown there.

**Checked in the browser (admin, 1024 px and 375 px Tagalog):** HELP via the test box → request #1166 and
the Tagalog reply (printed by the worker); an unreadable "pls po tulong baha na dito" → banner on the list
→ inbox → "Make a help request" → saved, linked as #1167, done by Demo Admin; the log in Tagalog on a phone.
Not browser-tested: a real gateway phone (needs Q6), Semaphore, responder view of the inbox (API tests
cover it).

**Sizes:** resident bundle 188.6 KB gzip (+0.4 KB); staff `StaffApp` 20.7 KB (+2 KB, mostly the new
staff text); texts screens 1.5 KB and 2.9 KB, loaded on first use.

## Step 7 — what was built

**API**

- `GET /dashboard/summary?incidentId=` (`apps/api/src/dashboard/summary.ts`, shared `DashboardSummarySchema`):
  everything aggregated in Postgres (the dashboard polls every 30 s; rows never travel to Node). For the
  active incident by default, any past incident by id, or — with no incident — the last 7 days plus every
  request still open. Returns: request counts by status and by need, people waiting, **longest wait**,
  **median minutes to acknowledge**, open possible duplicates, open unverified (SMS) requests; check-ins as
  **people by their latest status** (`DISTINCT ON` resident + household member); evacuation-center totals
  (open / full / closed, capacity, headcount); and a row per barangay. Merged duplicates are never counted
  twice. Responders get the same view for their barangays only. `no-store`.
- **Declaring an incident now adopts what came before it**: requests still open with no incident, and
  I'm Safe check-ins from the last 24 h. People ask for help before anyone declares the emergency; without
  this they would be missing from the dashboard. The counts are written to the audit entry.

**Web** (everything in the staff area; residents download none of it)

- Staff navigation: **Requests · Dashboard · Centers · Settings** (Settings for admins only). Staff
  screens use a laptop's width; the request screens stay one readable column.
- **Dashboard** (`staff/dashboard/`): four headline tiles (waiting + longest wait, open requests + people,
  people checked in safe/evacuated, people in evacuation centers with a capacity meter), "needs attention"
  line (median time to acknowledge, possible duplicates, unverified senders → link to Requests), requests by
  status (thin segmented bar + labelled list with counts and shares), open requests by need (one-hue ranked
  bars), **map** of open requests and centers, table by barangay, and a meter per evacuation center.
  Past incidents can be selected. Refreshes every 30 s while visible and online; offline it says the
  numbers may be out of date.
- **Map**: Leaflet (lazy, 51 KB gzip, only on the dashboard and only online) with OpenStreetMap tiles —
  requests as circles colored by status (drawn above centers), centers as squares by status, legend, popups
  built with `textContent` (names and landmarks are typed by the public), "Open request" goes to its detail.
  Requests without GPS are counted under the map instead. Tiles are never cached by our service worker.
- **Centers** (all staff): responders update **headcount (+ arrived / − left, atomic on the server)**,
  status and the schedule / available items of centers in their barangays — this is what residents see as
  Open / Full. Admins also add, edit and archive. If two people edit at once, the server's `version_conflict`
  answer is merged: **the person's own changes are kept, the other person's fill the remaining fields**, and
  they check and save again.
- **Settings** (admins): current emergency (declare / rename / close with confirmation, past incidents),
  barangays (PSGC code, map center, archive), hotlines (whole municipality or one barangay, order, archive),
  staff accounts (role, barangays, new password, deactivate — never delete; can't lock yourself out),
  organization (name, SMS number), and the read-only **activity log** (newest first, before/after details,
  "Show older").
- All forms: explicit labels with hints and errors linked by `aria-describedby`, 48 px controls, errors next
  to the Save button.
- Staff and admin text moved to `i18n/staff.en.json` / `staff.tl.json`, loaded with the staff screens.
  Type-checked like the rest, and `tl` must have every `en` key (`satisfies`).
- Build: every staff module, `lib/admin.ts` and Leaflet go into `staff-*.js` files, which the service
  worker leaves out of the precache and caches when first used.

**Sizes**: resident bundle **188 KB gzip** (down from 189 KB — the Step 6 staff text moved out too);
staff screens 18.5 KB + ~2 KB per settings page; map 51 KB.

**Verified 2026-12-07**

- 57/57 API tests (4 new: counts for the active incident incl. merged duplicate excluded and latest
  check-in per person, responder scope, no-incident fallback + past incident + adoption by a new incident,
  401/404/400).
- Browser, admin at 1280 px: dashboard tiles/bars/table/meters match the data; a new GPS request appeared
  on the map after Refresh, popup → request detail; centers +12 / −12 and Open → Full → Open; edit form
  with a simulated second editor → merged values + warning by Save → saved; hotline invalid number refused
  → valid saved → archived; activity log lists each change. 375 px Tagalog dashboard. Admin settings open
  directly by URL after reload.
- Fixed during verification: map covered the sticky 911 bar (now `isolate`), request pins hidden under
  center markers (own pane), Settings URL bounced to the list on reload, request pins missing until the
  first 30 s poll, conflict discarded the person's typing, form controls without accessible names.
- Not covered in the browser: the responder's scoped dashboard/centers (API tests cover the scope),
  declaring/closing an incident (API tests), creating staff accounts.

## Step 6 — what was built

**API** (`apps/api/src/help/staff.ts`, `routes/help-requests.ts`)

- `GET /help-requests` — responders see their assigned barangays only, admins the whole organization.
  Without `since`: everything open plus what closed in the last 7 days; with `since` (the previous
  `cursor`): only what changed, any status — so the phone keeps an offline copy with tiny responses.
  Each item includes contact details, assignee name, possible-duplicate ref and a "family asked to cancel"
  flag. `no-store`.
- `GET /help-requests/:id` — the request, its timeline (actor names for staff; residents stay anonymous) and
  the requests merged into it.
- Status changes and notes: op `help_request.event` (works offline) or `POST /help-requests/:id/events`.
  Forward-only with an optimistic `UPDATE … WHERE status = <what I saw>` (retried if someone changed it in
  between). A change that arrives after a further-along one is **kept on the timeline as
  `status_superseded` and answered `duplicate`**, so two offline responders never fight. Acknowledging
  claims an unassigned request; "On the way" assigns whoever is going. Closing without help needs a reason.
- Requests taken by radio, phone or in person: op `help_request.log` or `POST /help-requests`
  (`source = staff`, verified, responders only in their barangays, possible-duplicate check too).
- `POST /help-requests/:id/merge { intoId }` — the duplicate disappears from lists, keeps its history, and
  **follows the main request's status from then on**, so the family that sent it still sees progress.
  Requests already merged into it move along. Audited. `POST /help-requests/:id/not-duplicate` clears the
  flag. Both online-only.
- Staff ops sent without a valid session are refused with `unauthorized` (the phone keeps them).

**Web** (`apps/web/src/staff/`, `lib/staff.ts`)

- `/staff` is a **separate 8 KB (gzip) chunk**, loaded only when someone opens it and **left out of the
  service-worker precache** (residents on 2G never download it); a responder's first visit caches it.
- Sign-in (`/staff/login`): the session lives in IndexedDB so the screens open offline. Wrong password,
  rate limit and "needs internet" have their own messages.
- **Request list**: Open / Closed tabs, filter by need and barangay, oldest-waiting new requests first,
  "Waiting 28 min", status badge (New is navy — red stays reserved for Request Help and 911), flags for
  possible duplicate, family asked to cancel, unverified sender, and updates not sent yet. Reads only the
  copy on the phone; refreshed every 30 s while visible and online.
- **Request detail**: people, place, GPS accuracy + **Directions**, reporter + **Call**, notes, source; the
  next step as one big button (Acknowledge → On the way → Resolved), "Close without help" (reason
  required), notes, possible-duplicate card (Open / Merge / Not the same), merged requests, history.
- **Log a request** (radio / phone / walk-in): same type tiles and people stepper as Request Help
  (now shared components), barangay limited to the responder's own.
- Responder updates go through the same outbox. They wait while nobody is signed in; if the session ended
  they are kept and the screen says "Sign in again to send N saved updates". **Signing out — or a different
  person signing in on a shared phone — deletes unsent responder updates and the offline copy** (with a
  warning first), so nothing is ever sent under the wrong name.
- Unsent updates show immediately (badge moves to "On the way" with "saved on this phone — not sent yet");
  when the server confirms, the list and that request's history refresh.
- Home has a small "Responder or staff? Sign in" link.

**Verified 2026-12-07**

- 53/53 API tests (9 new: scope for responders vs admins + 404 outside scope, `since` delta,
  acknowledge → on the way → resolved with assignment and timeline + the family's pull, out-of-order offline
  updates keep the furthest status (`status_superseded`), cancel needs a reason, staff op without session
  → `unauthorized`, notes + late-cancel flag, logged requests (idempotent, out-of-scope refused, admin REST),
  merge rules + merged request follows the main one, "not the same").
- Browser (375 px): responder list scoped to Poblacion + San Isidro; #1067 flagged as possible duplicate of
  #1034 → "Not the same" → Acknowledge (auto-assigned) → **API stopped** → On the way shows "saved on this
  phone — not sent yet" → API restarted → delivered; the same phone's resident screen then showed
  "Responders are on the way" with the time it was seen. Resolved → history complete. Logged a radio
  request. Sign out cleared session, list and timelines. Wrong password → "Incorrect email or password."
- Not covered in the browser: merging (covered by API tests); a second responder at the same time.

## Step 5 — what was built

**API**

- Op `help_request.create` via `/sync/push`. **No registration needed**: a phone the server has never seen is
  registered quietly by its device token (no name, no consent record) so it can follow its request. Validates
  the barangay, attaches the active incident, stores phone-clock time (never later than "now"), writes a
  `created` event, answers with the reference number (`ref`, e.g. #1042). A retry of the same request answers
  `duplicate` with the same ref; another phone reusing the id → `id_conflict`; a stolen device id →
  `device_mismatch`.
- **Possible duplicates are flagged, never merged** (`apps/api/src/help/duplicates.ts`): an open request in the
  last 30 min from the same phone/resident or the same mobile number, or the same type within 100 m.
  Responders decide in Step 6.
- Op `help_request.cancel` ("We no longer need help"): only the phone that sent it, only while status is
  `new` or `acknowledged` (shared `canTransition`). Too late (responders on the way) → refused with
  `cannot_cancel`, the request stays open, and a `cancel_requested` event is added so the responder sees the
  family asked (DESIGN §7). Retries get the same answer as the first time.
- `GET /sync/pull?since=<cursor>` (device only): this phone's own requests changed since the cursor — id,
  ref, type, status, acknowledged/resolved times. No responder names or notes. `Cache-Control: no-store`.
  The cursor is server time minus a 2-minute overlap so a slow transaction is never skipped (repeats are
  harmless: the phone upserts by id).
- `check_in.create` now needs a real registration (consent on record); a help-only phone is asked to register
  first.
- Shared: `HelpRequestInputSchema`, `HelpRequestCancelSchema`, `ResidentHelpRequestSchema`,
  `SyncPullResponseSchema`; **`packages/shared/src/sms.ts`** — the SMS keyword table (SAFE/LIGTAS/LUWAS,
  HELP/TULONG/TABANG, type words like SAGIP/MEDIKAL/PAGKAIN) and `buildHelpSms` / `buildSafeSms`, so the app's
  pre-filled texts and the Step 8 parser can never disagree.

**Web**

- IndexedDB v3: the phone's identity moved to its own `device` table (an upgrade copies it out of the profile),
  so Request Help works before — or without — registering; registering later reuses the same identity and
  upgrades the quiet record. New `helpRequests` table.
- **Request Help** (`/help`): five large type tiles (Rescue, Medical, Food or water, Shelter, Other), people
  stepper (pre-filled with household size), **Add my location (GPS)** only on tap (shows accuracy; suggests the
  nearest barangay), barangay, landmark, optional name/number/notes (pre-filled from the profile), privacy
  line, one red **Send**. Only type and barangay are required. Warns if this phone already has an open request
  of the same type.
- **Request status** (`/help/:id`): honest headline ("Saved on this phone — not sent yet" → "Received —
  waiting for a responder" → "Seen by responders" → "Responders are on the way" → "Resolved"), step list with
  times, reference number, **Send by SMS instead** (pre-filled `TULONG SAGIP 5 San Isidro tabi ng kapilya` to
  the LGU number) when offline or still unsent after 1 minute, **Check for updates**, "While you wait" safety
  tips, what was sent, and **We no longer need help** (two-step confirm) while still allowed.
- Status updates: pulled every 30 s while the status screen is open and visible, and in every sync pass — but
  only while a request is still open (costs nothing on a normal day).
- Home shows open requests at the top ("Your request: Rescue · Ref. #1042 — Seen by responders").
- Outbox fixes found while testing: a **new action now retries everything waiting at once** (before, a new
  help request could sit behind an older update that was still backing off), and **opening the app retries
  immediately** instead of waiting out the backoff.
- "Remove my information" also clears the device identity and help requests on the phone. Requests already
  received stay with responders, without the name and number.

**Verified 2026-12-07**

- 44/44 API tests (9 new: works unregistered + retry stored once with the same ref, id conflict and stolen
  device id, bad input, possible-duplicate flags (nearby same type / same phone yes; different type no),
  help-only phone must register before I'm Safe, cancel + retry, refused when en route (with
  `cancel_requested` event, retry still refused) and for someone else's request, pull: unknown device 401,
  own requests only, no internal fields, cursor).
- Browser (375 px, EN + TL): Rescue for 3 with GPS (barangay suggested) → Ref #1001 → cancel → "Cancelled".
  **API stopped** → Medikal request → "Naka-save sa teleponong ito — hindi pa naipapadala" + Home strip → API
  restarted → app opened → sent at once (#1034). With a test SMS number set on the phone, offline request
  shows "Ipadala na lang sa SMS" → `sms:` link with `TULONG SAGIP 1 San Isidro tabi ng kapilya`. Queued
  request delivered on its own after the API came back.
- Not yet testable in the browser: a status change by a responder (needs the Step 6 screens; covered by the
  API tests).

## Open questions (defaults in use until answered)

| #   | Question                                                                            | Default we're using                                                                                                         |
| --- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Q1  | What stack did your previous full-stack app use?                                    | React + Vite / Express / Postgres (DESIGN §8) — already built on this                                                       |
| Q2  | How many weeks and hours/week? Capstone/thesis with deadline or panel requirements? | 10–12 weeks at ~15 h/week                                                                                                   |
| Q3  | Pilot barangay/LGU and municipality?                                                | None yet — sample seed data                                                                                                 |
| Q4  | Third language?                                                                     | Cebuano/Bisaya (`ceb`), keys reserved, UI not translated yet                                                                |
| Q5  | Production database host?                                                           | Neon (cloud Postgres) when we deploy. Development uses PGlite, so no account is needed yet                                  |
| Q6  | Spare Android phone + SIM for the SMS gateway?                                      | Development uses the `console` provider and the "Try a text" box; a phone + SIM is needed before the pilot (see follow-ups) |
| Q7  | Real app name?                                                                      | "Project Barangay" placeholder (one place: `vite.config.ts` manifest + `i18n/*.json` `app.name` + `index.html`)             |

## Decision log

| Date       | Decision                                                                                                                 | Why                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| 2026-12-04 | Design review adopted as baseline ([DESIGN.md](DESIGN.md))                                                               | Roadmap, schema, API, SMS format, sync strategy                                                             |
| 2026-12-05 | Started building before Q1–Q7 were answered, on recommended defaults                                                     | User asked to proceed                                                                                       |
| 2026-12-05 | npm workspaces monorepo; shared package exports TS source                                                                | One install, shared types/validation; Vite and tsx compile it directly                                      |
| 2026-12-05 | API production bundle with **tsdown**, not tsup                                                                          | tsup's README says it's no longer maintained and points to tsdown                                           |
| 2026-12-05 | PWA `registerType: 'prompt'`                                                                                             | An automatic reload could wipe a half-typed help request                                                    |
| 2026-12-05 | Connectivity = `navigator.onLine` **and** a `/health` ping                                                               | `navigator.onLine` is true on Wi-Fi with no internet                                                        |
| 2026-12-05 | Red reserved for "Request Help"; system fonts; 18 px base; pinch-zoom allowed                                            | Usable by elderly users under stress; no web-font download on 2G                                            |
| 2026-12-05 | Language codes `en`, `tl`, `ceb`; UI ships `en` + `tl` first                                                             | Matches roadmap (Bisaya UI in Phase 2)                                                                      |
| 2026-12-05 | Translation keys type-checked against `en.json`                                                                          | Missing/typo'd keys fail the build instead of showing raw keys to residents                                 |
| 2026-12-05 | `@types/node` pinned to v24                                                                                              | Matches installed Node 24 (npm defaulted to v26 types)                                                      |
| 2026-12-05 | `.env` loaded via `process.loadEnvFile()`                                                                                | Built into Node; one less dependency                                                                        |
| 2026-12-05 | Dev database will be Neon unless Q5 says otherwise                                                                       | Docker not installed                                                                                        |
| 2026-12-05 | **Phase 1 built autonomously on branch `phase-1`**, one local commit per step                                            | User asked to finish the project while away; easy to review step by step                                    |
| 2026-12-05 | **PGlite** for development and tests; `DATABASE_URL` → real Postgres                                                     | No Docker or cloud account needed; it is real Postgres, so SQL behaves same                                 |
| 2026-12-05 | **Opaque session tokens instead of JWT** (DESIGN §5 updated)                                                             | Logout/deactivation take effect immediately; one table, no refresh dance                                    |
| 2026-12-05 | scrypt (Node built-in) for passwords                                                                                     | Memory-hard, no native module to compile on Windows                                                         |
| 2026-12-05 | Audit log append-only enforced by a database trigger                                                                     | Data Privacy Act accountability — even an admin with DB access can't edit                                   |
| 2026-12-05 | `sms_messages` table doubles as the outbound SMS queue (no pg-boss)                                                      | One less dependency; SMS volume is small; status visible in the same table                                  |
| 2026-12-05 | Integration tests start the real app on a random port with in-memory PGlite                                              | Tests the real HTTP + SQL path, still runs in ~4 s                                                          |
| 2026-12-05 | Screens read only from IndexedDB (Dexie); network only refreshes it                                                      | One code path for online and offline; no "works only with signal" screens                                   |
| 2026-12-05 | `/bootstrap`: HTTP cache 60 s + ETag + 30 s in-memory cache cleared on edits                                             | Absorbs the "whole city opens the app" spike; edits still show up at once                                   |
| 2026-12-05 | Facility edits use `version` (409 + current copy); headcount uses atomic delta                                           | No silent overwrites; two desks counting at once can't lose arrivals                                        |
| 2026-12-05 | Center at/over capacity shown as Full automatically                                                                      | Staff may forget to flip status; residents shouldn't walk to a full center                                  |
| 2026-12-05 | "Full" is amber, not red                                                                                                 | Red is reserved for Request Help and 911                                                                    |
| 2026-12-05 | No map on the resident centers screen in Phase 1; Directions opens Google Maps                                           | A list + directions works on 2G; Leaflet comes with the admin map (Step 7)                                  |
| 2026-12-05 | Reference data archived, never deleted                                                                                   | Old help requests and check-ins still point at those rows                                                   |
| 2026-12-07 | Outbox + `/sync/push` built in Step 4 instead of Step 5                                                                  | I'm Safe must work offline; Step 5 adds help-request ops to the same pipe                                   |
| 2026-12-07 | Registration is an outbox op (`resident.upsert`), not separate endpoints                                                 | Registering must work with no signal; one code path for every phone write                                   |
| 2026-12-07 | JSON field names camelCase everywhere (`opId`, `serverTime`; DESIGN §5 updated)                                          | Consistent with the rest of the API and the TypeScript code                                                 |
| 2026-12-07 | Request Help will not require registration                                                                               | An emergency must never wait behind a form (DPA: protecting life is a lawful basis)                         |
| 2026-12-07 | "Remove my information" erases names/numbers but keeps anonymous rows                                                    | Right to erasure without breaking incident counts and reports                                               |
| 2026-12-07 | A help request from an unknown phone registers it quietly (device token only, no name/consent)                           | Request Help never waits behind a form, but the phone can still follow its own request                      |
| 2026-12-07 | Device identity stored apart from the profile (IndexedDB v3)                                                             | Help-only phones have an identity but no profile; registering later reuses it                               |
| 2026-12-07 | Possible duplicates flagged by phone/resident, mobile number, or same type within 100 m / 30 min — never auto-merged     | Two families on one street are two emergencies; a human decides                                             |
| 2026-12-07 | Late cancel (responders on the way) is refused but recorded as a `cancel_requested` event                                | DESIGN §7: keep en_route, tell the responder                                                                |
| 2026-12-07 | `/sync/pull` cursor = server time − 2 min; only polled while a request is open (30 s on the status screen)               | Never skips a change committed late; no traffic on a normal day                                             |
| 2026-12-07 | "Send by SMS instead" offered when offline or still unsent after 1 min (DESIGN said ~10 min)                             | In an emergency 10 minutes is too long; SMS is the reliable fallback                                        |
| 2026-12-07 | A new action or opening the app makes every queued op due at once                                                        | Ops go in order: a new help request must not wait behind an older op's backoff                              |
| 2026-12-07 | Reference numbers may skip (e.g. #1001 → #1034)                                                                          | Postgres sequences jump after an unclean restart; refs only need to be unique, they are not a count         |
| 2026-12-07 | Responder screens are a lazy chunk excluded from the service-worker precache                                             | Residents on 2G never download them; responders get them cached on first visit                              |
| 2026-12-07 | Responder status changes go through the outbox (`help_request.event`), merging stays online-only                         | "On the way" must work in a dead zone; merging needs the server's current view of both requests             |
| 2026-12-07 | A late status change is kept as `status_superseded` and answered `duplicate`                                             | Forward-only rule without errors on the losing phone; nothing lost from the record                          |
| 2026-12-07 | Merged requests follow the main request's status                                                                         | The family that sent the duplicate still sees "on the way"                                                  |
| 2026-12-07 | Acknowledge claims an unassigned request; "On the way" assigns whoever is going                                          | No separate "claim" step under pressure; the list shows who has it                                          |
| 2026-12-07 | Closing without help needs a reason                                                                                      | Accountability: a closed request must say why                                                               |
| 2026-12-07 | Sign-out or a different person signing in deletes unsent responder updates (after a warning)                             | Never send one person's updates under another's name on a shared phone                                      |
| 2026-12-07 | "New" badge is navy, not red                                                                                             | Red is reserved for Request Help and 911                                                                    |
| 2026-12-07 | Dashboard numbers are aggregated in SQL, one endpoint, polled every 30 s while visible                                   | Thousands of requests in a city-wide event; the browser never downloads raw rows for counts                 |
| 2026-12-07 | Responders get the dashboard too, limited to their barangays (DESIGN §1 said admin only)                                 | Barangay captains coordinate their own area; the API was already scoped                                     |
| 2026-12-07 | Declaring an incident adopts open requests and the last 24 h of check-ins that have no incident                          | Help is requested before an emergency is declared; otherwise those people vanish from the dashboard         |
| 2026-12-07 | Check-ins counted as people by their latest status                                                                       | A family member who marked "safe" then "evacuated" is one evacuee, not two records                          |
| 2026-12-07 | Map: Leaflet + OSM tiles, online only, lazy (51 KB); list and table carry the same data                                  | OSM forbids bulk/offline tile use; offline map packs stay a Phase 2 item                                    |
| 2026-12-07 | Responders update center headcount/status from the Centers screen                                                        | Residents' "Open / Full" is only as good as the desk that counts arrivals                                   |
| 2026-12-07 | Concurrent edit of a center: keep the person's changes, fill the rest from the newer version                             | No silent overwrite and no lost typing                                                                      |
| 2026-12-07 | Staff text in its own language files, loaded with the staff screens                                                      | ~7 KB gzip that residents on 2G never need                                                                  |
| 2026-12-07 | Status colors for charts/map: navy, blue, amber, green, gray — always with a label and count                             | Validated for color-blind separation; red stays reserved for Request Help and 911                           |
| 2026-12-07 | SMS: parser in `packages/shared`, next to the app's pre-filled texts; round-trip tested                                  | The app's "Send by SMS instead" and the server can never disagree                                           |
| 2026-12-07 | Each incoming text: stored + handled + reply queued in one transaction                                                   | If anything fails, the gateway's retry starts clean — an emergency is never marked "seen" unhandled         |
| 2026-12-07 | Repeat HELP within 15 min fills the first request only if it's the same need/place; otherwise a new, flagged request     | Resends and added details stay one request; a rescue never hides inside an earlier food request             |
| 2026-12-07 | `SOS` / `SAKLOLO` are HELP words; no fuzzy matching of command words                                                     | Panic texts must not land in the inbox; "SAVE" must never be read as SAFE                                   |
| 2026-12-07 | `check_ins.people_count` (1 from the app; the group size from an SMS)                                                    | "LIGTAS 4 Juan Cruz" from a basic phone is four safe people, not one                                        |
| 2026-12-07 | Responders also see requests with no barangay                                                                            | An SMS that named no place belongs to nobody's area — everyone sees it rather than no one                   |
| 2026-12-07 | Reply cap per number per hour skips the reply, never the command                                                         | Protects credits from a stuck phone without dropping an emergency                                           |
| 2026-12-07 | Webhook auth: shared token or the gateway's HMAC signature; open only outside production                                 | Signature keeps the secret out of URLs and logs; token works with any gateway                               |
| 2026-12-07 | Unknown-number replies: Tagalog if the text has Tagalog words, else English; Bisaya → English for now                    | Most texts will be Tagalog/Taglish; Bisaya replies need a native speaker (Q4)                               |
| 2026-12-07 | Development "Try a text" box (admins, refused in production)                                                             | The whole SMS flow can be tested without a phone or SIM                                                     |
| 2026-12-07 | Alerts always show in the app; SMS is an option per alert                                                                | The app copy is free and works offline; texts cost money and reach basic phones                             |
| 2026-12-07 | Preview is a separate call; send recounts recipients in the transaction                                                  | The admin sees cost and exact text first; the texts go to who is registered at that moment                  |
| 2026-12-07 | One alert text per number, language of the profile updated last                                                          | Family phones are common — the same alert three times wastes money and annoys                               |
| 2026-12-07 | STOP (from the phone) beats the app checkbox; only REG from the phone lifts it                                           | The person holding the number decides; an app user can't re-subscribe someone else's phone                  |
| 2026-12-07 | Alert SMS prefixed with the org name, forced to GSM-7, max 450 chars                                                     | People must know who sent it; one emoji would triple the cost                                               |
| 2026-12-07 | Bulk provider called once per distinct text (500 numbers), replies before alerts                                         | Semaphore allows 120 calls/min; a town-wide alert must not delay someone's HELP reply                       |
| 2026-12-07 | Withdraw instead of delete; cancels unsent texts                                                                         | Audit trail stays; a wrong alert stops spreading as fast as possible                                        |
| 2026-12-07 | Alerts tab for all staff (form for admins only)                                                                          | Responders repeat alerts to people on the ground and need to see what was said                              |
| 2026-12-07 | Resident home: newest alert in full, older ones folded                                                                   | Request Help must stay near the top of the screen                                                           |
| 2026-12-07 | Audit of a broadcast stores text and counts, never the numbers                                                           | The numbers are already in `sms_messages`; the audit log shouldn't copy personal data                       |
| 2026-12-07 | `/bootstrap` cache keeps the serialized JSON + ETag; 304 answered from memory                                            | In a reconnect storm most phones already have the data; answering them must cost nothing                    |
| 2026-12-07 | Load test in k6 **and** plain Node (same scenario module)                                                                | k6 for the real staging test; Node for a check with nothing to install                                      |
| 2026-12-07 | Strict CSP without `'unsafe-inline'`; map CSS as a file, markers built with the DOM                                      | The staff session token is in IndexedDB; the CSP is what keeps injected scripts out                         |
| 2026-12-07 | Security headers generated at build (`_headers`) from the same `VITE_*` variables                                        | The policy always matches the API and tile hosts the build uses; testable with `vite preview`               |
| 2026-12-08 | Privacy notice v2: text alerts, processors, data on the phone, DPO contact                                               | The app gained SMS alerts and outside processors after v1 was written                                       |
| 2026-12-08 | Changed notice → reminder below the main actions, agree again on the notice page; never blocking                         | Consent must match the current notice, but nothing may stand between a resident and Request Help            |
| 2026-12-08 | DPO contact is an organization setting                                                                                   | Each LGU has its own Data Protection Officer                                                                |
| 2026-12-08 | `db:setup` command for the first organization and admin; password generated and shown once                               | A production API needs its organization and the demo seed refuses production; no passwords in config files  |
| 2026-12-08 | A new screen opens at the top (Back keeps the browser's restore)                                                         | The router kept the scroll position and could open a form half-way down                                     |
| 2026-12-05 | **UI restyled: formal public-service look** (DESIGN §9)                                                                  | User found the first version too childish (emoji, bright blocks)                                            |
| 2026-12-05 | Lucide line icons instead of emoji                                                                                       | Formal, consistent across Android versions; ~3 KB gzip for all icons                                        |
| 2026-12-05 | Only Request Help is a solid red block; I'm Safe outlined; info as a list                                                | Clear priority under stress without everything shouting                                                     |
| 2026-12-05 | Language switch shows EN/TL on phones, full names on wider screens                                                       | Full names cut off the app name at 375 px; screen readers still hear names                                  |
| 2026-12-05 | New navy logo; no red cross anywhere                                                                                     | Matches header; red cross is a legally protected emblem (RA 10072)                                          |

## Follow-ups noted (not urgent)

- [ ] Native-speaker review of Tagalog strings — `apps/web/src/i18n/tl.json` and `staff.tl.json`
      (the Step 7 dashboard and settings text is new and unreviewed), **and the SMS replies in
      `apps/api/src/sms/replies.ts`** — these go to residents' phones.
- [ ] Bundle size: resident JS is **190.7 KB gzipped** after Step 10, 189.5 KB after Step 9, 188.6 KB after Step 8, 188 KB after Step 7 (staff screens, their text and the map are
      separate `staff-*` files, not precached); 189 KB after Step 6, 184 KB after Step 5, 169 KB after Step 3
      (Dexie is most of that increase). Consider `zod/mini` in the browser if Zod turns out to be a big share.
- [ ] Deploy (Cloudflare Pages + API host + Neon) — needs accounts; must happen before any pilot. Every step is
      in [DEPLOYMENT.md](DEPLOYMENT.md), with the pilot checklist.
- [ ] `npm audit`: 4 moderate findings, all in build-only tooling (workbox-build → glob/minimatch).
      Production dependencies: 0. Re-check when upgrading.
- [ ] Add ESLint (currently TypeScript strict + Prettier only).
- [ ] Replace placeholder app name and logo.
- [ ] **Privacy notice text needs review by the LGU's Data Protection Officer** before any pilot
      (`apps/web/src/i18n/*.json` → `privacy.*`, now version `2026-12-v2`). Changing its meaning = bump
      `PRIVACY_NOTICE_VERSION`; people who agreed to an older version are then asked again.
- [ ] Tagalog for the Step 4–5 screens also needs a native-speaker check (incl. the "While you wait" safety tips —
      ideally checked by the MDRRMO too).
- [x] ~~Before production: point `DATABASE_URL` at a managed Postgres and set real admin credentials~~ —
      Step 10: `npm run db:setup` creates the organization and first admin (DEPLOYMENT.md §2).

- [ ] Not built yet (Step 6 scope cut): admin "reopen" of a closed request, un-merge, responder location
      sharing, push notifications to responders for new requests (they poll every 30 s while the list is open).
- [x] ~~Staff session token in IndexedDB needs a strict Content-Security-Policy~~ — Step 10: `_headers` from
      the build, no `'unsafe-inline'`, tile host from `VITE_MAP_TILE_URL`.
- [ ] Data retention job (delete or anonymize texts, help requests and households N days after an incident
      closes) — not built; N is the DPO's decision. The notice already promises it, so until it exists an
      admin must do it by hand.
- [ ] The API trusts exactly one proxy (`trust proxy = 1`, for rate limits by IP). Change it if another proxy
      layer (e.g. Cloudflare in front of the API host) is added.
- [ ] Map tiles: OpenStreetMap's public servers are fine for a pilot's few admins, not for wide use. Before
      scaling, set `VITE_MAP_TILE_URL` / `VITE_MAP_ATTRIBUTION` to a provider or self-hosted tiles.
- [ ] Not built (Step 7 scope cut): export to CSV/PDF for situation reports, per-incident history charts,
      self-service password change for staff (admins set a new one).

- [ ] **SMS gateway before the pilot (Q6):** spare Android phone + prepaid SIM with an unlimited-text
      promo, _SMS Gateway for Android_ installed, cloud or local mode. Set `SMS_PROVIDER=android-gateway`,
      `SMS_GATEWAY_LOGIN/PASSWORD` (and `SMS_GATEWAY_URL` for local mode), register webhooks for
      `sms:received`, `sms:failed` to `https://<api>/api/v1/webhooks/sms/inbound`, and copy the app's
      signing key into `SMS_WEBHOOK_SIGNING_KEY` (preferred over `?token=`, which can end up in proxy logs).
      Keep the phone charging, on Wi-Fi + mobile data, with battery optimisation off for the app. Put the
      number in Settings → Organization so residents see it.
- [ ] **Semaphore:** parameters and response format (single and bulk, up to 1,000 numbers per call) are
      taken from their public docs, not tested against a real account. Verify with a test key and a few
      staff numbers before an alert goes to residents. Then set `SMS_BULK_PROVIDER=semaphore`,
      `SEMAPHORE_API_KEY`, `SEMAPHORE_SENDER_NAME` (registered with Semaphore) and `SMS_COST_PER_SEGMENT`.
- [ ] Bisaya SMS keywords (LUWAS, TABANG) are read, but replies go out in English until a native speaker
      writes Bisaya replies (Q4).
- [ ] **DPO review:** texting SAFE from an unknown number creates a minimal SMS-only resident (number, name
      and barangay as texted, no consent record); REG records consent as `sms:<notice version>`. The full
      text of every SMS is kept in `sms_messages`. Decide a retention period (e.g. delete texts N days after an
      incident closes) — not built yet.
- [ ] Not built (Step 8 scope cut): staff replying to a text by SMS from the inbox (they call instead),
      showing the SMS conversation on a request's page, Bisaya replies.
- [ ] Not built (Step 9 scope cut): alert templates, scheduled alerts, a Bisaya alert version, alerts by
      SMS to numbers that only texted SAFE/HELP (they never asked for alerts — REG is the opt-in).
- [ ] Dev data left in the local database from browser checks: help requests #1166, #1167, #1199
      (a "TULONG REG …" test text was read as HELP), a few SMS-only test residents (0917 000 0101–0104)
      and one withdrawn alert; from Step 10 a "Privacy Test" resident (Poblacion) and a sample DPO contact.
      Delete `apps/api/.data/pglite` and re-run the seed for a clean start.

## Versions at setup (2026-12-05)

Node 24.15 · npm 11.12 · TypeScript 7.0 · Vite 8.4 · React 19.3 · React Router 8.5 · Tailwind CSS 4.3 ·
vite-plugin-pwa 2.0 · i18next 27 / react-i18next 18 · Express 5.3 · Zod 4.6 · tsdown 0.23 · tsx 4.23
