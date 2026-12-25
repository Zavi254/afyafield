# AfyaField

An **offline-first field-visit logger for community health workers (CHWs)** — built to
work with no connectivity on a shared low-end Android phone, and to sync safely when a
signal returns. The device is the source of truth; the network is reconciliation.

> Portfolio project, built in public, phase by phase. Synthetic data only — not for real
> patient records.

**Status:** scaffolding (Phase 0). This repo is being built from scratch, one reviewable
step at a time.

**Live demo:** _coming in Phase 1_ · **Demo video:** _coming in Phase 5_

## What it is

CHWs record maternal & child health visits where the network is weak or absent. Paper is
lost and late; apps that assume connectivity lose data. AfyaField captures reliably offline
and reconciles without silently overwriting anyone's work. The engineering interest is the
sync: client-generated IDs, an outbox queue, idempotent push, incremental pull, and
last-write-wins with a conflict flag.

## Intended stack

React 19 · Vite · TypeScript · Mantine · Dexie (IndexedDB) · PWA · Node 20 · Express ·
Prisma · PostgreSQL · Zod · deployed on GCP (Cloud Run, Cloud SQL, Firebase Hosting).

## Running it locally

A pnpm workspace with three packages: `web` (the PWA), `api` (the server), `shared` (the
Zod schemas + types both apps import — never redefined in either).

```bash
corepack enable && corepack prepare pnpm@9.15.0 --activate   # one-time, if pnpm isn't installed
pnpm install
pnpm dev
```

`pnpm dev` runs `api` and `web` together. The api currently needs no database (Phase 0 —
no Prisma migration has run yet); `web` serves at Vite's default dev URL. `api/health`
responds `{"status":"ok"}` once the server is up.

```bash
pnpm typecheck   # type-check every package
pnpm test        # run all tests
pnpm build       # build every package
```

_Architecture diagram and the live link land here as the build progresses._
