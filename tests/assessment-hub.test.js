import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {protocols,analysisFor} from '../src/assessment-protocols.js';
test('assessment calculations flag asymmetry and apply rung penalties',()=>{
 assert.equal(protocols.complete.tests.length,10);assert.equal(protocols.turf.tests.length,7);
 assert.match(analysisFor(protocols.complete.tests[3],{0:'4.25',1:'2'})[0],/4\.75/);
 assert.match(analysisFor(protocols.complete.tests[4],{0:'4.00',1:'4.20'})[0],/asymmetry alert/);
 assert.match(analysisFor(protocols.turf.tests[2],{0:'100',1:'89'})[0],/below 90%/);
});
test('assessment results are scoped to the authorized athlete',async()=>{
 const db=new PGlite(),a=crypto.randomUUID(),b=crypto.randomUUID();
 try{
 await db.exec(`create role anon; create role authenticated; create schema roster_private; create table roster_private.calendar_candidates(id uuid primary key); insert into roster_private.calendar_candidates values ('${a}'),('${b}'); create function roster_private.run_coach() returns boolean language sql as $$select current_setting('test.actor',true)='coach'$$; create function roster_private.focus_child(target uuid, credential text) returns uuid language plpgsql as $$begin if credential is null or credential<>target::text then raise exception 'Access denied'; end if; return target; end$$;`+readFileSync('supabase/assessment-hub.sql','utf8'));
 const call=async(op,target,credential,payload)=>(await db.query('select public.grit_assessment_hub($1,$2,$3,$4) as result',[op,target,credential,payload?JSON.stringify(payload):null])).rows[0].result;
 const payload={id:crypto.randomUUID(),protocol:'turf',results:Array.from({length:7},()=>({}))};
 await db.exec("set test.actor='coach'");await call('save',a,null,payload);
 await db.exec("set test.actor='athlete'");assert.equal((await call('load',a,a)).length,1);await assert.rejects(()=>call('load',b,a));
 await assert.rejects(()=>call('save',a,a,{...payload,id:crypto.randomUUID(),results:[]}));
 }finally{await db.close()}
});
