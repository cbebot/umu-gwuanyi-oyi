import { describe, it, expect } from 'vitest';
import { validateLineage } from './validate-core';
import type { LineageDataLike } from './lineage-schema';

const good: LineageDataLike = {
  persons: [
    { id: 'onah', given: 'Onah', sex: 'male', lifeStatus: 'late' },
    { id: 'ugwu', given: 'Ugwu', sex: 'male', lifeStatus: 'late' },
  ],
  unions: [
    { id: 'u1', husband: 'onah', wifeDisplay: 'Lolo Duhu Ezema', marriageType: 'traditional' },
  ],
  houses: [{ id: 'h1', union: 'u1', name: 'Children of Lolo Duhu' }],
  children: [{ child: 'ugwu', father: 'onah', house: 'h1', birthOrder: 1, parentage: 'biological' }],
};

describe('validateLineage', () => {
  it('accepts a well-formed dataset', () => {
    expect(validateLineage(good).errors).toEqual([]);
  });
  it('flags a dangling father reference', () => {
    const bad = {
      ...good,
      children: [{ child: 'ugwu', father: 'ghost', parentage: 'biological' as const }],
    };
    expect(validateLineage(bad).errors.join()).toContain('ghost');
  });
  it('flags duplicate birth order under one father as an error', () => {
    const dup: LineageDataLike = {
      ...good,
      persons: [...good.persons, { id: 'x', given: 'X', sex: 'male', lifeStatus: 'late' }],
      children: [
        { child: 'ugwu', father: 'onah', birthOrder: 1, parentage: 'biological' },
        { child: 'x', father: 'onah', birthOrder: 1, parentage: 'biological' },
      ],
    };
    expect(validateLineage(dup).errors.join()).toContain('birth order');
  });
  it('errors on a duplicate person id — two people must never share a slug', () => {
    const clash: LineageDataLike = {
      persons: [
        { id: 'sunday-ori', given: 'Sunday', sex: 'male', lifeStatus: 'unknown' },
        { id: 'sunday-ori', given: 'Sunday', sex: 'male', lifeStatus: 'unknown' },
      ],
      unions: [],
      houses: [],
      children: [],
    };
    expect(validateLineage(clash).errors.join()).toContain('duplicate person id');
  });
  it('errors when a union identifies no wife at all', () => {
    // The record has men recorded as married with the wife's name left blank.
    // Those unions are real and must be kept — but with an explicit placeholder,
    // so the gap is visible rather than silently null.
    const bad: LineageDataLike = {
      persons: [{ id: 'm', given: 'M', sex: 'male', lifeStatus: 'unknown' }],
      unions: [{ id: 'u', husband: 'm', marriageType: 'unknown' }],
      houses: [],
      children: [],
    };
    expect(validateLineage(bad).errors.join()).toContain('wife is not identified');

    const ok: LineageDataLike = {
      ...bad,
      unions: [
        { id: 'u', husband: 'm', wifeDisplay: 'Name not yet received', marriageType: 'unknown' },
      ],
    };
    expect(validateLineage(ok).errors).toEqual([]);
  });
  it('errors on duplicate union and house ids', () => {
    const clash: LineageDataLike = {
      persons: [{ id: 'm', given: 'M', sex: 'male', lifeStatus: 'unknown' }],
      unions: [
        { id: 'u', husband: 'm', marriageType: 'unknown' },
        { id: 'u', husband: 'm', marriageType: 'unknown' },
      ],
      houses: [
        { id: 'h', union: 'u' },
        { id: 'h', union: 'u' },
      ],
      children: [],
    };
    const e = validateLineage(clash).errors.join();
    expect(e).toContain('duplicate union id');
    expect(e).toContain('duplicate house id');
  });
  it('warns (not errors) on duplicate display names — the two Ogechukwus', () => {
    const twins: LineageDataLike = {
      persons: [
        { id: 'og1', given: 'Ogechukwu', lineage: 'Enete', sex: 'unknown', lifeStatus: 'living' },
        { id: 'og2', given: 'Ogechukwu', lineage: 'Enete', sex: 'unknown', lifeStatus: 'living' },
      ],
      unions: [],
      houses: [],
      children: [],
    };
    const r = validateLineage(twins);
    expect(r.errors).toEqual([]);
    expect(r.warnings.join()).toContain('duplicate display name');
  });
});
