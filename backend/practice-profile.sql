create table public.gerontik_practice_profiles (
  roster_id uuid primary key references public.gerontik_learning_roster(id) on delete cascade,
  submitted_name text not null,
  submitted_nim text not null,
  requested_group text not null,
  status text not null default 'pending' check (status in ('pending','approved','revision_requested')),
  revision bigint not null default 1,
  reviewed_by uuid,
  review_note text,
  updated_at timestamptz not null default now()
);
alter table public.gerontik_practice_profiles enable row level security;
revoke all on public.gerontik_practice_profiles from public, anon, authenticated;

create function public.gerontik_practice_profile(
  p_action text, p_period text, p_roster_id uuid default null, p_name text default null,
  p_nim text default null, p_group text default null, p_revision bigint default null,
  p_note text default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  actor public.gerontik_learning_profiles%rowtype;
  roster public.gerontik_learning_roster%rowtype;
  request public.gerontik_practice_profiles%rowtype;
  result jsonb;
  staff boolean;
  admin boolean;
begin
  select * into actor from public.gerontik_learning_profiles where auth_user_id = auth.uid();
  if not found then raise exception 'Masuk kembali untuk memuat profil.'; end if;
  admin := 'super_admin' = any(actor.roles);
  staff := admin or 'lecturer' = any(actor.roles);

  if p_action = 'list' and staff then
    select coalesce(jsonb_agg(jsonb_build_object(
      'roster_id', r.id, 'submitted_name', f.submitted_name, 'submitted_nim', f.submitted_nim,
      'official_name', r.name, 'official_nim', r.nim, 'official_group', r.group_name,
      'requested_group', f.requested_group, 'status', f.status, 'revision', f.revision,
      'review_note', f.review_note
    ) order by (f.status = 'pending') desc, f.updated_at desc), '[]'::jsonb)
    into result
    from public.gerontik_practice_profiles f
    join public.gerontik_learning_roster r on r.id = f.roster_id
    where r.active and r.period = p_period and
      (admin or exists (select 1 from public.gerontik_learning_assignments a
        where a.roster_id = r.id and a.lecturer_email = actor.email));
    return result;
  end if;

  select r.* into roster
  from public.gerontik_learning_roster r
  where r.id = p_roster_id and r.active and r.period = p_period and (
    (not staff and 'student' = any(actor.roles) and r.auth_user_id = actor.auth_user_id)
    or (staff and (admin or exists (select 1 from public.gerontik_learning_assignments a
      where a.roster_id = r.id and a.lecturer_email = actor.email)))
  ) for update;
  if not found then raise exception 'Peserta tidak tersedia untuk akun ini.'; end if;

  select * into request from public.gerontik_practice_profiles where roster_id = roster.id;
  if not staff and p_action = 'get' then
    return jsonb_build_object('request', case when request.roster_id is not null then to_jsonb(request) - 'reviewed_by' end,
      'groups', (select coalesce(jsonb_agg(g order by g), '[]'::jsonb) from (
        select distinct group_name as g from public.gerontik_learning_roster
        where active and period = p_period and btrim(group_name) <> ''
      ) allowed));
  end if;

  if not staff and p_action = 'save' then
    if p_revision is distinct from coalesce(request.revision, 0) then
      raise exception 'Profil telah berubah. Muat ulang halaman sebelum menyimpan.';
    end if;
    if coalesce(char_length(btrim(p_name)), 0) not between 1 and 120
      or coalesce(char_length(btrim(p_nim)), 0) not between 1 and 40 then
      raise exception 'Isi nama lengkap dan NIM yang valid.';
    end if;
    if not exists (select 1 from public.gerontik_learning_roster where active and period = p_period
        and group_name = p_group and btrim(group_name) <> '') then
      raise exception 'Pilih kelompok praktik yang tersedia.';
    end if;
    insert into public.gerontik_practice_profiles(roster_id, submitted_name, submitted_nim, requested_group)
      values (roster.id, btrim(p_name), btrim(p_nim), p_group)
    on conflict (roster_id) do update set
      submitted_name = excluded.submitted_name, submitted_nim = excluded.submitted_nim,
      requested_group = excluded.requested_group, status = 'pending',
      revision = gerontik_practice_profiles.revision + 1,
      reviewed_by = null, review_note = null, updated_at = now()
    returning * into request;
    return to_jsonb(request) - 'reviewed_by';
  end if;

  if staff and p_action in ('approve','return') then
    if request.status is distinct from 'pending' or request.revision is distinct from p_revision then
      raise exception 'Pengajuan telah berubah. Muat ulang daftar verifikasi.';
    end if;
    if p_action = 'return' and coalesce(char_length(btrim(p_note)), 0) not between 1 and 500 then
      raise exception 'Isi catatan perbaikan (maksimal 500 karakter).';
    end if;
    if p_action = 'approve' then
      update public.gerontik_learning_roster set group_name = request.requested_group where id = roster.id;
    end if;
    update public.gerontik_practice_profiles set
      status = case p_action when 'approve' then 'approved' else 'revision_requested' end,
      reviewed_by = actor.auth_user_id, review_note = case when p_action = 'return' then btrim(p_note) end,
      revision = revision + 1, updated_at = now()
    where roster_id = roster.id;
    return jsonb_build_object('success', true);
  end if;
  raise exception 'Tindakan ini tidak tersedia untuk akun Anda.';
end;
$$;
revoke all on function public.gerontik_practice_profile(text,text,uuid,text,text,text,bigint,text) from public, anon;
grant execute on function public.gerontik_practice_profile(text,text,uuid,text,text,text,bigint,text) to authenticated;
