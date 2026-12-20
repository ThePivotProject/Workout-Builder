-- Apply after progress-workouts.sql. Standalone Turf sessions earn XP once per day.
begin;
create or replace function public.grit_turf_complete(target uuid default null, credential text default null, goal text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid; attr text; pts integer; added integer:=0; day date:=(now() at time zone 'America/Detroit')::date;
begin
 if roster_private.run_coach() then raise exception 'Athlete access required';end if;
 who:=roster_private.focus_child(target,credential);
 attr:=case goal when 'First-step acceleration' then 'Speed' when 'Top-end speed' then 'Speed' when 'Quickness & footwork' then 'Speed' when 'Change of direction' then 'Awareness & Reaction' when 'True agility' then 'Awareness & Reaction' when 'Body control' then 'Complete Body Control' else null end;
 if attr is null then raise exception 'Invalid Turf focus';end if;
 pts:=roster_private.grit_priority_bonus(who,attr);
 insert into roster_private.grit_training_xp_events(athlete_id,kind,source,attribute,points) values(who,'turf',day::text,attr,pts) on conflict do nothing;
 if found then added:=pts;end if;
 return jsonb_build_object('added',added,'attribute',attr);
end $$;
revoke all on function public.grit_turf_complete(uuid,text,text) from public,anon,authenticated;
grant execute on function public.grit_turf_complete(uuid,text,text) to anon,authenticated;
commit;
