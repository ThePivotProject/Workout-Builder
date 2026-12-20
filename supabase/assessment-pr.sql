-- Apply after attribute-standards.sql and progress-workouts.sql.
begin;
create or replace function roster_private.grit_test_measure(kind text,row_data jsonb) returns numeric language plpgsql immutable set search_path='' as $$
declare a numeric:=roster_private.grit_number(row_data->'values'->>'0');b numeric:=roster_private.grit_number(row_data->'values'->>'1');c numeric:=roster_private.grit_number(row_data->'values'->>'2');
begin
 if kind='shuttle' then if a>0 and b>0 then return greatest(a,b);end if;
 elsif kind='bound' then if a>0 and b>0 and row_data->'values'->>'2'='true' and row_data->'values'->>'3'='true' then return least(a,b);end if;
 elsif kind='hop' then if a>0 and b>0 then return least(a,b);end if;
 elsif kind='touches' then return a;
 elsif kind='burst' then if a>0 then return a;end if;
 elsif kind='broad' then if a>0 and row_data->'values'->>'1'='true' and row_data->'values'->>'2'='true' then return a;end if;
 elsif kind='hip' then if c>0 then return c;end if;
 elsif kind='ladder' then if a>0 and b>=0 then return a+.25*b;end if;
 elsif kind='diagonal' then if a>0 and b>0 and c>=0 then return greatest(a,b)+.25*c;end if;
 end if;return null;
end $$;
revoke all on function roster_private.grit_test_measure(text,jsonb) from public,anon,authenticated;
create or replace function roster_private.grit_assessment_pr() returns trigger language plpgsql security definer set search_path='' as $$
declare i integer; kind text; attr text; lower_better boolean; val numeric; best numeric;
begin
 for i in 0..jsonb_array_length(new.results)-1 loop
  kind:=null;attr:=null;lower_better:=false;
  if new.protocol='turf' then
   case i when 0 then kind:='shuttle';attr:='Awareness & Reaction';lower_better:=true;
   when 1 then kind:='bound';attr:='Complete Body Control';when 2 then kind:='hop';attr:='Complete Body Control';when 3 then kind:='touches';attr:='Awareness & Reaction';when 4 then kind:='burst';attr:='Speed';lower_better:=true;when 5 then kind:='hip';attr:='Complete Body Control';when 6 then kind:='ladder';attr:='Awareness & Reaction';lower_better:=true;else null;end case;
  elsif new.protocol='complete' then
   case i when 3 then kind:='ladder';attr:='Awareness & Reaction';lower_better:=true;when 4 then kind:='shuttle';attr:='Awareness & Reaction';lower_better:=true;when 5 then kind:='broad';attr:='Explosive Power';when 7 then kind:='touches';attr:='Awareness & Reaction';when 8 then kind:='diagonal';attr:='Awareness & Reaction';lower_better:=true;else null;end case;
  end if;
  if kind is null then continue;end if;
  val:=roster_private.grit_test_measure(kind,new.results->i);if val is null then continue;end if;
  select case when lower_better then min(roster_private.grit_test_measure(kind,r.results->i)) else max(roster_private.grit_test_measure(kind,r.results->i)) end into best from roster_private.grit_assessment_results r where r.athlete_id=new.athlete_id and r.protocol=new.protocol and r.id<>new.id and r.recorded_at<=new.recorded_at and (kind<>'hip' or (r.results->i->'values'->>'0'=new.results->i->'values'->>'0' and r.results->i->'values'->>'1'=new.results->i->'values'->>'1')); 
  if best is not null and (case when lower_better then val<best else val>best end) then insert into roster_private.grit_training_xp_events(athlete_id,kind,source,attribute,points) values(new.athlete_id,'pr','assessment:'||new.id::text||':'||i,attr,100) on conflict do nothing;end if;
 end loop;return new;
end $$;
revoke all on function roster_private.grit_assessment_pr() from public,anon,authenticated;
do $$ begin if not exists(select 1 from pg_trigger where tgrelid='roster_private.grit_assessment_results'::regclass and tgname='grit_assessment_pr' and not tgisinternal) then create trigger grit_assessment_pr after insert on roster_private.grit_assessment_results for each row execute function roster_private.grit_assessment_pr();end if;end $$;
commit;
