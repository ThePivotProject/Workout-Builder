-- Apply after grit-progress.sql. Record coach-reviewed baseline changes without altering existing ratings.
begin;
create table if not exists roster_private.grit_rating_changes(
 athlete_id uuid not null references roster_private.calendar_candidates(id),
 attribute text not null,
 previous_rating integer not null check(previous_rating between 0 and 99),
 new_rating integer not null check(new_rating between 0 and 99),
 reviewed_at timestamptz not null default now(),
 primary key(athlete_id,attribute)
);
alter table roster_private.grit_rating_changes enable row level security;
revoke all on roster_private.grit_rating_changes from public,anon,authenticated;
create or replace function roster_private.grit_record_rating_change() returns trigger language plpgsql security definer set search_path='' as $$
declare prior integer;
begin
 prior:=least(99,old.rating+greatest(0,roster_private.grit_total_attribute_xp(old.athlete_id,old.attribute)-old.baseline_xp)/300);
 insert into roster_private.grit_rating_changes values(new.athlete_id,new.attribute,prior,new.rating,now()) on conflict(athlete_id,attribute) do update set previous_rating=excluded.previous_rating,new_rating=excluded.new_rating,reviewed_at=excluded.reviewed_at;
 return new;
end $$;
revoke all on function roster_private.grit_record_rating_change() from public,anon,authenticated;
do $$ begin if not exists(select 1 from pg_trigger where tgrelid='roster_private.grit_attribute_baselines'::regclass and tgname='grit_record_rating_change' and not tgisinternal) then create trigger grit_record_rating_change before update on roster_private.grit_attribute_baselines for each row execute function roster_private.grit_record_rating_change();end if;end $$;
create or replace function public.grit_rating_changes(target uuid default null,credential text default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid;
begin
 if roster_private.run_coach() then who:=target;if who is null or not exists(select 1 from roster_private.calendar_candidates where id=who) then raise exception 'Choose an athlete';end if;
 else who:=roster_private.focus_child(target,credential);end if;
 return coalesce((select jsonb_agg(jsonb_build_object('name',attribute,'previous',previous_rating,'current',new_rating,'reviewed',reviewed_at) order by attribute) from roster_private.grit_rating_changes where athlete_id=who),'[]'::jsonb);
end $$;
revoke all on function public.grit_rating_changes(uuid,text) from public,anon,authenticated;
grant execute on function public.grit_rating_changes(uuid,text) to anon,authenticated;
commit;
