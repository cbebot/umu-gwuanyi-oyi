/**
 * Load the lineage into a hosted Supabase project over HTTPS.
 *
 *   pnpm seed:remote            load, then report
 *   pnpm seed:remote --dry-run  show what would be sent, touch nothing
 *
 * Why over the REST API rather than a Postgres connection: Supabase's pooler
 * presents a certificate signed by their own per-project CA, which nothing
 * trusts out of the box. The REST endpoint is behind a publicly trusted
 * certificate, so this path verifies TLS properly with no certificate to
 * install and no verification to weaken.
 *
 * Idempotent. Row ids are UUIDv5 over a fixed namespace derived from each
 * person's slug, so running this twice upserts the same rows rather than
 * creating a second copy of the family.
 */
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { loadLineage, resolveLineage } from './lib/load-lineage';
import { validateLineage } from './lib/validate-core';
import { slugToId } from './lib/seed-gen';

// .env.local is git-ignored and holds the service key. Read it here rather than
// requiring the caller to export anything.
for (const line of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
  if (m && !process.env[m[1]!]) process.env[m[1]!] = m[2]!.trim();
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local');
  process.exit(1);
}

const dryRun = process.argv.includes('--dry-run');
const db = createClient(url, key, { auth: { persistSession: false } });

const raw = await loadLineage();
const { errors, warnings } = validateLineage(raw);
if (errors.length) {
  errors.forEach((e) => console.error('ERROR', e));
  process.exit(1);
}
warnings.forEach((w) => console.warn('WARN ', w));

// The record as it stands today: the 2015 transcription with every later update
// applied on top.
const d = resolveLineage(raw);

/**
 * Birth order is recorded against the parentage edge but stored on the person,
 * so it is merged in here.
 *
 * It cannot be a second upsert of its own: PostgREST's upsert is an INSERT ...
 * ON CONFLICT, not a partial patch, so a payload carrying only the rank columns
 * is treated as a new row and fails the NOT NULL on display_name.
 */
const rankByChild = new Map(
  d.children
    .filter((c) => c.birthOrder != null || c.birthOrderLabel != null)
    .map((c) => [c.child, { order: c.birthOrder ?? null, label: c.birthOrderLabel ?? null }]),
);

const persons = d.persons.map((p) => ({
  id: slugToId(p.id),
  birth_order: rankByChild.get(p.id)?.order ?? null,
  birth_order_label: rankByChild.get(p.id)?.label ?? null,
  given_names: p.given ?? null,
  lineage_name: p.lineage ?? null,
  other_names: p.other ?? [],
  display_name: p.display ?? [p.given, p.lineage].filter(Boolean).join(' '),
  sex: p.sex,
  life_status: p.lifeStatus,
  birth_year: p.birthYear ?? null,
  is_founder: p.isFounder ?? false,
  occupation: p.occupation ?? null,
  current_city: p.currentCity ?? null,
  current_country: p.currentCountry ?? null,
  biography: p.biography ?? null,
  data_source: p.dataSource ?? null,
  notes: p.notes ?? null,
}));

const titles = d.persons.flatMap((p) =>
  (p.titles ?? []).map((t) => ({
    person_id: slugToId(p.id),
    title: t.title,
    title_note: t.note ?? null,
  })),
);

const unions = d.unions.map((u) => ({
  id: slugToId(u.id),
  husband_id: slugToId(u.husband),
  wife_id: u.wife ? slugToId(u.wife) : null,
  wife_display_name: u.wifeDisplay ?? null,
  wife_maiden_family: u.wifeMaiden ?? null,
  wife_order: u.wifeOrder ?? null,
  marriage_type: u.marriageType,
  notes: u.notes ?? null,
}));

const unionById = new Map(d.unions.map((u) => [u.id, u]));
const houses = d.houses.map((h) => ({
  id: slugToId(h.id),
  union_id: slugToId(h.union),
  // Taken from the union so the two can never disagree about whose compound
  // this is.
  husband_id: slugToId(unionById.get(h.union)!.husband),
  house_name: h.name ?? null,
  house_order: h.order ?? null,
}));

const edges = d.children.map((c) => ({
  child_id: slugToId(c.child),
  father_id: c.father ? slugToId(c.father) : null,
  mother_id: c.mother ? slugToId(c.mother) : null,
  house_id: c.house ? slugToId(c.house) : null,
  parentage_type: c.parentage,
}));

console.log(
  `persons=${persons.length} titles=${titles.length} unions=${unions.length} ` +
    `houses=${houses.length} edges=${edges.length} ranked=${rankByChild.size}`,
);

if (dryRun) {
  console.log('\n--dry-run: nothing sent.');
  process.exit(0);
}

const CHUNK = 200;

async function upsert(table: string, rows: object[], onConflict?: string) {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const slice = rows.slice(i, i + CHUNK);
    const q = db.from(table);
    const { error } = onConflict
      ? await q.upsert(slice, { onConflict, ignoreDuplicates: false })
      : await q.insert(slice);
    if (error) throw new Error(`${table} [${i}..${i + slice.length}]: ${error.message}`);
    process.stdout.write(`  ${table}: ${Math.min(i + CHUNK, rows.length)}/${rows.length}\r`);
  }
  console.log(`  ${table}: ${rows.length}/${rows.length} done        `);
}

/**
 * Rows with no stable id of their own — parentage edges and titles — are
 * replaced rather than appended.
 *
 * They carry no natural key to upsert against, so a second run would either
 * duplicate them or, in the case of parentage, be refused outright by
 * pc_one_bio_edge, which allows exactly one canonical biological edge per child.
 * Both are fully regenerated from data/lineage, so replacing them loses nothing.
 */
async function replaceAll(table: string, rows: object[]) {
  const { error } = await db.from(table).delete().not('id', 'is', null);
  if (error) throw new Error(`${table} clear: ${error.message}`);
  if (rows.length) await upsert(table, rows);
}

try {
  // Order matters: people, then the marriages between them, then the houses
  // those marriages founded, then the children placed in those houses.
  await upsert('person', persons, 'id');
  await upsert('marital_union', unions, 'id');
  await upsert('house', houses, 'id');
  await replaceAll('parent_child', edges);
  await replaceAll('person_title', titles);

  const { error: genError } = await db.rpc('recompute_generations');
  if (genError) throw new Error(`recompute_generations: ${genError.message}`);
  console.log('  generations recomputed');

  const { count } = await db.from('person').select('*', { count: 'exact', head: true });
  console.log(`\nLoaded. person rows now: ${count}`);
} catch (e) {
  console.error('\nFAILED:', (e as Error).message);
  process.exit(1);
}
