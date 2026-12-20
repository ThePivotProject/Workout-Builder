-- Apply after assessment-hub.sql. Private assessment clips, limited to 10 MiB each.
begin;
create table if not exists roster_private.grit_assessment_videos (
 assessment_id uuid not null references roster_private.grit_assessment_results(id) on delete cascade,
 test_index integer not null check(test_index between 0 and 9),
 mime text not null check(mime in ('video/webm','video/mp4','video/quicktime')),
 body bytea not null check(octet_length(body) between 1 and 10485760),
 created_at timestamptz not null default now(),
 primary key(assessment_id,test_index)
);
alter table roster_private.grit_assessment_videos enable row level security;
revoke all on roster_private.grit_assessment_videos from public,anon,authenticated;
create or replace function public.grit_assessment_video(op text, target uuid default null, credential text default null, assessment uuid default null, test_index integer default null, mime text default null, data text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid; coaching boolean:=roster_private.run_coach(); count_tests integer; clip roster_private.grit_assessment_videos%rowtype;
begin
 if coaching then who:=target; if who is null or not exists(select 1 from roster_private.calendar_candidates where id=who) then raise exception 'Choose an athlete'; end if;
 else who:=roster_private.focus_child(target,credential); end if;
 select jsonb_array_length(r.results) into count_tests from roster_private.grit_assessment_results r where r.id=assessment and r.athlete_id=who;
 if count_tests is null then raise exception 'Assessment unavailable'; end if;
 if op='list' then return coalesce((select jsonb_agg(jsonb_build_object('index',v.test_index,'mime',v.mime,'created',v.created_at) order by v.test_index) from roster_private.grit_assessment_videos v where v.assessment_id=assessment),'[]'::jsonb); end if;
 if test_index is null or test_index<0 or test_index>=count_tests then raise exception 'Invalid test';end if;
 if op='save' then
   if coalesce(mime,'') not in ('video/webm','video/mp4','video/quicktime') or data is null or length(data)>13981016 then raise exception 'Invalid video or file exceeds 10 MiB';end if;
   insert into roster_private.grit_assessment_videos(assessment_id,test_index,mime,body) values(assessment,test_index,mime,decode(data,'base64'))
   on conflict on constraint grit_assessment_videos_pkey do update set mime=excluded.mime,body=excluded.body,created_at=now();
   return 'true'::jsonb;
 elsif op='load' then
   select * into clip from roster_private.grit_assessment_videos v where v.assessment_id=assessment and v.test_index=grit_assessment_video.test_index;
   if not found then raise exception 'Video unavailable';end if;
   return jsonb_build_object('mime',clip.mime,'data',encode(clip.body,'base64'));
 elsif op='delete' then
   delete from roster_private.grit_assessment_videos v where v.assessment_id=assessment and v.test_index=grit_assessment_video.test_index;
   return 'true'::jsonb;
 end if;
 raise exception 'Invalid operation';
end $$;
revoke all on function public.grit_assessment_video(text,uuid,text,uuid,integer,text,text) from public,anon,authenticated;
grant execute on function public.grit_assessment_video(text,uuid,text,uuid,integer,text,text) to anon,authenticated;
commit;
