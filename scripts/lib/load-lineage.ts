import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LineageFile, type LineageData } from './lineage-schema';

export async function loadLineage(dir = 'data/lineage'): Promise<LineageData> {
  const merged: LineageData = { persons: [], unions: [], houses: [], children: [] };
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const parsed = LineageFile.parse(JSON.parse(readFileSync(join(dir, f), 'utf8')));
    merged.persons.push(...parsed.persons);
    merged.unions.push(...parsed.unions);
    merged.houses.push(...parsed.houses);
    merged.children.push(...parsed.children);
  }
  return merged;
}
