import { describe, it, expect } from 'vitest';
import { marriageAdvisory } from './marriage';
import type { RelationshipPath } from './types';

const base: RelationshipPath = {
  a: 'a',
  b: 'b',
  lca: 'ug',
  lcaName: 'Ugwuanyi Oyi',
  lcaGeneration: 1,
  depthA: 2,
  depthB: 2,
  sexA: 'male',
  sexB: 'female',
  aHouseId: null,
  bHouseId: null,
  aFatherId: null,
  bFatherId: null,
  aMotherId: null,
  bMotherId: null,
};

describe('marriageAdvisory', () => {
  it('flags close kin soberly, naming the ancestor', () => {
    const r = marriageAdvisory(base);
    expect(r.tooClose).toBe(true);
    expect(r.reason).toContain('Ugwuanyi Oyi');
  });
  it('no common ancestor => not flagged', () => {
    expect(marriageAdvisory({ ...base, lca: null, depthA: null, depthB: null }).tooClose).toBe(
      false,
    );
  });
  it('respects a configurable threshold', () => {
    expect(
      marriageAdvisory({ ...base, depthA: 6, depthB: 6 }, { prohibitedTotalDepth: 4 }).tooClose,
    ).toBe(false);
  });
});
