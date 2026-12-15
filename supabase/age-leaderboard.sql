-- Apply once after assessment.sql, the existing snapshot migrations, and camera-metrics.sql.
begin;
alter function roster_private.snapshot(uuid) rename to pre_leaderboard_snapshot;
create function roster_private.snapshot(who uuid) returns jsonb language sql stable set search_path='' as $$
 with trials as (
   select athlete,test,value,substring(method from ' · age ([0-9]{1,3})(?: · (?:Beginner|Intermediate|Advanced))?$') as age
   from roster_private.measurements
   where test in ('firstStep','vertical','broad','birdDog','hipVideo')
     and starts_with(method,'Camera v1 · '||test||' · age ')
 ), best as (
   select athlete,test,age,max(value) as value from trials where age is not null group by athlete,test,age
 )
 select roster_private.pre_leaderboard_snapshot(who) || jsonb_build_object('ageBoard',coalesce((
   select jsonb_agg(jsonb_build_object('test',b.test,'age',b.age,'value',b.value,'own',b.athlete=who))
   from best b where who is not null and exists(select from best me where me.athlete=who and me.age=b.age and me.test=b.test)
 ),'[]'::jsonb))
$$;
revoke all on function roster_private.snapshot(uuid) from public,anon,authenticated;
commit;
