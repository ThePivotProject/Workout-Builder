-- Read the complete assigned plan for the authenticated athlete or paired family.
begin;
create function public.grit_focus_plan(target uuid default null, credential text default null, entry uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid := roster_private.focus_child(target, credential); result jsonb;
begin
  select r.body into result from roster_private.records r
    where r.id=entry and r.athlete=who and r.kind='assignments';
  if result is null then raise exception 'Workout unavailable'; end if;
  return result;
end $$;
revoke all on function public.grit_focus_plan(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.grit_focus_plan(uuid,text,uuid) to anon,authenticated;
commit;
