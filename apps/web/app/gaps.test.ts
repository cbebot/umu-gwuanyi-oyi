import { describe, it, expect } from 'vitest';
import { findGaps, gapsByKind, gapSummary, kindLabel } from './gaps';
import { people, households, householdsOf } from './lineage';

// The engine is source-agnostic now; these run it over the transcription.
const SOURCE = { people, households };

/**
 * The gaps engine is what turns this from a snapshot into a living record, so
 * it has to be right about what is actually missing — and never invent a hole
 * that is not there.
 */

const gaps = findGaps(SOURCE);

describe('the gaps engine', () => {
  it('finds the people whose life status the record does not give', () => {
    const expected = people.filter((p) => p.lifeStatus === 'unknown' && (p.given || p.lineage));
    const found = gaps.filter((g) => g.kind === 'life-status');
    expect(found).toHaveLength(expected.length);
    expect(expected.length).toBeGreaterThan(0);
  });

  it('asks for the unnamed twins by name, and does not also ask their sex', () => {
    // A person with no name at all gets ONE question — what are they called —
    // not a pile of questions that all depend on the first being answered.
    const twins = people.find((p) => !p.given && !p.lineage);
    expect(twins).toBeDefined();
    const theirs = gaps.filter((g) => g.subjectId === twins!.id);
    expect(theirs).toHaveLength(1);
    expect(theirs[0]!.kind).toBe('person-unnamed');
  });

  it("only asks which wife's house where the father actually had more than one", () => {
    // Asking "which wife?" of a monogamous man is noise, and noise is how a
    // gaps list gets ignored.
    for (const g of gaps.filter((x) => x.kind === 'mother-not-recorded')) {
      const person = people.find((p) => p.id === g.subjectId)!;
      expect(householdsOf(person.fatherId!).length).toBeGreaterThan(1);
    }
  });

  it('flags the wives recorded only as a placeholder', () => {
    const placeholders = households.filter(
      (h) => !h.wifeDisplay || /not yet received/i.test(h.wifeDisplay),
    );
    const found = gaps.filter((g) => g.kind === 'wife-unnamed');
    expect(found).toHaveLength(placeholders.length);
    expect(placeholders.length).toBeGreaterThan(0);
  });

  it('names someone to ask wherever it can', () => {
    // A question addressed to nobody is a question nobody answers.
    const withSomeoneToAsk = gaps.filter((g) => g.askWho !== null);
    expect(withSomeoneToAsk.length).toBeGreaterThan(gaps.length * 0.5);
    for (const g of withSomeoneToAsk) {
      expect(g.askWhy).toBeTruthy();
      expect(g.askWhoId).toBeTruthy();
    }
  });

  it('never asks a person about themselves', () => {
    for (const g of gaps) {
      if (g.subjectId && g.askWhoId && g.kind !== 'wife-unnamed') {
        expect(g.askWhoId).not.toBe(g.subjectId);
      }
    }
  });

  it('writes every question as a question a family member would ask', () => {
    for (const g of gaps) {
      expect(g.question.endsWith('?')).toBe(true);
      expect(g.question.length).toBeGreaterThan(15);
      // No field names, no jargon — this is read by everyone in the kindred.
      expect(g.question).not.toMatch(/life_status|birth_order|house_id|null|undefined/);
    }
  });

  it('never guesses a pronoun for someone whose sex the record does not give', () => {
    // "Ada" means first daughter. Defaulting to "he" would misgender people in
    // the middle of a question asking about them — and most of this record does
    // not state sex, so it would do it hundreds of times over.
    const unknownSex = new Set(
      people.filter((p) => p.sex === 'unknown').map((p) => p.id),
    );
    const offenders = gaps
      .filter((g) => g.subjectId && unknownSex.has(g.subjectId))
      .filter((g) => /\b(he|him|his|she|her|hers)\b/i.test(g.question.replace(g.subject, '')));
    expect(offenders.map((g) => g.question)).toEqual([]);
  });

  it('uses the right pronoun where the record does give sex', () => {
    const female = people.find((p) => p.sex === 'female' && p.lifeStatus === 'unknown');
    if (female) {
      const g = gaps.find((x) => x.subjectId === female.id && x.kind === 'life-status');
      if (g) expect(g.question).toMatch(/\bshe\b/);
    }
    const male = people.find((p) => p.sex === 'male' && p.lifeStatus === 'unknown');
    if (male) {
      const g = gaps.find((x) => x.subjectId === male.id && x.kind === 'life-status');
      if (g) expect(g.question).toMatch(/\bhe\b/);
    }
  });

  it('gives every gap a stable, unique id', () => {
    const ids = gaps.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('groups and counts consistently with the flat list', () => {
    const grouped = gapsByKind(SOURCE);
    const total = grouped.reduce((n, g) => n + g.gaps.length, 0);
    expect(total).toBe(gaps.length);
    for (const g of grouped) expect(kindLabel(g.kind)).toBe(g.label);
  });

  it('reports completeness as a fraction between 0 and 1', () => {
    const s = gapSummary(SOURCE);
    expect(s.total).toBe(gaps.length);
    expect(s.completeness).toBeGreaterThan(0);
    expect(s.completeness).toBeLessThanOrEqual(1);
  });
});
