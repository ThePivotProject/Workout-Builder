-- Apply once to Workout-Builder after live.sql and profile-identity.sql.
begin;
create table roster_private.grit_run_leaderboard (
  attempt_id uuid primary key,
  athlete_id uuid references roster_private.calendar_candidates(id),
  athlete_name text not null check(length(trim(athlete_name)) between 1 and 100),
  sport text not null check(sport in ('Softball','Baseball','Basketball','Volleyball','Adult Fitness')),
  age_division text not null check(age_division in ('12 & Under','13 & Over')),
  elapsed_centiseconds integer not null check(elapsed_centiseconds > 0),
  finished_at timestamptz not null,
  saved_at timestamptz not null default now()
);
create index grit_run_division_athlete_best on roster_private.grit_run_leaderboard
  (age_division, athlete_id, elapsed_centiseconds, finished_at) where athlete_id is not null;
alter table roster_private.grit_run_leaderboard enable row level security;
revoke all on roster_private.grit_run_leaderboard from public,anon,authenticated;
create policy "Browser roles have no direct access to attempts"
  on roster_private.grit_run_leaderboard as restrictive for all to anon,authenticated
  using(false) with check(false);

create function roster_private.run_coach() returns boolean language sql stable set search_path='' as $$
  select exists(select from roster_private.owner o join auth.users u on u.id=o.account
    where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null)
$$;
revoke all on function roster_private.run_coach() from public,anon,authenticated;

create function public.grit_run_standings(credential text default null, target uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid;
begin
  if credential is not null then
    select athlete into who from roster_private.access
      where session_hash=extensions.digest(credential,'sha256') and valid_until>now();
    if who is null or target is not null then raise exception 'Sign in again'; end if;
  elsif roster_private.run_coach() then who:=target;
  else raise exception 'Sign in again';
  end if;
  return (with best as (
    select distinct on (age_division, athlete_id) * from roster_private.grit_run_leaderboard
    where athlete_id is not null
    order by age_division,athlete_id,elapsed_centiseconds,finished_at,attempt_id
  ), ranked as (
    select *, rank() over(partition by age_division order by elapsed_centiseconds) as place,
      row_number() over(partition by age_division order by elapsed_centiseconds,athlete_name,athlete_id) as ordinal
    from best
  )
  select coalesce(jsonb_agg(jsonb_build_object('division',age_division,'name',athlete_name,
    'cs',elapsed_centiseconds,'sport',sport,'rank',place,'own',coalesce(athlete_id=who,false))
    order by age_division,ordinal),'[]'::jsonb) from ranked
  where credential is not null or target is not null or ordinal<=5);
end $$;
revoke all on function public.grit_run_standings(text,uuid) from public;
grant execute on function public.grit_run_standings(text,uuid) to anon,authenticated;

create function public.grit_run_save(attempt uuid, runner uuid, guest_name text,
  sport_name text, division text, cs integer, finished timestamptz)
returns jsonb language plpgsql security definer set search_path='' as $$
declare label text; saved roster_private.grit_run_leaderboard%rowtype;
begin
  if not roster_private.run_coach() then raise exception 'Verified coach required'; end if;
  if runner is null then label:=trim(guest_name);
  else select display_name into strict label from roster_private.calendar_candidates where id=runner;
  end if;
  insert into roster_private.grit_run_leaderboard
    (attempt_id,athlete_id,athlete_name,sport,age_division,elapsed_centiseconds,finished_at)
    values(attempt,runner,label,sport_name,division,cs,finished) on conflict(attempt_id) do nothing;
  select * into strict saved from roster_private.grit_run_leaderboard where attempt_id=attempt;
  if (saved.athlete_id,saved.sport,saved.age_division,saved.elapsed_centiseconds,saved.finished_at)
    is distinct from (runner,sport_name,division,cs,finished)
    or (runner is null and saved.athlete_name is distinct from label)
    then raise exception 'Conflicting attempt'; end if;
  return public.grit_run_standings();
end $$;
revoke all on function public.grit_run_save(uuid,uuid,text,text,text,integer,timestamptz) from public,anon;
grant execute on function public.grit_run_save(uuid,uuid,text,text,text,integer,timestamptz) to authenticated;

-- Pair using the existing short-lived screen channel. Publish only the display model.
create function public.grit_gym_screen(code text, frame jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  if not roster_private.run_coach() then raise exception 'Verified coach required'; end if;
  if code is null or code !~ '^[a-f0-9]{10}$' then raise exception 'Invalid code'; end if;
  if frame is not null and (
    jsonb_typeof(frame)<>'object' or octet_length(frame::text)>10000 or
    frame - array['gym','sport','move','next','block','set','recovery','end','total','base','since',
      'run','runner','runSince','cs','attempt','saved','board','clean'] <> '{}'::jsonb or
    jsonb_typeof(frame->'board') is distinct from 'array' or jsonb_array_length(frame->'board')>10 or
    exists(select from jsonb_array_elements(frame->'board') rowdata
      where jsonb_typeof(rowdata)<>'object' or rowdata-array['division','name','cs','sport','rank','own']<>'{}'::jsonb)
  ) then raise exception 'Invalid gym display'; end if;
  delete from roster_private.screens s where s.updated<now()-interval '12 seconds';
  if frame is null then delete from roster_private.screens s where s.code=$1;
  else insert into roster_private.screens values($1,$2,now())
    on conflict on constraint screens_pkey do update set frame=excluded.frame,updated=excluded.updated;
  end if;
  return true;
end $$;
revoke all on function public.grit_gym_screen(text,jsonb) from public,anon;
grant execute on function public.grit_gym_screen(text,jsonb) to authenticated;

-- Upgrade an existing installation with optional athlete identity answers.
create or replace function public.grit_profile(credential text,payload jsonb) returns boolean language plpgsql security definer set search_path='' as $$
declare who uuid;
begin
 select athlete into who from roster_private.access where session_hash=extensions.digest(credential,'sha256') and valid_until>now() for update;
 if who is null then raise exception 'Sign in again';end if;
 if jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>160000
 or coalesce(trim(payload->>'name'),'')='' or length(payload->>'name')>60
 or exists(select from jsonb_each(payload) where key not in ('name','sport','role','experience','goal','strength','focus','portrait','marks','photo','walkupSong','proudOf','beyondSport','ageDivision') or (key <> 'marks' and jsonb_typeof(value)<>'string'))
 or exists(select from jsonb_each_text(payload) where key in ('walkupSong','proudOf','beyondSport') and length(value)>80)
 or exists(select from jsonb_array_elements(payload->'marks') where jsonb_typeof(value)<>'string')
 or (payload ? 'ageDivision' and payload->>'ageDivision' not in ('','12 & Under','13 & Over'))
 or (payload ? 'photo' and payload->>'photo' !~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/=]+$')
 then raise exception 'Invalid profile'; end if;
 insert into roster_private.profiles values(who,payload) on conflict(athlete) do update set body=excluded.body;
 return true;
end $$;
revoke all on function public.grit_profile(text,jsonb) from public,authenticated;
grant execute on function public.grit_profile(text,jsonb) to anon;

commit;
