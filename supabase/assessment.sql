create table roster_private.appointments (
 source_id text primary key, athlete uuid references roster_private.calendar_candidates,
 label text not null, starts timestamptz not null, ends timestamptz not null, place text not null default '');
alter table roster_private.appointments enable row level security;
revoke all on roster_private.appointments from public,anon,authenticated;
alter table roster_private.notes drop constraint notes_kind_check;
alter table roster_private.notes add check(kind in ('Private','Progress','Goal','Homework','Check-in'));
alter table roster_private.notes add column reply text check(length(reply)<=600);
alter function roster_private.snapshot(uuid) rename to coaching_snapshot;
create function roster_private.snapshot(who uuid) returns jsonb language sql stable set search_path='' as $$
 select roster_private.coaching_snapshot(who)||jsonb_build_object('appointments', coalesce((
 select jsonb_agg(jsonb_build_object('athlete',athlete,'label',case when who is null then label else 'GRIT training' end,'starts',starts,'ends',ends,'place',place) order by starts)
 from roster_private.appointments where (who is null or athlete=who) and ends>now()-interval '1 day'),'[]'))
$$;
revoke all on function roster_private.snapshot(uuid) from public,anon,authenticated;

create function public.grit_checkin(credential text,entry uuid,message text,pain boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare who uuid;
begin
 select athlete into strict who from roster_private.access where session_hash=extensions.digest(credential,'sha256') and valid_until>now();
 insert into roster_private.notes(id,athlete,kind,message) values(entry,who,'Check-in',message);
 if pain then
 insert into roster_private.records(id,kind,athlete,assignment,body)
 select gen_random_uuid(),'reports',who,r.id,jsonb_build_object('index',0,'ready','Pain or injury','feedback',message,'done','{}'::jsonb)
 from roster_private.records r where r.kind='assignments' and r.athlete=who;
 end if;
 return true;
end $$;
revoke all on function public.grit_checkin(text,uuid,text,boolean) from public,authenticated;
grant execute on function public.grit_checkin(text,uuid,text,boolean) to anon;
create function public.grit_reply(entry uuid,message text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from roster_private.owner o join auth.users u on u.id=o.account where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null) then raise exception 'Verified coach required';end if;
 update roster_private.notes set reply=$2 where id=entry and kind='Check-in' and length(trim($2)) between 1 and 600;
 if not found then raise exception 'Check-in unavailable';end if;
 return true;
end $$;
revoke all on function public.grit_reply(uuid,text) from public,anon;
grant execute on function public.grit_reply(uuid,text) to authenticated;
