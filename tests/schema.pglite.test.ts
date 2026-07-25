import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb, migrationFiles, type TestDb } from './pglite/harness';
import { slugToId } from '../scripts/lib/seed-gen';
import { loadLineage } from '../scripts/lib/load-lineage';
import { describeRelationship, type RelationshipPath } from '@uoy/kinship';

// Executes the real migrations and the real 264-person seed against a real
// Postgres. Everything asserted here is observed, not assumed.

let db: TestDb;

beforeAll(async () => {
  db = await createTestDb();
}, 120_000);

afterAll(async () => {
  if (db) await db.close();
});

const id = slugToId;

describe('migrations', () => {
  it('apply from zero, numbered and in order', () => {
    // The set grows, so this asserts the shape rather than a fixed list: every
    // migration numbered, no gaps, no duplicates, applied in filename order.
    const files = migrationFiles();
    expect(files.length).toBeGreaterThanOrEqual(9);
    const numbers = files.map((f) => {
      const m = /^(\d{4})_[a-z0-9_]+\.sql$/.exec(f);
      expect(m, `${f} is not named NNNN_snake_name.sql`).not.toBeNull();
      return Number(m![1]);
    });
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    expect(new Set(numbers).size).toBe(numbers.length);
    expect(numbers[0]).toBe(1);
  });

  it('creates every table the model needs', async () => {
    const rows = await db.query<{ tablename: string }>(
      `select tablename from pg_tables where schemaname='public' order by tablename`,
    );
    const tables = rows.map((r) => r.tablename);
    // The core lineage model. Later migrations add to this; none may remove.
    for (const required of [
      'audit_log',
      'branch',
      'house',
      'marital_union',
      'member',
      'parent_child',
      'person',
      'person_title',
    ]) {
      expect(tables, `${required} is missing`).toContain(required);
    }
  });

  it('enables row level security on every member-data table', async () => {
    const unprotected = await db.query<{ tablename: string }>(
      `select tablename from pg_tables
        where schemaname='public' and rowsecurity = false order by tablename`,
    );
    expect(unprotected.map((r) => r.tablename)).toEqual([]);
  });

  it('creates all five graph functions', async () => {
    const n = await db.count(
      `select count(*)::int n from pg_proc where proname in
        ('person_ancestors','person_descendants','lowest_common_ancestor','relationship_path','generations_from')`,
    );
    expect(n).toBe(5);
  });
});

describe('constraints', () => {
  it('rejects a wholly nameless person', async () => {
    await expect(
      db.exec(`insert into person(display_name) values ('   ')`),
    ).rejects.toThrow(/person_has_a_name/);
  });

  it('accepts a person carrying only a display name — the unnamed twins', async () => {
    const n = await db.count(
      `select count(*)::int n from person
        where given_names is null and lineage_name is null and notes ilike '%twin%'`,
    );
    expect(n).toBe(1);
  });

  it('rejects a union that identifies no wife', async () => {
    await expect(
      db.exec(
        `insert into marital_union(husband_id) values ('${id('areji-amoke')}'::uuid)`,
      ),
    ).rejects.toThrow(/union_wife_identified/);
  });

  it('allows only one canonical biological parentage edge per child', async () => {
    await expect(
      db.exec(
        `insert into parent_child(child_id, father_id)
         values ('${id('ugwu-onah')}'::uuid, '${id('areji-amoke')}'::uuid)`,
      ),
    ).rejects.toThrow(/pc_one_bio_edge/);
  });

  it('refuses to make a person their own parent', async () => {
    await expect(
      db.exec(
        `insert into parent_child(child_id, father_id)
         values ('${id('ori-nwa-egwu')}'::uuid, '${id('ori-nwa-egwu')}'::uuid)`,
      ),
    ).rejects.toThrow(/pc_distinct/);
  });
});

describe('the seeded lineage', () => {
  it('loads everything the source records, whatever that currently is', async () => {
    // Derived from data/lineage rather than hard-coded. The record is expected
    // to GROW — households are still to be transcribed and living members still
    // to be added — so a fixed number here would turn every addition to the
    // family into a failing build.
    const src = await loadLineage();
    expect(await db.count('select count(*)::int n from person')).toBe(src.persons.length);
    expect(await db.count('select count(*)::int n from marital_union')).toBe(src.unions.length);
    expect(await db.count('select count(*)::int n from house')).toBe(src.houses.length);
    expect(await db.count('select count(*)::int n from parent_child')).toBe(src.children.length);
  });

  it('computes a generation for every person, from the graph', async () => {
    expect(await db.count('select count(*)::int n from person where generation_number is null')).toBe(0);
    const founder = await db.one<{ generation_number: number }>(
      `select generation_number from person where is_founder`,
    );
    expect(founder.generation_number).toBe(1);
  });

  it('places Ugwu Onah in the seventh generation from Areji Amoke', async () => {
    const p = await db.one<{ generation_number: number; display_name: string }>(
      `select display_name, generation_number from person where id = $1`,
      [id('ugwu-onah')],
    );
    expect(p.generation_number).toBe(7);
    const hops = await db.one<{ g: number }>(`select generations_from($1,$2) as g`, [
      id('areji-amoke'),
      id('ugwu-onah'),
    ]);
    expect(Number(hops.g)).toBe(6);
  });

  it('runs at least seven generations deep', async () => {
    // A floor, not a fixture: the seventh generation is the one the brief names,
    // and the line only gets longer as children are born into it.
    const m = await db.one<{ n: number }>(`select max(generation_number)::int n from person`);
    expect(Number(m.n)).toBeGreaterThanOrEqual(7);
  });

  it('has every person descend from the founder', async () => {
    const stranded = await db.count(
      `select count(*)::int n from person
        where id <> $1 and id not in (select descendant_id from person_descendants($1))`,
      [id('areji-amoke')],
    );
    expect(stranded).toBe(0);
  });

  it('contains nobody who is their own ancestor', async () => {
    const cycles = await db.count(
      `select count(*)::int n from person p
        where exists (select 1 from person_ancestors(p.id) a where a.ancestor_id = p.id)`,
    );
    expect(cycles).toBe(0);
  });
});

describe('the mother-house model', () => {
  it("groups Onah's children under each of his two wives", async () => {
    const houses = await db.query<{ house_name: string; kids: number }>(
      `select h.house_name, count(pc.child_id)::int kids
         from house h join parent_child pc on pc.house_id = h.id
        where h.husband_id = $1
        group by h.house_name order by h.house_name`,
      [id('onah-nwa-aroke')],
    );
    expect(houses.map((h) => h.house_name)).toEqual([
      'Children of Lolo Duhu',
      'Children of Oyimaja Ogidi Asogwa',
    ]);
    expect(houses.every((h) => Number(h.kids) > 0)).toBe(true);
  });

  it('records a man with four wives and shows all four', async () => {
    const n = await db.count(`select count(*)::int n from marital_union where husband_id = $1`, [
      id('ugwu-onah'),
    ]);
    expect(n).toBe(4);
  });
});

describe('relationship engine against the database', () => {
  async function path(a: string, b: string): Promise<RelationshipPath> {
    const r = await db.one<{ p: RelationshipPath }>('select relationship_path($1,$2) as p', [
      id(a),
      id(b),
    ]);
    return r.p;
  }

  it('Ugwu Onah & Ezugwu Onah, same mother-house => nwanne', async () => {
    const r = describeRelationship(await path('ugwu-onah', 'ezugwu-onah'));
    expect(r.siblingKind).toBe('full');
    expect(r.igbo).toBe('nwanne');
    expect(r.english).toBe('brother');
  });

  it('Ugwu Onah & Ezugwuja Onah, same father, different houses => nwanna', async () => {
    const r = describeRelationship(await path('ugwu-onah', 'ezugwuja-onah'));
    expect(r.siblingKind).toBe('paternal_half');
    expect(r.igbo).toBe('nwanna');
    expect(r.english).toContain('same father');
  });

  it('names the ancestor shared by the two great branches', async () => {
    const r = describeRelationship(await path('onah-nwa-aroke', 'ezugwuja-ori'));
    expect(r.commonAncestor.name).toBe('Ugwuanyi Oyi');
  });

  it('a father and his son have the father as their lowest common ancestor', async () => {
    const r = await db.one<{ ancestor_id: string }>(
      'select ancestor_id from lowest_common_ancestor($1,$2)',
      [id('onah-nwa-aroke'), id('james-onah')],
    );
    expect(r.ancestor_id).toBe(id('onah-nwa-aroke'));
  });

  it('reports father and grandchild in all three registers', async () => {
    const father = describeRelationship(await path('james-onah', 'onah-nwa-aroke'));
    expect(father.english).toBe('father');
    expect(father.igbo).toBe('nna');

    const grand = describeRelationship(await path('ezugwu-nwa-aroke', 'ugwu-onah'));
    expect(grand.english).toBe('grandson');
    expect(grand.igbo).toBe('nwa nwa');
  });
});

describe('Igbo diacritics in the database', () => {
  it('folds diacritics for search while preserving the stored name', async () => {
    await db.exec(
      `insert into person(display_name, given_names, lineage_name)
       values ('Ụgwụ Diacritic Test','Ụgwụ','Nwa Aroke')`,
    );
    const found = await db.count(
      `select count(*)::int n from person where name_search like '%ugwu%' and display_name like '%Diacritic Test%'`,
    );
    expect(found).toBe(1);
    const stored = await db.one<{ given_names: string }>(
      `select given_names from person where display_name = 'Ụgwụ Diacritic Test'`,
    );
    expect(stored.given_names).toBe('Ụgwụ');
    expect(stored.given_names).toBe(stored.given_names.normalize('NFC'));
  });

  it('stores every seeded name in NFC', async () => {
    const names = await db.query<{ display_name: string }>(`select display_name from person`);
    const notNfc = names.filter((r) => r.display_name !== r.display_name.normalize('NFC'));
    expect(notNfc).toEqual([]);
  });
});

describe('the audit trail', () => {
  it('records every change to the lineage', async () => {
    const n = await db.count(`select count(*)::int n from audit_log where entity_type='person'`);
    expect(n).toBeGreaterThan(0);
  });

  it('cannot be edited or deleted, even by the table owner', async () => {
    const before = await db.count('select count(*)::int n from audit_log');
    await db.exec(`update audit_log set action = 'HACKED'`);
    await db.exec(`delete from audit_log`);
    expect(await db.count(`select count(*)::int n from audit_log where action='HACKED'`)).toBe(0);
    expect(await db.count('select count(*)::int n from audit_log')).toBe(before);
  });
});
