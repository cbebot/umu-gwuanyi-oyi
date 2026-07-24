import type { RelationshipPath, SiblingKind } from './types';

export function classifySiblings(p: RelationshipPath): SiblingKind {
  if (p.depthA !== 1 || p.depthB !== 1) return 'none';
  const sameFather = !!p.aFatherId && p.aFatherId === p.bFatherId;
  const sameHouse = !!p.aHouseId && p.aHouseId === p.bHouseId;
  const housesKnown = !!p.aHouseId && !!p.bHouseId;
  const sameMother = !!p.aMotherId && p.aMotherId === p.bMotherId;

  if (sameFather && sameHouse) return 'full'; // nwanne (same mother-house)
  if (sameFather && housesKnown && !sameHouse) return 'paternal_half'; // nwanna
  if (sameFather && !housesKnown) {
    if (sameMother) return 'full';
    return 'unknown_mother';
  }
  if (sameMother && !sameFather) return 'maternal_half';
  return 'none';
}
