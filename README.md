# Umu Gwuanyi Oyi — Community Heritage Platform

A living digital home for the **Umu Gwuanyi Oyi** kindred of **Amama, in Owere Ede-Oballa,
Nsukka Local Government Area, Enugu State, Nigeria** — an Igbo patrilineal community whose
recorded lineage runs from the founder **Areji Amoke** to the children being born today.

> **On the name "Oyi":** it is a name in the lineage — Ugwuanyi Oyi, son of Onye-ukwunna — and
> not a place. It was mistaken for a local government area early in this build and has been
> corrected. The place is defined once, in `apps/web/app/place.ts`, and every page reads from
> there so it can never drift.

The family history was written by hand in 2015 because the kindred feared losing it. This
platform is where that record stops being fragile.

**Local-first. Nothing connects to a production deployment until the owner authorises it.**

---

## What is built so far

Phase 1 — the data foundation. No product UI yet.

| Area | State |
|---|---|
| Lineage data model (polygamous, mother-house aware) | 8 migrations, verified |
| The recorded lineage, seeded | 264 people so far — a floor, not a total (see below) |
| Relationship engine (`@uoy/kinship`) | 3 registers: plain, English, Igbo |
| Row-Level Security | Default-deny, written as SQL, tested |
| Import pipeline | JSON → validate → deterministic seed |

---

## Prerequisites

- **Node 24+** (`.nvmrc` pins it), **pnpm 9+**
- **Docker** and the **Supabase CLI** — only for the full local stack (auth, storage,
  realtime). The schema, seed and relationship engine are all verifiable without them.

## Quick start

```bash
pnpm setup
```

Installs dependencies, builds the seed, starts the local Supabase stack, applies every
migration, seeds the lineage, generates types, and verifies the result.

**No Docker?** This still works:

```bash
node scripts/setup.mjs --no-db
```

The schema is verified against **PGlite** — Postgres 18 compiled to WebAssembly — which
runs the project's real migrations and real seed in-process. `pnpm setup` also falls back
to this automatically if Docker is unavailable.

---

## The data model, in one page

Western genealogy tools assume monogamous nuclear families. This one does not.

- **`person`** — names, `life_status` (the single source of truth for living/late/unknown),
  `birth_order` and `birth_order_label`, titles, `generation_number` (computed from the
  graph, never typed by hand).
- **`marital_union`** — a marriage. A man may have many. A wife may be recorded by name
  only, because the 2015 record often names her without giving her a record of her own.
- **`house`** (*usokwu*) — a wife's house within a compound. **This is the most important
  structure in the schema.** It is what separates *nwanne* (same mother — the closest bond)
  from children of the same father by different mothers.
- **`parent_child`** — both parents where known, plus the house. Exactly one canonical
  biological edge per child; disputed edges are exempt so both versions of a contested
  parentage survive until the elders adjudicate.
- **`audit_log`** — append-only. Update and delete are rewritten to do nothing, for
  everyone, including the table owner.

### The counts are a floor, never a total

**The seed is not the family.** It is the 2015 document as transcribed, and that document was
already incomplete the day it was finished. Whole households are still to be entered, and many
living members — including the developer — are not in it yet.

So no count is ever hard-coded in the interface or in a test. The UI reads
`apps/web/generated/lineage-stats.json` (written by `pnpm build:seed`) and words every figure as
"recorded so far"; the schema tests compare the database against `data/lineage` rather than against
a fixed number, so adding a household is never a failing build. Once members can register, the live
figure comes from the database and the seed becomes the baseline.

### Two rules that are easy to get wrong

**`birth_order` is the father's ordering across all his houses** — not per wife. Where the
source numbers children only within a wife's house, no `birth_order` is assigned: inventing
one would fabricate a rank that carries real rights in Igbo custom.

**Unknown means unknown.** Roughly 180 people have `sex` or `life_status` of `unknown`
because the record does not state them. These are never inferred from given names; they are
surfaced as gaps for the family to fill.

---

## Working on the schema

Every schema change is a migration. **No schema is ever created by clicking in a dashboard.**

```bash
supabase migration new <name>
# edit supabase/migrations/NNNN_<name>.sql
supabase db reset
pnpm gen:types
```

Migrations are **forward-only**. Never edit one that has already been applied — add a new
one. `pnpm migrate` enforces this: it records a checksum per file and refuses to run if an
applied migration has changed underneath it.

Without Docker, apply the same files to any Postgres:

```bash
SUPABASE_DB_URL=postgres://... pnpm migrate
```

## Working on the lineage data

The transcription lives in `data/lineage/*.json` and is compiled to `supabase/seed.sql`.
Never edit `seed.sql` by hand — it is generated.

```bash
pnpm validate
pnpm build:seed
pnpm verify:lineage
```

Run `SEED_COMPLETE=1 pnpm verify:lineage` to also assert the fidelity facts — the unnamed
twins, the late daughter, the polygamous houses.

Row ids are UUIDv5 over a fixed namespace derived from each row's slug, so reseeding is
stable and a person keeps the same id across rebuilds — deep links and printed charts stay
valid.

---

## Testing

```bash
pnpm test
pnpm test:integration
pnpm lint && pnpm typecheck
```

`pnpm test` requires nothing but Node (69 tests). It runs the real migrations and the real
full seed inside PGlite, so a contributor can prove the data foundation from a clean
clone. It covers the kinship engine, the import pipeline, the transcription's fidelity, and
the full schema.

`pnpm test:integration` needs `SUPABASE_DB_URL`. It is the authoritative RLS proof, because
`auth.uid()` and the `anon`/`authenticated` roles are Supabase's own.

> **Destructive tests refuse to run against a non-local database** unless you set
> `ALLOW_DESTRUCTIVE_TESTS=1`. They insert and delete fixture rows, and the audit log is
> append-only — those entries would permanently pollute the kindred's record of who changed
> their history.

### Igbo typography is tested, not assumed

All stored text is normalised to **NFC**. `Ụ` is one code point (U+1EE4), not `U` plus a
combining dot — the two look identical and compare unequal, so a name typed on a different
keyboard would otherwise never be found. Search is diacritic-insensitive: an elder typing
`ugwu` finds `Ụgwụ`, while the stored name keeps its marks.

---

## Environment

Copy `.env.example` to `.env.local` and fill it in. `.env.local` is git-ignored.
**No secret, key, project ref or connection string is ever committed.**

TLS certificate verification is always on for non-local database connections. Set
`SUPABASE_CA_CERT` to Supabase's CA file for full-chain verification. Verification is never
disabled — encrypting traffic while accepting any certificate is the illusion of security.

---

## Going live — documented, not executed

**Do not run any of this without the owner's explicit authorisation.**

1. **Supabase**
   - `supabase link --project-ref <ref>`
   - `supabase db push` — applies every migration
   - Apply `supabase/seed.sql`
   - Configure auth providers, storage buckets and their policies **as config, not clicks**
   - **Re-verify RLS against the live project with a non-eligible test account.** The check
     is that the database returns zero rows, not that the interface hides them.
2. **Vercel**
   - Import the repository; set environment variables in Vercel, never in the repo
   - Deploy to **preview** first; verify the full acceptance checklist on the preview URL
   - Promote to production only after that passes
3. Custom domain, SSL and analytics after production is verified.
4. **Backups from day one.** Automated daily backups, plus a documented restore. This is a
   community's history; it must never be losable.
5. Final data-integrity pass: `SEED_COMPLETE=1 pnpm verify:lineage` against production.

### Rollback

- **Deployment:** promote the previous Vercel deployment; it is immutable and instant.
- **Database:** restore from the most recent automated backup, then re-apply migrations
  with `pnpm migrate` and re-seed with `pnpm build:seed`. Because ids are deterministic,
  a reseed restores the same rows with the same ids.

---

## Repository layout

```
apps/web/            Next.js skeleton (no product UI yet)
packages/kinship/    the relationship engine — pure TypeScript, no DB access
packages/tokens/     design tokens (Phase 2)
supabase/migrations/ the schema, forward-only
supabase/seed.sql    GENERATED — do not edit
data/lineage/        the transcribed family record
scripts/             validate, build-seed, migrate, verify-lineage, psql, setup
tests/               RLS, graph, diacritics (real DB) + schema (PGlite)
docs/superpowers/    the design spec and the build plan
```

`docs/source/` holds the private 2015 family history. It is **git-ignored and never
committed** — the derived seed lives in the repo, the raw document does not.

---

## The record belongs to the kindred

The data here is Umu Gwuanyi Oyi's own history, held in the community's hands. Living
members' details are visible only to verified, logged-in kin. Children's records are never
publicly indexed. Any member may request correction of their own record, and nothing enters
the verified tree without elder approval.
