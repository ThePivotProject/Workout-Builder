-- Draft: private GRIT cards and the running points ledger.
-- Apply only after exercising the access and concurrency checks.
create table roster_private.welcome_photos (position integer primary key, file_id text not null);
alter table roster_private.welcome_photos enable row level security;
revoke all on roster_private.welcome_photos from public, anon, authenticated;
create table roster_private.grit_cards (
  id uuid primary key,
  sender uuid not null references roster_private.calendar_candidates(id),
  recipient uuid not null references roster_private.calendar_candidates(id),
  message text not null check (length(trim(message)) between 1 and 300),
  created timestamptz not null default now(),
  check (sender <> recipient)
);
create table roster_private.grit_points (
  id uuid primary key,
  athlete uuid not null references roster_private.calendar_candidates(id),
  session uuid references roster_private.reflections(id),
  card uuid unique references roster_private.grit_cards(id),
  points integer not null check (points between -100 and 100 and points <> 0),
  reason text not null check (length(trim(reason)) between 1 and 160),
  created timestamptz not null default now()
);
alter table roster_private.grit_cards enable row level security;
alter table roster_private.grit_points enable row level security;
revoke all on roster_private.grit_cards, roster_private.grit_points from public, anon, authenticated;

create function public.grit_cards(credential text, op text, target uuid default null, card_id uuid default null, message text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid; today_start timestamptz; earned integer; previous roster_private.grit_cards%rowtype;
begin
  select athlete into who from roster_private.access
    where session_hash=extensions.digest(credential,'sha256') and valid_until>now();
  if who is null then raise exception 'Sign in again'; end if;
  if op='load' then
    return jsonb_build_object(
      'balance',50+coalesce((select sum(p.points) from roster_private.grit_points p where p.athlete=who),0),
      'photos',coalesce((select jsonb_agg(file_id order by position) from roster_private.welcome_photos),'[]'::jsonb),
      'members',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.display_name) order by c.display_name)
        from roster_private.calendar_candidates c join roster_private.access a on a.athlete=c.id and a.device_hash is not null where c.id<>who),'[]'::jsonb),
      'inbox',coalesce((select jsonb_agg(jsonb_build_object('id',card.id,'from',sender.display_name,'message',card.message,'created',card.created) order by card.created desc)
        from roster_private.grit_cards card join roster_private.calendar_candidates sender on sender.id=card.sender where card.recipient=who),'[]'::jsonb));
  elsif op='send' then
    if card_id is null or target is null or target=who or not exists(select 1 from roster_private.access a where a.athlete=target and a.device_hash is not null)
      or length(trim(coalesce(message,''))) not between 1 and 300 then raise exception 'Choose a member and enter a message'; end if;
    -- Serialise sends by sender, including retries, to enforce the daily limit.
    perform pg_advisory_xact_lock(hashtextextended(who::text,0));
    select * into previous from roster_private.grit_cards c where c.id=card_id;
    if found then
      if previous.sender<>who or previous.recipient<>target or previous.message<>trim(message) then raise exception 'Card unavailable'; end if;
      return jsonb_build_object('sent',true);
    end if;
    insert into roster_private.grit_cards(id,sender,recipient,message) values(card_id,who,target,trim(message));
    today_start:=(date_trunc('day',now() at time zone 'America/Detroit') at time zone 'America/Detroit');
    select count(*) into earned from roster_private.grit_points p where p.athlete=who and p.card is not null and p.created>=today_start;
    if earned < 3 then
      insert into roster_private.grit_points(id,athlete,card,points,reason) values(gen_random_uuid(),who,card_id,1,'Sent a GRIT card');
    end if;
    return jsonb_build_object('sent',true,'earned',case when earned<3 then 1 else 0 end);
  end if;
  raise exception 'Invalid request';
end $$;
revoke all on function public.grit_cards(text,text,uuid,uuid,text) from public;
grant execute on function public.grit_cards(text,text,uuid,uuid,text) to anon, authenticated;

create function public.grit_adjust(target uuid, entry uuid, event uuid, points integer, reason text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from roster_private.owner o join auth.users u on u.id=o.account
    where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null)
    then raise exception 'Verified coach required'; end if;
  if event is null or points is null or points not between -100 and 100 or points=0
    or length(trim(coalesce(reason,''))) not between 1 and 160
    or not exists(select 1 from roster_private.reflections r where r.id=entry and r.athlete=target)
    then raise exception 'Invalid adjustment'; end if;
  insert into roster_private.grit_points(id,athlete,session,points,reason) values(event,target,entry,points,trim(reason))
    on conflict(id) do nothing;
  if not exists(select 1 from roster_private.grit_points p where p.id=event and p.athlete=target and p.session=entry and p.points=grit_adjust.points and p.reason=trim(grit_adjust.reason))
    then raise exception 'Adjustment unavailable'; end if;
  return true;
end $$;
revoke all on function public.grit_adjust(uuid,uuid,uuid,integer,text) from public, anon;
grant execute on function public.grit_adjust(uuid,uuid,uuid,integer,text) to authenticated;

create function public.grit_card_preview(target uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from roster_private.owner o join auth.users u on u.id=o.account where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null)
   or not exists(select 1 from roster_private.calendar_candidates c where c.id=target) then raise exception 'Verified coach required'; end if;
 return jsonb_build_object('balance',50+coalesce((select sum(p.points) from roster_private.grit_points p where p.athlete=target),0),
 'photos',coalesce((select jsonb_agg(file_id order by position) from roster_private.welcome_photos),'[]'::jsonb));
end $$;
revoke all on function public.grit_card_preview(uuid) from public,anon;
grant execute on function public.grit_card_preview(uuid) to authenticated;
