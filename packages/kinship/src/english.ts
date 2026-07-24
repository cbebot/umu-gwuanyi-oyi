import type { RelationshipPath, Sex } from './types';
import { categorize } from './category';

const ORDINALS = [
  'zeroth',
  'first',
  'second',
  'third',
  'fourth',
  'fifth',
  'sixth',
  'seventh',
  'eighth',
];
export function ordinal(n: number): string {
  return ORDINALS[n] ?? `${n}th`;
}

function male(s: Sex, m: string, f: string, n: string): string {
  return s === 'male' ? m : s === 'female' ? f : n;
}
function ancestorWord(up: number, s: Sex): string {
  if (up === 1) return male(s, 'father', 'mother', 'parent');
  if (up === 2) return male(s, 'grandfather', 'grandmother', 'grandparent');
  return 'great-'.repeat(up - 2) + male(s, 'grandfather', 'grandmother', 'grandparent');
}
function descendantWord(down: number, s: Sex): string {
  if (down === 1) return male(s, 'son', 'daughter', 'child');
  if (down === 2) return male(s, 'grandson', 'granddaughter', 'grandchild');
  return 'great-'.repeat(down - 2) + male(s, 'grandson', 'granddaughter', 'grandchild');
}
function removedPhrase(r: number): string {
  if (r === 0) return '';
  if (r === 1) return ' once removed';
  if (r === 2) return ' twice removed';
  return ` ${r} times removed`;
}

export function englishKinship(p: RelationshipPath): string {
  const c = categorize(p);
  switch (c.kind) {
    case 'self':
      return 'the same person';
    case 'none':
      return 'no recorded common ancestor';
    case 'ancestor':
      return ancestorWord(c.up, p.sexB);
    case 'descendant':
      return descendantWord(c.down, p.sexB);
    case 'sibling':
      if (c.sib === 'none') return 'sibling';
      return (
        male(p.sexB, 'brother', 'sister', 'sibling') +
        (c.sib === 'paternal_half'
          ? ' (same father)'
          : c.sib === 'maternal_half'
            ? ' (same mother)'
            : c.sib === 'unknown_mother'
              ? ' (same father; mother not recorded)'
              : '')
      );
    case 'auntuncle': {
      const base = male(p.sexB, 'uncle', 'aunt', 'aunt or uncle');
      return c.steps === 1 ? base : 'great-'.repeat(c.steps - 1) + base;
    }
    case 'niecenephew': {
      const base = male(p.sexB, 'nephew', 'niece', 'niece or nephew');
      return c.steps === 1 ? base : 'great-'.repeat(c.steps - 1) + base;
    }
    case 'cousin':
      return `${ordinal(c.degree)} cousin${removedPhrase(c.removed)}`;
  }
}

export function plainPath(p: RelationshipPath): string {
  const c = categorize(p);
  switch (c.kind) {
    case 'self':
      return 'you';
    case 'none':
      return 'no traceable path in the record';
    case 'ancestor':
      return `your ${ancestorWord(c.up, p.sexB)}`;
    case 'descendant':
      return `your ${descendantWord(c.down, p.sexB)}`;
    case 'sibling':
      return `your ${male(p.sexB, 'brother', 'sister', 'sibling')}`;
    case 'auntuncle':
      return `your parent's ${male(p.sexB, 'brother', 'sister', 'sibling')}`;
    case 'niecenephew':
      return `your sibling's ${male(p.sexB, 'son', 'daughter', 'child')}`;
    case 'cousin':
      return `your ${ordinal(c.degree)} cousin${removedPhrase(c.removed)}`;
  }
}
