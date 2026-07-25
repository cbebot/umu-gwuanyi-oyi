import type { LineageDataLike } from './lineage-schema';

export function validateLineage(d: LineageDataLike): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  // Collect ids first. A duplicate id is fatal: the Sets below would silently
  // merge the two rows, the referential checks would all still pass, and the
  // seed's `on conflict do nothing` would quietly drop a real person from the
  // family record with no error anywhere.
  const dupIds = (kind: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const i of ids) {
      if (seen.has(i)) errors.push(`duplicate ${kind} id: '${i}'`);
      seen.add(i);
    }
    return seen;
  };
  const persons = dupIds('person', d.persons.map((p) => p.id));
  const unions = dupIds('union', d.unions.map((u) => u.id));
  const houses = dupIds('house', d.houses.map((h) => h.id));

  for (const u of d.unions) {
    if (!persons.has(u.husband)) errors.push(`union ${u.id}: husband '${u.husband}' missing`);
    if (u.wife && !persons.has(u.wife)) errors.push(`union ${u.id}: wife '${u.wife}' missing`);
    // Mirrors the union_wife_identified constraint in migration 0003. Caught
    // here so a transcription gap surfaces at `pnpm validate`, not as an opaque
    // constraint violation part-way through loading the seed.
    if (!u.wife && !u.wifeDisplay?.trim()) {
      errors.push(
        `union ${u.id}: the wife is not identified — give wife or wifeDisplay ` +
          `(use an explicit placeholder if the record leaves her name blank)`,
      );
    }
  }
  for (const h of d.houses)
    if (!unions.has(h.union)) errors.push(`house ${h.id}: union '${h.union}' missing`);
  for (const c of d.children) {
    if (!persons.has(c.child)) errors.push(`child edge: child '${c.child}' missing`);
    if (c.father && !persons.has(c.father))
      errors.push(`child '${c.child}': father '${c.father}' missing`);
    if (c.mother && !persons.has(c.mother))
      errors.push(`child '${c.child}': mother '${c.mother}' missing`);
    if (c.house && !houses.has(c.house))
      errors.push(`child '${c.child}': house '${c.house}' missing`);
  }

  const unionById = new Map(d.unions.map((u) => [u.id, u]));
  const houseById = new Map(d.houses.map((h) => [h.id, h]));
  for (const c of d.children) {
    if (c.house && c.father) {
      const h = houseById.get(c.house);
      const u = h && unionById.get(h.union);
      if (u && u.husband !== c.father)
        warnings.push(
          `child '${c.child}': house belongs to '${u.husband}' but father is '${c.father}'`,
        );
    }
  }

  const bo = new Map<string, Set<number>>();
  for (const c of d.children) {
    if (c.father && c.birthOrder != null) {
      const s = bo.get(c.father) ?? new Set<number>();
      if (s.has(c.birthOrder))
        errors.push(`father '${c.father}': duplicate birth order ${c.birthOrder}`);
      s.add(c.birthOrder);
      bo.set(c.father, s);
    }
  }

  // An update that names nobody is a change silently going nowhere — the exact
  // failure mode the update mechanism exists to prevent.
  for (const u of d.updates ?? []) {
    if (!persons.has(u.person)) {
      errors.push(`update: person '${u.person}' does not exist in the record`);
    }
    if (u.set.lifeStatus === 'late' && u.set.deathYear == null && !u.note) {
      warnings.push(
        `update for '${u.person}': records a death with neither a year nor a note — ` +
          `say what is known, even if the year is not`,
      );
    }
  }

  const names = new Map<string, number>();
  for (const p of d.persons) {
    const n = (p.display ?? `${p.given ?? ''} ${p.lineage ?? ''}`).trim();
    names.set(n, (names.get(n) ?? 0) + 1);
  }
  for (const [n, count] of names)
    if (count > 1) warnings.push(`duplicate display name: '${n}' (${count})`);

  return { errors, warnings };
}
