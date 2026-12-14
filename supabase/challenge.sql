-- Private team assignments and coach-entered challenge totals.
create table roster_private.challenge_teams (
  athlete uuid primary key references roster_private.calendar_candidates(id),
  team smallint not null check (team in (1,2))
);
create table roster_private.weekly_challenges (
  week date primary key check (extract(isodow from week)=1),
  title text not null check (length(trim(title)) between 1 and 100),
  instructions text not null check (length(trim(instructions)) between 1 and 400),
  team1 text not null check (length(trim(team1)) between 1 and 40),
  team2 text not null check (length(trim(team2)) between 1 and 40),
  score1 integer check (score1 between 0 and 100000),
  score2 integer check (score2 between 0 and 100000),
  updated timestamptz not null default now()
);
alter table roster_private.challenge_teams enable row level security;
alter table roster_private.weekly_challenges enable row level security;
revoke all on roster_private.challenge_teams, roster_private.weekly_challenges from public,anon,authenticated;

-- Randomly split existing athletes once; never reshuffle saved memberships.
insert into roster_private.challenge_teams(athlete,team)
select id, (1 + ((row_number() over (order by random()) - 1) % 2))::smallint
from roster_private.calendar_candidates on conflict (athlete) do nothing;

create function public.grit_challenge(credential text default null, target uuid default null, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid; iscoach boolean; currentweek date; result jsonb;
begin
  select exists(select from roster_private.owner o join auth.users u on u.id=o.account
    where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null) into iscoach;
  if iscoach then
    who:=target;
    if who is not null and not exists(select from roster_private.calendar_candidates where id=who) then raise exception 'Unknown athlete'; end if;
  else
    select athlete into who from roster_private.access where session_hash=extensions.digest(credential,'sha256') and valid_until>now();
    if who is null or target is not null then raise exception 'Sign in again'; end if;
  end if;
  if payload is not null then
    if not iscoach or target is not null then raise exception 'Verified coach required'; end if;
    if payload->>'op' = 'assign' then
      -- Place new unassigned athletes randomly, alternating from the smaller team.
      with ordered as (select id, row_number() over(order by random()) as n from roster_private.calendar_candidates c
        where not exists(select from roster_private.challenge_teams t where t.athlete=c.id)),
      counts as (select count(*) filter(where team=1) as one, count(*) filter(where team=2) as two from roster_private.challenge_teams)
      insert into roster_private.challenge_teams(athlete,team)
        select id, (case when one<=two then 1 else 2 end + ((n-1)%2))::smallint
        from ordered cross join counts where one<=two
        union all select id, (2-((n-1)%2))::smallint from ordered cross join counts where one>two
        on conflict (athlete) do nothing;
    elsif payload->>'op' = 'save' then
      if jsonb_typeof(payload)<>'object' or coalesce(payload->>'week','') !~ '^\d{4}-\d{2}-\d{2}$'
        or coalesce(payload->>'title','')='' or coalesce(payload->>'instructions','')=''
        or coalesce(payload->>'team1','')='' or coalesce(payload->>'team2','')=''
        or (payload->>'score1' is not null and payload->>'score1' !~ '^\d{1,6}$')
        or (payload->>'score2' is not null and payload->>'score2' !~ '^\d{1,6}$')
      then raise exception 'Invalid challenge'; end if;
      insert into roster_private.weekly_challenges(week,title,instructions,team1,team2,score1,score2)
      values ((payload->>'week')::date,trim(payload->>'title'),trim(payload->>'instructions'),trim(payload->>'team1'),trim(payload->>'team2'),(payload->>'score1')::integer,(payload->>'score2')::integer)
      on conflict(week) do update set title=excluded.title,instructions=excluded.instructions,team1=excluded.team1,team2=excluded.team2,score1=excluded.score1,score2=excluded.score2,updated=now();
    else raise exception 'Invalid operation'; end if;
  end if;
  currentweek:=date_trunc('week',now() at time zone 'America/Detroit')::date;
  select jsonb_build_object('week',currentweek,'team',(select team from roster_private.challenge_teams where athlete=who),
    'challenge',(select to_jsonb(c) from roster_private.weekly_challenges c where week=currentweek),
    'members',case when iscoach and who is null then coalesce((select jsonb_agg(jsonb_build_object('name',c.display_name,'team',t.team) order by c.display_name)
      from roster_private.challenge_teams t join roster_private.calendar_candidates c on c.id=t.athlete),'[]'::jsonb) else null end) into result;
  return result;
end $$;
revoke all on function public.grit_challenge(text,uuid,jsonb) from public;
grant execute on function public.grit_challenge(text,uuid,jsonb) to anon,authenticated;
