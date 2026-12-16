create function public.grit_assign_team(team_number integer, recipients uuid[], batch_id uuid, plan jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare roster uuid[]; approved uuid[]; prior integer;
begin
  if not exists (select from roster_private.owner o join auth.users u on u.id=o.account
    where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null)
    then raise exception 'Verified coach access required'; end if;
  if batch_id is null or team_number is null or team_number not in (1,2)
    or nullif(plan->>'startDate','')::date is null
    or jsonb_typeof(plan->'sessions') is distinct from 'array' or jsonb_array_length(plan->'sessions')=0
    then raise exception 'Invalid team assignment'; end if;
  select array_agg(id order by id) into approved from unnest(recipients) id;
  perform pg_advisory_xact_lock(hashtextextended(batch_id::text,0));
  select count(*) into prior from roster_private.records where kind='assignments'
    and body->>'teamAssignmentBatch'=batch_id::text;
  if prior>0 then
    if exists(select from roster_private.records where kind='assignments' and body->>'teamAssignmentBatch'=batch_id::text
      and (body - 'teamAssignmentBatch' - 'assignedTeam' <> plan or body->>'assignedTeam' <> team_number::text))
      then raise exception 'Assignment already recorded for a different plan'; end if;
    return prior;
  end if;
  select array_agg(athlete order by athlete) into roster from roster_private.challenge_teams where team=team_number;
  if roster is null or roster is distinct from approved then raise exception 'Roster changed. Reopen assignment to review.'; end if;
  insert into roster_private.records(id,kind,athlete,body)
    select gen_random_uuid(),'assignments',id, plan || jsonb_build_object('teamAssignmentBatch',batch_id,'assignedTeam',team_number)
    from unnest(roster) id;
  return cardinality(roster);
end $$;
revoke all on function public.grit_assign_team(integer,uuid[],uuid,jsonb) from public, anon;
grant execute on function public.grit_assign_team(integer,uuid[],uuid,jsonb) to authenticated;
