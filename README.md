# AfyaField

An **offline-first field-visit logger for community health workers (CHWs)** — built to
work with no connectivity on a shared low-end Android phone, and to sync safely when a
signal returns. The device is the source of truth; the network is reconciliation.

> Portfolio project, built in public, phase by phase. Synthetic data only — not for real
> patient records.

**Status:** Phase 1 complete — real backend, database and a live deploy. Phase 2
(offline-first UI on IndexedDB) is next.

**Live demo:** [afyafield.steveotianga8991.workers.dev](https://afyafield.steveotianga8991.workers.dev)
· **Demo video:** _coming in Phase 5_

## What it is

CHWs record maternal & child health visits where the network is weak or absent. Paper is
lost and late; apps that assume connectivity lose data. AfyaField captures reliably offline
and reconciles without silently overwriting anyone's work. The engineering interest is the
sync: client-generated IDs, an outbox queue, idempotent push, incremental pull, and
last-write-wins with a conflict flag.

## What works today

- **API** (Express 5 + TypeScript + Prisma 7 + PostgreSQL): `POST /auth/login` (argon2,
  JWT, constant-time for unknown emails), `POST /devices` (a physical device can be shared
  by several CHWs), `GET /health`. Every request body is validated with the shared Zod
  schemas and every query is scoped to the authenticated CHW.
- **Web** (React 19 + Vite + Mantine + vite-plugin-pwa + Dexie): an installable PWA shell
  with a live online/offline indicator. The Dexie schema exists; the visit-logging UI is
  Phase 2.
- **Shared**: one package of Zod schemas and types imported by both apps, so the client and
  server cannot drift on record shapes.

## Stack

React 19 · Vite · TypeScript · Mantine · Dexie (IndexedDB) · PWA · Node 20 · Express ·
Prisma · PostgreSQL · Zod · argon2 · JWT.

## How it is deployed

- **API + database:** a single small DigitalOcean Droplet running Docker Compose —
  Postgres, the API (multi-stage, non-root image) and Caddy as the reverse proxy, which
  obtains and renews a real Let's Encrypt certificate automatically. All containers restart
  on boot. Only ports 22, 80 and 443 are open; Postgres is reachable only from the box
  itself (via SSH tunnel for admin).
- **Web:** static build served by Cloudflare, auto-deployed from `main`.
- The production compose file, Caddyfile and an env template live in [`deploy/`](deploy/).
  Real secrets exist only in an untracked `deploy/.env` on the server.

## Running it locally

A pnpm workspace with three packages: `web` (the PWA), `api` (the server), `shared` (the
Zod schemas + types both apps import — never redefined in either).

```bash
corepack enable && corepack prepare pnpm@9.15.0 --activate   # one-time, if pnpm isn't installed
pnpm install
docker compose up -d db                  # local Postgres (dev-only credentials)
cp .env.example api/.env                 # then set a real JWT_SECRET
cd api && pnpm exec prisma migrate deploy && pnpm exec prisma db seed && cd ..
pnpm dev
```

`pnpm dev` runs `api` (port 4000) and `web` (Vite's default dev URL) together. The seed
creates one synthetic demo CHW, `demo.chw@afyafield.test` / `AfyaDemo!2026`.
`GET /health` responds `{"status":"ok"}` once the server is up.

```bash
pnpm typecheck   # type-check every package
pnpm test        # run all tests
pnpm build       # build every package
```

_Architecture diagram lands here as the build progresses._
