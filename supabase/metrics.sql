create table roster_private.measurements (
 id uuid primary key default gen_random_uuid(),
 athlete uuid not null references roster_private.calendar_candidates,
 test text not null check (test in ('vertical','broad','dash20','dash40','swing','thrust')),
 value numeric(10,3) not null check(value>0 and value<10000),
 measured date not null, method text not null check(length(method) between 1 and 100),
 recorded timestamptz not null default now());
alter table roster_private.measurements enable row level security;
revoke all on roster_private.measurements from public,anon,authenticated;
create function public.grit_measure(target uuid, result jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare entry uuid;
begin
 if not exists(select from roster_private.owner o join auth.users u on u.id=o.account where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null) then raise exception 'Verified coach access required';end if;
 insert into roster_private.measurements(athlete,test,value,measured,method) values(target,result->>'test',(result->>'value')::numeric,(result->>'measured')::date,trim(result->>'method')) returning id into entry;
 return entry;
end $$;
revoke all on function public.grit_measure(uuid,jsonb) from public,anon;
grant execute on function public.grit_measure(uuid,jsonb) to authenticated;
create or replace function roster_private.snapshot(who uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object(
 'metrics',coalesce((select jsonb_agg(to_jsonb(m) order by measured desc,recorded desc) from roster_private.measurements m where who is null or m.athlete=who),'[]'),
 'plans',coalesce(jsonb_agg(to_jsonb(r) order by created desc) filter(where kind='plans'),'[]'),
 'assignments',coalesce(jsonb_agg(to_jsonb(r) order by created desc) filter(where kind='assignments'),'[]'),
 'reports',coalesce(jsonb_agg(to_jsonb(r) order by created desc) filter(where kind='reports'),'[]'))
 from roster_private.records r where who is null or (r.athlete=who and r.kind<>'plans')
$$;
