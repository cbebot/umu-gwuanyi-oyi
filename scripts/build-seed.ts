import { writeFileSync } from 'node:fs';
import { loadLineage } from './lib/load-lineage';
import { validateLineage } from './lib/validate-core';
import { buildSeedSql } from './lib/seed-gen';

const d = await loadLineage();
const { errors } = validateLineage(d);
if (errors.length) {
  errors.forEach((e) => console.error('ERROR', e));
  process.exit(1);
}
writeFileSync('supabase/seed.sql', buildSeedSql(d));
console.log(
  `Wrote supabase/seed.sql — ${d.persons.length} persons, ${d.unions.length} unions, ${d.children.length} edges`,
);
