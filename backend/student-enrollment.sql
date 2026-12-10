-- Self-enrollment is invoked only by the authenticated Edge API using service_role.
-- No changes to legacy students, assessments, instruments or clinical records.
alter table public.gerontik_practice_profiles
 add column if not exists program text,
 add column if not exists supervisor_email text,
 add column if not exists activated_at timestamptz;

create or replace function public.gerontik_enroll_student(
 p_actor uuid,p_email text,p_period text,p_name text,p_nim text,
 p_supervisor text,p_group integer,p_program text,p_expected bigint
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor public.gerontik_learning_profiles%rowtype;
 roster public.gerontik_learning_roster%rowtype;
 saved public.gerontik_practice_profiles%rowtype;
 canonical_group text;
begin
 select * into actor from public.gerontik_learning_profiles where auth_user_id=p_actor;
 if not found or actor.email is distinct from p_email or actor.roles && array['lecturer','super_admin']::text[] then
  return jsonb_build_object('status','forbidden');
 end if;
 p_name=btrim(p_name);p_nim=upper(btrim(p_nim));
 if p_period is distinct from 'uji-v7' or p_name is null or length(p_name) not between 1 and 120
  or p_name ~ '[[:cntrl:]]' or p_name ~ '^[=+@-]' or p_nim is null or p_nim !~ '^[A-Z0-9][A-Z0-9._/-]{0,39}$'
  or p_supervisor is null or p_supervisor not in ('andazmortin@gmail.com','indahkeperawatan89@gmail.com')
  or p_group is null or p_group not between 1 and 10
  or p_program is null or p_program not in ('D3','Ners Reguler','Ners RPL') or p_expected is null or p_expected<0 then
  return jsonb_build_object('status','invalid');
 end if;
 canonical_group='Kelompok '||p_group;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('enroll:'||p_period||':'||p_actor,0));
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('enroll-nim:'||p_period||':'||p_nim,0));
 select * into roster from public.gerontik_learning_roster where period=p_period and auth_user_id=p_actor for update;
 if roster.id is not null and not roster.active then return jsonb_build_object('status','forbidden');end if;
 -- Knowing another student's NIM never grants ownership, including imported unlinked rows.
 if exists(select 1 from public.gerontik_learning_roster r where r.period=p_period
  and upper(btrim(r.nim))=p_nim and r.id is distinct from roster.id) then
  return jsonb_build_object('status','nim_taken');
 end if;
 select * into saved from public.gerontik_practice_profiles where roster_id=roster.id for update;
 if saved.activated_at is not null and saved.submitted_name=p_name and saved.submitted_nim=p_nim
  and saved.requested_group=canonical_group and saved.program=p_program and saved.supervisor_email=p_supervisor then
  return jsonb_build_object('status','success','rosterId',roster.id,'revision',saved.revision);
 end if;
 if coalesce(saved.revision,0)<>p_expected then return jsonb_build_object('status','conflict');end if;
 if roster.id is null then
  insert into public.gerontik_learning_roster(period,name,nim,email,program,group_name,auth_user_id,active)
   values(p_period,p_name,p_nim,p_email,p_program,canonical_group,p_actor,true) returning * into roster;
 else
  update public.gerontik_learning_roster set name=p_name,nim=p_nim,email=p_email,program=p_program,group_name=canonical_group
   where id=roster.id;
 end if;
 delete from public.gerontik_learning_assignments where roster_id=roster.id;
 insert into public.gerontik_learning_assignments(roster_id,lecturer_email,assigned_by)
  values(roster.id,p_supervisor,p_actor);
 insert into public.gerontik_practice_profiles(roster_id,submitted_name,submitted_nim,requested_group,status,revision,program,supervisor_email,activated_at,updated_at)
  values(roster.id,p_name,p_nim,canonical_group,'approved',1,p_program,p_supervisor,now(),now())
  on conflict(roster_id) do update set submitted_name=excluded.submitted_name,submitted_nim=excluded.submitted_nim,
   requested_group=excluded.requested_group,status='approved',revision=public.gerontik_practice_profiles.revision+1,
   program=excluded.program,supervisor_email=excluded.supervisor_email,activated_at=coalesce(public.gerontik_practice_profiles.activated_at,now()),
   reviewed_by=null,review_note=null,updated_at=now() returning * into saved;
 update public.gerontik_learning_profiles set name=p_name,roles=array['student']::text[],updated_at=now() where auth_user_id=p_actor;
 return jsonb_build_object('status','success','rosterId',roster.id,'revision',saved.revision);
exception when unique_violation then
 return jsonb_build_object('status','conflict');
end;
$$;
revoke all on function public.gerontik_enroll_student(uuid,text,text,text,text,text,integer,text,bigint) from public,anon,authenticated;
grant execute on function public.gerontik_enroll_student(uuid,text,text,text,text,text,integer,text,bigint) to service_role;
-- Retire the former browser RPC that required manual approval and roster-derived groups.
revoke execute on function public.gerontik_practice_profile(text,text,uuid,text,text,text,bigint,text) from authenticated;
