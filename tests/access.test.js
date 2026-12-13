import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
test("enforce roster, plan, assignment and feedback isolation in PostgreSQL", async () => {
  const db = new PGlite();
  const [coach, other, athlete, peer, id] = Array.from({ length: 5 }, () =>
    crypto.randomUUID(),
  );
  const as = (u) =>
    db.exec("set role authenticated; set request.uid='" + u + "'");
  const count = async (table) =>
    (await db.query("select * from " + table)).rows.length;
  await db.exec(
    `create role authenticated; create role anon;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select current_setting('request.uid')::uuid$$;grant usage on schema auth to authenticated;
` +
      readFileSync("supabase/schema.sql", "utf8") +
      `
insert into auth.users values ('${coach}'),('${other}'),('${athlete}'),('${peer}');
insert into members values ('${coach}','coach',null),('${other}','coach',null),('${athlete}','athlete','${coach}'),('${peer}','athlete','${other}')`,
  );
  await as(coach);
  await db.exec(
    `insert into plans(id,body) values ('${id}','{}');insert into assignments(id,athlete,body) values ('${id}','${athlete}','{}')`,
  );
  await assert.rejects(
    db.exec(
      `insert into assignments(id,athlete,body) values (gen_random_uuid(),'${peer}','{}')`,
    ),
    /row-level/,
  );
  await as(athlete);
  assert.equal(await count("plans"), 0);
  assert.equal(await count("assignments"), 1);
  await assert.rejects(
    db.exec("insert into plans(id,body) values(gen_random_uuid(),'{}')"),
    /row-level/,
  );
  await db.exec(
    `insert into reports(id,assignment,body) values(gen_random_uuid(),'${id}','{}')`,
  );
  for (const u of [other, peer]) {
    await as(u);
    for (const table of ["assignments", "plans", "reports"])
      assert.equal(await count(table), 0);
    await assert.rejects(
      db.exec(
        `insert into reports(id,assignment,body) values(gen_random_uuid(),'${id}','{}')`,
      ),
      /row-level/,
    );
  }
  await as(coach);
  assert.equal(await count("reports"), 1);
  await db.close();
});
