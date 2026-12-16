-- Apply after grit-run-leaderboard.sql. Published record snapshots also feed the original coach reports.
begin;
set local search_path=roster_private,pg_catalog;
create table sport_teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check(length(trim(name)) between 1 and 100),
  sport text not null check(sport in ('Baseball','Softball','Basketball','Volleyball'))
);

create table sport_team_members (
  team_id uuid references sport_teams,
  athlete_id uuid references calendar_candidates,
  primary key(team_id,athlete_id)
);

create table account_athletes (
  account_id uuid references auth.users on delete cascade,
  athlete_id uuid references calendar_candidates,
  relationship text not null check(relationship in ('guardian','self')),
  primary key(account_id,athlete_id)
);

create table team_join_codes (
  code_hash bytea primary key,
  team_id uuid not null references sport_teams,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  unique(code_hash,team_id)
);

create table team_enrollment_claims (
  code_hash bytea,
  team_id uuid,
  athlete_id uuid,
  email_normalized text not null,
  relationship text not null check(relationship in ('guardian','self')),
  claimed_by uuid references auth.users,
  primary key(code_hash,athlete_id,email_normalized),
  foreign key(code_hash,team_id) references team_join_codes(code_hash,team_id),
  foreign key(team_id,athlete_id) references sport_team_members
);

create table enrollment_attempts (
  account_id uuid primary key references auth.users on delete cascade,
  attempts integer not null,
  since timestamptz not null
);

create table programs (
  id uuid primary key,
  primary_goal text not null check(primary_goal in ('Faster','Quicker','Stronger','Endurance & Stamina')),
  sport text not null check(sport in ('Baseball','Softball','Basketball','Volleyball')),
  age_division text not null check(age_division in ('12 & Under','13 & Over')),
  weeks int not null,
  days_per_week int not null,
  minutes int not null check(minutes in (30,45,60)),
  snapshot jsonb not null,
  recipients uuid[] not null,
  published_at timestamptz not null default now(),
  check((weeks=1 and days_per_week=1) or (weeks between 2 and 6 and days_per_week between 2 and 5))
);

create table program_weeks (
  program_id uuid references programs,
  week_no integer check(week_no between 1 and 6),
  phase text generated always as(case when week_no<=2 then 'Foundation & Movement Mechanics' when week_no<=4 then 'Progressive Overload & Explosive Output' else 'Peak Performance & Sport-Specific Conditioning' end) stored,
  primary key(program_id,week_no)
);

create table program_workouts (
  program_id uuid,
  week_no int,
  session_index int,
  day_offset int not null check(day_offset between 0 and 6),
  location text not null check(location in ('In-Facility','Outside / At-Home')),
  items jsonb not null,
  foreign key(program_id,week_no) references program_weeks,
  primary key(program_id,session_index),
  unique(program_id,week_no,day_offset)
);

create table program_assignments (
  id uuid primary key references records,
  program_id uuid not null references programs,
  athlete_id uuid not null references calendar_candidates,
  source text not null check(source in ('coach','auto_generated')),
  starts_on date not null,
  superseded_on date,
  unique(program_id,athlete_id)
);

create index program_calendar on program_assignments(athlete_id,starts_on);
create table daily_workout_slots (
  athlete_id uuid references calendar_candidates,
  training_date date,
  assignment_id uuid not null unique references program_assignments,
  extension_id uuid references program_assignments,
  primary key(athlete_id,training_date)
);

create table workout_progress (
  assignment_id uuid references records,
  session_index integer,
  checks jsonb not null default '{}',
  completed_at timestamptz,
  primary key(assignment_id,session_index)
);

do $$ declare t text; begin foreach t in array array['sport_teams','sport_team_members','account_athletes','team_join_codes','team_enrollment_claims','enrollment_attempts','programs','program_weeks','program_workouts','program_assignments','daily_workout_slots','workout_progress'] loop
 execute format('alter table roster_private.%I enable row level security',t);
 execute format('revoke all on roster_private.%I from public,anon,authenticated',t);
 execute format('create policy private_only on roster_private.%I as restrictive for all to anon,authenticated using(false) with check(false)',t);
end loop;end $$;

create function roster_private.focus_child(target uuid,credential text) returns uuid language plpgsql stable set search_path='' as $$
declare who uuid;
begin
 if credential is not null then
   select athlete into who from roster_private.access where session_hash=extensions.digest(credential,'sha256') and valid_until>now() and (target is null or athlete=target);
 else select athlete_id into who from roster_private.account_athletes where account_id=auth.uid() and athlete_id=target;
 end if;
 if who is null then raise exception 'Choose a linked athlete or sign in again';end if;
 return who;
end $$;
create function public.grit_household(op text,p jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); email text; team uuid; athlete uuid; token text; digest bytea; n int;
begin
 if op in ('teams','team','invite','unlink') then
   if not roster_private.run_coach() then raise exception 'Verified coach required';end if;
   if op='unlink' then
     delete from roster_private.account_athletes where account_id=(p->>'account')::uuid and athlete_id=(p->>'athlete')::uuid;
     return 'true';
   elsif op='team' then
     insert into roster_private.sport_teams(name,sport) values(trim(p->>'name'),p->>'sport') returning id into team;
     insert into roster_private.sport_team_members select team,value::uuid from jsonb_array_elements_text(p->'members');
   elsif op='invite' then
     team:=(p->>'team')::uuid;athlete:=(p->>'athlete')::uuid;
     email:=lower(trim(p->>'email'));if email is null or email !~ '^[^ @]+@[^ @]+\.[^ @]+$' then raise exception 'Enter account email';end if;
     token:=upper(encode(extensions.gen_random_bytes(6),'hex'));digest:=extensions.digest(token,'sha256');
     insert into roster_private.team_join_codes values(digest,team,now()+interval '7 days',null);
     insert into roster_private.team_enrollment_claims values(digest,team,athlete,email,p->>'relationship',null);
     return to_jsonb(token);
   end if;
   return coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'sport',t.sport,'members',coalesce((select jsonb_agg(athlete_id order by athlete_id) from roster_private.sport_team_members where team_id=t.id),'[]'))) from roster_private.sport_teams t),'[]');
 end if;
 select lower(trim(u.email)) into email from auth.users u where u.id=uid and u.email_confirmed_at is not null;
 if email is null then raise exception 'Confirm your email first';end if;
 if op='claim' then
   insert into roster_private.enrollment_attempts as a values(uid,1,now()) on conflict(account_id) do update
    set attempts=case when a.since<=now()-interval '15 minutes' then 1 else a.attempts+1 end,
        since=case when a.since<=now()-interval '15 minutes' then now() else a.since end returning attempts into n;
   if n>8 then return jsonb_build_object('error','Too many attempts. Try again in 15 minutes.');end if;
   digest:=extensions.digest(upper(trim(p->>'code')),'sha256');
   insert into roster_private.account_athletes
    select uid,c.athlete_id,c.relationship from roster_private.team_enrollment_claims c join roster_private.team_join_codes j using(code_hash)
    where c.email_normalized=email and c.code_hash=digest and j.revoked_at is null and j.expires_at>now() and c.claimed_by is null
    on conflict do nothing;
   update roster_private.team_enrollment_claims c set claimed_by=uid from roster_private.team_join_codes j where c.code_hash=digest and j.code_hash=c.code_hash and c.email_normalized=email and c.claimed_by is null and j.revoked_at is null and j.expires_at>now();
   if not found then return jsonb_build_object('error','Code unavailable for this email.');end if;
 elsif op<>'children' then raise exception 'Unknown operation'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',a.athlete_id,'name',c.display_name) order by c.display_name)
 from roster_private.account_athletes a join roster_private.calendar_candidates c on c.id=a.athlete_id where a.account_id=uid),'[]');
end $$;

-- Match the original editor's weekday alignment for historical JSON assignments.
create function roster_private.focus_date(plan jsonb,s jsonb) returns date language plpgsql immutable set search_path='' as $$
declare d date:=(plan->>'startDate')::date; days text[]:=array['Sun','Mon','Tue','Wed','Thu','Fri','Sat']; first_day int;
begin
 if s ? 'date' then return (s->>'date')::date;end if;
 if coalesce((plan->>'program')::boolean,false) then
 first_day:=array_position(days,plan#>>'{sessions,0,day}')-1;
 return d+((first_day-extract(dow from d)::int+7)%7)+7*(s->>'week')::int+
 ((array_position(days,s->>'day')+5)%7)-((first_day+6)%7);
 end if;return d;
end $$;
create function roster_private.focus_hold(who uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from roster_private.records where athlete=who and kind='reports' and body->>'ready'='Pain or injury')
$$;
create function roster_private.focus_coached(who uuid,day date) returns boolean language sql stable set search_path='' as $$
 select exists(select from roster_private.records r left join roster_private.program_assignments a on a.id=r.id
 cross join lateral jsonb_array_elements(r.body->'sessions') s where r.athlete=who and r.kind='assignments' and coalesce(a.source,'coach')='coach' and roster_private.focus_date(r.body,s)=day)
$$;
-- Older coach editors also publish to records. Serialize them with daily creation.
create function roster_private.focus_legacy_assignment() returns trigger language plpgsql set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.athlete::text,2));
 if new.body->>'program'='true' and new.body ? 'startDate' and
    not exists(select from roster_private.programs p where p.id::text=new.body->>'id') then
   update roster_private.program_assignments set superseded_on=least(superseded_on,(new.body->>'startDate')::date)
    where athlete_id=new.athlete and source='auto_generated';
 end if;
 return new;
end $$;
revoke all on function roster_private.focus_legacy_assignment() from public,anon,authenticated;
create trigger focus_legacy_assignment before insert on roster_private.records
 for each row when(new.kind='assignments') execute function roster_private.focus_legacy_assignment();

create function public.grit_focus_publish(op text,plan jsonb,recipients uuid[] default null,team uuid default null,target uuid default null,credential text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid; ids uuid[]; expected uuid[]; pid uuid:=(plan->>'id')::uuid; prior roster_private.programs%rowtype;
 day date:=(now() at time zone 'America/Detroit')::date; start_day date:=(plan->>'startDate')::date;
 daily roster_private.daily_workout_slots%rowtype; a uuid; old jsonb; s jsonb; item jsonb; i int:=0; offset_day int;
 weeks int:=(plan->>'weeks')::int; days int:=(plan->>'days')::int; first_a uuid;
begin
 if op='coach' then
   if not roster_private.run_coach() then raise exception 'Verified coach required';end if;
   select array_agg(distinct id order by id) into ids from unnest(recipients) id;
   if team is not null then
     select array_agg(athlete_id order by athlete_id) into expected from roster_private.sport_team_members where team_id=team;
     if expected is distinct from ids then raise exception 'Team roster changed'; end if;
   end if;
 elsif op in ('daily','extend') then
   who:=roster_private.focus_child(target,credential);ids:=array[who];
 else raise exception 'Invalid publication'; end if;
 if pid is null or cardinality(ids) is null or cardinality(ids)=0 or start_day is null or jsonb_typeof(plan->'sessions') is distinct from 'array'
 then raise exception 'Invalid schedule';end if;
 perform pg_advisory_xact_lock(hashtextextended(pid::text,1));
 foreach who in array ids loop
   perform pg_advisory_xact_lock(hashtextextended(who::text,2));
 end loop;
 if op<>'coach' then
   if start_day<>day or roster_private.focus_hold(who) or roster_private.focus_coached(who,day) then raise exception 'Refresh the coach schedule';end if;
   select * into daily from roster_private.daily_workout_slots where athlete_id=who and training_date=day;
   if op='daily' and daily.assignment_id is not null then return coalesce(daily.extension_id,daily.assignment_id);end if;
   if op='daily' then
     select pa.id into a from roster_private.program_assignments pa
     join roster_private.program_workouts pw using(program_id)
     where pa.athlete_id=who and pa.source='auto_generated'
       and (pa.superseded_on is null or day<pa.superseded_on)
       and pa.starts_on+7*(pw.week_no-1)+pw.day_offset=day limit 1;
     if found then return a;end if;
   end if;
   if op='extend' then
     if daily.assignment_id is null then raise exception 'Save today’s workout first';end if;
     if daily.extension_id is not null then return daily.extension_id;end if;
     select body into old from roster_private.records where id=daily.assignment_id;
     if (plan->'sessions'->0) is distinct from (old->'sessions'->0) or
       (plan->>'primaryGoal',plan->>'sport',plan->>'ageDivision',plan->>'minutes') is distinct from
       (old->>'primaryGoal',old->>'sport',old->>'ageDivision',old->>'minutes') then raise exception 'Use the saved first session';end if;
   end if;
 end if;
 select * into prior from roster_private.programs where id=pid;
 if found then
   if prior.snapshot is distinct from plan or prior.recipients is distinct from ids or
     not exists(select from roster_private.program_assignments where program_id=pid and source=case when op='coach' then 'coach' else 'auto_generated' end)
   then raise exception 'Conflicting publication';end if;
   return (select id from roster_private.program_assignments where program_id=pid limit 1);
 end if;
 if jsonb_array_length(plan->'sessions')<>weeks*days or (op='daily') is distinct from (weeks=1) or (plan->>'program')::boolean is distinct from (weeks>1)
    or jsonb_typeof(plan->'name') is distinct from 'string' or length(trim(plan->>'name')) not between 1 and 120
    or jsonb_typeof(plan->'p') is distinct from 'object' or octet_length(plan::text)>500000 then raise exception 'Invalid program length';end if;
 insert into roster_private.programs values(pid,plan->>'primaryGoal',plan->>'sport',plan->>'ageDivision',weeks,days,(plan->>'minutes')::int,plan,ids,now());
 insert into roster_private.program_weeks(program_id,week_no) select pid,w from generate_series(1,weeks) w;
 for s in select value from jsonb_array_elements(plan->'sessions') loop
   offset_day:=(s->>'date')::date-start_day-7*(i/days);
   if offset_day is null or (i=0 and offset_day<>0) or (s->>'week')::int is distinct from i/days or jsonb_typeof(s->'items') is distinct from 'array' or jsonb_array_length(s->'items') not between 1 and 30 then raise exception 'Invalid workout';end if;
   for item in select value from jsonb_array_elements(s->'items') loop
     if not coalesce(item->>'id'=any(string_to_array(
       'a-march a-skip kneeling-arm-drive ankling two-point-start build-up lateral-shift foot-tripod knee-drive-freeze shuffle-stop drop-step lateral-shuffle bodyweight-squat glute-bridge wall-push-off bird-dog split-squat single-leg-rdl step-jack heel-flick recovery-walk bear-crawl figure-eight standing-pivots stride-line-shadow-throw cross-body-stretch hip-flip gate-opener dry-swing-checkpoint chest-pass wall-slide calf-raise snap-down approach-jump ankle-rocks arm-circles dead-bug rib-breathing calf-stretch',' ')),false)
       or coalesce((item->>'reps')::int,0) not between 0 and 300 or coalesce((item->>'seconds')::int,0) not between 0 and 300 or coalesce((item->>'sets')::int,0) not between 1 and 8 or
       coalesce((item->>'rest')::int,-1) not between 0 and 300 or greatest(coalesce((item->>'reps')::int,0),coalesce((item->>'seconds')::int,0)) not between 1 and 300 then raise exception 'Invalid exercise dose';end if;
   end loop;
   if (select sum((x->>'sets')::int * case when coalesce((x->>'reps')::int,0)>0 then (x->>'reps')::int*5 else (x->>'seconds')::int end + ((x->>'sets')::int-1)*(x->>'rest')::int+40) from jsonb_array_elements(s->'items') x)>(plan->>'minutes')::int*60 then raise exception 'Workout exceeds time budget';end if;
   insert into roster_private.program_workouts values(pid,i/days+1,i,offset_day,s->>'location',s->'items');i:=i+1;
 end loop;
 foreach who in array ids loop
   a:=gen_random_uuid();first_a:=coalesce(first_a,a);
   insert into roster_private.records(id,kind,athlete,body) values(a,'assignments',who,plan);
   insert into roster_private.program_assignments values(a,pid,who,case when op='coach' then 'coach' else 'auto_generated' end,start_day,null);
   if op='coach' then
     update roster_private.program_assignments set superseded_on=least(superseded_on,start_day)
       where athlete_id=who and source='auto_generated';
   elsif op='daily' then
     insert into roster_private.daily_workout_slots values(who,day,a,null);
     insert into roster_private.profiles as existing(athlete,body)
       select who,jsonb_build_object('name',display_name,'sport',plan->>'sport','ageDivision',plan->>'ageDivision')
       from roster_private.calendar_candidates where id=who
       on conflict(athlete) do update set body=existing.body||jsonb_build_object(
         'sport',coalesce(nullif(existing.body->>'sport',''),excluded.body->>'sport'),
         'ageDivision',coalesce(nullif(existing.body->>'ageDivision',''),excluded.body->>'ageDivision'));
   else
     update roster_private.daily_workout_slots set extension_id=a where assignment_id=daily.assignment_id;
     update roster_private.program_assignments set superseded_on=least(superseded_on,day)
      where athlete_id=who and source='auto_generated' and id<>a;
     update roster_private.program_assignments set superseded_on=(select min(starts_on) from roster_private.program_assignments ca where ca.athlete_id=who and ca.source='coach' and ca.starts_on>day) where id=a;
     insert into roster_private.workout_progress select a,0,checks,completed_at from roster_private.workout_progress where assignment_id=daily.assignment_id and session_index=0;
   end if;
 end loop;
 return first_a;
end $$;

create function public.grit_focus_today(target uuid default null,credential text default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid:=roster_private.focus_child(target,credential);
begin
 return jsonb_build_object('athlete',who,'day',(now() at time zone 'America/Detroit')::date,'hold',roster_private.focus_hold(who),
 'profile',(select body from roster_private.profiles where athlete=who),
 'history',coalesce((select jsonb_agg(to_jsonb(h) order by h.date desc) from (
   select distinct r.assignment,r.body->>'index' as session_index,a.body->>'name' as name,
     roster_private.focus_date(a.body,a.body->'sessions'->((r.body->>'index')::int)) as date
   from roster_private.records r join roster_private.records a on a.id=r.assignment
   where r.athlete=who and r.kind='reports' and r.body->>'ready'='Ready' and not coalesce((r.body->>'short')::boolean,false)
    and not exists(select from generate_series(0,jsonb_array_length(a.body->'sessions'->((r.body->>'index')::int)->'items')-1) k where r.body->'done'->>k::text is distinct from 'Completed')
   order by date desc limit 20) h),'[]'),
 'rows',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'name',r.body->>'name','index',s.n-1,'session',s.value,
 'date',d.scheduled_date,'source',coalesce(a.source,'coach'),'daily',slot.assignment_id is not null,'settings',
 jsonb_build_object('primaryGoal',r.body->>'primaryGoal','sport',r.body->>'sport','ageDivision',r.body->>'ageDivision','minutes',r.body->'minutes'),
 'checks',coalesce(w.checks,'{}'::jsonb),'complete',w.completed_at is not null or exists(select from roster_private.records z where z.assignment=r.id and z.kind='reports' and z.body->>'ready'='Ready' and (z.body->>'index')::int=s.n-1 and not coalesce((z.body->>'short')::boolean,false) and not exists(select from generate_series(0,jsonb_array_length(s.value->'items')-1) k where z.body->'done'->>k::text is distinct from 'Completed'))
 ) order by d.scheduled_date,r.created) from roster_private.records r cross join lateral jsonb_array_elements(r.body->'sessions') with ordinality s(value,n)
 cross join lateral(select roster_private.focus_date(r.body,s.value) as scheduled_date) d
 left join roster_private.program_assignments a on a.id=r.id left join roster_private.daily_workout_slots slot on slot.assignment_id=r.id
 left join roster_private.workout_progress w on w.assignment_id=r.id and w.session_index=s.n-1
 where r.athlete=who and r.kind='assignments' and d.scheduled_date between (now() at time zone 'America/Detroit')::date-6 and (now() at time zone 'America/Detroit')::date+7
 and (a.superseded_on is null or d.scheduled_date<a.superseded_on) and (a.source is distinct from 'auto_generated' or not roster_private.focus_coached(who,d.scheduled_date))
 ),'[]'::jsonb));
end $$;

create function public.grit_focus_progress(target uuid,credential text,entry uuid,idx int,exercise int,set_no int,checked_value boolean,finish boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare who uuid:=roster_private.focus_child(target,credential);s jsonb;day date;state roster_private.workout_progress%rowtype;done jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended(who::text,2));
 select r.body->'sessions'->idx,roster_private.focus_date(r.body,r.body->'sessions'->idx) into s,day from roster_private.records r
 where r.id=entry and r.athlete=who and r.kind='assignments';
 if s is null or idx<0 or day>(now() at time zone 'America/Detroit')::date or roster_private.focus_hold(who) or exists(select from roster_private.program_assignments a where a.id=entry and a.source='auto_generated' and (day>=a.superseded_on or roster_private.focus_coached(who,day))) then raise exception 'Workout unavailable';end if;
 insert into roster_private.workout_progress(assignment_id,session_index) values(entry,idx) on conflict do nothing;
 select * into state from roster_private.workout_progress where assignment_id=entry and session_index=idx for update;
 if state.completed_at is not null then return true;end if;
 if finish then
   if exists(select from jsonb_array_elements(s->'items') with ordinality j(item,n)
     cross join lateral generate_series(1,(item->>'sets')::int) k where state.checks->>((n-1)::text||':'||k::text) is distinct from 'true') then raise exception 'Check each completed set first';end if;
   select jsonb_object_agg(k::text,'Completed'::text) into done from generate_series(0,jsonb_array_length(s->'items')-1) k;
   insert into roster_private.records(id,kind,athlete,assignment,body) values(gen_random_uuid(),'reports',who,entry,jsonb_build_object('index',idx,'ready','Ready','done',done,'feedback','','short',false));
   update roster_private.workout_progress set completed_at=now() where assignment_id=entry and session_index=idx;
 else
   if exercise is null or exercise<0 or exercise>=jsonb_array_length(s->'items') or set_no is null or set_no not between 1 and (s->'items'->exercise->>'sets')::int or checked_value is null then raise exception 'Invalid set';end if;
   update roster_private.workout_progress set checks=checks||jsonb_build_object(exercise::text||':'||set_no::text,checked_value) where assignment_id=entry and session_index=idx;
 end if;return true;
end $$;
create or replace function public.grit_run_standings(credential text default null, target uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid;
begin
  if credential is not null then
    select athlete into who from roster_private.access
      where session_hash=extensions.digest(credential,'sha256') and valid_until>now();
    if who is null or target is not null then raise exception 'Sign in again'; end if;
  elsif roster_private.run_coach() then who:=target;
  elsif target is not null then who:=roster_private.focus_child(target,null);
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

revoke all on function roster_private.focus_child(uuid,text) from public,anon,authenticated;
revoke all on function roster_private.focus_hold(uuid) from public,anon,authenticated;
revoke all on function roster_private.focus_coached(uuid,date) from public,anon,authenticated;
revoke all on function roster_private.focus_date(jsonb,jsonb) from public,anon,authenticated;
revoke all on function public.grit_household(text,jsonb) from public,anon,authenticated;
grant execute on function public.grit_household(text,jsonb) to authenticated;
revoke all on function public.grit_focus_today(uuid,text) from public,anon,authenticated;
grant execute on function public.grit_focus_today(uuid,text) to anon,authenticated;
revoke all on function public.grit_focus_publish(text,jsonb,uuid[],uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.grit_focus_publish(text,jsonb,uuid[],uuid,uuid,text) to anon,authenticated;
revoke all on function public.grit_focus_progress(uuid,text,uuid,integer,integer,integer,boolean,boolean) from public,anon,authenticated;
grant execute on function public.grit_focus_progress(uuid,text,uuid,integer,integer,integer,boolean,boolean) to anon,authenticated;
commit;
