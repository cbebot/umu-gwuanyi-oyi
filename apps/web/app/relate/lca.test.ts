import { describe, it, expect } from 'vitest';
import { describeRelationship } from '@uoy/kinship';
import { lowestCommonAncestor, relationshipPath, ancestorsOf, pickList, corpusOf } from './lca';
import { people, getPerson } from '../lineage';

// The engine is corpus-scoped now; these run it over the whole transcription.
const C = corpusOf(people);

/**
 * These hold the browser-side traversal to the SAME cases tests/graph.test.ts
 * holds the SQL functions to. The two must agree: a member should get the same
 * answer today, from static data, as they will from the database later.
 */

const rel = (a: string, b: string) => {
  const p = relationshipPath(a, b, C);
  expect(p, `no path between ${a} and ${b}`).not.toBeNull();
  return describeRelationship(p!);
};

describe('lowest common ancestor', () => {
  it('a father and his son resolve to the father himself', () => {
    const l = lowestCommonAncestor('onah-nwa-aroke', 'james-onah', C);
    expect(l?.id).toBe('onah-nwa-aroke');
    expect(l?.depthA).toBe(0);
    expect(l?.depthB).toBe(1);
  });

  it('finds the NEAREST shared forebear, not the founder', () => {
    // Areji Amoke is an ancestor of everyone. If the rule were wrong, every
    // pair in the kindred would come back as "you both descend from the
    // founder" and the feature would be useless.
    const l = lowestCommonAncestor('ugwu-onah', 'ezugwuja-onah', C);
    expect(l?.id).toBe('onah-nwa-aroke');
    expect(l?.id).not.toBe('areji-amoke');
  });

  it('walks a full line up to the founder', () => {
    const up = ancestorsOf('ugwu-onah', C);
    expect(up.get('onah-nwa-aroke')).toBe(1);
    expect(up.get('ezugwu-nwa-aroke')).toBe(2);
    expect(up.get('areji-amoke')).toBe(6);
  });

  it('the founder has no ancestors', () => {
    expect(ancestorsOf('areji-amoke', C).size).toBe(0);
  });
});

describe('the relationship engine, against the real record', () => {
  it('Ugwu Onah and Ezugwu Onah are nwanne — one mother', () => {
    const r = rel('ugwu-onah', 'ezugwu-onah');
    expect(r.siblingKind).toBe('full');
    expect(r.igbo).toBe('nwanne');
    expect(r.english).toBe('brother');
    expect(r.commonAncestor.name).toBe('Onah Nwa Ezugwu Nwa Aroke');
  });

  it('Ugwu Onah and Ezugwuja Onah are nwanna — one father, different houses', () => {
    const r = rel('ugwu-onah', 'ezugwuja-onah');
    expect(r.siblingKind).toBe('paternal_half');
    expect(r.igbo).toBe('nwanna');
    expect(r.english).toContain('same father');
  });

  it('names the ancestor shared by the two great branches', () => {
    const r = rel('onah-nwa-aroke', 'ezugwuja-ori');
    expect(r.commonAncestor.name).toBe('Ugwuanyi Oyi');
  });

  it('reads a father, a son and a grandson correctly in both registers', () => {
    const father = rel('james-onah', 'onah-nwa-aroke');
    expect(father.english).toBe('father');
    expect(father.igbo).toBe('nna');

    const son = rel('onah-nwa-aroke', 'james-onah');
    expect(son.english).toBe('son');
    expect(son.igbo).toBe('nwa');

    const grandson = rel('ezugwu-nwa-aroke', 'ugwu-onah');
    expect(grandson.english).toBe('grandson');
    expect(grandson.igbo).toBe('nwa nwa');
  });

  it('places the developer beside his brother Kevin, one father one house', () => {
    const r = rel('chukwuemeka-henry-onah', 'kevin-ezugwuja');
    expect(r.commonAncestor.name).toBe('Ezugwuja Onah Nwa Ezugwu Nwa Aroke');
    expect(r.degree).toBe(2);
    expect(r.generationGap).toBe(0);
  });

  it('gives cousins their degree and names where they meet', () => {
    // Gabriel is a son of Ugwu Onah; Ugwuja is a son of Ezugwu Onah. Their
    // fathers are brothers, so they are first cousins meeting at Onah.
    const r = rel('gabriel-ugwu-onah', 'ugwuja-ezugwu-onah');
    expect(r.english).toBe('first cousin');
    expect(r.igbo).toBe('ụmụnna');
    expect(r.commonAncestor.name).toBe('Onah Nwa Ezugwu Nwa Aroke');
  });

  it('always answers in all three registers, for every pair it is given', () => {
    const sample = ['areji-amoke', 'ugwu-onah', 'james-onah', 'chukwuemeka-henry-onah', 'ori-nwa-egwu'];
    for (const a of sample) {
      for (const b of sample) {
        const r = rel(a, b);
        expect(r.plainPath.length).toBeGreaterThan(0);
        expect(r.english.length).toBeGreaterThan(0);
        expect(r.igbo.length).toBeGreaterThan(0);
      }
    }
  });

  it('is symmetric in the ancestor it names', () => {
    for (const [a, b] of [
      ['ugwu-onah', 'ezugwuja-onah'],
      ['gabriel-ugwu-onah', 'ugwuja-ezugwu-onah'],
      ['chukwuemeka-henry-onah', 'james-onah'],
    ] as const) {
      expect(rel(a, b).commonAncestor.id).toBe(rel(b, a).commonAncestor.id);
    }
  });

  it('every person in the record can be related to the founder', () => {
    // If this ever fails, someone has been orphaned from the line.
    for (const p of people) {
      const path = relationshipPath(p.id, 'areji-amoke', C);
      expect(path?.lca, `${p.display} has no path to the founder`).not.toBeNull();
    }
  });
});

describe('the picker', () => {
  it('offers everyone, oldest generation first', () => {
    const list = pickList(C);
    expect(list).toHaveLength(people.length);
    expect(getPerson(list[0]!.id)?.generation).toBe(1);
    expect(list[0]!.label).toContain('Areji Amoke');
  });
});
