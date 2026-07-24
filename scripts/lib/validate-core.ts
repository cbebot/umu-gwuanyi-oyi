import type { LineageData } from './lineage-schema';

export function validateLineage(d: LineageData): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const persons = new Set(d.persons.map((p) => p.id));
  const unions = new Set(d.unions.map((u) => u.id));
  const houses = new Set(d.houses.map((h) => h.id));

  for (const u of d.unions) {
    if (!persons.has(u.husband)) errors.push(`union ${u.id}: husband '${u.husband}' missing`);
    if (u.wife && !persons.has(u.wife)) errors.push(`union ${u.id}: wife '${u.wife}' missing`);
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

  const names = new Map<string, number>();
  for (const p of d.persons) {
    const n = (p.display ?? `${p.given ?? ''} ${p.lineage ?? ''}`).trim();
    names.set(n, (names.get(n) ?? 0) + 1);
  }
  for (const [n, count] of names)
    if (count > 1) warnings.push(`duplicate display name: '${n}' (${count})`);

  return { errors, warnings };
}
