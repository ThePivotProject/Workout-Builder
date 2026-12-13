create table roster_private.notes (
 id uuid primary key, athlete uuid not null references roster_private.calendar_candidates,
 kind text not null check(kind in ('Private','Progress','Goal','Homework')),
 message text not null check(length(trim(message)) between 1 and 600),
 due date, response text check(response in ('Completed','Request modification','Declined')),
 created timestamptz not null default now(),
 check((kind='Homework')=(due is not null)));
create index notes_by_athlete on roster_private.notes(athlete,created desc);
alter table roster_private.notes enable row level security;
revoke all on roster_private.notes from public,anon,authenticated;

-- Only the verified coach loader requests a null athlete.
create or replace function roster_private.snapshot(who uuid) returns jsonb language sql stable set search_path='' as $$
 select roster_private.training_snapshot(who) || jsonb_build_object(
 'notes',coalesce((select jsonb_agg(to_jsonb(n) order by n.created desc) from roster_private.notes n
 where who is null or (n.athlete=who and n.kind<>'Private')),'[]'::jsonb),
 'profile',(select coalesce(p.body,jsonb_build_object('name',c.display_name))
 from roster_private.calendar_candidates c left join roster_private.profiles p on p.athlete=c.id where c.id=who))
$$;
revoke all on function roster_private.snapshot(uuid) from public,anon,authenticated;

create function public.grit_note(payload jsonb) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from roster_private.owner o join auth.users u on u.id=o.account where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null)
 then raise exception 'Verified coach required';end if;
 insert into roster_private.notes(id,athlete,kind,message,due) values
 ((payload->>'id')::uuid,(payload->>'athlete')::uuid,payload->>'kind',trim(payload->>'message'),(payload->>'due')::date);
 return true;
end $$;
revoke all on function public.grit_note(jsonb) from public,anon;
grant execute on function public.grit_note(jsonb) to authenticated;

create function public.grit_homework(credential text,entry uuid,answer text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 update roster_private.notes n set response=answer
 where n.id=entry and n.kind='Homework' and answer is not null and n.athlete=(
 select athlete from roster_private.access where session_hash=extensions.digest(credential,'sha256') and valid_until>now());
 if not found then raise exception 'Homework unavailable';end if;
 return true;
end $$;
revoke all on function public.grit_homework(text,uuid,text) from public,authenticated;
grant execute on function public.grit_homework(text,uuid,text) to anon;
