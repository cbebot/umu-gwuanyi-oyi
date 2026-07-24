import { describe, it, expect } from 'vitest';
import { loadLineage } from './load-lineage';
import { validateLineage } from './validate-core';
import type { LineageData } from './lineage-schema';

// Guards the transcribed record itself, not the pipeline code. The 2015 family
// history contains genuine imperfections that a well-meaning later edit would
// "tidy away" — losing a child, or merging two people into one. These lock them
// in. The equivalent checks against the live database are Task D5.
const d: LineageData = await loadLineage();
const byId = new Map(d.persons.map((p) => [p.id, p]));

const fatherOf = new Map(d.children.map((c) => [c.child, c.father]));
function lineToFounder(id: string): string[] {
  const path = [id];
  let cur = id;
  for (let i = 0; i < 50; i++) {
    const f = fatherOf.get(cur);
    if (!f) break;
    path.push(f);
    cur = f;
  }
  return path;
}

describe('the transcribed lineage', () => {
  it('validates with no errors', () => {
    expect(validateLineage(d).errors).toEqual([]);
  });

  it('every person but the founder has a father, and all trace up to Areji Amoke', () => {
    const orphans = d.persons.filter((p) => p.id !== 'areji-amoke' && !fatherOf.get(p.id));
    expect(orphans.map((p) => p.id)).toEqual([]);
    const unreachable = d.persons.filter((p) => lineToFounder(p.id).at(-1) !== 'areji-amoke');
    expect(unreachable.map((p) => p.id)).toEqual([]);
  });

  it('Ugwu Onah stands in the 7th generation from the founder', () => {
    expect(lineToFounder('ugwu-onah')).toEqual([
      'ugwu-onah',
      'onah-nwa-aroke',
      'ezugwu-nwa-aroke',
      'ugwuanyi-oyi',
      'onye-ukwunna',
      'onazi',
      'areji-amoke',
    ]);
  });

  it("preserves Linus Ezugwu's unnamed twins rather than dropping them", () => {
    const twins = byId.get('twins-linus');
    expect(twins).toBeDefined();
    expect(twins?.given).toBeUndefined();
    expect(twins?.notes).toMatch(/TWINS — names not yet received/);
  });

  it('preserves Juliet Ezugwu as late, as the source marks her', () => {
    expect(byId.get('juliet-emmanuel')?.lifeStatus).toBe('late');
  });

  it('keeps both identical Ogechukwu Enete entries as two people', () => {
    const both = d.children.filter((c) => c.child.startsWith('ogechukwu-caminus'));
    expect(both).toHaveLength(2);
    expect(new Set(both.map((c) => c.child)).size).toBe(2);
    expect(both.every((c) => c.father === 'caminus-ugwu-enete')).toBe(true);
  });

  it('records all four of Ugwu Onah’s wives although the text says three', () => {
    expect(d.unions.filter((u) => u.husband === 'ugwu-onah')).toHaveLength(4);
  });

  it('keeps Onah’s two mother-houses distinct, with sons in each', () => {
    const lolo = d.children.filter((c) => c.house === 'onah-house-lolo');
    const oyimaja = d.children.filter((c) => c.house === 'onah-house-oyimaja');
    expect(lolo.length).toBeGreaterThan(0);
    expect(oyimaja.length).toBeGreaterThan(0);
    // The nwanne/nwanna proof pair used by the kinship engine's tests.
    expect(lolo.map((c) => c.child)).toContain('ugwu-onah');
    expect(oyimaja.map((c) => c.child)).toContain('ezugwuja-onah');
  });

  it('assigns no birth order twice under one father', () => {
    const seen = new Map<string, Set<number>>();
    for (const c of d.children) {
      if (!c.father || c.birthOrder == null) continue;
      const s = seen.get(c.father) ?? new Set<number>();
      expect(s.has(c.birthOrder)).toBe(false);
      s.add(c.birthOrder);
      seen.set(c.father, s);
    }
  });

  it('stores every name in NFC', () => {
    for (const p of d.persons) {
      for (const v of [p.given, p.lineage, p.display, ...(p.other ?? [])]) {
        if (v) expect(v).toBe(v.normalize('NFC'));
      }
    }
  });
});
