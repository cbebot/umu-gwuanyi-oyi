import { describe, it, expect } from 'vitest';
import { validateLineage } from './validate-core';
import type { LineageData } from './lineage-schema';

const good: LineageData = {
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
    const dup: LineageData = {
      ...good,
      persons: [...good.persons, { id: 'x', given: 'X', sex: 'male', lifeStatus: 'late' }],
      children: [
        { child: 'ugwu', father: 'onah', birthOrder: 1, parentage: 'biological' },
        { child: 'x', father: 'onah', birthOrder: 1, parentage: 'biological' },
      ],
    };
    expect(validateLineage(dup).errors.join()).toContain('birth order');
  });
  it('warns (not errors) on duplicate display names — the two Ogechukwus', () => {
    const twins: LineageData = {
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
