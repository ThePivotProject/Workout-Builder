-- Apply after focus-programs.sql and metrics.sql. No direct table access.
begin;
create table roster_private.grit_blueprints (
 athlete_id uuid primary key references roster_private.calendar_candidates,
 coach_overview_note text not null default '', strengths_json jsonb not null default '[]',
 growth_priorities_json jsonb not null default '[]', mindset_tempo_cues jsonb not null default '[]',
 longevity_plan_text text not null default '', sport_focus_text text not null default '',
 outside_3day_plan_json jsonb not null default '[]', metrics_snapshot_json jsonb not null default '[]',
 status text not null check(status in ('draft','published')), updated_at timestamptz not null default now()
);
create table roster_private.grit_blueprint_completions (
 athlete_id uuid not null references roster_private.calendar_candidates,
 week_start date not null, exercise_key text not null,
 primary key(athlete_id,week_start,exercise_key)
);
alter table roster_private.grit_blueprints enable row level security;
alter table roster_private.grit_blueprint_completions enable row level security;
revoke all on roster_private.grit_blueprints, roster_private.grit_blueprint_completions from public,anon,authenticated;
create function public.grit_blueprint(op text, target uuid default null, credential text default null, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid; coach boolean := roster_private.run_coach(); result jsonb; wk date;
begin
 if coach then
   who:=target;
   if who is null or not exists(select 1 from roster_private.calendar_candidates where id=who) then raise exception 'Choose an athlete'; end if;
 else who:=roster_private.focus_child(target,credential); end if;
 if op='publish' then
   if not coach then raise exception 'Coach access required'; end if;
   if jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>100000
      or jsonb_typeof(payload->'strengths_json') is distinct from 'array'
      or jsonb_typeof(payload->'growth_priorities_json') is distinct from 'array'
      or jsonb_typeof(payload->'mindset_tempo_cues') is distinct from 'array'
      or jsonb_typeof(payload->'outside_3day_plan_json') is distinct from 'array'
      or jsonb_array_length(payload->'outside_3day_plan_json')<>3 then raise exception 'Invalid blueprint'; end if;
   insert into roster_private.grit_blueprints values(who,coalesce(payload->>'coach_overview_note',''),payload->'strengths_json',payload->'growth_priorities_json',payload->'mindset_tempo_cues',coalesce(payload->>'longevity_plan_text',''),coalesce(payload->>'sport_focus_text',''),payload->'outside_3day_plan_json',coalesce(payload->'metrics_snapshot_json','[]'), 'published',now())
   on conflict(athlete_id) do update set coach_overview_note=excluded.coach_overview_note,strengths_json=excluded.strengths_json,growth_priorities_json=excluded.growth_priorities_json,mindset_tempo_cues=excluded.mindset_tempo_cues,longevity_plan_text=excluded.longevity_plan_text,sport_focus_text=excluded.sport_focus_text,outside_3day_plan_json=excluded.outside_3day_plan_json,metrics_snapshot_json=excluded.metrics_snapshot_json,status='published',updated_at=now();
   delete from roster_private.grit_blueprint_completions where athlete_id=who;
 elsif op='complete' then
   if coach then raise exception 'Athlete access required'; end if;
   if not exists(select 1 from roster_private.grit_blueprints where athlete_id=who and status='published') or coalesce(payload->>'key','') !~ '^[0-2]:[0-9]{1,2}$' or not exists (select 1 from roster_private.grit_blueprints b where b.athlete_id=who and b.status='published' and (b.outside_3day_plan_json -> (split_part(payload->>'key',':',1)::int) -> (split_part(payload->>'key',':',2)::int)) is not null) then raise exception 'Invalid completion'; end if;
   wk:=date_trunc('week',current_date)::date;
   if payload->>'done'='true' then insert into roster_private.grit_blueprint_completions values(who,wk,payload->>'key') on conflict do nothing;
   else delete from roster_private.grit_blueprint_completions where athlete_id=who and week_start=wk and exercise_key=payload->>'key'; end if;
 elsif op<>'load' then raise exception 'Invalid operation'; end if;
 select to_jsonb(b) into result from roster_private.grit_blueprints b where athlete_id=who and (coach or status='published');
 return jsonb_build_object('blueprint',result,'completed',coalesce((select jsonb_agg(exercise_key) from roster_private.grit_blueprint_completions where athlete_id=who and week_start=date_trunc('week',current_date)::date),'[]'::jsonb),
 'metrics',coalesce((select jsonb_agg(to_jsonb(m) order by measured desc,recorded desc) from roster_private.measurements m where m.athlete=who),'[]'::jsonb),
 'profile',coalesce((select body from roster_private.profiles where athlete=who),'{}'::jsonb));
end $$;
revoke all on function public.grit_blueprint(text,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.grit_blueprint(text,uuid,text,jsonb) to anon,authenticated;
commit;
