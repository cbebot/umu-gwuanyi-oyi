import pg from 'pg';
import { makeClient } from '../../scripts/lib/pg';

export { makeClient, assertSafeForDestructiveTests, dbUrl } from '../../scripts/lib/pg';

/**
 * Run `fn` inside a rolled-back transaction acting as a given Postgres role and
 * JWT subject, which is how Supabase RLS sees a request. The point of these
 * tests is that a non-eligible caller gets zero rows FROM THE DATABASE — not
 * rows that some interface later hides.
 */
export async function asRole(
  role: 'anon' | 'authenticated',
  memberId: string | null,
  fn: (c: pg.Client) => Promise<void>,
) {
  const c = makeClient();
  await c.connect();
  try {
    await c.query('begin');
    if (memberId) {
      await c.query(`select set_config('request.jwt.claims', $1, true)`, [
        JSON.stringify({ sub: memberId }),
      ]);
    }
    await c.query(`set local role ${role}`);
    await fn(c);
  } finally {
    await c.query('rollback').catch(() => {});
    await c.end();
  }
}

export interface Fixture {
  dev: string;
  ver: string;
  unver: string;
  founder: string;
  living: string;
}

/** Seed a fixture as the owner (bypasses RLS). Caller is responsible for cleanup. */
export async function seedFixture(c: pg.Client): Promise<Fixture> {
  const one = async (sql: string) => (await c.query(sql)).rows[0].id as string;
  const dev = await one(`insert into member(role,is_verified) values ('developer',true) returning id`);
  const ver = await one(`insert into member(role,is_verified) values ('member',true) returning id`);
  const unver = await one(`insert into member(role,is_verified) values ('member',false) returning id`);
  const founder = await one(
    `insert into person(display_name,given_names,is_founder,life_status,generation_number)
     values ('RLS Fixture Founder','RLSFixture',true,'late',1) returning id`,
  );
  const living = await one(
    `insert into person(display_name,given_names,life_status,generation_number)
     values ('RLS Fixture Living','RLSFixture','living',6) returning id`,
  );
  await c.query(`insert into parent_child(child_id,father_id) values ($1,$2)`, [living, founder]);
  return { dev, ver, unver, founder, living };
}

export async function dropFixture(c: pg.Client, ids: Fixture): Promise<void> {
  await c.query('delete from parent_child where child_id=$1', [ids.living]);
  await c.query('delete from person where id = any($1)', [[ids.founder, ids.living]]);
  await c.query('delete from member where id = any($1)', [[ids.dev, ids.ver, ids.unver]]);
}
