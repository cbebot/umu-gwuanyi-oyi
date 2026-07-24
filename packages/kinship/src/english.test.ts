import { describe, it, expect } from 'vitest';
import { englishKinship, plainPath } from './english';
import type { RelationshipPath } from './types';

const p = (o: Partial<RelationshipPath>): RelationshipPath => ({
  a: 'a',
  b: 'b',
  lca: 'x',
  lcaName: 'X',
  lcaGeneration: 5,
  depthA: 2,
  depthB: 2,
  sexA: 'male',
  sexB: 'male',
  aHouseId: null,
  bHouseId: null,
  aFatherId: null,
  bFatherId: null,
  aMotherId: null,
  bMotherId: null,
  ...o,
});

describe('englishKinship', () => {
  it('B is A father (up 1, male)', () =>
    expect(englishKinship(p({ depthA: 1, depthB: 0, sexB: 'male' }))).toBe('father'));
  it('B is A grandmother (up 2, female)', () =>
    expect(englishKinship(p({ depthA: 2, depthB: 0, sexB: 'female' }))).toBe('grandmother'));
  it('B is A child (down 1)', () =>
    expect(englishKinship(p({ depthA: 0, depthB: 1, sexB: 'male' }))).toBe('son'));
  it('full siblings => brother', () =>
    expect(
      englishKinship(
        p({
          depthA: 1,
          depthB: 1,
          aFatherId: 'f',
          bFatherId: 'f',
          aHouseId: 'h',
          bHouseId: 'h',
          sexB: 'male',
        }),
      ),
    ).toBe('brother'));
  it('first cousins', () => expect(englishKinship(p({ depthA: 2, depthB: 2 }))).toBe('first cousin'));
  it('first cousin once removed', () =>
    expect(englishKinship(p({ depthA: 2, depthB: 3 }))).toBe('first cousin once removed'));
  it("uncle: B is parent's brother", () =>
    expect(englishKinship(p({ depthA: 2, depthB: 1, sexB: 'male' }))).toBe('uncle'));
  it('plainPath for cousins is readable', () =>
    expect(plainPath(p({ depthA: 2, depthB: 2 }))).toContain('cousin'));
});
