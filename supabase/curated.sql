-- After focus-programs.sql. The latest approval replaces the active schedule.
begin;
create table roster_private.curated_plans (
 id uuid primary key default gen_random_uuid(),
 athlete_id uuid not null references roster_private.calendar_candidates(id),
 coach_note text not null check(length(trim(coach_note)) between 1 and 900),
 curated_focus_tags text[] not null,
 days_per_week int not null check(days_per_week in (2,3)),
 schedule jsonb not null check(jsonb_typeof(schedule->'grid')='object'),
 approved_at timestamptz not null default clock_timestamp()
);
create index on roster_private.curated_plans(athlete_id,approved_at desc);
create table roster_private.curated_checks(
 plan_id uuid references roster_private.curated_plans(id),
 slot text,
 primary key(plan_id,slot)
);
alter table roster_private.curated_plans enable row level security;
alter table roster_private.curated_checks enable row level security;
revoke all on roster_private.curated_plans, roster_private.curated_checks from public,anon,authenticated;

create function public.grit_curated(op text,target uuid,credential text,payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 who uuid;
 plan roster_private.curated_plans;
 k text := payload->>'slot';
 coach boolean := credential is null and coalesce(roster_private.run_coach(),false);
begin
 if coach then who:=target;
 else who:=roster_private.focus_child(target,credential); end if;
 if who is null or roster_private.focus_hold(who) then raise exception 'Select an eligible athlete and review readiness'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(who::text,0));
 select * into plan from roster_private.curated_plans where athlete_id=who order by approved_at desc limit 1;
 if op='approve' then
  if not coach or payload->>'approved' is distinct from 'true' or jsonb_typeof(payload->'grid') is distinct from 'object'
    or payload->>'weeks' is null or payload->>'minutes' is null or payload->>'days' is null
    or (payload->>'weeks')::int not in (0,2,4,6)
    or (payload->>'minutes')::int not in (30,45,60)
    or (select count(*) from jsonb_object_keys(payload->'grid')) <>
       greatest(1,(payload->>'weeks')::int*(payload->>'days')::int)
    or exists(select from jsonb_each(payload->'grid') g where jsonb_array_length(g.value)<>5)
    then raise exception 'Coach approval and complete schedule required'; end if;
  if payload->>'id' is not null then
    if plan.id is distinct from (payload->>'id')::uuid then raise exception 'Reopen the latest plan'; end if;
    update roster_private.curated_plans set coach_note=payload->>'note',approved_at=clock_timestamp()
      where id=plan.id returning * into plan;
  else
  insert into roster_private.curated_plans(athlete_id,coach_note,curated_focus_tags,days_per_week,schedule)
   values(who,payload->>'note',array(select jsonb_array_elements_text(payload->'tags')),
    (payload->>'days')::int,payload-array['approved','note','tags','id','checks'])
    returning * into plan;
  end if;
 elsif op='check' then
  if plan.id is null or plan.id is distinct from (payload->>'id')::uuid or k is null or k !~ '^([0-9]|[1-3][0-9]|4[01]):[0-4]$'
    or not (plan.schedule->'grid' ? split_part(k,':',1)) then raise exception 'Refresh your plan'; end if;
  if (payload->>'done')::boolean then
    insert into roster_private.curated_checks values(plan.id,k) on conflict do nothing;
  else delete from roster_private.curated_checks where plan_id=plan.id and slot=k; end if;
 elsif op is distinct from 'load' then raise exception 'Unknown operation';
 end if;
 return plan.schedule || jsonb_build_object('note',plan.coach_note,'tags',plan.curated_focus_tags,'id',plan.id,
 'checks',array(select slot from roster_private.curated_checks where plan_id=plan.id));
end $$;
revoke all on function public.grit_curated(text,uuid,text,jsonb) from public;
grant execute on function public.grit_curated(text,uuid,text,jsonb) to authenticated,anon;
commit;
