import type { Person } from '../lineage';
import type { RelationshipPath } from '@uoy/kinship';

/**
 * The engine works over a GIVEN set of people, never a global one.
 *
 * That is what keeps the picker honest: it can only ever offer names the
 * viewer is entitled to see, because those are the only names it is handed.
 */
export interface Corpus {
  people: Person[];
  get(id: string): Person | undefined;
}

export function corpusOf(people: Person[]): Corpus {
  const byId = new Map(people.map((p) => [p.id, p]));
  return { people, get: (id) => byId.get(id) };
}

/**
 * Lowest common ancestor, over the record as it stands.
 *
 * This mirrors `lowest_common_ancestor()` and `relationship_path()` in
 * migration 0007 — deliberately, so the answer a member sees today is the same
 * answer the database will give once it is connected. tests/graph.test.ts holds
 * the SQL to the same cases these tests hold this to.
 *
 * "Lowest" means the nearest shared forebear by total distance, not the oldest.
 * Areji Amoke is an ancestor of everyone, so without that rule every pair in
 * the kindred would come back as descendants of the founder and nothing more
 * useful would ever be said.
 */

/** Every ancestor of a person, with the shortest distance up to each. */
export function ancestorsOf(id: string, c: Corpus): Map<string, number> {
  const out = new Map<string, number>();
  let frontier = [id];
  let depth = 0;
  const seen = new Set([id]);

  while (frontier.length && depth < 60) {
    depth++;
    const next: string[] = [];
    for (const cur of frontier) {
      const p = c.get(cur);
      if (!p?.fatherId) continue;
      if (!out.has(p.fatherId)) out.set(p.fatherId, depth);
      if (!seen.has(p.fatherId)) {
        seen.add(p.fatherId);
        next.push(p.fatherId);
      }
    }
    frontier = next;
  }
  return out;
}

export interface Lca {
  id: string;
  depthA: number;
  depthB: number;
}

export function lowestCommonAncestor(a: string, b: string, c: Corpus): Lca | null {
  // A person counts as their own ancestor at distance zero, so a father and his
  // son resolve to the father rather than to his father.
  const aa = new Map(ancestorsOf(a, c));
  aa.set(a, 0);
  const bb = new Map(ancestorsOf(b, c));
  bb.set(b, 0);

  let best: Lca | null = null;
  for (const [id, da] of aa) {
    const db = bb.get(id);
    if (db === undefined) continue;
    if (!best || da + db < best.depthA + best.depthB) best = { id, depthA: da, depthB: db };
  }
  return best;
}

/** The payload the kinship engine consumes. Shape matches relationship_path(). */
export function relationshipPath(aId: string, bId: string, c: Corpus): RelationshipPath | null {
  const a = c.get(aId);
  const b = c.get(bId);
  if (!a || !b) return null;

  const lca = lowestCommonAncestor(aId, bId, c);
  const lcaPerson = lca ? c.get(lca.id) : undefined;

  return {
    a: aId,
    b: bId,
    lca: lca?.id ?? null,
    lcaName: lcaPerson?.display ?? null,
    lcaGeneration: lcaPerson?.generation ?? null,
    depthA: lca?.depthA ?? null,
    depthB: lca?.depthB ?? null,
    sexA: a.sex,
    sexB: b.sex,
    // The house is what separates nwanne from nwanna. Most wives in this record
    // have no person row of their own, so the mother ids stay null and the
    // house carries the distinction — which is how the schema was designed.
    aHouseId: a.houseId,
    bHouseId: b.houseId,
    aFatherId: a.fatherId,
    bFatherId: b.fatherId,
    aMotherId: null,
    bMotherId: null,
  };
}

/** Everyone, ordered for a picker: by generation, then by name. */
export function pickList(c: Corpus): Array<{ id: string; label: string }> {
  return [...c.people]
    .sort((x, y) => x.generation - y.generation || x.display.localeCompare(y.display))
    .map((p) => ({
      id: p.id,
      label: `${p.display} · generation ${p.generation}`,
    }));
}
