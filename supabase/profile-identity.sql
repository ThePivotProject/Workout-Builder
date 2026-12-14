-- Upgrade an existing installation with optional athlete identity answers.
create or replace function public.grit_profile(credential text,payload jsonb) returns boolean language plpgsql security definer set search_path='' as $$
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
