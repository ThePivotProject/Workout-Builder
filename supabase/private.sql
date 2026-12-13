-- Dedicated Workout-Builder deployment. Requires roster_private.calendar_candidates.
create extension if not exists pgcrypto with schema extensions;
create table roster_private.owner(singleton boolean primary key default true check(singleton),address text unique not null,account uuid unique references auth.users);
create table roster_private.access(
 athlete uuid primary key references roster_private.calendar_candidates,
 invite_hash bytea unique, expires timestamptz, device_hash bytea unique,
 pin_hash text, failures int default 0, locked_until timestamptz,
 session_hash bytea unique, valid_until timestamptz);
create table roster_private.records(
 id uuid primary key, kind text not null check(kind in ('plans','assignments','reports')),
 athlete uuid references roster_private.calendar_candidates,assignment uuid references roster_private.records,
 body jsonb not null,created timestamptz default now());
revoke all on all tables in schema roster_private from public,anon,authenticated;
alter table roster_private.owner enable row level security;
alter table roster_private.access enable row level security;
alter table roster_private.records enable row level security;

create function roster_private.snapshot(who uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object(
 'plans',coalesce(jsonb_agg(to_jsonb(r) order by created desc) filter(where kind='plans'),'[]'),
 'assignments',coalesce(jsonb_agg(to_jsonb(r) order by created desc) filter(where kind='assignments'),'[]'),
 'reports',coalesce(jsonb_agg(to_jsonb(r) order by created desc) filter(where kind='reports'),'[]'))
 from roster_private.records r where who is null or (r.athlete=who and r.kind<>'plans')
$$;

create function public.grit_coach(op text, target uuid default null, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare token text;
begin
 if auth.uid() is null then raise exception 'Coach authentication required'; end if;
 update roster_private.owner o set account=auth.uid() from auth.users u
 where u.id=auth.uid() and o.account is null and lower(u.email)=o.address and u.email_confirmed_at is not null;
 if not exists(select from roster_private.owner o join auth.users u on u.id=o.account where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null) then raise exception 'Verified coach access required';end if;
 if op='load' then return roster_private.snapshot(null)||jsonb_build_object('people',(
 select jsonb_agg(jsonb_build_object('id',c.id,'name',c.display_name,'review',c.review_reason,
 'linked',a.device_hash is not null,'pending',coalesce(a.expires>now(),false)) order by c.display_name)
 from roster_private.calendar_candidates c left join roster_private.access a on c.id=a.athlete));end if;
 if op='plans' then
 insert into roster_private.records(id,kind,body) values((payload->>'id')::uuid,op,payload)
 on conflict(id) do update set body=excluded.body,created=now() where records.kind='plans';return 'true';end if;
 if not exists(select from roster_private.calendar_candidates where id=target) then raise exception 'Unknown athlete';end if;
 if op='invite' then
 token:=encode(extensions.gen_random_bytes(32),'hex');
 insert into roster_private.access(athlete,invite_hash,expires) values(target,extensions.digest(token,'sha256'),now()+interval '48 hours')
 on conflict(athlete) do update set invite_hash=excluded.invite_hash,expires=excluded.expires;
 return to_jsonb(token);
 elsif op='revoke' then delete from roster_private.access where athlete=target;return 'true';
 elsif op='assignments' then
 insert into roster_private.records(id,kind,athlete,body) values(gen_random_uuid(),op,target,payload);return 'true';
 end if;
 raise exception 'Invalid operation';
end $$;
revoke all on function public.grit_coach(text,uuid,jsonb) from public,anon;
grant execute on function public.grit_coach(text,uuid,jsonb) to authenticated;

create function public.grit_family(op text, credential text, code text default null, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a roster_private.access%rowtype; digest_key bytea; token text; device text; plan uuid; idx int;
begin
 if credential is null or credential !~ '^[0-9a-f]{64}$' then return null;end if;
 digest_key:=extensions.digest(credential,'sha256');
 if op in ('claim','login') then
 if code is null or code !~ '^[0-9]{6}$' then return null;end if;
 if op='claim' then
 select * into a from roster_private.access where invite_hash=digest_key and expires>now() for update;
 if not found then return null;end if;
 device:=encode(extensions.gen_random_bytes(32),'hex');
 update roster_private.access set invite_hash=null,expires=null,device_hash=extensions.digest(device,'sha256'),
 pin_hash=extensions.crypt(code,extensions.gen_salt('bf',11)) where athlete=a.athlete;
 else
 select * into a from roster_private.access where device_hash=digest_key for update;
 if not found or a.locked_until>now() then return null;end if;
 if a.pin_hash is null or extensions.crypt(code,a.pin_hash)<>a.pin_hash then
 update roster_private.access set failures=failures+1,locked_until=case when failures>=4 then now()+interval '15 minutes' end where athlete=a.athlete;
 return null; end if;
 end if;
 token:=encode(extensions.gen_random_bytes(32),'hex');
 update roster_private.access set failures=0,locked_until=null,session_hash=extensions.digest(token,'sha256'),valid_until=now()+interval '1 hour' where athlete=a.athlete;
 return jsonb_build_object('session',token,'device',device);
 end if;
 select * into a from roster_private.access where session_hash=digest_key and valid_until>now() for update;
 if not found then return null;end if;
 if op='logout' then update roster_private.access set session_hash=null,valid_until=null where athlete=a.athlete;return 'true';
 elsif op='load' then return roster_private.snapshot(a.athlete);
 elsif op='reports' then
 plan:=(payload->>'assignment')::uuid;idx:=(payload->'body'->>'index')::int;
 if not exists(select from roster_private.records where id=plan and kind='assignments' and athlete=a.athlete and idx>=0 and idx<jsonb_array_length(body->'sessions'))
 or coalesce(payload->'body'->>'ready','') not in ('Ready','Low energy','Pain or injury')
 or octet_length(payload::text)>20000 or jsonb_typeof(payload->'body'->'done') is distinct from 'object'
 or exists(select from roster_private.records where assignment=plan and body->>'ready'='Pain or injury') then return null; end if;
 insert into roster_private.records(id,kind,athlete,assignment,body)
 values(gen_random_uuid(),op,a.athlete,plan,jsonb_build_object('index',idx,'ready',payload->'body'->>'ready','feedback',payload->'body'->>'feedback','short',payload->'body'->'short'='true','done',payload->'body'->'done'));
 return 'true';
 end if;
 return null;
end $$;
revoke all on function public.grit_family(text,text,text,jsonb) from public;
grant execute on function public.grit_family(text,text,text,jsonb) to anon;
