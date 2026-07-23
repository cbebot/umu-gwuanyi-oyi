# Umu Gwuanyi Oyi — Phase 1: Data Foundation (Design Spec)

- **Project:** Umu Gwuanyi Oyi Community Heritage Platform
- **Phase:** 1 of ~10 — the Data Foundation
- **Date:** 2026-07-23
- **Author:** Onah Chukwuemeka Henry (owner) with Claude
- **Status:** Draft for owner review
- **Source of truth for the lineage:** `docs/source/umu-oyi-final.txt` (extracted from the 2015 handwritten family history, 23 pages)

---

## 1. Purpose and scope

This is the first buildable slice of the platform. Following the build order in the brief (§7) and the owner's V3 principle — *foundation before brilliance* — Phase 1 delivers the **data layer that everything else stands on**, and nothing more.

The milestone is deliberately provable:

> A fresh clone → `pnpm setup` → a **seeded, RLS-protected, fully-tested lineage database** with a **provably-correct relationship engine**. No application UI yet.

If this foundation is right, every later phase (tree, relationship engine UI, claim flow, groups, restricted knowledge) inherits correctness and security. If it is wrong, every layer above inherits the error. That is why it comes first and alone.

### In scope for Phase 1

1. Project rails (§10) — the minimum repo, tooling, and local Supabase stack to host the rest.
2. The relational schema for the polygamous, mother-house lineage (§4).
3. Generation computation and the dual-root question (§5).
4. Graph functions in Postgres — ancestors, descendants, lowest common ancestor, relationship path (§6).
5. The relationship engine's translation layer in TypeScript — three registers plus the marriage advisory (§7).
6. Row-Level Security posture, helpers, and policies, tested with synthetic tokens (§8).
7. The import pipeline — human-readable intermediate → validator → deterministic seed (§9).
8. The **real lineage** seeded from the source document (§9.4).
9. The test suites that make all of the above *proof, not hope* (§11).

### Explicitly NOT in Phase 1 (deferred to later phases, listed in §13)

- Any visual UI: the lineage tree, person pages, "My Place in the Line". (Phase 3)
- Authentication UI, OTP, the claim/verification flow. (Phase 4 — but the RLS boundary it will plug into is built and tested now.)
- Groups/spaces, restricted-knowledge classification, encryption, quorum recovery. (Phase 5)
- Traditions/voice, meetings/treasury, maps, dashboards, notifications. (Phases 6–9)
- The design token pipeline and bespoke fonts beyond a stub. (Phase 2)
- Any cloud connection — Supabase project or Vercel. Local-only until the owner authorises going live (brief §10.5).

---

## 2. What the source record actually contains (ground truth)

The schema is dictated by the real document, not by assumptions. Key structural facts, verified by reading `docs/source/umu-oyi-final.txt`:

- **Descent of the kindred:** Areji Amoke (founder of Amama) → Onazi (Onazi Ishinyi) → Onye-ukwunna → **Ugwuanyi Oyi** → his two sons **Ezugwu Nwa Aroke** and **Ori Nwa Egwu**. The document records **six generations of Umu Oyi** (numbered from Ezugwu Nwa Aroke's generation as the "First"), with the seventh being born now.
- **The wider Amama structure** (to be representable so the tree can grow outward later): Areji → Ezeokegbe (→ Ukwumma → Ezugwu; Ugwuanyi → Ugwuegbe, Ozaku) and Onazi (→ Ubogbu → Egwu Nwa Udeles; Onye-ukwunna → Ugwuanyi Oyi, Ngwoke Oyi). Ngwoke Oyi → Arua, Egwu, Ugwu Ngwoke Oyi.
- **Polygamy is common and central.** Men with 1, 2, 3, and 4 wives all appear (e.g. Ori's son Ezugwu Nwa Egwu — three wives; Ugwu Onah — four wives named). Children are **grouped by mother** ("Children of Nneze Echegi", "Mama Lolo's children", "Children of Nkwo Ezema").
- **Birth order is the father's ordering across all his houses**, not per wife. Onah's sons are labelled FIRST → SEVENTH son spanning both his wives' houses. This is the single most important schema consequence: `birth_order` belongs to the person (ordered among the father's sons); the mother-house is an independent axis. Together they produce **nwanne** (same mother) vs. **same-father-different-mother** (nwanna / half-sibling).
- **Names never uniquely identify a person.** Lineage names are patronymic chains ("Onah Nwa Ezugwu Nwa Aroke" = Onah, child of Ezugwu, child of Aroke). The record contains repeated names across the tree (two "Sunday Ori Nwa Egwu", two "Nnaemeka Onah") and — critically — **two siblings both named "Ogechukwu Enete"** listed consecutively. Disambiguation must always use father + mother-house + generation + birth order + living/late, never the bare name.
- **Partial and imperfect records are part of the truth and must be preserved, not cleaned:**
  - Unnamed **TWINS ("names not yet received")** under Linus Ezugwu.
  - **LATE Juliet Ezugwu** — a deceased entry inline.
  - Blank wife (`HE MARRIED ONE WIFE: ––`) and blank children entries.
  - One internal contradiction in the source: Ugwu Onah is described as marrying "three wives" but four are named. **Seed as written; flag as a gap. The elders adjudicate, not the software.**
- **Titles appear inline:** Chief (Bartholomew, Livinus, Albert), Lolo (Lolo Duhu Ezema, Mama Lolo), Ishiwu (Ani nwa Onah — "Ishiwu Amama").
- **Wives are recorded by name and maiden family** (Ezema, Asogwa, Ozioko, Ngwu, Attama, Amoke, Obayi, Eze, Ishiwu, Oyelu, Osai, Ngwoke, Aroh, Amuta, Oyibo, Ezeaku, …), often without any further detail. Wives must be storable as a name + maiden family even when no full person record exists yet.
- **Alternate/English names** appear in parentheses and become `other_names`: "Gabriel (Egwu)", "Nwabueze (Samson)", "Monica (Nkwoja) Ishiwu", "Ugwuja (Agbara)".

---

## 3. Architecture at a glance

```
 repo (pnpm monorepo, local-only)
 ├─ apps/web            Next.js (App Router, TS)  — skeleton only in Phase 1
 ├─ packages/kinship    Pure TS relationship-term engine (+ Vitest suite)
 ├─ packages/tokens     Design-token pipeline (STUB in Phase 1, real in Phase 2)
 ├─ supabase/
 │  ├─ migrations/      Forward-only SQL: schema, functions, RLS
 │  ├─ seed.sql         Generated from the intermediate lineage data
 │  └─ tests/           pgTAP / SQL RLS tests
 ├─ data/lineage/       Human-readable intermediate (JSON) — the real family
 ├─ scripts/            import/validate/seed-gen/verify, setup
 ├─ docs/
 │  ├─ source/          Raw + extracted family history (GIT-IGNORED, private)
 │  └─ superpowers/specs/  this document
 └─ tooling config      eslint, prettier, tsconfig, vitest, CI
```

**Division of labour, by design:**

- **Postgres owns graph traversal.** Recursive ancestor/descendant walks and lowest-common-ancestor are one indexed query each — no N+1, no shuttling the whole tree to the client. Functions are `stable`/`security definer` where needed and covered by RLS-aware wrappers.
- **TypeScript owns kinship-term translation.** Turning a path shape into *nwanne / nwanna / first cousin once removed / ọkpara* is pure logic. It deserves a fast, exhaustive unit-test suite and trivial Igbo⇄English toggling, so it lives in `packages/kinship` and never in SQL.
- **RLS is the security boundary, built and tested before the login UI exists.** Policies are proven against synthetic JWT claims now; Phase 4 auth plugs into an already-hardened boundary rather than bolting security on afterwards.

---

## 4. The schema — the mother-house model

All member-data tables have RLS **enabled and default-deny** from creation (brief §10.2). UUID primary keys (`gen_random_uuid()` for app inserts; deterministic UUIDv5 from a slug for seed rows so reseeds are stable). `created_at`/`updated_at` timestamps everywhere; `updated_at` maintained by trigger.

### 4.1 Enumerated types

| Enum | Values | Notes |
|---|---|---|
| `sex` | `male`, `female`, `unknown` | Unknown allowed for partial records. |
| `life_status` | `living`, `late`, `unknown` | **Single source of truth** — replaces the brief's overlapping `is_living` + `status` to avoid a duplicated concept (owner's V3 rule). `is_living` is a derived view, never stored twice. |
| `date_precision` | `exact`, `year`, `unknown` | Many dates are a year or absent. |
| `verification_status` | `verified`, `pending`, `disputed` | On `person` and on `parent_child` edges. |
| `marriage_type` | `traditional`, `church`, `court`, `unknown` | Default `unknown`. |
| `union_status` | `active`, `ended`, `widowed`, `unknown` | |
| `parentage_type` | `biological`, `adopted`, `fostered` | Default `biological`. |
| `member_role` | `child`, `member`, `family_head`, `elder`, `admin`, `developer` | `elder` carries admin powers per brief §6 ("elder/admin"). **`developer`** is the platform superadmin/steward — highest trust, sees everything, can resolve anything, and is itself fully audited (§8.1). Used by the account stub for RLS testing now; real accounts in Phase 4. |

### 4.2 Tables

**`branch`** — the forking lineage (Umu Oyi and the wider Amama structure)
- `id`, `name` (e.g. "Umu Gwuanyi Oyi"), `slug`, `display_name`, `parent_branch_id` (self-ref, nullable), `founder_person_id` (nullable fk → person), `is_primary` (bool — Umu Gwuanyi Oyi), `description`, `created_at`.

**`person`** — the people
- `id`
- `given_names` (text) — "Gabriel", "Nnaemeka Kingsley"
- `lineage_name` (text) — "Onah Nwa Ezugwu Nwa Aroke"
- `other_names` (text[]) — baptismal/English/alternate ("Egwu", "Samson", "Josephine")
- `display_name` (text) — best full display string (stored, chosen at import)
- `name_search` (maintained by trigger, or a generated column over an **immutable** `unaccent` wrapper — plain `unaccent()` is only `stable` and cannot be used in a generated column directly) — NFC-normalised, diacritic-folded, lower-cased concatenation of names, for diacritic-insensitive search ("ugwu" matches "Ụgwụ")
- `sex` (`sex`)
- `birth_date` (date, nullable), `birth_year` (int, nullable), `birth_precision` (`date_precision`)
- `death_date` (date, nullable), `death_precision` (`date_precision`)
- `life_status` (`life_status`)
- `birth_order` (int, nullable) — order among the **father's** sons
- `birth_order_label` (text, nullable) — "FIRST SON", verbatim from the record
- `generation_number` (int, nullable) — computed and maintained (§5), never hand-typed
- `biography`, `occupation`, `current_city`, `current_country` (all nullable)
- `is_founder` (bool) — Areji Amoke and structural progenitors
- `verification_status` (`verification_status`, default `verified` for seeded historical record, `pending` for later submissions)
- `data_source` (text) — informant / oral testimony attribution
- `photo_path` (text, nullable) — Storage object ref (bucket defined as config later)
- `notes` (text) — free field for source annotations ("names not yet received")
- `created_by` (nullable fk → member), `created_at`, `updated_at`
- **Constraint:** `given_names` or `lineage_name` must be non-empty (a name-only record is valid; a fully empty one is not).

**`person_title`** — titles are many-per-person and time-bound
- `id`, `person_id` (fk), `title` (text — chief/lolo/onyishi/ishiwu/ọkpara/ada/other), `title_note`, `conferred_year` (nullable), `is_current` (bool).

**`union`** — a marriage (a man may have many; **never a `spouse_id` on person**)
- `id`, `husband_id` (fk → person)
- `wife_id` (fk → person, **nullable**) — wives often have no full record yet
- `wife_display_name` (text) — always captured ("Lolo Duhu Ezema")
- `wife_maiden_family` (text, nullable) — "Ezema", "Asogwa"
- `wife_order` (int) — first wife, second wife … (order among the husband's wives)
- `marriage_type` (`marriage_type`), `status` (`union_status`), `notes`
- **Constraint:** identified by `wife_id` OR `wife_display_name`.

**`house` / `usokwu`** — a wife's house within the compound (one per union; the cultural crux)
- `id`, `union_id` (fk, unique), `husband_id` (fk, denormalised for query convenience), `mother_id` (fk → person, nullable), `mother_display_name` (text), `house_name` (text, nullable — "Mama Lolo's children"), `house_order` (int, mirrors `wife_order`).

**`parent_child`** — the edges of the graph
- `id`, `child_id` (fk → person), `father_id` (fk → person, nullable), `mother_id` (fk → person, nullable), `house_id` (fk → house, nullable), `parentage_type` (`parentage_type`), `verification_status` (`verification_status`)
- **Constraints:** `child_id` not null; unique `(child_id, father_id, mother_id)`; a child may have at most one non-disputed biological father edge and one biological mother edge (enforced by partial unique index). Disputes (two versions preserved) are modelled later via `verification_status = disputed` + a `dispute` table (Phase 4/5); Phase 1 leaves the column and the room.

**`member`** — account stub (real accounts in Phase 4; here it exists so RLS is testable)
- `id` (uuid — will equal `auth.users.id` in production), `person_id` (fk, nullable — the claimed record), `role` (`member_role`), `is_verified` (bool), `phone` (text, nullable), `created_at`.
- Phase 1 seeds a handful of synthetic members (anon has no row; a verified member; an elder) purely to drive RLS tests.

**`audit_log`** — append-only, from day one (brief: "every change in the audit log")
- `id` (bigserial), `actor_member_id` (nullable), `action` (text), `entity_type` (text), `entity_id` (uuid), `before` (jsonb), `after` (jsonb), `data_source` (text), `created_at`.
- A generic trigger writes before/after rows for `person`, `union`, `house`, `parent_child`. No deletes/updates permitted on `audit_log` (revoke + policy).

### 4.3 Indexing

- `parent_child(child_id)`, `parent_child(father_id)`, `parent_child(mother_id)` — the traversal hot paths.
- `person(generation_number)`, `person USING gin (name_search gin_trgm_ops)` for search, `person(life_status)`.
- `union(husband_id)`, `house(union_id)`, `house(husband_id)`.

---

## 5. Generation computation and the dual-root question

`generation_number` is **computed and maintained**, never typed (brief §1). Stored (denormalised) rather than recomputed on every read, because the tree must render fast on a cheap phone.

- **Canonical definition:** depth from the true root. A founder (a person with no recorded parent in the graph, `is_founder = true`) is generation 1. Otherwise `generation = min(parent.generation) + 1`.
- **Maintenance:** a `recompute_generations()` SQL function does a bulk recursive update (used by the seed and after imports). Incremental updates on `parent_child` changes recompute the affected subtree via trigger.

**The dual-root nuance (a genuine decision, defaulted here):** the record can be counted two ways — from **Areji Amoke** (village founder, absolute depth) or from **Ugwuanyi Oyi** (the kindred progenitor, which is how the document numbers its "First…Sixth Generation" and how the pride line "you are the Nth generation" reads).

- **Default chosen:** store the absolute `generation_number` from the true root, and compute *"Nth generation of Umu Oyi"* for display as an offset from Ugwuanyi Oyi, because that is the number the community itself uses. The graph functions (§6) can count generations from *any* named ancestor on demand, so "My Place in the Line" (Phase 3) can render either framing without a schema change.
- Recorded as **Open Question 1** for the owner to confirm or overturn.

---

## 6. Graph functions (Postgres, recursive CTEs)

All defined as migrations, indexed, and RLS-aware (they run under the caller's policies unless explicitly `security definer` with internal checks).

- `person_ancestors(p uuid) → (ancestor_id uuid, depth int, via parentage path)` — walks father and mother edges upward.
- `person_descendants(p uuid) → (descendant_id uuid, depth int)`.
- `lowest_common_ancestor(a uuid, b uuid) → (ancestor_id uuid, depth_a int, depth_b int)` — the flagship primitive.
- `relationship_path(a uuid, b uuid) → jsonb` — returns both upward paths to the LCA with, for each hop, the edge type (father/mother), the person, their sex, and the `house_id`, so the TypeScript layer can decide **nwanne** (shared mother-house) vs. **nwanna** (shared father only). This is the boundary that keeps culturally-sensitive logic testable.
- `generations_from(ancestor uuid, p uuid) → int` — supports the dual-root display.

---

## 7. The relationship engine (TypeScript, `packages/kinship`)

Pure functions over the `relationship_path` payload. No database or network access → exhaustively unit-testable.

**Input:** the path payload (both branches to the LCA, edge types, sexes, house ids).

**Output object (all three registers together, per brief §2):**
- `plainPath` — "Your father's father's brother's son."
- `english` — "First cousin once removed."
- `igbo` — the term the elders use, with correct diacritics: `nna`, `nne`, `nwa`, `nwanne` (same-mother sibling), `nwanna` (same father's line), `nna ochie`/`nnanna`, `nne ochie`, `nwa nwa`, `ọgọ`, `ọkpara`, `ada`, `umunna`, `umuada`.
- `commonAncestor` — the named LCA and its generation ("You both descend from Ezugwu Nwa Aroke").
- `degree`, `generationGap` — "he is one generation above you".
- `siblingKind` — explicit `full` (nwanne) vs `paternal_half` (nwanna) vs `unknown_mother`; **never flattened**.
- `marriageAdvisory` — sober, private. If the LCA is within a configurable prohibited degree, returns a quiet advisory (not a label, not a joke). Threshold is data-driven (elders configure later); Phase 1 ships a sensible default and the plumbing.

**Localisation:** the engine returns structured term keys; an Igbo/English resource map renders the display string, so the UI toggle (Phase 3) is free.

---

## 8. Row-Level Security

**Posture:** default-deny on every member-data table; access is granted explicitly (brief §10.2).

**Helper functions (SQL):**
- `current_member()` → the `member` row for `auth.uid()` (null for anon).
- `is_verified()` → boolean.
- `is_elder()` → role in (`elder`, `admin`).
- `is_developer()` → role = `developer` (the platform superadmin — the top of the trust ladder).

**Policies (Phase 1 coarse tiers; the compound restricted-knowledge mechanism is Phase 5):**
- `person`: anonymous may `SELECT` only rows that are safe public ancestors — `is_founder = true` OR (`life_status = 'late'` AND `generation_number ≤ public_ancestor_depth`) — and only non-private columns via a view (no contact detail). Verified members may read all persons. Elders may read all + write.
- `union`, `house`, `parent_child`: verified members read; anonymous none; elders full.
- `member`, `audit_log`: elders read; members read own row only; anonymous none. `audit_log` is insert-only for the trigger; no update/delete for anyone (not even the developer — the log is immutable).
- **Developer override:** `is_developer()` grants full read/write across every member-data table (a `USING (is_developer())` clause on each policy set). This is the superadmin boundary, seated now so nothing has to be retrofitted later.

**Testing the boundary now (brief §10.3):** RLS tests set `request.jwt.claims` to a seeded member id (anon, verified, elder, **developer**) and assert that a **non-eligible role receives zero rows from the database**, not merely a hidden UI, and that the developer role sees all while its writes land in `audit_log`. This is the most important security test in the phase.

### 8.1 The developer (platform superadmin) tier

The owner requires a **developer portal**: a surface for the developer/steward to see everything, resolve anything, and carry the platform-sensitive operations that must not sit with the elders or ordinary admins. The **portal UI is a dedicated late phase** (§13) — but its foundation is laid here so the trust boundary is correct from the start:

- **Two authority axes, kept separate.** *Cultural* authority (who is verified, what content is restricted, lineage adjudication) belongs to the **elders**. *Platform* authority (security, data integrity, recovery, configuration, backups, key-escrow administration) belongs to the **developer**. The developer can override the cultural axis in a genuine emergency, but that is the exception, not the workflow.
- **God-mode is audited mode.** Every developer read/write of sensitive data and every override is written to the append-only `audit_log`, which even the developer cannot alter. The most powerful account is the most observable.
- **Developer-only operations (scoped in the portal's own phase):** final-resort dispute resolution, account merges/splits, hard record repair, classification overrides, key-escrow / quorum-recovery administration (§11 of the brief), platform configuration, backup/restore and full data export, and audited break-glass support impersonation.
- **Phase 1 delivers only the foundation:** the `developer` role, `is_developer()`, the override policies, and full audit coverage — no portal UI, no god-mode actions yet.

---

## 9. The import pipeline

The point of the pipeline is that the **same path** ingests the sample during development and the real 23-page lineage for launch, with identical validation guarantees — and re-ingests corrections later without hand-editing SQL.

### 9.1 Intermediate format (`data/lineage/*.json`)

Human-readable, nested by family so a person can eyeball it against the document. Temporary string ids (slugs) are resolved to deterministic UUIDv5 at seed time. Shape (abbreviated):

```jsonc
{
  "persons": [
    { "id": "ezugwu-nwa-aroke", "given": "Ezugwu", "lineage": "Nwa Aroke",
      "sex": "male", "generationHint": 5, "titles": [], "dataSource": "2015 family history" }
  ],
  "unions": [
    { "id": "onah-x-lolo-duhu", "husband": "onah-nwa-aroke",
      "wifeDisplay": "Lolo Duhu Ezema", "wifeMaiden": "Ezema", "wifeOrder": 1 }
  ],
  "houses": [
    { "id": "onah-house-lolo", "union": "onah-x-lolo-duhu", "name": "Children of Lolo Duhu" }
  ],
  "children": [
    { "child": "ugwu-onah", "father": "onah-nwa-aroke", "house": "onah-house-lolo",
      "birthOrder": 1, "birthOrderLabel": "FIRST SON" }
  ]
}
```

### 9.2 Validator (`scripts/validate.ts`, Zod + custom checks)

Fails the build on: dangling references (a child/house/union pointing at a missing id); a house whose union's husband ≠ the children's father; a birth-order collision within one father; a fully empty person. **Warns (does not fail) on:** duplicate display names (expected — see the two Ogechukwus), missing dates, blank wife/children (expected partial records). All text normalised to **NFC** on the way in.

### 9.3 Seed generator (`scripts/build-seed.ts`)

Emits idempotent `supabase/seed.sql` with deterministic UUIDv5 ids, then calls `recompute_generations()`. Re-runnable; `supabase db reset` applies migrations then this seed.

### 9.4 The real seed

The lineage in `docs/source/umu-oyi-final.txt` is transcribed into `data/lineage/` during implementation — carefully, generation by generation, preserving every imperfection (unnamed twins, LATE prefixes, the three-vs-four-wives contradiction) with `notes`/gap flags rather than corrections. A verification script (§11) checks the seeded result against the document family-by-family.

---

## 10. Project rails (Section 0)

The minimum to host everything above; all local, no cloud.

- pnpm monorepo; `apps/web` = Next.js App Router + TS skeleton (a single placeholder route is fine — no product UI).
- Supabase local stack: `supabase init`, `supabase/config.toml`, Docker-based Postgres/Auth/Storage/Studio.
- `packages/kinship` (engine + Vitest), `packages/tokens` (stub exporting a handful of CSS vars so the pipeline exists to grow in Phase 2).
- Scripts: **`pnpm setup`** (install → `supabase start` → `db reset` → seed → `gen:types`), `pnpm db:reset`, `pnpm gen:types` (`supabase gen types typescript --local`), `pnpm seed`, `pnpm validate`, `pnpm verify:lineage`, `pnpm test`.
- `.env.example` — every variable documented and empty. `.env.local` git-ignored. `docs/source/` git-ignored (private family data). **No secret, key, project ref, or connection string committed.**
- Tooling: ESLint + Prettier, strict `tsconfig`, Vitest, a lint rule that fails on hard-coded hex colours (forward-looking for Phase 2).
- CI (GitHub Actions, local-equivalent commands): install → lint → typecheck → `supabase db reset` → seed → test. Green required.
- `README.md`: local setup, migration workflow, testing, and the (documented-but-unexecuted) deployment sequence.

---

## 11. Testing — the proof

Nothing in this phase is "done" without green tests.

- **Kinship unit suite (Vitest, real cases from the document):**
  - `Ugwu Onah` vs `Ezugwu Onah` → **nwanne** (both in Lolo Duhu's house).
  - `Ugwu Onah` vs `Ezugwuja Onah` → **nwanna / paternal half-brothers** (Lolo Duhu's house vs Oyimaja Asogwa's house). This pair is the acceptance test for the mother-house distinction.
  - `Ezugwu Nwa Aroke` vs `Ugwu Onah` → grandfather/grandson (**nna ochie / nwa nwa**).
  - A son of `Ugwu Onah` vs a son of `Ezugwu Onah` → **first cousins**, common ancestor **Onah Nwa Aroke** named.
  - A cousin-once-removed pair across generations 4↔5.
  - `unknown_mother` case: two children of `Ezugwu Nwa Aroke` whose mother the record does not split → siblings, mother not recorded (must not be mislabelled nwanne).
- **RLS tests (SQL/pgTAP):** anon sees only founders/public ancestors; verified member sees living persons; a non-member token returns **zero rows** from `union` and `parent_child`; `audit_log` rejects update/delete.
- **Rebuild-from-zero:** `supabase db reset` rebuilds schema + seed with no error (required pre-commit check, brief §10.2).
- **Lineage verification (`pnpm verify:lineage`):** asserts seeded counts per generation and per family match the document; asserts the known imperfections are present and flagged (unnamed twins exist as a gap; LATE Juliet has `life_status = late`).
- **Igbo diacritics:** a test inserts names with `ị ọ ụ ń ṅ` (precomposed and decomposed), asserts NFC storage, and asserts `name_search` matches an accent-stripped query ("Ugwu" finds "Ụgwụ").

---

## 12. Acceptance criteria for Phase 1

- [ ] `pnpm setup` from a clean clone brings the whole local environment up in one command, ending green.
- [ ] `supabase db reset` rebuilds schema + seed from zero, clean.
- [ ] The **real** Umu Oyi lineage is seeded and `pnpm verify:lineage` confirms it matches the document generation-by-generation, imperfections preserved and flagged.
- [ ] A man with four wives (Ugwu Onah) is represented with children grouped under each mother-house, and his sons carry father-level birth order 1..n across houses.
- [ ] The relationship engine passes the full unit suite, distinguishing **nwanne** from **nwanna** and naming the common ancestor.
- [ ] RLS: a non-eligible role returns zero rows from restricted tables, proven against the database.
- [ ] Igbo diacritics store as NFC and search accent-insensitively.
- [ ] No secrets in the repo; `.env.example` complete; `docs/source/` git-ignored.
- [ ] Nothing has touched any cloud service.

---

## 13. Deferred to later phases (traceability)

| Later phase | Deferred item | Phase-1 hook left in place |
|---|---|---|
| 2 Design system | Token pipeline, `oyi-display` font, uli ornaments, `/design` route, diacritic specimen | `packages/tokens` stub; hard-coded-hex lint rule |
| 3 Tree + engine UI | Three tree views, person pages, "My Place in the Line" | Graph functions + kinship engine + generation display offsets |
| 4 Identity | Phone OTP, claim/disambiguate/knowledge-challenge/2-approver vouching | `member` table, RLS boundary, disambiguation-ready schema, audit log |
| 5 Groups & restricted | Umunna/Umuada/wives/youth/age-grades, compound eligibility, encryption, quorum recovery | Default-deny RLS + helper functions to extend |
| 6–9 | Traditions/voice, meetings/treasury, maps, dashboards, notifications | Clean, normalised core to build on |
| Final: Developer portal | Superadmin/steward surface — full visibility, resolve-anything, and platform-sensitive operations above elders/admins (final-resort disputes, record repair, classification overrides, key-escrow & recovery administration, config, backup/restore/export, audited support impersonation). Highest-trust surface; built after the elder/admin dashboard. Gets its own brainstorm → spec → plan when its phase arrives. | `developer` role, `is_developer()`, override policies, and immutable audit-log coverage (all in Phase 1, §8.1) |

---

## 14. Resolved decisions (owner review, 2026-07-23)

1. **Generation framing — Umu Oyi numbering.** Store absolute depth from Areji Amoke internally; **display "Nth generation of Umu Oyi"** counted from Ugwuanyi Oyi, because that is the community's own numbering and how the pride line reads. The graph functions can still count generations from Areji, or any named ancestor, on demand.
2. **Wives in Phase 1 — name + maiden family.** Capture each wife as `wife_display_name` + `wife_maiden_family` (+ optional person row). Full wife person records and the Inyom (wives') space arrive in Phase 5. This matches how the source document records wives.
3. **Fidelity, with excellent stewardship tooling.** Seed the record **exactly as written** — the unnamed twins, the LATE entries, and the "three wives / four named" contradiction — each surfaced as a **flagged gap**, never silently corrected. The software never edits the family's history on its own. *Owner's emphasis:* the elders' and admins' experience of reviewing and perfecting the record must be genuinely excellent — something the community and their admin team will love. Phase 1 therefore carries clean, queryable gap flags and `notes` on the affected rows so that the gaps dashboard, dispute/adjudication, and elder tooling built in later phases (§13) have a first-class foundation to act on. Getting the *stewardship* experience right is treated as a headline goal, not a footnote.
4. **Source privacy — git-ignore raw, keep derived seed.** The raw `docs/source/` history is never committed; the *derived* seed (the same facts, structured) is how the lineage travels with the project. Already configured in `.gitignore`.
5. **Developer portal / superadmin tier (added 2026-07-23).** A top-of-trust `developer` role for the developer/steward, able to see everything and resolve anything, holding platform-sensitive operations that must not sit with the elders or ordinary admins. Cultural authority stays with the elders; platform authority sits with the developer; every developer action is written to the immutable audit log. **Phase 1 seats only the foundation** — the role, `is_developer()`, override policies, and audit coverage (§8.1). The **portal itself is the final phase** (§13), with its own brainstorm and spec when it arrives.

---

*Held to the bar: would the elders of Amama feel their history has been honoured, and could a child of the seventh generation find themselves in it and be proud? The foundation is where that begins — get the house right, and every room built on it stands true.*
