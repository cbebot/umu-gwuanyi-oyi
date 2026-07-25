import data from '../generated/lineage.json';

/**
 * The lineage, read on the server at build time.
 *
 * Nothing here reaches the browser as data — the pages render to HTML on the
 * server, so a member on a cheap phone over a weak network downloads markup and
 * not a 200KB graph.
 *
 * Temporary source. Once members can sign in, this reads the database through
 * the RLS policies so each viewer sees exactly what they are entitled to see,
 * and no more.
 */

export interface Person {
  id: string;
  given: string | null;
  lineage: string | null;
  display: string;
  sex: 'male' | 'female' | 'unknown';
  lifeStatus: 'living' | 'late' | 'unknown';
  /** When this was confirmed since the 2015 document, if it has been. */
  lifeStatusConfirmed: string | null;
  /** True when the status is inherited from 2015 and unconfirmed since. */
  lifeStatusFrom2015: boolean;
  isFounder: boolean;
  birthOrder: number | null;
  birthOrderLabel: string | null;
  titles: string[];
  occupation: string | null;
  notes: string | null;
  dataSource: string | null;
  generation: number;
  fatherId: string | null;
  houseId: string | null;
  houseName: string | null;
  otherFathers: Array<{ id: string | null; kind: string }>;
}

export interface Household {
  unionId: string;
  husbandId: string;
  wifeDisplay: string | null;
  wifeMaiden: string | null;
  wifeOrder: number | null;
  houseId: string | null;
  houseName: string | null;
  notes: string | null;
}

export interface RecordUpdate {
  person: string;
  note: string | null;
  recordedOn: string | null;
  dataSource: string | null;
  changed: string[];
}

export const people = data.people as Person[];
export const households = data.households as Household[];
export const updates = data.updates as RecordUpdate[];

/** What has been recorded about this person since the 2015 document. */
export function updatesFor(id: string): RecordUpdate[] {
  return updates.filter((u) => u.person === id);
}

const byId = new Map(people.map((p) => [p.id, p]));
const childrenOf = new Map<string, Person[]>();
for (const p of people) {
  if (!p.fatherId) continue;
  const list = childrenOf.get(p.fatherId) ?? [];
  list.push(p);
  childrenOf.set(p.fatherId, list);
}

export function getPerson(id: string): Person | undefined {
  return byId.get(id);
}

/**
 * A father's children, in the order the record gives them: those with a
 * recorded rank first, in rank order, then the rest as transcribed. Birth order
 * carries real rights in Igbo custom, so where it is known it leads — and where
 * it is not, nothing is invented to fill the gap.
 */
export function childrenById(fatherId: string): Person[] {
  const list = childrenOf.get(fatherId) ?? [];
  return [...list].sort((a, b) => {
    if (a.birthOrder != null && b.birthOrder != null) return a.birthOrder - b.birthOrder;
    if (a.birthOrder != null) return -1;
    if (b.birthOrder != null) return 1;
    return 0;
  });
}

export function householdsOf(husbandId: string): Household[] {
  return households
    .filter((h) => h.husbandId === husbandId)
    .sort((a, b) => (a.wifeOrder ?? 99) - (b.wifeOrder ?? 99));
}

/**
 * A man's compound: each wife's house, with her children under her, plus any
 * children whose mother the record does not name.
 *
 * This is the view Western genealogy tools cannot draw, and it is the one that
 * matters most — it is what separates nwanne (same mother) from children of the
 * same father by different mothers.
 */
export function compoundOf(husbandId: string): {
  houses: Array<{ household: Household; children: Person[] }>;
  unplaced: Person[];
} {
  const kids = childrenById(husbandId);
  const hs = householdsOf(husbandId);
  const houses = hs.map((household) => ({
    household,
    children: kids.filter((k) => k.houseId && k.houseId === household.houseId),
  }));
  const placed = new Set(houses.flatMap((h) => h.children.map((c) => c.id)));
  return { houses, unplaced: kids.filter((k) => !placed.has(k.id)) };
}

/** The line upward, from a person to the founder. */
export function lineToFounder(id: string): Person[] {
  const line: Person[] = [];
  let cur = byId.get(id);
  for (let i = 0; i < 60 && cur; i++) {
    line.push(cur);
    cur = cur.fatherId ? byId.get(cur.fatherId) : undefined;
  }
  return line;
}

export function founder(): Person {
  const f = people.find((p) => p.isFounder);
  if (!f) throw new Error('no founder in the record');
  return f;
}

export function generations(): Map<number, Person[]> {
  const m = new Map<number, Person[]>();
  for (const p of people) {
    const list = m.get(p.generation) ?? [];
    list.push(p);
    m.set(p.generation, list);
  }
  return new Map([...m].sort((a, b) => a[0] - b[0]));
}

/** Descendants of a person, breadth-first — used to draw a branch. */
export function descendantsOf(id: string): Person[] {
  const out: Person[] = [];
  const queue = [...childrenById(id)];
  while (queue.length) {
    const p = queue.shift()!;
    out.push(p);
    queue.push(...childrenById(p.id));
  }
  return out;
}

export const ORDINALS = [
  '',
  'first',
  'second',
  'third',
  'fourth',
  'fifth',
  'sixth',
  'seventh',
  'eighth',
  'ninth',
  'tenth',
  'eleventh',
  'twelfth',
];
