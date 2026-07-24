/**
 * Verifies the lineage as it actually sits in the database.
 *
 *   pnpm verify:lineage                    structural integrity only
 *   SEED_COMPLETE=1 pnpm verify:lineage    also asserts the fidelity facts
 *
 * The fidelity checks guard the imperfections of the 2015 record — the unnamed
 * twins, the late daughter, the polygamous houses. A "tidier" import that
 * quietly dropped them would still be structurally valid, and would still be
 * wrong.
 */
import { withClient } from './lib/pg';

const complete = process.env.SEED_COMPLETE === '1';
const problems: string[] = [];

await withClient(async (c) => {
  const one = async (sql: string) => (await c.query(sql)).rows[0].n as number;

  const orphanFathers = await one(
    `select count(*)::int n from parent_child pc
       left join person p on p.id = pc.father_id
      where pc.father_id is not null and p.id is null`,
  );
  if (orphanFathers) problems.push(`orphan father references: ${orphanFathers}`);

  const orphanMothers = await one(
    `select count(*)::int n from parent_child pc
       left join person p on p.id = pc.mother_id
      where pc.mother_id is not null and p.id is null`,
  );
  if (orphanMothers) problems.push(`orphan mother references: ${orphanMothers}`);

  const orphanHouses = await one(
    `select count(*)::int n from house h
       left join marital_union mu on mu.id = h.union_id
      where mu.id is null`,
  );
  if (orphanHouses) problems.push(`orphan houses: ${orphanHouses}`);

  const nullGen = await one(
    `select count(*)::int n from person p
      where p.generation_number is null
        and exists (select 1 from parent_child pc
                     where pc.child_id = p.id and pc.father_id is not null)`,
  );
  if (nullGen) problems.push(`linked persons with null generation: ${nullGen}`);

  const cycles = await one(
    `select count(*)::int n from person p
      where exists (select 1 from person_ancestors(p.id) a where a.ancestor_id = p.id)`,
  );
  if (cycles) problems.push(`persons who are their own ancestor (cycle): ${cycles}`);

  const persons = await one(`select count(*)::int n from person`);
  const maxGen = await one(`select coalesce(max(generation_number),0)::int n from person`);
  console.log(`persons=${persons} maxGeneration=${maxGen}`);

  if (complete) {
    const twins = await one(`select count(*)::int n from person where notes ilike '%twin%'`);
    if (!twins) problems.push('fidelity: unnamed twins not present');

    const juliet = await one(
      `select count(*)::int n from person where life_status='late' and display_name ilike '%juliet%'`,
    );
    if (!juliet) problems.push('fidelity: LATE Juliet not present');

    const polygamy = await one(
      `select count(*)::int n from (
         select husband_id from house group by husband_id having count(*) >= 3) x`,
    );
    if (!polygamy) problems.push('fidelity: no father with >=3 houses (Ugwu Onah) present');

    const founders = await one(`select count(*)::int n from person where is_founder`);
    if (founders !== 1) problems.push(`fidelity: expected exactly 1 founder, found ${founders}`);

    const unreachable = await one(
      `select count(*)::int n from person p
        where not p.is_founder
          and not exists (
            select 1 from person_ancestors(p.id) a
             join person f on f.id = a.ancestor_id and f.is_founder)`,
    );
    if (unreachable) problems.push(`fidelity: ${unreachable} person(s) do not descend from the founder`);

    if (persons < 260) {
      problems.push(`completeness: only ${persons} persons seeded (expected >= 260)`);
    }
  }
});

if (problems.length) {
  problems.forEach((p) => console.error('FAIL', p));
  process.exit(1);
}
console.log(complete ? 'verify:lineage OK (complete)' : 'verify:lineage OK (structural)');
