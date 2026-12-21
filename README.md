# AfyaField

An **offline-first field-visit logger for community health workers (CHWs)** — built to
work with no connectivity on a shared low-end Android phone, and to sync safely when a
signal returns. The device is the source of truth; the network is reconciliation.

> Portfolio project, built in public, phase by phase. Synthetic data only — not for real
> patient records.

**Status:** scaffolding (Phase 0). This repo is being built from scratch; see
`docs/PHASES.md` for the roadmap and `docs/STATE.md` for exactly where it is now.

**Live demo:** _coming in Phase 1_ · **Demo video:** _coming in Phase 5_

## What it is

CHWs record maternal & child health visits where the network is weak or absent. Paper is
lost and late; apps that assume connectivity lose data. AfyaField captures reliably offline
and reconciles without silently overwriting anyone's work. The engineering interest is the
sync: client-generated IDs, an outbox queue, idempotent push, incremental pull, and
last-write-wins with a conflict flag.

## Intended stack

React 19 · Vite · TypeScript · Ant Design · Dexie (IndexedDB) · PWA · Node 20 · Express ·
Prisma · PostgreSQL · Zod · deployed on GCP (Cloud Run, Cloud SQL, Firebase Hosting).

## Docs

- `docs/PRD.md` — what's in and out of scope (the contract)
- `docs/PHASES.md` — the phased roadmap
- `docs/STATE.md` — where the build is right now
- `docs/DECISIONS.md` — why the key choices were made
- `docs/deployment-gcp.md` — deployment constraints

_Run instructions, architecture diagram and the live link land here as the build
progresses._
