-- Apply after focus-programs.sql and preview.sql.
begin;
create or replace function public.grit_quick_athlete(name text, age integer, sport text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid; clean_name text:=trim(coalesce(name,'')); clean_sport text:=trim(coalesce(sport,''));
begin
 if not roster_private.run_coach() then raise exception 'Verified coach required'; end if;
 if length(clean_name) not between 1 and 100 or age is null or age not between 5 and 100 or length(clean_sport) not between 1 and 80 then raise exception 'Enter a name, age (5–100), and primary sport'; end if;
 insert into roster_private.calendar_candidates(display_name,review_reason) values(clean_name,'Coach quick add') returning id into who;
 insert into roster_private.profiles(athlete,body) values(who,jsonb_build_object('name',clean_name,'age',age,'sport',clean_sport));
 return jsonb_build_object('id',who,'name',clean_name);
end $$;
revoke all on function public.grit_quick_athlete(text,integer,text) from public,anon,authenticated;
grant execute on function public.grit_quick_athlete(text,integer,text) to authenticated;
commit;
