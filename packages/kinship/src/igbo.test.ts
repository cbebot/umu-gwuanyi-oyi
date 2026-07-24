import { describe, it, expect } from 'vitest';
import { igboKinship } from './igbo';
import type { RelationshipPath } from './types';

const p = (o: Partial<RelationshipPath>): RelationshipPath => ({
  a: 'a',
  b: 'b',
  lca: 'x',
  lcaName: 'X',
  lcaGeneration: 5,
  depthA: 1,
  depthB: 1,
  sexA: 'male',
  sexB: 'male',
  aHouseId: null,
  bHouseId: null,
  aFatherId: 'f',
  bFatherId: 'f',
  aMotherId: null,
  bMotherId: null,
  ...o,
});

describe('igboKinship', () => {
  it('father => nna', () =>
    expect(igboKinship(p({ depthA: 1, depthB: 0, sexB: 'male' }))).toBe('nna'));
  it('mother => nne', () =>
    expect(igboKinship(p({ depthA: 1, depthB: 0, sexB: 'female' }))).toBe('nne'));
  it('grandchild => nwa nwa', () => expect(igboKinship(p({ depthA: 0, depthB: 2 }))).toBe('nwa nwa'));
  it('full sibling => nwanne', () =>
    expect(igboKinship(p({ aHouseId: 'h', bHouseId: 'h' }))).toBe('nwanne'));
  it('paternal half => nwanna', () =>
    expect(igboKinship(p({ aHouseId: 'h1', bHouseId: 'h2' }))).toBe('nwanna'));
  it('cousins on the line => ụmụnna', () =>
    expect(igboKinship(p({ depthA: 2, depthB: 2 }))).toBe('ụmụnna'));
});
