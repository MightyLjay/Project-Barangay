# Project Barangay

Disaster-ready community app for the Philippines that keeps working during typhoons and floods.
Residents mark themselves safe, request help, and find evacuation centers — even offline or by SMS.
Barangay/LGU/NGO staff coordinate the response from a dashboard.

- **Design** (roadmap, schema, API, SMS format, offline sync): [docs/DESIGN.md](docs/DESIGN.md)
- **Progress, decisions, open questions:** [docs/PROGRESS.md](docs/PROGRESS.md)
- **Putting it online, load test, pilot checklist:** [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

## Requirements

- Node.js **22.22+** (developed on Node 24)
- npm 10+

## Getting started

```bash
npm install        # installs all three workspaces
npm run dev        # API on http://localhost:3000 + web on http://localhost:5173
```

Open http://localhost:5173. The web dev server forwards `/api/*` to the API, so no CORS setup is needed locally.

## Scripts (run from the repo root)

| Command                             | What it does                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`                       | Start API (auto-restarts on change) and web app (hot reload) together          |
| `npm run typecheck`                 | TypeScript check for every workspace                                           |
| `npm run build`                     | Production build of web (`apps/web/dist`) and API (`apps/api/dist/server.mjs`) |
| `npm run format`                    | Format everything with Prettier                                                |
| `npm run preview -w @barangay/web`  | Serve the production web build on http://localhost:4173                        |
| `npm run icons -w @barangay/web`    | Regenerate PWA icons from `apps/web/public/logo.svg`                           |
| `npm test -w @barangay/api`         | API tests (real API + in-memory Postgres)                                      |
| `npm run db:setup -w @barangay/api` | Create a real organization and its first admin (once per new database)         |
| `node loadtest/run.mjs`             | Reconnect-storm load test against the local API (k6 version: `loadtest/`)      |

## Testing offline behaviour

The service worker is **only active in the production build**, not in `npm run dev`.

1. `npm run build`
2. Start the API: `npm run dev -w @barangay/api`
3. Start the built web app: `npm run preview -w @barangay/web` → open http://localhost:4173
4. Wait for "Ready to use even without internet."
5. Stop the API → reload: the app still opens and shows the "No connection" banner.
6. Stop the preview server too (or Chrome DevTools → Network → Offline) → reload: the app still opens.

## Structure

```
apps/
  api/        Express 5 + TypeScript REST API          (@barangay/api)
  web/        React + Vite PWA for residents and staff  (@barangay/web)
packages/
  shared/     Constants and Zod schemas used by both    (@barangay/shared)
docs/
  DESIGN.md   The design — read this first
  PROGRESS.md Where we are, decisions, open questions
  DEPLOYMENT.md Hosting, settings, load test, pilot checklist
loadtest/     5,000-phone reconnect test (k6 + plain Node)
```

## Environment variables

Copy the examples if you need to change anything — every value has a development default.

- `apps/api/.env.example` → `apps/api/.env`
- `apps/web/.env.example` → `apps/web/.env.local`
