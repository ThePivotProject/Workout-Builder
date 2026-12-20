-- Apply after grit-progress.sql and rating-deltas.sql. Coach-provided age-tier benchmarks.
begin;
create or replace function roster_private.grit_number(v text) returns numeric language plpgsql immutable set search_path='' as $$
begin if v is null or length(v)>20 or v !~ '^[0-9]+(\.[0-9]+)?$' then return null;end if;return v::numeric;exception when others then return null;end $$;
create or replace function roster_private.grit_benchmark(metric text, years integer, value numeric) returns numeric language plpgsql immutable set search_path='' as $$
declare anchors numeric[]; tier integer; idx integer; result numeric; ascending boolean;
begin
 if years is null or years<5 or years>18 or value is null or value<0 or (value=0 and metric<>'reactive15') then return null; end if;
 tier:=case when years<=12 then 1 when years<=14 then 2 else 3 end;
 anchors:=case metric
 when 'burst10' then case tier when 1 then array[2.05,1.92,1.80,1.68] when 2 then array[1.95,1.82,1.70,1.58] else array[1.85,1.72,1.60,1.50] end
 when 'dash20' then case tier when 1 then array[3.55,3.30,3.10,2.90] when 2 then array[3.35,3.12,2.92,2.74] else array[3.15,2.94,2.76,2.60] end
 when 'powerWeight' then case tier when 1 then array[32,38,44,50] when 2 then array[38,45,52,58] else array[44,52,60,68] end
 when 'hipVelocity' then array[.55,.70,.85,1.00]
 when 'boundHeight' then case tier when 1 then array[95,110,122,135] when 2 then array[105,120,132,145] else array[115,130,142,155] end
 when 'hopSymmetry' then array[82,88,93,97]
 when 'hopFlow' then array[2.5,3.5,4.2,5.0]
 when 'hipControl' then array[2.5,3.5,4.2,4.8]
 when 'broad' then case tier when 1 then array[62,72,82,92] when 2 then array[72,84,94,104] else array[82,94,105,116] end
 when 'vertical' then case tier when 1 then array[14,17,20,24] when 2 then array[17,21,25,29] else array[20,25,29,34] end
 when 'baseballMph' then case tier when 1 then array[46,53,60,66] when 2 then array[58,66,73,80] else array[70,78,85,91] end
 when 'softballMph' then case tier when 1 then array[40,46,51,56] when 2 then array[48,53,58,63] else array[54,59,64,69] end
 when 'shuttle' then case tier when 1 then array[5.30,5.00,4.75,4.50] when 2 then array[5.05,4.75,4.52,4.30] else array[4.80,4.55,4.32,4.12] end
 when 'reactive15' then array[7,9,11,13]
 when 'ladder' then array[8.5,7.2,6.2,5.3]
 else null end;
 if anchors is null then return null;end if;
 ascending:=anchors[4]>anchors[1];
 idx:=case when (ascending and value>=anchors[3]) or (not ascending and value<=anchors[3]) then 3 when (ascending and value>=anchors[2]) or (not ascending and value<=anchors[2]) then 2 else 1 end;
 result:=65+10*(idx-1)+10*(value-anchors[idx])/(anchors[idx+1]-anchors[idx]);
 return greatest(50,least(99,result));
end $$;
revoke all on function roster_private.grit_number(text),roster_private.grit_benchmark(text,integer,numeric) from public,anon,authenticated;
create or replace function roster_private.grit_set_benchmark_rating(who uuid,attr text,score numeric) returns void language plpgsql security definer set search_path='' as $$
begin
 if who is null or score is null or attr not in ('Speed','Strength Ratio','Complete Body Control','Explosive Power','Sport Velocity','Awareness & Reaction') then return;end if;
 insert into roster_private.grit_attribute_baselines(athlete_id,attribute,rating,baseline_xp) values(who,attr,round(score)::integer,roster_private.grit_total_attribute_xp(who,attr))
 on conflict(athlete_id,attribute) do update set rating=excluded.rating,baseline_xp=excluded.baseline_xp;
end $$;
revoke all on function roster_private.grit_set_benchmark_rating(uuid,text,numeric) from public,anon,authenticated;
create or replace function roster_private.grit_assessment_benchmark() returns trigger language plpgsql security definer set search_path='' as $$
declare years numeric; h numeric; l numeric;r numeric;t numeric;touches numeric;score numeric; rj jsonb:=new.results;
begin
 years:=roster_private.grit_number(rj->0->'context'->>'age');h:=roster_private.grit_number(rj->0->'context'->>'height');
 if years is null or years<>trunc(years) or years<5 or years>18 then return new;end if;
 if new.protocol='turf' then
  perform roster_private.grit_set_benchmark_rating(new.athlete_id,'Speed',roster_private.grit_benchmark('burst10',years::integer,roster_private.grit_number(rj->4->'values'->>'0')));
  l:=roster_private.grit_number(rj->2->'values'->>'0');r:=roster_private.grit_number(rj->2->'values'->>'1');
  select avg(v) into score from (values
   (case when l>0 and r>0 then roster_private.grit_benchmark('hopSymmetry',years::integer,100*least(l,r)/greatest(l,r)) end),
   (roster_private.grit_benchmark('hopFlow',years::integer,roster_private.grit_number(rj->2->'values'->>'2'))),
   (roster_private.grit_benchmark('hipControl',years::integer,roster_private.grit_number(rj->5->'values'->>'2'))),
   (case when h between 30 and 96 and rj->1->'values'->>'2'='true' and rj->1->'values'->>'3'='true' and roster_private.grit_number(rj->1->'values'->>'0')>0 and roster_private.grit_number(rj->1->'values'->>'1')>0 then roster_private.grit_benchmark('boundHeight',years::integer,100*least(roster_private.grit_number(rj->1->'values'->>'0'),roster_private.grit_number(rj->1->'values'->>'1'))/h) end)
  ) components(v);
  perform roster_private.grit_set_benchmark_rating(new.athlete_id,'Complete Body Control',score);
  l:=roster_private.grit_number(rj->0->'values'->>'0');r:=roster_private.grit_number(rj->0->'values'->>'1');t:=roster_private.grit_number(rj->6->'values'->>'0');touches:=roster_private.grit_number(rj->6->'values'->>'1');
  select avg(v) into score from (values (case when l>0 and r>0 then roster_private.grit_benchmark('shuttle',years::integer,greatest(l,r)) end),(case when t>0 and touches is not null then roster_private.grit_benchmark('ladder',years::integer,t+.25*touches) end)) components(v);
  perform roster_private.grit_set_benchmark_rating(new.athlete_id,'Awareness & Reaction',score);
 elsif new.protocol='complete' then
  if rj->5->'values'->>'1'='true' and rj->5->'values'->>'2'='true' then perform roster_private.grit_set_benchmark_rating(new.athlete_id,'Explosive Power',roster_private.grit_benchmark('broad',years::integer,roster_private.grit_number(rj->5->'values'->>'0')));end if;
  t:=roster_private.grit_number(rj->3->'values'->>'0');touches:=roster_private.grit_number(rj->3->'values'->>'1');
  select avg(v) into score from (values (roster_private.grit_benchmark('reactive15',years::integer,roster_private.grit_number(rj->7->'values'->>'0'))),(case when t>0 and touches is not null then roster_private.grit_benchmark('ladder',years::integer,t+.25*touches) end)) components(v);
  perform roster_private.grit_set_benchmark_rating(new.athlete_id,'Awareness & Reaction',score);
 end if;
 return new;
end $$;
revoke all on function roster_private.grit_assessment_benchmark() from public,anon,authenticated;
do $$ begin if not exists(select 1 from pg_trigger where tgrelid='roster_private.grit_assessment_results'::regclass and tgname='grit_assessment_benchmark' and not tgisinternal) then create trigger grit_assessment_benchmark after insert on roster_private.grit_assessment_results for each row execute function roster_private.grit_assessment_benchmark();end if;end $$;

create table if not exists roster_private.grit_benchmark_entries(
 id uuid primary key, athlete_id uuid not null references roster_private.calendar_candidates(id), metric text not null,
 years integer not null check(years between 5 and 18), value numeric not null, efficiency numeric,
 rating integer not null check(rating between 50 and 99), created_at timestamptz not null default now()
);
alter table roster_private.grit_benchmark_entries enable row level security;
revoke all on roster_private.grit_benchmark_entries from public,anon,authenticated;
create or replace function public.grit_record_benchmark(target uuid, entry uuid, metric text, years integer, value numeric, efficiency numeric default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare score numeric; attr text; old_best numeric; lower_better boolean;
begin
 if not roster_private.run_coach() then raise exception 'Verified coach required';end if;
 if target is null or not exists(select 1 from roster_private.calendar_candidates where id=target) or entry is null then raise exception 'Choose an athlete';end if;
 score:=roster_private.grit_benchmark(metric,years,value);
 attr:=case when metric in ('burst10','dash20') then 'Speed' when metric in ('powerWeight','hipVelocity') then 'Strength Ratio' when metric in ('boundHeight','hopSymmetry','hopFlow','hipControl') then 'Complete Body Control' when metric in ('broad','vertical') then 'Explosive Power' when metric in ('baseballMph','softballMph') then 'Sport Velocity' when metric in ('shuttle','reactive15','ladder') then 'Awareness & Reaction' end;
 if score is null or value>10000 or attr is null or (metric in ('hopFlow','hipControl') and value not between 1 and 5) or (metric='hopSymmetry' and value>100) then raise exception 'Enter a valid measurement and age';end if;
 if metric in ('baseballMph','softballMph') then if efficiency is null or efficiency<0 or efficiency>100 then raise exception 'Enter kinetic efficiency from 0 to 100';end if;score:=greatest(50,least(99,.8*score+.2*efficiency));end if;
 if exists(select 1 from roster_private.grit_benchmark_entries e where e.id=entry) then raise exception 'Measurement already saved';end if;
 lower_better:=metric in ('burst10','dash20','shuttle','ladder');
 select case when lower_better then min(e.value) else max(e.value) end into old_best from roster_private.grit_benchmark_entries e where e.athlete_id=target and e.metric=grit_record_benchmark.metric;
 insert into roster_private.grit_benchmark_entries(id,athlete_id,metric,years,value,efficiency,rating) values(entry,target,metric,years,value,efficiency,round(score)::integer);
 perform roster_private.grit_set_benchmark_rating(target,attr,score);
 if old_best is not null and (case when lower_better then value<old_best else value>old_best end) then
   insert into roster_private.grit_training_xp_events(athlete_id,kind,source,attribute,points) values(target,'pr','benchmark:'||entry::text,attr,100) on conflict do nothing;
 end if;
 return jsonb_build_object('attribute',attr,'rating',round(score),'pr',old_best is not null and (case when lower_better then value<old_best else value>old_best end));
end $$;
revoke all on function public.grit_record_benchmark(uuid,uuid,text,integer,numeric,numeric) from public,anon,authenticated;
grant execute on function public.grit_record_benchmark(uuid,uuid,text,integer,numeric,numeric) to authenticated;

create or replace function roster_private.grit_measurement_benchmark() returns trigger language plpgsql security definer set search_path='' as $$
declare years integer; attr text; score numeric;
begin
 if new.test not in ('dash20','broad','vertical') then return new;end if;
 select roster_private.grit_number(r.results->0->'context'->>'age')::integer into years from roster_private.grit_assessment_results r where r.athlete_id=new.athlete and r.recorded_at::date between new.measured-365 and new.measured and roster_private.grit_number(r.results->0->'context'->>'age') between 5 and 18 order by r.recorded_at desc limit 1;
 if years is null then return new;end if;
 score:=roster_private.grit_benchmark(new.test,years,new.value);
 attr:=case when new.test='dash20' then 'Speed' else 'Explosive Power' end;
 perform roster_private.grit_set_benchmark_rating(new.athlete,attr,score);
 return new;
end $$;
revoke all on function roster_private.grit_measurement_benchmark() from public,anon,authenticated;
do $$ begin if not exists(select 1 from pg_trigger where tgrelid='roster_private.measurements'::regclass and tgname='grit_00_measurement_benchmark' and not tgisinternal) then create trigger grit_00_measurement_benchmark after insert on roster_private.measurements for each row execute function roster_private.grit_measurement_benchmark();end if;end $$;

-- Pitching Lab rows are accepted only for an exact roster UUID, with both MPH and efficiency.
create or replace function roster_private.grit_pitching_benchmark() returns trigger language plpgsql security definer set search_path='' as $$
declare years integer; mph numeric; score numeric; prior numeric; radar boolean; metric_key text;
begin
 if tg_op='UPDATE' and (new.athlete_id,new.sport,new.age_division,new.estimated_mph,new.radar_verified_mph,new.efficiency_score) is not distinct from (old.athlete_id,old.sport,old.age_division,old.estimated_mph,old.radar_verified_mph,old.efficiency_score) then return new;end if;
 if new.athlete_id is null or not exists(select 1 from roster_private.calendar_candidates where id=new.athlete_id) then return new;end if;
 metric_key:=case lower(trim(coalesce(new.sport,''))) when 'baseball' then 'baseballMph' when 'softball' then 'softballMph' else null end;if metric_key is null then return new;end if;
 mph:=coalesce(new.radar_verified_mph,new.estimated_mph);radar:=new.radar_verified_mph is not null;
 if mph is null or mph<=0 or mph>200 or new.efficiency_score is null or new.efficiency_score not between 0 and 100 then return new;end if;
 years:=case lower(trim(coalesce(new.age_division,''))) when '12u' then 12 when '14u' then 14 when '16u' then 16 when '18u' then 18 when '16u/18u' then 16 else null end;
 if years is null then select roster_private.grit_number(r.results->0->'context'->>'age')::integer into years from roster_private.grit_assessment_results r where r.athlete_id=new.athlete_id and r.recorded_at between new.created_at-interval '365 days' and new.created_at and roster_private.grit_number(r.results->0->'context'->>'age') between 5 and 18 order by r.recorded_at desc limit 1;end if;
 score:=roster_private.grit_benchmark(metric_key,years,mph);if score is null then return new;end if;
 perform roster_private.grit_set_benchmark_rating(new.athlete_id,'Sport Velocity',greatest(50,least(99,.8*score+.2*new.efficiency_score)));
 select max(case when radar then p.radar_verified_mph else p.estimated_mph end) into prior from public.grit_pitching_metrics p where p.athlete_id=new.athlete_id and p.id<>new.id and p.created_at<=new.created_at and lower(p.sport)=lower(new.sport) and (p.radar_verified_mph is not null)=radar;
 if prior is not null and mph>prior then insert into roster_private.grit_training_xp_events(athlete_id,kind,source,attribute,points) values(new.athlete_id,'pr','pitch:'||new.id::text,'Sport Velocity',100) on conflict do nothing;end if;
 return new;
end $$;
revoke all on function roster_private.grit_pitching_benchmark() from public,anon,authenticated;
do $$ begin if not exists(select 1 from pg_trigger where tgrelid='public.grit_pitching_metrics'::regclass and tgname='grit_pitching_benchmark' and not tgisinternal) then create trigger grit_pitching_benchmark after insert or update of athlete_id,sport,age_division,estimated_mph,radar_verified_mph,efficiency_score on public.grit_pitching_metrics for each row execute function roster_private.grit_pitching_benchmark();end if;end $$;
commit;
