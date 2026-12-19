-- Apply after focus-programs.sql. Raw test results only; no inferred ratings.
begin;
create table if not exists roster_private.grit_assessment_results (
 id uuid primary key, athlete_id uuid not null references roster_private.calendar_candidates(id),
 protocol text not null check (protocol in ('complete','turf')),
 results jsonb not null, recorded_at timestamptz not null default now()
);
alter table roster_private.grit_assessment_results enable row level security;
revoke all on roster_private.grit_assessment_results from public, anon, authenticated;
create or replace function public.grit_assessment_hub(op text, target uuid default null, credential text default null, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid; coach boolean := roster_private.run_coach();
begin
 if coach then
   who:=target;
   if who is null or not exists(select 1 from roster_private.calendar_candidates where id=who) then raise exception 'Choose an athlete'; end if;
 else who:=roster_private.focus_child(target,credential); end if;
 if op='save' then
   if jsonb_typeof(payload) is distinct from 'object' or payload->>'protocol' not in ('complete','turf') or jsonb_typeof(payload->'results') is distinct from 'array' or octet_length(payload::text)>50000 then raise exception 'Invalid assessment'; end if;
   if jsonb_array_length(payload->'results') <> (case when payload->>'protocol'='complete' then 10 else 7 end) then raise exception 'Incomplete assessment'; end if;
   insert into roster_private.grit_assessment_results(id,athlete_id,protocol,results) values ((payload->>'id')::uuid,who,payload->>'protocol',payload->'results');
 elsif op<>'load' then raise exception 'Invalid operation'; end if;
 return coalesce((select jsonb_agg(to_jsonb(r) order by recorded_at desc) from (select id,protocol,results,recorded_at from roster_private.grit_assessment_results where athlete_id=who order by recorded_at desc limit 20) r),'[]'::jsonb);
end $$;
revoke all on function public.grit_assessment_hub(text,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.grit_assessment_hub(text,uuid,text,jsonb) to anon,authenticated;
commit;
