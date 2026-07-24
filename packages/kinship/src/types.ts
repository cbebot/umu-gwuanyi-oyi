export type Sex = 'male' | 'female' | 'unknown';
export type SiblingKind = 'full' | 'paternal_half' | 'maternal_half' | 'unknown_mother' | 'none';

export interface RelationshipPath {
  a: string;
  b: string;
  lca: string | null;
  lcaName: string | null;
  lcaGeneration: number | null;
  depthA: number | null; // edges from A up to LCA
  depthB: number | null; // edges from B up to LCA
  sexA: Sex;
  sexB: Sex;
  aHouseId: string | null;
  bHouseId: string | null;
  aFatherId: string | null;
  bFatherId: string | null;
  aMotherId: string | null;
  bMotherId: string | null;
}

export interface MarriageAdvisory {
  tooClose: boolean;
  reason: string | null;
}

export interface RelationshipResult {
  plainPath: string;
  english: string;
  igbo: string;
  commonAncestor: { id: string | null; name: string | null; generation: number | null };
  degree: number; // total edges between A and B
  generationGap: number; // depthA - depthB (positive => B is above A)
  siblingKind: SiblingKind;
  marriageAdvisory: MarriageAdvisory;
}
