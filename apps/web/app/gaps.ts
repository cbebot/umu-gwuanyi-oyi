import type { Person, Household } from './lineage';

/**
 * The gaps engine.
 *
 * A record that hides what it does not know slowly becomes a record nobody
 * trusts. This finds every hole in the lineage, says plainly what is missing,
 * and — the part that matters — names the person most likely to be able to
 * close it.
 *
 * The brief calls for nudging "the specific person most likely to know". That
 * is computable: for a question about someone, ask their father, then their
 * eldest brother, then the head of their house. Asking the whole kindred a
 * general question gets a general silence; asking one man about his own
 * father's household gets an answer.
 */

export type GapKind =
  | 'life-status'
  | 'sex'
  | 'mother-not-recorded'
  | 'wife-unnamed'
  | 'person-unnamed'
  | 'birth-order'
  | 'wayfinding';

export interface Gap {
  id: string;
  kind: GapKind;
  /** Who or what the gap is about. */
  subject: string;
  subjectId: string | null;
  /** The question, in words a family member would actually use. */
  question: string;
  /** Who is most likely to know, and why them. */
  askWho: string | null;
  askWhoId: string | null;
  askWhy: string | null;
  /** Higher sorts first: the living, the recent, the answerable. */
  weight: number;
}

/**
 * Pronouns, never guessed.
 *
 * Where the record does not state a person's sex, the question uses "they".
 * Defaulting to "he" would misgender people in the middle of a question asking
 * about them — and it would do it hundreds of times over, since most of the
 * record does not give sex at all. "Ada" means first daughter; the engine must
 * not call her "he" while asking whether she is alive.
 */
function they(p: Person): { subj: string; obj: string; poss: string } {
  if (p.sex === 'male') return { subj: 'he', obj: 'him', poss: 'his' };
  if (p.sex === 'female') return { subj: 'she', obj: 'her', poss: 'her' };
  return { subj: 'they', obj: 'them', poss: 'their' };
}

const KIND_LABEL: Record<GapKind, string> = {
  'life-status': 'Living or late',
  sex: 'Man or woman',
  'mother-not-recorded': "Which wife's house",
  'wife-unnamed': "A wife's name",
  'person-unnamed': 'A name never received',
  'birth-order': 'Rank among brothers',
  wayfinding: 'The way home',
};

export function kindLabel(k: GapKind): string {
  return KIND_LABEL[k];
}

/**
 * The nearest person who would plausibly know about someone: their father, then
 * their eldest recorded brother, then their father's father.
 */
export interface GapSource {
  people: Person[];
  households: Household[];
}

function whoWouldKnow(
  p: Person,
  getPerson: (id: string) => Person | undefined,
  childrenById: (id: string) => Person[],
): { person: Person; why: string } | null {
  const father = p.fatherId ? getPerson(p.fatherId) : undefined;
  if (father && father.lifeStatus !== 'late') {
    return { person: father, why: 'their father' };
  }
  if (father) {
    const siblings = childrenById(father.id).filter((b) => b.id !== p.id);
    const living = siblings.find((b) => b.lifeStatus === 'living');
    if (living) {
      return { person: living, why: 'of the same household' };
    }
    const eldest = siblings[0];
    if (eldest) return { person: eldest, why: 'the eldest of the same household' };
    return { person: father, why: 'their father' };
  }
  return null;
}

function gapFor(
  kind: GapKind,
  p: Person,
  question: string,
  weight: number,
  getPerson: (id: string) => Person | undefined,
  childrenById: (id: string) => Person[],
): Gap {
  const ask = whoWouldKnow(p, getPerson, childrenById);
  return {
    id: `${kind}:${p.id}`,
    kind,
    subject: p.display,
    subjectId: p.id,
    question,
    askWho: ask?.person.display ?? null,
    askWhoId: ask?.person.id ?? null,
    askWhy: ask?.why ?? null,
    weight,
  };
}

/**
 * Everything the record does not yet know, over the set it is given.
 *
 * The set matters: this runs over the people the VIEWER may see, so an elder
 * gets the whole record's gaps and nobody else gets a list of names they were
 * never entitled to read.
 */
export function findGaps(source: GapSource): Gap[] {
  const { people, households } = source;
  const byId = new Map(people.map((p) => [p.id, p]));
  const getPerson = (id: string) => byId.get(id);
  const kids = new Map<string, Person[]>();
  for (const p of people) {
    if (p.fatherId) kids.set(p.fatherId, [...(kids.get(p.fatherId) ?? []), p]);
  }
  const childrenById = (f: string) => kids.get(f) ?? [];
  const householdsOf = (h: string) => households.filter((x) => x.husbandId === h);

  const gaps: Gap[] = [];

  for (const p of people) {
    // A person with no given and no lineage name — the unnamed twins.
    if (!p.given && !p.lineage) {
      gaps.push(
        gapFor('person-unnamed', p, `What are the names of ${p.display.toLowerCase()}?`, 90, getPerson, childrenById),
      );
      continue;
    }

    if (p.lifeStatus === 'unknown') {
      const g = they(p);
      const verb = g.subj === 'they' ? 'have' : 'has';
      gaps.push(
        gapFor('life-status', p, `Is ${p.display} living, or ${verb} ${g.subj} passed?`, 100, getPerson, childrenById),
      );
    }

    if (p.sex === 'unknown') {
      gaps.push(gapFor('sex', p, `Is ${p.display} a man or a woman?`, 60, getPerson, childrenById));
    }

    // Only meaningful where the father had more than one house: otherwise there
    // is no ambiguity about which wife bore the child.
    if (p.fatherId && !p.houseId && householdsOf(p.fatherId).length > 1) {
      const father = getPerson(p.fatherId);
      gaps.push(
        gapFor(
          'mother-not-recorded',
          p,
          `Which of ${father?.display ?? 'his father'}'s wives was the mother of ${p.display}?`,
          80,
          getPerson,
          childrenById,
        ),
      );
    }
  }

  // Wives recorded only as a placeholder.
  for (const h of households) {
    if (!h.wifeDisplay || /not yet received/i.test(h.wifeDisplay)) {
      const husband = getPerson(h.husbandId);
      gaps.push({
        id: `wife-unnamed:${h.unionId}`,
        kind: 'wife-unnamed',
        subject: husband?.display ?? h.husbandId,
        subjectId: h.husbandId,
        question: `The record says ${husband?.display ?? 'this man'} married, but does not give his wife's name. What was she called?`,
        askWho: husband?.display ?? null,
        askWhoId: husband?.id ?? null,
        askWhy: 'his own household',
        weight: 85,
      });
    }
  }

  return gaps.sort((a, b) => b.weight - a.weight || a.subject.localeCompare(b.subject));
}

export function gapsByKind(source: GapSource): Array<{ kind: GapKind; label: string; gaps: Gap[] }> {
  const all = findGaps(source);
  const kinds = [...new Set(all.map((g) => g.kind))];
  return kinds
    .map((kind) => ({ kind, label: kindLabel(kind), gaps: all.filter((g) => g.kind === kind) }))
    .sort((a, b) => b.gaps.length - a.gaps.length);
}

export interface GapSummary {
  total: number;
  byKind: Array<{ kind: GapKind; label: string; count: number }>;
  /** How much of the record is complete, as a share of the checks made. */
  completeness: number;
}

export function gapSummary(source: GapSource): GapSummary {
  const grouped = gapsByKind(source);
  const { people, households } = source;
  const total = grouped.reduce((n, g) => n + g.gaps.length, 0);
  // Three checks per person (status, sex, mother) plus one per household.
  const checks = people.length * 3 + households.length;
  return {
    total,
    byKind: grouped.map((g) => ({ kind: g.kind, label: g.label, count: g.gaps.length })),
    completeness: checks === 0 ? 1 : Math.max(0, 1 - total / checks),
  };
}
