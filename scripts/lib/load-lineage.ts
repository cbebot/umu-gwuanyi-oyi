import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LineageFile, type LineageData } from './lineage-schema';

export async function loadLineage(dir = 'data/lineage'): Promise<LineageData> {
  const merged: LineageData = { persons: [], unions: [], houses: [], children: [], updates: [] };
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const parsed = LineageFile.parse(JSON.parse(readFileSync(join(dir, f), 'utf8')));
    merged.persons.push(...parsed.persons);
    merged.unions.push(...parsed.unions);
    merged.houses.push(...parsed.houses);
    merged.children.push(...parsed.children);
    merged.updates.push(...parsed.updates);
  }
  return merged;
}

/**
 * The record as it stands today: the transcription with every later update
 * applied, in file order.
 *
 * The raw data is left untouched, so anything that needs the 2015 document as
 * it was written — the fidelity tests, an archival export — still has it.
 */
export function resolveLineage(d: LineageData): LineageData {
  if (!d.updates.length) return d;
  const byId = new Map(d.persons.map((p) => [p.id, { ...p }]));
  for (const u of d.updates) {
    const person = byId.get(u.person);
    if (!person) continue; // the validator reports this; do not fail the read
    Object.assign(person, u.set);
  }
  return { ...d, persons: [...byId.values()] };
}
