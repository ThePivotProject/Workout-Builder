import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

test('watch commands require the coach and follow the active run exactly once', async () => {
  const db = new PGlite();
  const coach = crypto.randomUUID(), other = crypto.randomUUID(), controller = crypto.randomUUID(), event = crypto.randomUUID();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth; create schema roster_private;
      create table auth.users(id uuid primary key); insert into auth.users values ('${coach}'),('${other}');
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.uid',true),'')::uuid$$;
      create function roster_private.run_coach() returns boolean language sql stable as $$select auth.uid()='${coach}'::uuid$$;
      ${readFileSync('supabase/watch-control.sql', 'utf8')}`);
    const role = (id) => db.exec(`set role authenticated; set request.uid='${id}'`);
    const call = async (op, c = null, e = null) => (await db.query('select public.grit_watch($1,$2,$3) as result', [op,c,e])).rows[0].result;
    await role(other);
    await assert.rejects(call('status'), /Verified coach/);
    await role(coach);
    assert.equal((await call('activate', controller, event)).phase, 'ready');
    await assert.rejects(call('start', null, crypto.randomUUID()), /Run changed/);
    assert.equal((await call('start', null, event)).phase, 'timing');
    assert.equal((await call('activate', controller, event)).phase, 'timing');
    await assert.rejects(call('start', null, event), /already changed/);
    const result = await call('stop', null, event);
    assert.equal(result.phase, 'result');
    assert.ok(Date.parse(result.stopped) >= Date.parse(result.started));
    await assert.rejects(call('stop', null, event), /already changed/);
    await call('close', controller);
    assert.equal(await call('status'), null);
  } finally { await db.close(); }
});
