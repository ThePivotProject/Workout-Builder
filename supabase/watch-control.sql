-- The coach console is authoritative for the active runner. A verified coach
-- can operate its stopwatch from another device while the console is online.
begin;
create table roster_private.watch_control (
  owner_id uuid primary key references auth.users(id),
  controller uuid not null,
  event uuid not null,
  phase text not null check (phase in ('ready','timing','result')),
  started_at timestamptz,
  stopped_at timestamptz,
  elapsed_cs integer,
  updated_at timestamptz not null default clock_timestamp()
);
alter table roster_private.watch_control enable row level security;
revoke all on roster_private.watch_control from public, anon, authenticated;

create function public.grit_watch(op text, controller uuid default null, event uuid default null, elapsed_cs integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare current_run roster_private.watch_control%rowtype;
  uid uuid := auth.uid(); at_time timestamptz := clock_timestamp();
begin
  if uid is null or not roster_private.run_coach() then
    raise exception 'Verified coach required';
  end if;
  select * into current_run from roster_private.watch_control where owner_id=uid for update;
  if op='activate' then
    if controller is null or event is null then raise exception 'Invalid session'; end if;
    if current_run.owner_id is not null and current_run.updated_at > at_time-interval '15 seconds'
       and current_run.controller<>controller then raise exception 'Another console is active'; end if;
    if current_run.controller=controller and current_run.event=event then
      update roster_private.watch_control set updated_at=at_time where owner_id=uid;
    else
      insert into roster_private.watch_control(owner_id,controller,event,phase,updated_at)
        values(uid,controller,event,'ready',at_time)
        on conflict(owner_id) do update set controller=excluded.controller,event=excluded.event,
          phase='ready',started_at=null,stopped_at=null,elapsed_cs=null,updated_at=excluded.updated_at;
    end if;
  elsif op='sync' then
    if controller is null or current_run.controller is distinct from controller or current_run.event is distinct from event
      then raise exception 'Session is no longer active'; end if;
    update roster_private.watch_control set updated_at=at_time where owner_id=uid;
  elsif op='close' then
    delete from roster_private.watch_control where owner_id=uid and watch_control.controller=grit_watch.controller;
    return null;
  elsif op in ('start','stop') then
    if current_run.owner_id is null or current_run.updated_at <= at_time-interval '15 seconds'
      then raise exception 'Gym console is offline'; end if;
    if event is null or event<>current_run.event then raise exception 'Run changed. Refresh and retry'; end if;
    if op='start' and current_run.phase='ready' then
      update roster_private.watch_control set phase='timing',started_at=at_time where owner_id=uid;
    elsif op='stop' and current_run.phase='timing' then
      if elapsed_cs is not null and (elapsed_cs<1 or elapsed_cs>360000
          or abs(elapsed_cs - extract(epoch from (at_time-current_run.started_at))*100)>1500) then
        raise exception 'Invalid elapsed time';
      end if;
      update roster_private.watch_control set phase='result',stopped_at=at_time,
        elapsed_cs=coalesce(grit_watch.elapsed_cs,greatest(1,round(extract(epoch from (at_time-current_run.started_at))*100)::integer))
        where owner_id=uid;
    else raise exception 'Run already changed. Refresh and retry'; end if;
  elsif op<>'status' then raise exception 'Invalid operation';
  end if;
  select * into current_run from roster_private.watch_control where owner_id=uid;
  if current_run.owner_id is null or current_run.updated_at <= at_time-interval '15 seconds' then return null; end if;
  return jsonb_build_object('event',current_run.event,'phase',current_run.phase,
    'started',current_run.started_at,'stopped',current_run.stopped_at,'elapsed_cs',current_run.elapsed_cs);
end $$;
revoke all on function public.grit_watch(text,uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.grit_watch(text,uuid,uuid,integer) to authenticated;
commit;
