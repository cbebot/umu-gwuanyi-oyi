import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type pg from 'pg';
import { slugToId } from '../scripts/lib/seed-gen';
import { describeRelationship, type RelationshipPath } from '@uoy/kinship';
import { makeClient } from './helpers/pg';

// Proves the database's recursive traversal and the TypeScript kinship engine
// agree, against the real seeded lineage. Read-only: safe on any database that
// carries the seed.

let client: pg.Client;

beforeAll(async () => {
  client = makeClient();
  await client.connect();
  const seeded = (
    await client.query('select count(*)::int n from person where id=$1', [
      slugToId('areji-amoke'),
    ])
  ).rows[0].n;
  if (!seeded) {
    throw new Error(
      'The lineage seed is not present in this database. Run `pnpm build:seed` and apply supabase/seed.sql first.',
    );
  }
});

afterAll(async () => {
  if (client) await client.end();
});

async function path(aSlug: string, bSlug: string): Promise<RelationshipPath> {
  const r = await client.query('select relationship_path($1,$2) as p', [
    slugToId(aSlug),
    slugToId(bSlug),
  ]);
  return r.rows[0].p as RelationshipPath;
}

describe('graph functions against the real seed', () => {
  it('Ugwu Onah & Ezugwu Onah => nwanne (same mother-house)', async () => {
    const r = describeRelationship(await path('ugwu-onah', 'ezugwu-onah'));
    expect(r.siblingKind).toBe('full');
    expect(r.igbo).toBe('nwanne');
    expect(r.english).toBe('brother');
  });

  it('Ugwu Onah & Ezugwuja Onah => nwanna (same father, different houses)', async () => {
    const r = describeRelationship(await path('ugwu-onah', 'ezugwuja-onah'));
    expect(r.siblingKind).toBe('paternal_half');
    expect(r.igbo).toBe('nwanna');
    expect(r.english).toContain('same father');
  });

  it('names the common ancestor of the two great branches', async () => {
    // Onah descends from Ezugwu Nwa Aroke; Ezugwuja Ori from Ori Nwa Egwu.
    // Both are sons of Ugwuanyi Oyi.
    const r = describeRelationship(await path('onah-nwa-aroke', 'ezugwuja-ori'));
    expect(r.commonAncestor.id).toBe(slugToId('ugwuanyi-oyi'));
    expect(r.commonAncestor.name).toBe('Ugwuanyi Oyi');
  });

  it('LCA of a father and his son is the father himself', async () => {
    const r = await client.query('select ancestor_id from lowest_common_ancestor($1,$2)', [
      slugToId('onah-nwa-aroke'),
      slugToId('james-onah'),
    ]);
    expect(r.rows[0].ancestor_id).toBe(slugToId('onah-nwa-aroke'));
  });

  it('every seeded person descends from Areji Amoke', async () => {
    const r = await client.query(
      `select count(*)::int n from person
       where id <> $1 and id not in (select descendant_id from person_descendants($1))`,
      [slugToId('areji-amoke')],
    );
    expect(r.rows[0].n).toBe(0);
  });

  it('Ugwu Onah stands in the seventh generation', async () => {
    const r = await client.query('select generations_from($1,$2) as g', [
      slugToId('areji-amoke'),
      slugToId('ugwu-onah'),
    ]);
    expect(r.rows[0].g).toBe(6); // 6 edges above him => generation 7
    const gen = await client.query('select generation_number from person where id=$1', [
      slugToId('ugwu-onah'),
    ]);
    expect(gen.rows[0].generation_number).toBe(7);
  });

  it('a man with several wives has his children grouped under each mother', async () => {
    const r = await client.query(
      `select h.id, count(pc.child_id)::int kids
         from house h
         join parent_child pc on pc.house_id = h.id
        where h.husband_id = $1
        group by h.id order by kids desc`,
      [slugToId('onah-nwa-aroke')],
    );
    expect(r.rows.length).toBe(2); // Lolo Duhu's house and Oyimaja's house
    expect(r.rows.every((x: { kids: number }) => x.kids > 0)).toBe(true);
  });
});
