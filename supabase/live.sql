create table roster_private.screens(code text primary key, frame jsonb, updated timestamptz default now());
create table roster_private.reflections(
 id uuid primary key, athlete uuid not null references roster_private.calendar_candidates,
 created timestamptz default now(), coach jsonb, self_score jsonb);
alter table roster_private.screens enable row level security;
alter table roster_private.reflections enable row level security;
revoke all on roster_private.screens,roster_private.reflections from public,anon,authenticated;

create function public.grit_screen(secret text) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((select frame from roster_private.screens
 where code=left(encode(extensions.digest(secret,'sha256'),'hex'),10)
 and updated>now()-interval '12 seconds'),'{}'::jsonb)
$$;
revoke all on function public.grit_screen(text) from public,authenticated;
grant execute on function public.grit_screen(text) to anon;

create function public.grit_live(op text, payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare f jsonb:=payload->'frame'; k text:=payload->>'code';
begin
 if not exists(select from roster_private.owner o join auth.users u on u.id=o.account where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null)
 then raise exception 'Coach required';end if;
 if op='broadcast' and k ~ '^[a-f0-9]{10}$' then
 delete from roster_private.screens where updated<now()-interval '12 seconds' or code=k;
 if f is not null then
 if octet_length(f::text)>1024 or f - array['alias','move','next','sets','dose','phase','base','since','limit'] <> '{}'::jsonb then raise exception 'Invalid frame';end if;
 insert into roster_private.screens(code,frame) values(k,f);
 end if;
 return 'true';
 elsif op='open' then
 insert into roster_private.reflections(id,athlete) values((payload->>'id')::uuid,(payload->>'athlete')::uuid) on conflict(id) do nothing;
 return 'true';
 end if;
 raise exception 'Invalid request';
end $$;
revoke all on function public.grit_live(text,jsonb) from public,anon;
grant execute on function public.grit_live(text,jsonb) to authenticated;

create function public.grit_scores(credential text,target uuid,entry uuid,ratings jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid; coaching boolean:=credential is null;
begin
 if coaching then
 if not exists(select from roster_private.owner o join auth.users u on u.id=o.account where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null)
 then raise exception 'Coach required';end if;
 who:=target;
 else
 select athlete into who from roster_private.access where session_hash=extensions.digest(credential,'sha256') and valid_until>now();
 end if;
 if who is null then raise exception 'Sign in again';end if;
 if ratings is not null then
 if jsonb_array_length(ratings)<>4 or exists(select from jsonb_array_elements(ratings) v where v::text !~ '^[1-5]$') then raise exception 'Rate all four pillars';end if;
 if coaching then
 update roster_private.reflections set coach=ratings where athlete=who and id=entry and coach is null;
 else
 update roster_private.reflections set self_score=ratings where athlete=who and id=entry and self_score is null;
 end if;
 if not found then raise exception 'Unavailable or submitted';end if;
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',id,'created',created,
 'submitted',case when coaching then coach is not null else self_score is not null end,
 'coach',case when self_score is not null then coach end,
 'athlete',case when coach is not null then self_score end) order by created desc)
 from roster_private.reflections where athlete=who),'[]');
end $$;
revoke all on function public.grit_scores(text,uuid,uuid,jsonb) from public;
grant execute on function public.grit_scores(text,uuid,uuid,jsonb) to anon,authenticated;
