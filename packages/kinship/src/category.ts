import type { RelationshipPath, SiblingKind } from './types';
import { classifySiblings } from './siblings';

export type Category =
  | { kind: 'self' }
  | { kind: 'ancestor'; up: number } // B is A's ancestor
  | { kind: 'descendant'; down: number } // B is A's descendant
  | { kind: 'sibling'; sib: SiblingKind }
  | { kind: 'auntuncle'; steps: number } // B is A's (grand-)aunt/uncle; steps = generations above
  | { kind: 'niecenephew'; steps: number } // B is A's (grand-)niece/nephew
  | { kind: 'cousin'; degree: number; removed: number }
  | { kind: 'none' };

export function categorize(p: RelationshipPath): Category {
  const da = p.depthA,
    db = p.depthB;
  if (p.lca == null || da == null || db == null) return { kind: 'none' };
  if (da === 0 && db === 0) return { kind: 'self' };
  if (da === 0) return { kind: 'descendant', down: db };
  if (db === 0) return { kind: 'ancestor', up: da };
  if (da === 1 && db === 1) return { kind: 'sibling', sib: classifySiblings(p) };
  const degree = Math.min(da, db) - 1;
  const removed = Math.abs(da - db);
  if (degree === 0) {
    return da > db ? { kind: 'auntuncle', steps: da - db } : { kind: 'niecenephew', steps: db - da };
  }
  return { kind: 'cousin', degree, removed };
}
