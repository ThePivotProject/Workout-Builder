-- Session extra credit is separate from the locked coach and athlete ratings.
create table roster_private.bonus_events(
  id uuid primary key,
  entry uuid not null references roster_private.reflections(id),
  points integer not null check (points between 1 and 100),
  reason text not null check (length(trim(reason)) between 1 and 160),
  created timestamptz not null default now()
);
create index bonus_by_entry on roster_private.bonus_events(entry, created desc, id desc);
alter table roster_private.bonus_events enable row level security;
revoke all on roster_private.bonus_events from public,anon,authenticated;

create function public.grit_bonus(target uuid, entry uuid, event uuid, points integer, reason text, undo boolean default false)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from roster_private.owner o join auth.users u on u.id=o.account
   where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null)
 then raise exception 'Verified coach required'; end if;
 if not exists(select from roster_private.reflections r where r.id=entry and r.athlete=target)
 then raise exception 'Session unavailable'; end if;
 if undo then
   delete from roster_private.bonus_events b where b.id=event and b.entry=grit_bonus.entry
     and b.id=(select last.id from roster_private.bonus_events last where last.entry=grit_bonus.entry order by last.created desc,last.id desc limit 1);
   if not found then raise exception 'Bonus unavailable'; end if;
 else
   if event is null or points not between 1 and 100 or length(trim(coalesce(reason,''))) not between 1 and 160
   then raise exception 'Enter 1–100 bonus points and a reason'; end if;
   insert into roster_private.bonus_events(id,entry,points,reason) values(event,entry,points,trim(reason)) on conflict(id) do nothing;
 end if;
 return true;
end $$;
revoke all on function public.grit_bonus(uuid,uuid,uuid,integer,text,boolean) from public,anon;
grant execute on function public.grit_bonus(uuid,uuid,uuid,integer,text,boolean) to authenticated;

-- Preserve the existing locked-rating rules and include only this athlete's bonus.
create or replace function public.grit_scores(credential text,target uuid,entry uuid,ratings jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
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
 return coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'created',r.created,
 'submitted',case when coaching then r.coach is not null else r.self_score is not null end,
 'coach',case when r.self_score is not null then r.coach end,
 'athlete',case when r.coach is not null then r.self_score end,
 'bonus',coalesce((select sum(b.points) from roster_private.bonus_events b where b.entry=r.id),0),
 'bonusLast',(select jsonb_build_object('id',b.id,'points',b.points,'reason',b.reason) from roster_private.bonus_events b where b.entry=r.id order by b.created desc,b.id desc limit 1)) order by r.created desc)
 from roster_private.reflections r where r.athlete=who),'[]');
end $$;
revoke all on function public.grit_scores(text,uuid,uuid,jsonb) from public;
grant execute on function public.grit_scores(text,uuid,uuid,jsonb) to anon,authenticated;

-- Coach-assisted reflection entered together on one device; never overwrite a locked side.
create function public.grit_joint_scores(target uuid, entry uuid, coach_ratings jsonb, athlete_ratings jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from roster_private.owner o join auth.users u on u.id=o.account
   where o.account=auth.uid() and lower(u.email)=o.address and u.email_confirmed_at is not null)
 then raise exception 'Verified coach required'; end if;
 if jsonb_typeof(coach_ratings) is distinct from 'array' or jsonb_typeof(athlete_ratings) is distinct from 'array'
 then raise exception 'Rate all four pillars'; end if;
 if jsonb_array_length(coach_ratings)<>4 or jsonb_array_length(athlete_ratings)<>4
   or exists(select from jsonb_array_elements(coach_ratings) v where v::text !~ '^[1-5]$')
   or exists(select from jsonb_array_elements(athlete_ratings) v where v::text !~ '^[1-5]$')
 then raise exception 'Rate all four pillars'; end if;
 update roster_private.reflections set coach=coach_ratings,self_score=athlete_ratings
 where id=entry and athlete=target and coach is null and self_score is null;
 if not found then raise exception 'A rating is already saved or the session is unavailable'; end if;
 return true;
end $$;
revoke all on function public.grit_joint_scores(uuid,uuid,jsonb,jsonb) from public,anon;
grant execute on function public.grit_joint_scores(uuid,uuid,jsonb,jsonb) to authenticated;
