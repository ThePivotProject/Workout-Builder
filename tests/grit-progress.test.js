import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
test('foundation XP is scoped, earned once per week, and priorities use verified baselines',async()=>{
 const db=new PGlite(), a=crypto.randomUUID(), b=crypto.randomUUID();
 try {
 await db.exec(`create role anon; create role authenticated; create schema roster_private;
 create table roster_private.calendar_candidates(id uuid primary key); insert into roster_private.calendar_candidates values ('${a}'),('${b}');
 create table roster_private.grit_blueprints(athlete_id uuid,status text);
 create table roster_private.grit_assessment_results(id uuid primary key,athlete_id uuid not null);
 create function roster_private.run_coach() returns boolean language sql as $$select current_setting('test.actor',true)='coach'$$;
 create function roster_private.focus_child(target uuid,credential text) returns uuid language plpgsql as $$begin if credential<>target::text then raise exception 'Access denied'; end if;return target;end$$;`+readFileSync('supabase/grit-progress.sql','utf8'));
 const call=async(op,target,credential,payload)=>(await db.query('select public.grit_progress($1,$2,$3,$4) as result',[op,target,credential,payload?JSON.stringify(payload):null])).rows[0].result;
 const ratings={'Speed':40,'Strength Ratio':80,'Complete Body Control':50,'Explosive Power':70,'Sport Velocity':80,'Awareness & Reaction':80};
 await db.exec("set test.actor='coach'");await call('baseline',a,null,ratings);
 await db.exec("set test.actor='athlete'");await assert.rejects(()=>call('load',b,a));await assert.rejects(()=>call('baseline',a,a,ratings));await assert.rejects(()=>call('complete',a,a,{day:0}));
 for(let i=0;i<5;i++)await call('check',a,a,{day:0,item:i,done:true});
 let result=await call('complete',a,a,{day:0});assert.equal(result.added,200);assert.equal(result.total,200);
 result=await call('complete',a,a,{day:0});assert.equal(result.added,0);assert.equal(result.total,200);
 await db.exec(`insert into roster_private.grit_assessment_results values ('${crypto.randomUUID()}','${a}')`);assert.equal((await call('load',a,a)).total,400);
 await db.exec("set test.actor='coach'");await call('baseline',a,null,ratings);result=await call('load',a,null);assert.equal(result.attributes.find(x=>x.name==='Speed').baselineXp,200);
 }finally{await db.close()}
});
