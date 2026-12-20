import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

test('blueprint publication and weekly progress are athlete scoped', async () => {
 const db=new PGlite();
 try {
  const a=crypto.randomUUID(), b=crypto.randomUUID();
  await db.exec(`create role anon; create role authenticated; create schema roster_private;
   create table roster_private.calendar_candidates(id uuid primary key);
   insert into roster_private.calendar_candidates values ('${a}'),('${b}');
   create table roster_private.measurements(athlete uuid, measured date, recorded timestamptz);
   create table roster_private.profiles(athlete uuid,body jsonb);
   create function roster_private.run_coach() returns boolean language sql as $$select current_setting('test.actor',true)='coach'$$;
   create function roster_private.focus_child(target uuid, credential text) returns uuid language plpgsql as $$begin if credential is null or credential<>target::text then raise exception 'Access denied'; end if; return target; end$$;` + readFileSync('supabase/grit-blueprint.sql','utf8'));
  const call=async(op,target,credential=null,payload=null)=>(await db.query('select public.grit_blueprint($1,$2,$3,$4) as result',[op,target,credential,payload && JSON.stringify(payload)])).rows[0].result;
  const payload={coach_overview_note:'Keep going',strengths_json:['Power'],growth_priorities_json:[],mindset_tempo_cues:[],outside_3day_plan_json:[[{id:'push-up',dose:'2 x 6',day_title:'Strong start',duration_minutes:45}],[],[]]};
  await db.exec("set test.actor='coach'");
  await call('publish',a,null,payload);
  await db.exec("set test.actor='athlete'");
  const loaded=(await call('load',a,a)).blueprint;assert.equal(loaded.coach_overview_note,'Keep going');assert.equal(loaded.outside_3day_plan_json[0][0].day_title,'Strong start');assert.equal(loaded.outside_3day_plan_json[0][0].duration_minutes,45);
  await assert.rejects(()=>call('load',b,a));
  await assert.rejects(()=>call('publish',a,a,payload));
  await assert.rejects(()=>call('complete',a,a,{key:'0:9',done:true}));
  assert.deepEqual((await call('complete',a,a,{key:'0:0',done:true})).completed,['0:0']);
  assert.deepEqual((await call('complete',a,a,{key:'0:0',done:false})).completed,[]);
 } finally {await db.close()}
});
