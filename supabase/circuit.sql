-- Apply after camera-metrics.sql.
begin;
alter table roster_private.measurements drop constraint measurements_test_check;
alter table roster_private.measurements add constraint measurements_test_check
  check (test in ('vertical','broad','dash20','dash40','swing','thrust','firstStep','legDrive','birdDog','hipVideo','circuit'));
alter table roster_private.measurements add constraint measurements_circuit_score_check
  check (test <> 'circuit' or (
    method is not null and method ~ '^Circuit v1 · [1-5](/[1-5]){4}$'
    and value = case when method ~ '^Circuit v1 · [1-5](/[1-5]){4}$'
      then split_part(right(method,9),'/',1)::integer + split_part(right(method,9),'/',2)::integer
         + split_part(right(method,9),'/',3)::integer + split_part(right(method,9),'/',4)::integer
         + split_part(right(method,9),'/',5)::integer end
  ));
commit;
