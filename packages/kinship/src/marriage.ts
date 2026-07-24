import type { RelationshipPath, MarriageAdvisory } from './types';

export interface MarriageOptions {
  prohibitedTotalDepth: number;
}
const DEFAULTS: MarriageOptions = { prohibitedTotalDepth: 12 };

export function marriageAdvisory(
  p: RelationshipPath,
  opts: MarriageOptions = DEFAULTS,
): MarriageAdvisory {
  if (p.lca == null || p.depthA == null || p.depthB == null) return { tooClose: false, reason: null };
  const total = p.depthA + p.depthB;
  if (total <= opts.prohibitedTotalDepth) {
    return {
      tooClose: true,
      reason: `Shared descent from ${p.lcaName ?? 'a common ancestor'}; by custom this is regarded as too close to marry.`,
    };
  }
  return { tooClose: false, reason: null };
}
