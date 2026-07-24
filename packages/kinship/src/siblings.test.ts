import { describe, it, expect } from 'vitest';
import { classifySiblings } from './siblings';
import type { RelationshipPath } from './types';

const base: RelationshipPath = {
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
};

describe('classifySiblings', () => {
  it('same father + same mother-house => full (nwanne)', () => {
    // Ugwu Onah & Ezugwu Onah, both in Lolo Duhu's house
    expect(classifySiblings({ ...base, aHouseId: 'lolo-duhu', bHouseId: 'lolo-duhu' })).toBe('full');
  });
  it('same father + different houses => paternal_half (nwanna)', () => {
    // Ugwu Onah (Lolo Duhu) & Ezugwuja Onah (Oyimaja Asogwa)
    expect(classifySiblings({ ...base, aHouseId: 'lolo-duhu', bHouseId: 'oyimaja-asogwa' })).toBe(
      'paternal_half',
    );
  });
  it('same father + unknown houses => unknown_mother', () => {
    // Onah & Enete: children of Ezugwu Nwa Aroke, wives not split in the record
    expect(classifySiblings({ ...base, aFatherId: 'ezugwu', bFatherId: 'ezugwu' })).toBe(
      'unknown_mother',
    );
  });
  it('not one-step-apart => none', () => {
    expect(classifySiblings({ ...base, depthB: 2 })).toBe('none');
  });
});
