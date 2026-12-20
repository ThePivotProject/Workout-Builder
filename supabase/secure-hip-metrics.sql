-- Add a restrictive policy to the existing hip-metrics policies without modifying its data or grants.
begin;
do $$ begin
 if not exists(select 1 from pg_policies where schemaname='public' and tablename='grit_hip_thruster_metrics' and policyname='require verified coach for hip metrics') then
   create policy "require verified coach for hip metrics" on public.grit_hip_thruster_metrics as restrictive for all to public using ((select roster_private.grit_metrics_is_coach())) with check ((select roster_private.grit_metrics_is_coach()));
 end if;
end $$;
commit;
