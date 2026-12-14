create table roster_private.profiles(
 athlete uuid primary key references roster_private.calendar_candidates,
 body jsonb not null);
alter table roster_private.profiles enable row level security;
revoke all on roster_private.profiles from public,anon,authenticated;

alter function roster_private.snapshot(uuid) rename to training_snapshot;
create function roster_private.snapshot(who uuid) returns jsonb language sql stable set search_path='' as $$
 select roster_private.training_snapshot(who) || jsonb_build_object('profile',
 (select coalesce(p.body,jsonb_build_object('name',c.display_name))
 from roster_private.calendar_candidates c left join roster_private.profiles p on p.athlete=c.id where c.id=who))
$$;
revoke all on function roster_private.snapshot(uuid) from public,anon,authenticated;

create function public.grit_preview(target uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select from roster_private.owner o join auth.users u on u.id=o.account where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null)
 or not exists(select from roster_private.calendar_candidates where id=target)
 then raise exception 'Verified coach and athlete required';end if;
 return roster_private.snapshot(target);
end $$;
revoke all on function public.grit_preview(uuid) from public,anon;
grant execute on function public.grit_preview(uuid) to authenticated;

create function public.grit_profile(credential text,payload jsonb) returns boolean language plpgsql security definer set search_path='' as $$
declare who uuid;
begin
 select athlete into who from roster_private.access where session_hash=extensions.digest(credential,'sha256') and valid_until>now() for update;
 if who is null then raise exception 'Sign in again';end if;
 if jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>160000
 or coalesce(trim(payload->>'name'),'')='' or length(payload->>'name')>60
 or exists(select from jsonb_each(payload) where key not in ('name','sport','role','experience','goal','strength','focus','portrait','marks','photo','walkupSong','proudOf','beyondSport') or (key <> 'marks' and jsonb_typeof(value)<>'string'))
 or exists(select from jsonb_each_text(payload) where key in ('walkupSong','proudOf','beyondSport') and length(value)>80)
 or exists(select from jsonb_array_elements(payload->'marks') where jsonb_typeof(value)<>'string')
 or (payload ? 'photo' and payload->>'photo' !~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/=]+$')
 then raise exception 'Invalid profile'; end if;
 insert into roster_private.profiles values(who,payload) on conflict(athlete) do update set body=excluded.body;
 return true;
end $$;
revoke all on function public.grit_profile(text,jsonb) from public,authenticated;
grant execute on function public.grit_profile(text,jsonb) to anon;
