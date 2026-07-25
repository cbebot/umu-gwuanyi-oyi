import { supabase } from './supabase';
import type { Person, Household } from './lineage';

/**
 * The lineage, read from the database as the viewer.
 *
 * Every function here goes through the viewer's session, so Row-Level Security
 * decides what comes back. A stranger sees the founding generations; a verified
 * member sees the family. Nothing filters in the interface — if a row must not
 * be seen, Postgres does not return it.
 *
 * This replaces the build-time JSON for anything showing member data. The JSON
 * remains only for figures that are already public (the counts on the home
 * page) and for the gaps engine, which runs over the transcription rather than
 * over the live record.
 */

interface PersonRow {
  id: string;
  given_names: string | null;
  lineage_name: string | null;
  display_name: string;
  sex: 'male' | 'female' | 'unknown';
  life_status: 'living' | 'late' | 'unknown';
  is_founder: boolean;
  birth_order: number | null;
  birth_order_label: string | null;
  occupation: string | null;
  notes: string | null;
  data_source: string | null;
  generation_number: number | null;
}

/**
 * Slugs are what the URLs carry, but the database keys on UUIDv5 derived from
 * them. Keeping the mapping here means a link that worked before the database
 * existed still works now.
 */
export { slugToId } from '../../../scripts/lib/seed-gen';

function toPerson(
  row: PersonRow,
  edge?: { father_id: string | null; house_id: string | null; parentage_type: string },
  otherEdges: Array<{ father_id: string | null; parentage_type: string }> = [],
): Person {
  return {
    id: row.id,
    given: row.given_names,
    lineage: row.lineage_name,
    display: row.display_name,
    sex: row.sex,
    lifeStatus: row.life_status,
    lifeStatusConfirmed: null,
    lifeStatusFrom2015: false,
    isFounder: row.is_founder,
    birthOrder: row.birth_order,
    birthOrderLabel: row.birth_order_label,
    titles: [],
    occupation: row.occupation,
    notes: row.notes,
    dataSource: row.data_source,
    generation: row.generation_number ?? 0,
    fatherId: edge?.father_id ?? null,
    houseId: edge?.house_id ?? null,
    houseName: null,
    otherFathers: otherEdges.map((e) => ({ id: e.father_id, kind: e.parentage_type })),
  };
}

const PERSON_COLUMNS =
  'id, given_names, lineage_name, display_name, sex, life_status, is_founder, birth_order, birth_order_label, occupation, notes, data_source, generation_number';

/** Everyone the viewer is entitled to see, oldest generation first. */
export async function readPeople(): Promise<Person[]> {
  const db = await supabase();
  const [{ data: people }, { data: edges }] = await Promise.all([
    db.from('person').select(PERSON_COLUMNS).order('generation_number').order('display_name'),
    db.from('parent_child').select('child_id, father_id, house_id, parentage_type'),
  ]);
  if (!people) return [];

  const bio = new Map<string, { father_id: string | null; house_id: string | null; parentage_type: string }>();
  const other = new Map<string, Array<{ father_id: string | null; parentage_type: string }>>();
  for (const e of edges ?? []) {
    if (e.parentage_type === 'biological') bio.set(e.child_id, e);
    else other.set(e.child_id, [...(other.get(e.child_id) ?? []), e]);
  }
  return (people as PersonRow[]).map((p) => toPerson(p, bio.get(p.id), other.get(p.id) ?? []));
}

export async function readPerson(id: string): Promise<Person | null> {
  const db = await supabase();
  const { data } = await db.from('person').select(PERSON_COLUMNS).eq('id', id).maybeSingle();
  if (!data) return null;
  const { data: edges } = await db
    .from('parent_child')
    .select('child_id, father_id, house_id, parentage_type')
    .eq('child_id', id);
  const bio = (edges ?? []).find((e) => e.parentage_type === 'biological');
  const other = (edges ?? []).filter((e) => e.parentage_type !== 'biological');
  return toPerson(data as PersonRow, bio, other);
}

/** A man's households, in the order the record gives his wives. */
export async function readHouseholds(husbandId: string): Promise<Household[]> {
  const db = await supabase();
  const { data } = await db
    .from('marital_union')
    .select('id, husband_id, wife_display_name, wife_maiden_family, wife_order, notes')
    .eq('husband_id', husbandId)
    .order('wife_order');
  if (!data) return [];
  const { data: houses } = await db
    .from('house')
    .select('id, union_id, house_name')
    .in('union_id', data.map((u) => u.id));
  const byUnion = new Map((houses ?? []).map((h) => [h.union_id, h]));
  return data.map((u) => {
    const h = byUnion.get(u.id);
    return {
      unionId: u.id,
      husbandId: u.husband_id,
      wifeDisplay: u.wife_display_name,
      wifeMaiden: u.wife_maiden_family,
      wifeOrder: u.wife_order,
      houseId: h?.id ?? null,
      houseName: h?.house_name ?? null,
      notes: u.notes,
    };
  });
}

/**
 * How the viewer stands right now. Used to tell them plainly what they can and
 * cannot see, rather than letting the tree look mysteriously short.
 */
export async function viewerStanding(): Promise<{
  signedIn: boolean;
  visible: number;
  total: number | null;
}> {
  const db = await supabase();
  const {
    data: { user },
  } = await db.auth.getUser();
  const { count } = await db.from('person').select('id', { count: 'exact', head: true });
  return { signedIn: Boolean(user), visible: count ?? 0, total: null };
}

/**
 * An index over exactly what the viewer may see.
 *
 * Relationships are derived from that visible set, so a person whose row RLS
 * withheld simply does not appear as anybody's father or sibling. The tree
 * shortens honestly rather than showing a name the viewer cannot open.
 */
export interface LineageView {
  people: Person[];
  get(id: string): Person | undefined;
  childrenOf(fatherId: string): Person[];
  lineToFounder(id: string): Person[];
  byGeneration(): Map<number, Person[]>;
  founder(): Person | undefined;
}

export async function readIndex(): Promise<LineageView> {
  const people = await readPeople();
  const byId = new Map(people.map((p) => [p.id, p]));
  const kids = new Map<string, Person[]>();
  for (const p of people) {
    if (!p.fatherId) continue;
    kids.set(p.fatherId, [...(kids.get(p.fatherId) ?? []), p]);
  }

  return {
    people,
    get: (id) => byId.get(id),
    childrenOf: (fatherId) =>
      [...(kids.get(fatherId) ?? [])].sort((a, b) => {
        if (a.birthOrder != null && b.birthOrder != null) return a.birthOrder - b.birthOrder;
        if (a.birthOrder != null) return -1;
        if (b.birthOrder != null) return 1;
        return 0;
      }),
    lineToFounder: (id) => {
      const line: Person[] = [];
      let cur = byId.get(id);
      for (let i = 0; i < 60 && cur; i++) {
        line.push(cur);
        cur = cur.fatherId ? byId.get(cur.fatherId) : undefined;
      }
      return line;
    },
    byGeneration: () => {
      const m = new Map<number, Person[]>();
      for (const p of people) m.set(p.generation, [...(m.get(p.generation) ?? []), p]);
      return new Map([...m].sort((a, b) => a[0] - b[0]));
    },
    founder: () => people.find((p) => p.isFounder),
  };
}
