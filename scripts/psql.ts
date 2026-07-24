import { withClient } from './lib/pg';

const sql = process.argv.slice(2).join(' ');
await withClient(async (c) => {
  const r = await c.query(sql);
  console.table(r.rows);
});
