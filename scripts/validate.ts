import { loadLineage } from './lib/load-lineage';
import { validateLineage } from './lib/validate-core';

const d = await loadLineage();
const { errors, warnings } = validateLineage(d);
warnings.forEach((w) => console.warn('WARN ', w));
errors.forEach((e) => console.error('ERROR', e));
console.log(
  `persons=${d.persons.length} unions=${d.unions.length} houses=${d.houses.length} children=${d.children.length}`,
);
if (errors.length) process.exit(1);
