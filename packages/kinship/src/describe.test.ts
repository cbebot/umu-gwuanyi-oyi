import { describe, it, expect } from 'vitest';
import { describeRelationship } from './describe';
import type { RelationshipPath } from './types';

const p = (o: Partial<RelationshipPath>): RelationshipPath => ({
  a: 'a',
  b: 'b',
  lca: 'onah',
  lcaName: 'Onah Nwa Aroke',
  lcaGeneration: 6,
  depthA: 1,
  depthB: 1,
  sexA: 'male',
  sexB: 'male',
  aHouseId: null,
  bHouseId: null,
  aFatherId: 'onah',
  bFatherId: 'onah',
  aMotherId: null,
  bMotherId: null,
  ...o,
});

describe('describeRelationship', () => {
  it('Ugwu Onah & Ezugwu Onah (same house) => nwanne / brother', () => {
    const r = describeRelationship(p({ aHouseId: 'lolo', bHouseId: 'lolo' }));
    expect(r.siblingKind).toBe('full');
    expect(r.igbo).toBe('nwanne');
    expect(r.english).toBe('brother');
    expect(r.commonAncestor.name).toBe('Onah Nwa Aroke');
  });
  it('Ugwu Onah & Ezugwuja Onah (different houses) => nwanna / brother (same father)', () => {
    const r = describeRelationship(p({ aHouseId: 'lolo', bHouseId: 'oyimaja' }));
    expect(r.siblingKind).toBe('paternal_half');
    expect(r.igbo).toBe('nwanna');
    expect(r.english).toContain('same father');
  });
  it('grandchild reports generation gap and degree', () => {
    const r = describeRelationship(p({ depthA: 0, depthB: 2, lca: 'a' }));
    expect(r.degree).toBe(2);
    expect(r.generationGap).toBe(-2);
    expect(r.igbo).toBe('nwa nwa');
  });
});
