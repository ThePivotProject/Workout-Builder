-- Apply after grit-progress.sql. Awards are idempotent and only use complete reports / comparable measurements.
begin;
create table if not exists roster_private.grit_training_xp_events (
 athlete_id uuid not null references roster_private.calendar_candidates(id),
 kind text not null check(kind in ('workout','blueprint','pr','turf')),
 source text not null, attribute text, points integer not null check(points between 1 and 200),
 created_at timestamptz not null default now(), primary key(athlete_id,kind,source)
);
alter table roster_private.grit_training_xp_events enable row level security;
revoke all on roster_private.grit_training_xp_events from public,anon,authenticated;
create or replace function roster_private.grit_total_attribute_xp(who uuid,attr text) returns integer language sql stable set search_path='' as $$
 select (coalesce((select sum(points) from roster_private.grit_xp_events where athlete_id=who and attribute=attr),0)+coalesce((select sum(points) from roster_private.grit_training_xp_events where athlete_id=who and attribute=attr),0))::integer
$$;
revoke all on function roster_private.grit_total_attribute_xp(uuid,text) from public,anon,authenticated;

create or replace function roster_private.grit_priority_bonus(who uuid, attr text) returns integer
language sql stable set search_path='' as $$
 select case when attr is not null and (select count(*) from roster_private.grit_attribute_baselines where athlete_id=who)=6 and attr in (
 select b.attribute from roster_private.grit_attribute_baselines b where b.athlete_id=who
 order by least(99,b.rating+greatest(0,roster_private.grit_total_attribute_xp(who,b.attribute)-b.baseline_xp)/300),b.attribute limit 2
 ) then 200 else 100 end
$$;
revoke all on function roster_private.grit_priority_bonus(uuid,text) from public,anon,authenticated;

create or replace function roster_private.grit_award_completed_workout() returns trigger
language plpgsql security definer set search_path='' as $$
declare assigned jsonb; session jsonb; idx integer; goal text; attr text; pts integer;
begin
 if new.kind<>'reports' or new.assignment is null or new.athlete is null or coalesce(new.body->>'ready','') not in ('Ready','Low energy') or coalesce(new.body->>'short','false')='true' or jsonb_typeof(new.body->'done') is distinct from 'object' or coalesce(new.body->>'index','') !~ '^[0-9]{1,4}$' then return new; end if;
 idx:=(new.body->>'index')::integer;
 select body into assigned from roster_private.records where id=new.assignment and athlete=new.athlete and kind='assignments';
 session:=assigned->'sessions'->idx;
 if jsonb_typeof(session->'items') is distinct from 'array' then return new;end if;
 if jsonb_array_length(session->'items')=0 or exists(select 1 from generate_series(0,jsonb_array_length(session->'items')-1) n where new.body->'done'->>n::text is distinct from 'Completed') then return new;end if;
 goal:=coalesce(session->>'goal',assigned->>'primaryGoal','');
 attr:=case when goal='Faster' then 'Speed' when goal='Quicker' then 'Awareness & Reaction' when goal='Stronger' then 'Strength Ratio' else null end;
 pts:=roster_private.grit_priority_bonus(new.athlete,attr);
 insert into roster_private.grit_training_xp_events(athlete_id,kind,source,attribute,points) values(new.athlete,'workout',new.assignment::text||':'||idx,attr,pts) on conflict do nothing;
 return new;
end $$;
revoke all on function roster_private.grit_award_completed_workout() from public,anon,authenticated;
do $$ begin if not exists(select 1 from pg_trigger where tgrelid='roster_private.records'::regclass and tgname='grit_award_completed_workout' and not tgisinternal) then create trigger grit_award_completed_workout after insert on roster_private.records for each row execute function roster_private.grit_award_completed_workout();end if;end $$;

create or replace function roster_private.grit_award_blueprint_day() returns trigger
language plpgsql security definer set search_path='' as $$
declare d integer; day_plan jsonb;
begin
 if new.exercise_key !~ '^[0-2]:[0-9]{1,2}$' then return new;end if;
 d:=split_part(new.exercise_key,':',1)::integer;
 select outside_3day_plan_json->d into day_plan from roster_private.grit_blueprints where athlete_id=new.athlete_id and status='published';
 if jsonb_typeof(day_plan) is distinct from 'array' then return new;end if;
 if jsonb_array_length(day_plan)=0 or exists(select 1 from generate_series(0,jsonb_array_length(day_plan)-1) n where not exists(select 1 from roster_private.grit_blueprint_completions c where c.athlete_id=new.athlete_id and c.week_start=new.week_start and c.exercise_key=d::text||':'||n::text)) then return new;end if;
 insert into roster_private.grit_training_xp_events(athlete_id,kind,source,points) values(new.athlete_id,'blueprint',new.week_start::text||':'||d,100) on conflict do nothing;
 return new;
end $$;
revoke all on function roster_private.grit_award_blueprint_day() from public,anon,authenticated;
do $$ begin if not exists(select 1 from pg_trigger where tgrelid='roster_private.grit_blueprint_completions'::regclass and tgname='grit_award_blueprint_day' and not tgisinternal) then create trigger grit_award_blueprint_day after insert on roster_private.grit_blueprint_completions for each row execute function roster_private.grit_award_blueprint_day();end if;end $$;

create or replace function roster_private.grit_award_measurement_pr() returns trigger
language plpgsql security definer set search_path='' as $$
declare best numeric; attr text;
begin
 -- Only compare the same test and method on or before the new measurement date.
 select case when new.test in ('dash20','dash40') then min(m.value) else max(m.value) end into best
 from roster_private.measurements m where m.athlete=new.athlete and m.test=new.test and lower(m.method)=lower(new.method) and m.id<>new.id and m.measured<=new.measured and m.recorded<=new.recorded;
 if best is null or not (case when new.test in ('dash20','dash40') then new.value<best else new.value>best end) then return new;end if;
 attr:=case when new.test in ('dash20','dash40','firstStep') then 'Speed' when new.test in ('broad','vertical') then 'Explosive Power' when new.test='swing' then 'Sport Velocity' when new.test='birdDog' then 'Complete Body Control' else null end;
 insert into roster_private.grit_training_xp_events(athlete_id,kind,source,attribute,points) values(new.athlete,'pr',new.id::text,attr,100) on conflict do nothing;
 return new;
end $$;
revoke all on function roster_private.grit_award_measurement_pr() from public,anon,authenticated;
do $$ begin if not exists(select 1 from pg_trigger where tgrelid='roster_private.measurements'::regclass and tgname='grit_award_measurement_pr' and not tgisinternal) then create trigger grit_award_measurement_pr after insert on roster_private.measurements for each row execute function roster_private.grit_award_measurement_pr();end if;end $$;
create or replace function public.grit_progress_v2(op text, target uuid default null, credential text default null, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid; coach boolean := roster_private.run_coach(); wk date := date_trunc('week',current_date)::date;
 d integer; item_no integer; attr text; pts integer; baselines integer; priorities text[]; added integer := 0;
begin
 if coach then
   who:=target;
   if who is null or not exists(select 1 from roster_private.calendar_candidates where id=who) then raise exception 'Choose an athlete'; end if;
 else who:=roster_private.focus_child(target,credential); end if;
 if op='baseline' then
   if not coach then raise exception 'Coach access required'; end if;
   if jsonb_typeof(payload) is distinct from 'object' or (select count(*) from jsonb_object_keys(payload))<>6 or exists (
    select 1 from jsonb_each_text(payload) p where p.key not in ('Speed','Strength Ratio','Complete Body Control','Explosive Power','Sport Velocity','Awareness & Reaction')
    or p.value !~ '^([0-9]|[1-9][0-9])$') then raise exception 'Enter six ratings from 0 to 99'; end if;
   insert into roster_private.grit_attribute_baselines(athlete_id,attribute,rating,baseline_xp)
    select who,p.key,p.value::integer,roster_private.grit_total_attribute_xp(who,p.key) from jsonb_each_text(payload) p
    on conflict(athlete_id,attribute) do update set rating=excluded.rating,baseline_xp=excluded.baseline_xp;
 elsif op='check' then
   if coach then raise exception 'Athlete access required'; end if;
   if exists(select 1 from roster_private.grit_blueprints where athlete_id=who and status='published') then raise exception 'A personalized Blueprint is published'; end if;
   if coalesce(payload->>'day','') !~ '^[0-2]$' or coalesce(payload->>'item','') !~ '^[0-4]$' or coalesce(payload->>'done','') not in ('true','false') then raise exception 'Invalid checkoff'; end if;
   d:=(payload->>'day')::integer; item_no:=(payload->>'item')::integer;
   if payload->>'done'='true' then insert into roster_private.grit_foundation_checks values(who,wk,d,item_no) on conflict do nothing;
   else delete from roster_private.grit_foundation_checks where athlete_id=who and week_start=wk and day=d and item=item_no; end if;
 elsif op='complete' then
   if coach then raise exception 'Athlete access required'; end if;
   if exists(select 1 from roster_private.grit_blueprints where athlete_id=who and status='published') then raise exception 'A personalized Blueprint is published'; end if;
   if coalesce(payload->>'day','') !~ '^[0-2]$' then raise exception 'Invalid day'; end if;
   d:=(payload->>'day')::integer;
   if (select count(*) from roster_private.grit_foundation_checks where athlete_id=who and week_start=wk and day=d)<>5 then raise exception 'Complete all five blocks first'; end if;
   attr := (array['Speed','Complete Body Control','Explosive Power'])[d+1];
   select count(*) into baselines from roster_private.grit_attribute_baselines where athlete_id=who;
   if baselines=6 then
     select array_agg(attribute order by rating+greatest(0,coalesce(x.xp,0)-x.baseline_xp)/300,attribute) into priorities from (
       select b.attribute,b.rating,b.baseline_xp,roster_private.grit_total_attribute_xp(who,b.attribute) as xp
       from roster_private.grit_attribute_baselines b where b.athlete_id=who
       order by least(99,b.rating+greatest(0,coalesce(roster_private.grit_total_attribute_xp(who,b.attribute),0)-b.baseline_xp)/300),b.attribute limit 2
     ) x;
   end if;
   pts:=case when attr=any(priorities) then 200 else 100 end;
   insert into roster_private.grit_xp_events(athlete_id,kind,source,attribute,points)
    values(who,'foundation',wk::text||':'||d,attr,pts) on conflict do nothing;
   if found then added:=pts; end if;
 elsif op<>'load' then raise exception 'Invalid operation'; end if;
 return jsonb_build_object('added',added,'total',(coalesce((select sum(points) from roster_private.grit_xp_events where athlete_id=who),0)+coalesce((select sum(points) from roster_private.grit_training_xp_events where athlete_id=who),0)),
  'attributes',coalesce((select jsonb_agg(jsonb_build_object('name',b.attribute,'baseline',b.rating,'baselineXp',b.baseline_xp,'xp',roster_private.grit_total_attribute_xp(who,b.attribute)) order by b.attribute) from roster_private.grit_attribute_baselines b where b.athlete_id=who),'[]'::jsonb),
  'checks',coalesce((select jsonb_agg(jsonb_build_array(day,item) order by day,item) from roster_private.grit_foundation_checks where athlete_id=who and week_start=wk),'[]'::jsonb),
  'completed',coalesce((select jsonb_agg(source order by source) from roster_private.grit_xp_events where athlete_id=who and kind='foundation' and source like wk::text||':%'),'[]'::jsonb), 'week',wk);
end $$;
revoke all on function public.grit_progress_v2(text,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.grit_progress_v2(text,uuid,text,jsonb) to anon,authenticated;
commit;
