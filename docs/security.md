# Security notes

What the protections are, and which warnings are expected.

## The shape of it

The record is protected in three layers, and they fail in this order:

1. **Grants** decide whether a role can reach a table at all. An anonymous
   visitor asking for `parent_child` gets `401 permission denied` — not an
   empty list, a refusal.
2. **Row-level security** decides which rows a reachable table returns.
   Default-deny throughout: a table with RLS on and no matching policy returns
   nothing to anybody.
3. **The application** renders what survives. It never filters for privacy —
   if a name reaches the page, the database decided it should.

Layer 3 is deliberately the weakest, because it is the one most likely to be
changed carelessly. Nothing about who may see what is decided in React.

## The access surface

Pinned by `tests/grants.pglite.test.ts`, which states the whole matrix and
fails on anything not in it — including any new table nobody thought about.

| Table | anon | authenticated |
|---|---|---|
| `person`, `branch`, `community_setting` | SELECT | SELECT, INSERT, UPDATE, DELETE |
| `person_title`, `marital_union`, `house`, `parent_child`, `member`, `question_answer` | — | SELECT, INSERT, UPDATE, DELETE |
| `audit_log` | — | SELECT |
| `membership_claim` | — | SELECT |
| `claim_question` | — | — |
| `schema_migrations` | — | — |

No role holds TRUNCATE, REFERENCES or TRIGGER anywhere.

## Two things that are not obvious

**Supabase gives every new table away.** A hosted project carries
`alter default privileges in schema public grant all on tables to anon,
authenticated, service_role`. Every table created in `public` is handed the
full set — insert, select, update, delete, truncate, references, trigger — the
instant it exists. A migration must explicitly revoke to take it back.
`0014_revoke_default_grants.sql` does that and changes the default for future
tables.

**TRUNCATE is exempt from row-level security.** Policies filter select, insert,
update and delete. Truncate passes straight through. This is why the grant
audit matters independently of the policies, and why
`tests/grants.pglite.test.ts` calls TRUNCATE out on its own line.

The PGlite harness reproduces Supabase's default privileges for exactly this
reason. Without them the test suite is *more locked down* than production, and
a test asserting "this table grants nothing to anon" passes while being false
where it counts. That is not a hypothetical: it is how the `membership_claim`
over-grant reached the live database with a green suite.

## Expected advisor findings

`supabase` security advisors report the following. All are intended.

### INFO — `rls_enabled_no_policy` on `claim_question` and `schema_migrations`

Correct and deliberate. RLS enabled with no policy denies everything, which is
the strongest available state. Neither table is application data:
`claim_question` holds the answers to the membership challenge, and
`schema_migrations` is the repository's own bookkeeping. Adding a policy to
silence the notice would weaken both.

### WARN — `authenticated_security_definer_function_executable` ×5

`claim_search`, `claim_begin`, `claim_questions`, `claim_submit`,
`claim_review` are `SECURITY DEFINER` and callable by signed-in users. That is
the design, not an oversight.

A claimant is by definition not yet verified, so RLS shows them the founders
and the long dead and nothing else — they cannot see the row they are trying to
claim, nor the family facts the challenge is built from. The claim flow has to
reach past the policy that protects the very people it is asking about. Every
one of the five carries its own authorisation check in place of the policy it
steps around:

| Function | What it checks |
|---|---|
| `claim_search` | `auth.uid()` present; ≥3 characters; ≤10 rows; projects name, father, generation and nothing else; hides people already claimed |
| `claim_begin` | `auth.uid()` present; caller not already attached to a person; target not already confirmed to somebody |
| `claim_questions` | `c.member_id = auth.uid()` — your own claim only; `correct_index` is not in the return type |
| `claim_submit` | claim belongs to caller and is still `draft` |
| `claim_review` | caller holds elder or family-head standing; caller is not the claimant; claim is still `awaiting_review` |

Contrast `0011_harden_schema_exposure.sql`, which moved `is_elder()` and its
siblings into the `private` schema. Those were `SECURITY DEFINER` functions
published at `/rest/v1/rpc/` *by accident*. These five are published on purpose
— they are the claim flow's API — and the difference is that each one decides,
in its own body, who is allowed to call it.

## What is deliberately not protected

The site is served with `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`
and is not intended to be found by search engines. It is not, however, secret:
anyone with the address sees what an anonymous visitor sees — 18 people, all of
them founders or long dead, and no living member. That is the intended public
face of the record.
