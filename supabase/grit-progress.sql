-- Apply after focus-programs.sql, grit-blueprint.sql, and assessment-hub.sql.
-- This adds a separate XP ledger; it does not modify existing data.
begin;
create table if not exists roster_private.grit_attribute_baselines (
 athlete_id uuid not null references roster_private.calendar_candidates(id),
 attribute text not null check(attribute in ('Speed','Strength Ratio','Complete Body Control','Explosive Power','Sport Velocity','Awareness & Reaction')),
 rating integer not null check(rating between 0 and 99),
 baseline_xp integer not null default 0 check(baseline_xp >= 0),
 primary key(athlete_id,attribute)
);
create table if not exists roster_private.grit_xp_events (
 athlete_id uuid not null references roster_private.calendar_candidates(id),
 kind text not null check(kind in ('foundation','assessment')),
 source text not null,
 attribute text,
 points integer not null check(points between 1 and 200),
 created_at timestamptz not null default now(),
 primary key(athlete_id,kind,source)
);
create table if not exists roster_private.grit_foundation_checks (
 athlete_id uuid not null references roster_private.calendar_candidates(id),
 week_start date not null, day integer not null check(day between 0 and 2),
 item integer not null check(item between 0 and 4),
 primary key(athlete_id,week_start,day,item)
);
alter table roster_private.grit_attribute_baselines enable row level security;
alter table roster_private.grit_xp_events enable row level security;
alter table roster_private.grit_foundation_checks enable row level security;
revoke all on roster_private.grit_attribute_baselines, roster_private.grit_xp_events, roster_private.grit_foundation_checks from public,anon,authenticated;

create or replace function roster_private.grit_award_assessment() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 insert into roster_private.grit_xp_events(athlete_id,kind,source,points)
 values(new.athlete_id,'assessment',new.id::text,200) on conflict do nothing;
 return new;
end $$;
revoke all on function roster_private.grit_award_assessment() from public,anon,authenticated;
drop trigger if exists grit_award_assessment on roster_private.grit_assessment_results;
create trigger grit_award_assessment after insert on roster_private.grit_assessment_results
for each row execute function roster_private.grit_award_assessment();

create or replace function public.grit_progress(op text, target uuid default null, credential text default null, payload jsonb default null)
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
    select who,p.key,p.value::integer,coalesce((select sum(e.points)::integer from roster_private.grit_xp_events e where e.athlete_id=who and e.attribute=p.key),0) from jsonb_each_text(payload) p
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
       select b.attribute,b.rating,b.baseline_xp,(select sum(e.points)::integer from roster_private.grit_xp_events e where e.athlete_id=who and e.attribute=b.attribute) as xp
       from roster_private.grit_attribute_baselines b where b.athlete_id=who
       order by least(99,b.rating+greatest(0,coalesce((select sum(e.points)::integer from roster_private.grit_xp_events e where e.athlete_id=who and e.attribute=b.attribute),0)-b.baseline_xp)/300),b.attribute limit 2
     ) x;
   end if;
   pts:=case when attr=any(priorities) then 200 else 100 end;
   insert into roster_private.grit_xp_events(athlete_id,kind,source,attribute,points)
    values(who,'foundation',wk::text||':'||d,attr,pts) on conflict do nothing;
   if found then added:=pts; end if;
 elsif op<>'load' then raise exception 'Invalid operation'; end if;
 return jsonb_build_object('added',added,'total',coalesce((select sum(points) from roster_private.grit_xp_events where athlete_id=who),0),
  'attributes',coalesce((select jsonb_agg(jsonb_build_object('name',b.attribute,'baseline',b.rating,'baselineXp',b.baseline_xp,'xp',coalesce((select sum(e.points) from roster_private.grit_xp_events e where e.athlete_id=who and e.attribute=b.attribute),0)) order by b.attribute) from roster_private.grit_attribute_baselines b where b.athlete_id=who),'[]'::jsonb),
  'checks',coalesce((select jsonb_agg(jsonb_build_array(day,item) order by day,item) from roster_private.grit_foundation_checks where athlete_id=who and week_start=wk),'[]'::jsonb),
  'completed',coalesce((select jsonb_agg(source order by source) from roster_private.grit_xp_events where athlete_id=who and kind='foundation' and source like wk::text||':%'),'[]'::jsonb), 'week',wk);
end $$;
revoke all on function public.grit_progress(text,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.grit_progress(text,uuid,text,jsonb) to anon,authenticated;
commit;
