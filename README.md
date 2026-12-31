# AfyaField

An offline-first field-visit logger for community health workers (CHWs). It is built to
keep working with no connectivity on a shared, low-end Android phone. The device is the
source of truth; the network is an occasional reconciliation.

**Status:** Phase 2 complete (offline-first local app, installable PWA). Sync is the next
phase: it is named and designed, and it is not built yet. Nothing a user enters currently
leaves the phone.

**Live demo:** [afyafield.steveotianga8991.workers.dev](https://afyafield.steveotianga8991.workers.dev)

> Portfolio project. All data is synthetic. Do not enter real patient information.

## What it is

CHWs record maternal and child health visits where the network is weak or absent. Paper is
lost and late, and apps that assume connectivity lose data. AfyaField records visits on
the device first. The engineering interest is the write path and, in the next phase, the
sync: client-generated IDs, an outbox queue, idempotent push, incremental pull, and
last-write-wins with a conflict flag.

## What works today

- **Sign in once, then work fully offline.** Login needs the network one time. After
  that the app opens without a connection, even if the cached token has expired. A
  password is never stored.
- **Households, people and visits, on the device.** Create and edit households, people
  (mother or child) and visits (weight, MUAC, danger signs, notes). Everything is stored
  in IndexedDB through Dexie, and the UI reads from it with live queries. Visit history
  appears on each person. Odd weight or MUAC values raise a soft warning, never a block.
- **Atomic record plus outbox write.** Every save writes the record and exactly one
  outbox operation in a single IndexedDB transaction, with no network call in the path.
  Either both exist or neither does.
- **Per-CHW data scoping on a shared phone.** Several CHWs can use one install. Every
  local row carries the CHW it belongs to, every read is filtered by it, and logging out
  or switching deletes nothing.
- **Installable PWA.** Web manifest with PNG and maskable icons, and a service worker
  that precaches the app shell so a hard refresh works with no signal.
- **Pending-changes counter.** The header shows how many of your changes are waiting to
  sync. Today that number only goes up, because nothing is sent yet.
- **API** (Express 5, TypeScript, Prisma 7, PostgreSQL): `POST /auth/login` (argon2, JWT,
  same cost for unknown emails and wrong passwords), `POST /devices` (a physical device
  can be shared by several CHWs), `GET /health`. Request bodies are validated with the
  shared Zod schemas and queries are scoped to the authenticated CHW. The web app does not
  call `/devices` yet.
- **Shared schemas.** One package of Zod schemas and types is imported by both apps, so
  the record shapes cannot drift between client and server.

## How to try it

The demo account is **synthetic and public**. Anyone can sign in with it, and the data is
fake. Do not put anything real in it.

- Email: `demo.chw@afyafield.test`
- Password: `AfyaDemo!2026`

1. Open the [live demo](https://afyafield.steveotianga8991.workers.dev) with a network
   connection.
2. Sign in once with the demo account. Reload the page once so the service worker takes
   control and the app shell is cached.
3. Install it: Chrome on Android, menu then "Install app" or "Add to Home screen". On
   desktop Chrome, use the install icon in the address bar. On iPhone, Safari then Share
   then "Add to Home Screen".
4. Turn on airplane mode, force-quit the app, and open it from the home-screen icon.
5. Add a household, add a person to it, and record a visit. Each save is instant, and the
   pending counter in the header goes up by one per save. Close and reopen the app; the
   records and the count are still there.

Signing out then signing back in needs a connection, because the password is only checked
by the server. The app warns about this when you try to log out while offline.

## What is deliberately not built yet

- **Sync push and pull.** The outbox fills but never drains. This is the next phase, and
  the protocol is designed (idempotent op ids, versions, last-write-wins with a conflict flag). Building the local write path first meant it could
  be tested on its own.
- **Conflict detection and resolution UI.** It only makes sense once there is a server
  copy to conflict with.
- **Photo per visit.** Cut to keep the first release small. It also needs a decision on
  how bytes are uploaded, which belongs with sync.
- **GPS capture.** Cut for the same reason. The schema field exists and the form does not
  set it.
- **Storage-quota handling.** Not implemented. A full disk surfaces as an ordinary
  failed write, which the transaction rolls back cleanly, but the user gets no
  tailored message.
- **Multi-device.** Pull and per-device registration come with sync. A second device
  cannot see the first device's records yet.
- **Delete.** The schema supports soft deletes, but there is no delete UI.

## Run it locally

A pnpm workspace with three packages: `web` (the PWA), `api` (the server) and `shared`
(the Zod schemas and types both apps import).

```bash
corepack enable && corepack prepare pnpm@9.15.0 --activate   # one time, if pnpm is not installed
pnpm install
docker compose up -d db                  # local Postgres (dev-only credentials)
cp .env.example api/.env                 # then set a real JWT_SECRET
cd api && pnpm exec prisma migrate deploy && pnpm exec prisma db seed && cd ..
pnpm dev
```

`pnpm dev` runs the API on port 4000 and the web app on Vite's default dev URL. The seed
creates the synthetic demo CHW above. `GET /health` returns `{"status":"ok"}` once the
server is up. Node 20 or newer is required for the API. The web test runner (Vitest 5)
needs Node 22.12 or newer.

To test the service worker you need a production build, because it is not registered in
dev:

```bash
VITE_API_URL=http://localhost:4000 pnpm --filter @afyafield/web build
pnpm --filter @afyafield/web preview     # serves on http://localhost:4173
```

`VITE_API_URL` is read at build time, so set it when you build, not when you preview. The
API must also allow the preview origin: set `CORS_ORIGIN` in `api/.env` to include
`http://localhost:4173` (comma-separated for several origins).

## Tests

```bash
pnpm test        # run all tests
pnpm typecheck   # type-check every package
pnpm build       # build every package
```

The tests that exist are in `web`: the write path (atomicity, ordering, validation, CHW
isolation), the session helpers, the schema upgrade path and the form-to-record logic.
They run against an in-memory IndexedDB. The `api` package has no automated tests yet;
its endpoints have been checked by hand. Browser-level offline end-to-end specs are not
written.

## Repo layout

```
web/      React 19 + Vite + Mantine PWA; Dexie schema, write path, session, screens
api/      Express + Prisma + PostgreSQL; login, device registration, Dockerfile
shared/   Zod schemas and types used by both apps (the single source of record shapes)
deploy/   Production Docker Compose, Caddyfile and env template for the server
```

## Stack

React 19, Vite, TypeScript, Mantine, Dexie (IndexedDB), vite-plugin-pwa (Workbox),
Node, Express, Prisma, PostgreSQL, Zod, argon2, JWT.

## Deployment

- **API and database:** one small virtual server running Docker Compose: Postgres, the
  API (multi-stage, non-root image) and Caddy as the reverse proxy, which obtains and
  renews a Let's Encrypt certificate automatically. Containers restart on boot. Only
  ports 22, 80 and 443 are open, and Postgres is bound to the machine's loopback
  interface only.
- **Web:** a static build served by Cloudflare Workers static assets, deployed from
  `main`, with a single-page-app fallback.
- The production compose file, Caddyfile and an env template are in [`deploy/`](deploy/).
  Real secrets exist only in an untracked env file on the server. About $6 a month in
  total.

## Known limitations

- **iOS Safari may evict local data.** Safari can clear IndexedDB for web apps that have
  not been opened for a while, and offers no background work. Until sync exists, that
  data lives only on the device. A real deployment would need to request persistent
  storage and sync promptly.
- **The session token is stored in IndexedDB.** The browser can read it, so a cross-site
  scripting bug could steal it. This is a known trade-off of a cross-origin bearer-token
  design; the production fix is short-lived access tokens plus an httpOnly refresh cookie on a same-site domain. No
  password is stored, and the token only matters at sync time.
- **Low-end Android performance is not profiled.** The installed app has felt slow per
  action on one real Android phone while the desktop install is fast. The main bundle is
  large (roughly 800 kB before compression) and the cause has not been measured.
- **No sync means no backup.** Clearing site data or losing the phone loses unsynced
  records.
- **Demo API is a single small server.** No redundancy, rate limiting or monitoring.
