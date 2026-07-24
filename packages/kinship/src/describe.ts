import type { RelationshipPath, RelationshipResult } from './types';
import { classifySiblings } from './siblings';
import { englishKinship, plainPath } from './english';
import { igboKinship } from './igbo';
import { marriageAdvisory } from './marriage';

export function describeRelationship(p: RelationshipPath): RelationshipResult {
  const degree = (p.depthA ?? 0) + (p.depthB ?? 0);
  const generationGap = (p.depthA ?? 0) - (p.depthB ?? 0);
  return {
    plainPath: plainPath(p),
    english: englishKinship(p),
    igbo: igboKinship(p),
    commonAncestor: { id: p.lca, name: p.lcaName, generation: p.lcaGeneration },
    degree,
    generationGap,
    siblingKind: classifySiblings(p),
    marriageAdvisory: marriageAdvisory(p),
  };
}
