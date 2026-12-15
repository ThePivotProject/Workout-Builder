-- Apply after metrics.sql.
begin;
alter table roster_private.measurements drop constraint measurements_test_check;
alter table roster_private.measurements add constraint measurements_test_check
  check (test in ('vertical','broad','dash20','dash40','swing','thrust','firstStep','legDrive','birdDog','hipVideo'));
commit;
