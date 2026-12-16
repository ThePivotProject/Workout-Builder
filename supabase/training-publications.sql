-- Apply after team-assignment.sql and profile-identity.sql.
begin;
create table roster_private.training_roster (
  athlete uuid primary key references roster_private.calendar_candidates(id) on delete cascade,
  sport_tags text[] not null default '{}',
  birth_date date
);
create table roster_private.workout_publications (
  id uuid primary key, created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  selector jsonb not null, recipient_ids uuid[] not null, plan jsonb not null
);
alter table roster_private.records add column publication_id uuid references roster_private.workout_publications,
  add constraint publication_assignment check(publication_id is null or (kind='assignments' and athlete is not null));
create unique index records_one_assignment_per_publication on roster_private.records(publication_id, athlete) where publication_id is not null;
alter table roster_private.training_roster enable row level security;
alter table roster_private.workout_publications enable row level security;
revoke all on roster_private.training_roster, roster_private.workout_publications from public, anon, authenticated;

create function roster_private.require_training_coach() returns void language plpgsql stable set search_path='' as $$
begin
 if not exists(select from roster_private.owner o join auth.users u on u.id=o.account
   where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null)
 then raise exception 'Verified coach access required'; end if;
end $$;

create function public.grit_training_roster(op text, payload jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare tags text[]; born date;
begin
 perform roster_private.require_training_coach();
 if op='save' then
   select array(select distinct jsonb_array_elements_text(payload->'sports') order by 1) into tags;
   born:=nullif(payload->>'birth_date','')::date;
   if jsonb_typeof(payload->'sports') is distinct from 'array' or array_position(tags,null) is not null
      or not(tags <@ array['Softball','Baseball','Basketball','Volleyball','Football','Track and field','General athletic performance','Speed and acceleration','Change of direction'])
      or born>current_date then raise exception 'Invalid roster details'; end if;
   insert into roster_private.training_roster values((payload->>'athlete')::uuid,tags,born)
   on conflict(athlete) do update set sport_tags=excluded.sport_tags,birth_date=excluded.birth_date;
 elsif op is distinct from 'load' then raise exception 'Invalid operation'; end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',c.display_name,'sports',r.sport_tags,
 'suggestion',p.body->>'sport','birth_date',r.birth_date) order by c.display_name,c.id),'[]') from roster_private.calendar_candidates c
 left join roster_private.training_roster r on r.athlete=c.id left join roster_private.profiles p on p.athlete=c.id);
end $$;

create function public.grit_workout_targets(selector jsonb,start_date date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare lo int:=(selector->>'min_age')::int; hi int:=(selector->>'max_age')::int;
begin
 perform roster_private.require_training_coach();
 if start_date is null or jsonb_typeof(selector) is distinct from 'object' or selector='{}'::jsonb
 or (selector-array['sport','min_age','max_age','team','athlete']) <> '{}'::jsonb
 or exists(select from jsonb_each_text(selector) where value is null or trim(value)='')
 or ((lo is null)<>(hi is null)) or lo<9 or hi>18 or lo>hi
 or ((selector ? 'team') and (selector->>'team')::int not in (1,2))
 then raise exception 'Choose a valid recipient filter'; end if;
 return (with candidates as (
   select c.id,c.display_name,r.sport_tags,extract(year from age(start_date,r.birth_date)) as years
   from roster_private.calendar_candidates c left join roster_private.training_roster r on r.athlete=c.id
   left join roster_private.challenge_teams t on t.athlete=c.id
   where (not(selector ? 'athlete') or c.id=(selector->>'athlete')::uuid)
   and (not(selector ? 'team') or t.team=(selector->>'team')::int)
 ), evaluated as (
   select *, (not(selector ? 'sport') or (selector->>'sport')=any(nullif(sport_tags,'{}')))
      and (lo is null or years between lo and hi) as matches from candidates
 ) select jsonb_build_object('people',coalesce(jsonb_agg(jsonb_build_object('id',id,'name',display_name) order by id) filter(where matches),'[]'),
   'unknown',count(*) filter(where matches is null)) from evaluated);
end $$;

create function public.grit_publish_workout(batch_id uuid,selector jsonb,expected_recipients uuid[],plan jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare expected uuid[]; actual uuid[]; previous roster_private.workout_publications%rowtype;
begin
 perform roster_private.require_training_coach();
 if batch_id is null or nullif(plan->>'startDate','')::date is null or jsonb_typeof(plan->'sessions') is distinct from 'array'
   or jsonb_array_length(plan->'sessions')=0 or coalesce(cardinality(expected_recipients),0)=0
 then raise exception 'Incomplete publication'; end if;
 if plan->'p'->>'sport' in ('Basketball','Volleyball') and coalesce((selector->>'min_age')::int,0)<12 then
   raise exception 'Court programs require a youth age filter (12–18)';
 end if;
 select array(select id from unnest(expected_recipients) id order by id) into expected;
 perform pg_advisory_xact_lock(hashtextextended(batch_id::text,0));
 select * into previous from roster_private.workout_publications where id=batch_id;
 if found then
   if previous.created_by=auth.uid() and previous.selector=grit_publish_workout.selector and previous.plan=grit_publish_workout.plan
     and previous.recipient_ids=expected then return cardinality(expected); end if;
   raise exception 'Batch already used';
 end if;
 select array(select (v->>'id')::uuid from jsonb_array_elements(public.grit_workout_targets(selector,(plan->>'startDate')::date)->'people') v order by 1) into actual;
 if actual<>expected then raise exception 'Roster changed. Refresh recipients.'; end if;
 insert into roster_private.workout_publications(id,created_by,selector,recipient_ids,plan) values(batch_id,auth.uid(),selector,actual,plan);
 insert into roster_private.records(id,kind,athlete,body,publication_id)
 select gen_random_uuid(),'assignments',id,plan,batch_id from unnest(actual) id;
 return cardinality(actual);
end $$;
revoke all on function roster_private.require_training_coach(),public.grit_training_roster(text,jsonb),public.grit_workout_targets(jsonb,date),
 public.grit_publish_workout(uuid,jsonb,uuid[],jsonb) from public,anon,authenticated;
grant execute on function public.grit_training_roster(text,jsonb),public.grit_workout_targets(jsonb,date),
 public.grit_publish_workout(uuid,jsonb,uuid[],jsonb) to authenticated;
commit;
