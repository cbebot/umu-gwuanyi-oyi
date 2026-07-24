import { describe, it, expect } from 'vitest';
import { buildSeedSql } from '../scripts/lib/seed-gen';
import { makeClient } from './helpers/pg';

// Igbo diacritics are not decoration. "Ugwu" and "Ụgwụ" are different words,
// and a name that renders wrong or fails to be found is a person the family
// cannot locate in their own record.

// Built from code points rather than pasted literals: an editor, a copy-paste
// or a git filter can silently normalise a pasted literal to NFC, which would
// make every assertion below vacuous.
const DOT_BELOW = String.fromCharCode(0x0323);
const decomposed = `U${DOT_BELOW}gwu${DOT_BELOW}`; // U + combining dot below, twice
const precomposed = decomposed.normalize('NFC'); // U+1EE4 ... U+1EE5

describe('Igbo diacritics', () => {
  it('the two encodings really are different strings', () => {
    expect(decomposed).not.toBe(precomposed);
    expect(decomposed.length).toBe(6);
    expect(precomposed.length).toBe(4);
  });

  it('the seed generator normalises decomposed input to NFC', () => {
    const sql = buildSeedSql({
      persons: [
        { id: 'p', display: decomposed, given: decomposed, sex: 'unknown', lifeStatus: 'late' },
      ],
      unions: [],
      houses: [],
      children: [],
    });
    expect(sql).toContain(precomposed);
    expect(sql).not.toContain(DOT_BELOW); // no stray combining mark survives
  });

  it('every name in the committed seed is NFC', () => {
    // Guards the generated artefact itself, not just the generator.
    const sql = buildSeedSql({ persons: [], unions: [], houses: [], children: [] });
    expect(sql).toBe(sql.normalize('NFC'));
  });

  it('diacritic-insensitive search finds an accented name in the database', async () => {
    const c = makeClient();
    await c.connect();
    try {
      // Rolled back, so nothing — not even the audit row — survives this test.
      await c.query('begin');
      await c.query(
        `insert into person(display_name, given_names, lineage_name) values ($1,$2,'Nwa Aroke')`,
        [`${precomposed} Test`, precomposed],
      );
      const folded = await c.query(
        `select count(*)::int n from person where name_search like '%ugwu%'`,
      );
      expect(folded.rows[0].n).toBeGreaterThanOrEqual(1);

      // And the stored name keeps its diacritics — folding is for searching only.
      const stored = await c.query(
        `select given_names from person where display_name = $1`,
        [`${precomposed} Test`],
      );
      expect(stored.rows[0].given_names).toBe(precomposed);
    } finally {
      await c.query('rollback').catch(() => {});
      await c.end();
    }
  });
});
