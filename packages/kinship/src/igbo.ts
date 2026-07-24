import type { RelationshipPath, Sex } from './types';
import { categorize } from './category';

const pick = (s: Sex, m: string, f: string, n: string) =>
  s === 'male' ? m : s === 'female' ? f : n;

export function igboKinship(p: RelationshipPath): string {
  const c = categorize(p);
  switch (c.kind) {
    case 'self':
      return 'otu onye ahụ';
    case 'none':
      return 'enweghị nna ochie nkịtị';
    case 'ancestor':
      if (c.up === 1) return pick(p.sexB, 'nna', 'nne', 'nne maọbụ nna');
      return pick(p.sexB, 'nna', 'nne', 'nne') + ' ochie'.repeat(c.up - 1);
    case 'descendant':
      return 'nwa' + ' nwa'.repeat(c.down - 1);
    case 'sibling':
      if (c.sib === 'paternal_half') return 'nwanna';
      if (c.sib === 'maternal_half') return 'nwanne (otu nne)';
      if (c.sib === 'unknown_mother') return 'nwanne (nne amaghị)';
      return 'nwanne';
    case 'auntuncle':
      return pick(p.sexB, 'nwanne nna', 'nwanne nne', 'nwanne nne maọbụ nna');
    case 'niecenephew':
      return 'nwa nwanne';
    case 'cousin':
      return 'ụmụnna';
  }
}
