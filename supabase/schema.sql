-- =====================================================================
-- Simulator Baterai Energi 24 Jam — skema Supabase (PRD v2.1 bagian 10)
-- Jalankan sekali di Supabase SQL Editor pada proyek baru.
-- Isi: 9 tabel, trigger updated_at, trigger profil & penjaga kolom role,
--      RLS, index, fungsi RPC agregat admin, dan seed CMS.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Fungsi bantu
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 1. profiles
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  email                text,
  full_name            text,
  role                 text not null default 'user'
                       check (role in ('user', 'demo_admin', 'admin')),
  chronotype           text not null default 'normal'
                       check (chronotype in ('morning', 'normal', 'night')),
  caffeine_sensitivity text not null default 'normal'
                       check (caffeine_sensitivity in ('rendah', 'normal', 'tinggi')),
  target_sleep_hours   numeric(3,1) not null default 8 check (target_sleep_hours between 5 and 10),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- Peran pengguna yang sedang login. SECURITY DEFINER agar kebijakan pada
-- tabel profiles tidak membaca dirinya sendiri secara berulang (infinite recursion).
create or replace function public.app_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.app_role() = 'admin', false)
$$;

create or replace function public.is_admin_viewer() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.app_role() in ('admin', 'demo_admin'), false)
$$;

-- RLS bekerja per baris, jadi kolom role dijaga dengan trigger.
-- Diizinkan: admin, service role (server), dan SQL Editor (postgres).
create or replace function public.guard_role() returns trigger
language plpgsql as $$
begin
  if new.role is distinct from old.role
     and current_user not in ('postgres', 'service_role', 'supabase_admin')
     and coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and not public.is_admin() then
    raise exception 'Kolom role hanya dapat diubah admin' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists trg_guard_role on public.profiles;
create trigger trg_guard_role before update on public.profiles
  for each row execute function public.guard_role();

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- Profil dibuat otomatis saat akun auth dibuat, dengan peran 'user'.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 2. daily_logs
-- ---------------------------------------------------------------------
create table if not exists public.daily_logs (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users (id) on delete cascade,
  log_date          date not null,
  wake_hour         numeric(4,2) not null check (wake_hour >= 0 and wake_hour < 24),
  sleep_hours       numeric(3,1) not null check (sleep_hours between 3 and 10),
  screen_hours      numeric(4,2) not null default 0 check (screen_hours between 0 and 24),
  screen_intensity  text not null default 'sedang' check (screen_intensity in ('rendah', 'sedang', 'tinggi')),
  target_bedtime    numeric(4,2) not null check (target_bedtime >= 0 and target_bedtime < 24),
  screen_off_time   numeric(4,2) not null check (screen_off_time >= 0 and screen_off_time < 24),
  mental_state      text not null default 'biasa' check (mental_state in ('baik', 'biasa', 'tertekan')),
  caffeine_entries  jsonb not null default '[]'::jsonb check (jsonb_typeof(caffeine_entries) = 'array'),
  recovery_entries  jsonb not null default '[]'::jsonb check (jsonb_typeof(recovery_entries) = 'array'),
  fatigue_score     int check (fatigue_score between 0 and 100),
  fatigue_time      numeric(4,2),
  noise_category    text check (noise_category in ('Tenang', 'Sedang', 'Bising')),
  noise_time        numeric(4,2),
  recovery_count    int not null default 0,
  avg_energy        int check (avg_energy between 0 and 100),
  sleep_readiness   int check (sleep_readiness between 0 and 100),
  journal_text      text check (char_length(journal_text) <= 280),
  ai_insight        jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (user_id, log_date)
);
create index if not exists idx_daily_logs_user_date on public.daily_logs (user_id, log_date desc);
drop trigger if exists trg_daily_logs_updated on public.daily_logs;
create trigger trg_daily_logs_updated before update on public.daily_logs
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 3. tasks (updated_at dipakai untuk resolusi konflik sinkronisasi)
-- ---------------------------------------------------------------------
create table if not exists public.tasks (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  log_date       date not null,
  title          text not null check (char_length(title) between 1 and 120),
  mental_load    text not null check (mental_load in ('light', 'medium', 'heavy')),
  scheduled_hour int check (scheduled_hour between 0 and 23),
  is_completed   boolean not null default false,
  is_deferred    boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists idx_tasks_user_date on public.tasks (user_id, log_date);
drop trigger if exists trg_tasks_updated on public.tasks;
create trigger trg_tasks_updated before update on public.tasks
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 4. Tabel CMS
-- ---------------------------------------------------------------------
create table if not exists public.cms_recovery_protocols (
  id           uuid primary key default gen_random_uuid(),
  title        text unique not null,
  category     text not null check (category in ('neck', 'eye', 'breathing')),
  sensor_type  text not null check (sensor_type in ('camera', 'camera_pose', 'mic', 'timer')),
  duration_sec int not null default 30 check (duration_sec between 10 and 300),
  energy_boost int not null check (energy_boost between 0 and 15),
  steps        jsonb not null default '[]'::jsonb check (jsonb_typeof(steps) = 'array'),
  is_active    boolean not null default true,
  sort_order   int not null default 0,
  updated_at   timestamptz not null default now()
);

create table if not exists public.cms_caffeine_presets (
  id          uuid primary key default gen_random_uuid(),
  name        text unique not null,
  caffeine_mg int not null check (caffeine_mg between 0 and 500),
  icon_name   text not null default 'coffee',
  is_active   boolean not null default true,
  sort_order  int not null default 0,
  updated_at  timestamptz not null default now()
);

create table if not exists public.cms_scenarios (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  name        text not null,
  description text,
  payload     jsonb not null,
  is_active   boolean not null default true,
  sort_order  int not null default 0,
  updated_at  timestamptz not null default now()
);

create table if not exists public.cms_energy_tips (
  id         uuid primary key default gen_random_uuid(),
  zone       text not null check (zone in ('Puncak', 'Stabil', 'Rendah', 'Kritis', 'Semua')),
  factor     text not null check (factor in ('kurang_tidur', 'layar', 'tugas', 'kafein', 'bising', 'lelah', 'umum')),
  template   text not null check (char_length(template) <= 240),
  action     text check (action in ('recovery', 'caffeine_cutoff', 'screen_off', 'reschedule', 'nap')),
  is_active  boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (zone, factor)
);

do $$
declare t text;
begin
  foreach t in array array['cms_recovery_protocols', 'cms_caffeine_presets', 'cms_scenarios', 'cms_energy_tips'] loop
    execute format('drop trigger if exists trg_%1$s_updated on public.%1$s', t);
    execute format('create trigger trg_%1$s_updated before update on public.%1$s
                    for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 5. app_config
-- ---------------------------------------------------------------------
create table if not exists public.app_config (
  key         text primary key,
  value       jsonb not null,
  description text,
  updated_by  uuid references auth.users (id) on delete set null,
  updated_at  timestamptz not null default now()
);
drop trigger if exists trg_app_config_updated on public.app_config;
create trigger trg_app_config_updated before update on public.app_config
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 6. system_logs (tanpa teks bebas di metadata)
-- ---------------------------------------------------------------------
create table if not exists public.system_logs (
  id         uuid primary key default gen_random_uuid(),
  category   text not null check (category in ('ai', 'audit', 'error')),
  level      text not null default 'INFO' check (level in ('INFO', 'WARN', 'ERROR')),
  action     text not null,
  actor_id   uuid references auth.users (id) on delete set null,
  ip_hash    text,
  latency_ms int,
  status     text,
  metadata   jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
-- Kueri rate limit: count(*) where category='ai' and ip_hash=$1 and created_at > now() - interval '1 minute'
create index if not exists idx_logs_ratelimit on public.system_logs (category, ip_hash, created_at desc);
-- Batas harian global dan tampilan panel admin
create index if not exists idx_logs_category_time on public.system_logs (category, created_at desc);
create index if not exists idx_logs_status on public.system_logs (status, created_at desc);

-- ---------------------------------------------------------------------
-- 7. Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles               enable row level security;
alter table public.daily_logs             enable row level security;
alter table public.tasks                  enable row level security;
alter table public.cms_recovery_protocols enable row level security;
alter table public.cms_caffeine_presets   enable row level security;
alter table public.cms_scenarios          enable row level security;
alter table public.cms_energy_tips        enable row level security;
alter table public.app_config             enable row level security;
alter table public.system_logs            enable row level security;

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin_viewer());
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- daily_logs & tasks: hanya pemilik
drop policy if exists daily_logs_owner on public.daily_logs;
create policy daily_logs_owner on public.daily_logs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists tasks_owner on public.tasks;
create policy tasks_owner on public.tasks for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- CMS: publik membaca baris aktif; admin & demo_admin membaca semua; hanya admin menulis
do $$
declare t text;
begin
  foreach t in array array['cms_recovery_protocols', 'cms_caffeine_presets', 'cms_scenarios', 'cms_energy_tips'] loop
    execute format('drop policy if exists %1$s_public_read on public.%1$s', t);
    execute format('create policy %1$s_public_read on public.%1$s for select to anon, authenticated
                    using (is_active or public.is_admin_viewer())', t);
    execute format('drop policy if exists %1$s_admin_write on public.%1$s', t);
    execute format('create policy %1$s_admin_write on public.%1$s for all to authenticated
                    using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- app_config
drop policy if exists app_config_read on public.app_config;
create policy app_config_read on public.app_config for select to anon, authenticated using (true);
drop policy if exists app_config_admin_insert on public.app_config;
create policy app_config_admin_insert on public.app_config for insert to authenticated
  with check (public.is_admin());
drop policy if exists app_config_admin_update on public.app_config;
create policy app_config_admin_update on public.app_config for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- system_logs: INSERT hanya dari server (service role melewati RLS), SELECT untuk admin & demo_admin
drop policy if exists system_logs_read on public.system_logs;
create policy system_logs_read on public.system_logs for select to authenticated
  using (public.is_admin_viewer());

-- ---------------------------------------------------------------------
-- 8. RPC agregat anonim untuk panel admin (tanpa data per pengguna)
-- ---------------------------------------------------------------------
create or replace function public.admin_daily_stats(days int default 7)
returns table (log_date date, users int, avg_energy numeric, avg_sleep numeric,
               avg_screen numeric, avg_sleep_readiness numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin_viewer() then
    raise exception 'Hanya admin' using errcode = '42501';
  end if;
  return query
    select d.log_date, count(distinct d.user_id)::int,
           round(avg(d.avg_energy), 1), round(avg(d.sleep_hours), 1),
           round(avg(d.screen_hours), 1), round(avg(d.sleep_readiness), 1)
    from public.daily_logs d
    where d.log_date >= current_date - (days - 1)
    group by d.log_date
    order by d.log_date;
end $$;
revoke all on function public.admin_daily_stats(int) from public, anon;
grant execute on function public.admin_daily_stats(int) to authenticated;

-- =====================================================================
-- 9. SEED CMS
-- =====================================================================
insert into public.cms_caffeine_presets (name, caffeine_mg, icon_name, sort_order) values
  ('Kopi hitam (1 cangkir)',        95, 'coffee',   1),
  ('Espresso (1 shot)',             63, 'coffee',   2),
  ('Es kopi susu (gelas sedang)',  150, 'cup-soda', 3),
  ('Teh hitam (1 cangkir)',         47, 'leaf',     4),
  ('Teh hijau (1 cangkir)',         28, 'leaf',     5),
  ('Minuman energi (250 ml)',       80, 'zap',      6)
on conflict do nothing;

insert into public.cms_recovery_protocols (title, category, sensor_type, duration_sec, energy_boost, sort_order, steps) values
  ('Peregangan leher', 'neck', 'camera', 30, 2, 1, '[
     {"text": "Tengokkan kepala perlahan ke kanan", "check": {"type": "yaw", "min_deg": 20}, "hold_sec": 3},
     {"text": "Tengokkan kepala perlahan ke kiri",  "check": {"type": "yaw", "max_deg": -20}, "hold_sec": 3},
     {"text": "Tundukkan kepala, dagu ke dada",      "check": {"type": "pitch", "min_deg": 20}, "hold_sec": 3},
     {"text": "Kembali tegak dan tarik napas",       "check": {"type": "timer"}, "hold_sec": 5}
   ]'::jsonb),
  ('Senam mata 20-20-20', 'eye', 'camera', 30, 2, 2, '[
     {"text": "Lirik ke kiri tanpa menggerakkan kepala",  "check": {"type": "blendshape", "name": "eyeLookOut", "min": 0.38}, "hold_sec": 2},
     {"text": "Lirik ke kanan tanpa menggerakkan kepala", "check": {"type": "blendshape", "name": "eyeLookIn",  "min": 0.38}, "hold_sec": 2},
     {"text": "Lirik ke atas",                            "check": {"type": "blendshape", "name": "eyeLookUp",  "min": 0.22}, "hold_sec": 2},
     {"text": "Pejamkan mata dengan rileks",              "check": {"type": "blendshape", "name": "eyeBlink",   "min": 0.55}, "hold_sec": 5},
     {"text": "Pandang benda sejauh 6 meter",             "check": {"type": "timer"}, "hold_sec": 10}
   ]'::jsonb),
  ('Napas kotak 4-4-4-4', 'breathing', 'mic', 32, 3, 3, '[
     {"text": "Tarik napas lewat hidung", "check": {"type": "timer"}, "hold_sec": 4},
     {"text": "Tahan",                    "check": {"type": "timer"}, "hold_sec": 4},
     {"text": "Hembuskan ke arah mikrofon", "check": {"type": "mic_exhale", "min_db_above_baseline": 10}, "hold_sec": 4},
     {"text": "Tahan",                    "check": {"type": "timer"}, "hold_sec": 4}
   ]'::jsonb),
  ('Regangkan badan', 'neck', 'camera_pose', 30, 3, 4, '[
     {"text": "Rentangkan kedua tangan ke atas",   "check": {"type": "arms_up"}, "hold_sec": 5},
     {"text": "Condongkan badan ke kanan",         "check": {"type": "side_bend", "dir": "right", "min_deg": 15}, "hold_sec": 3},
     {"text": "Condongkan badan ke kiri",          "check": {"type": "side_bend", "dir": "left",  "min_deg": 15}, "hold_sec": 3},
     {"text": "Angkat bahu ke telinga, 5 kali",    "check": {"type": "shoulder_shrug_reps", "count": 5}, "hold_sec": 14},
     {"text": "Tarik napas dalam, turunkan tangan","check": {"type": "timer"}, "hold_sec": 5}
   ]'::jsonb)
on conflict do nothing;

insert into public.cms_energy_tips (zone, factor, template, action) values
  ('Semua',  'kurang_tidur', 'Tidurmu {sleep} jam, {deficit} jam di bawah target. Taruh tugas berat sebelum {firstDip} selagi energi masih tinggi.', 'reschedule'),
  ('Semua',  'layar',        'Layar menyumbang {screenShare}% pengurasan hari ini. Coba lepas layar pukul {suggestedOff} agar skor tidur naik ke {newScore}.', 'screen_off'),
  ('Semua',  'tugas',        'Ada {heavyCount} tugas berat hari ini. Pindahkan satu ke besok agar energi tidak masuk zona Kritis.', 'reschedule'),
  ('Semua',  'kafein',       'Sisa kafein saat tidur diperkirakan {caffeineBed} mg. Batas minum kopi hari ini pukul {cutoff}.', 'caffeine_cutoff'),
  ('Semua',  'bising',       'Ruanganmu tergolong {noise}. Pindah ke tempat lebih tenang atau nyalakan brown noise saat fokus.', 'recovery'),
  ('Semua',  'lelah',        'Indeks Kelelahan {fatigue}. Ambil sesi pemulihan 30 detik sebelum lanjut bekerja.', 'recovery'),
  ('Kritis', 'umum',         'Energimu di zona Kritis. Power nap 20 menit atau sesi pemulihan dapat menambah hingga {napBoost}%.', 'nap'),
  ('Puncak', 'umum',         'Kamu sedang di zona Puncak sampai sekitar pukul {peakEnd}. Kerjakan tugas paling berat sekarang.', 'reschedule')
on conflict do nothing;

insert into public.cms_scenarios (slug, name, description, payload, sort_order) values
  ('begadang-ngopi-sore', 'Begadang & Ngopi Sore', 'Tidur 5 jam, dua kopi, layar 10 jam, tugas berat', $j${"wakeHour":7,"bedTime":0,"sleepHours":5,"targetSleepHours":8,"chronotype":"normal","caffeineSensitivity":"normal","mentalState":"biasa","screenHours":10,"screenIntensity":"tinggi","screenOffTime":23.5,"caffeine":[{"time":8,"mg":150},{"time":16,"mg":150}],"tasks":[{"hour":9,"load":"heavy"},{"hour":10,"load":"medium"},{"hour":11,"load":"light"},{"hour":13,"load":"heavy"},{"hour":15,"load":"medium"},{"hour":19,"load":"light"}],"recovery":[],"noise":{"time":13,"category":"Bising"},"fatigue":{"time":8,"score":64}}$j$::jsonb, 1),
  ('hari-kerja-padat', 'Hari Kerja Padat', 'Rapat beruntun, tiga kali kafein, ruangan cukup bising', $j${"wakeHour":6,"bedTime":23,"sleepHours":6.5,"targetSleepHours":8,"chronotype":"normal","caffeineSensitivity":"normal","mentalState":"tertekan","screenHours":11,"screenIntensity":"tinggi","screenOffTime":22.75,"caffeine":[{"time":7,"mg":100},{"time":11,"mg":80},{"time":15,"mg":100}],"tasks":[{"hour":8,"load":"heavy"},{"hour":9,"load":"heavy"},{"hour":10,"load":"medium"},{"hour":13,"load":"heavy"},{"hour":14,"load":"medium"},{"hour":16,"load":"medium"},{"hour":19,"load":"light"}],"recovery":[{"time":12,"boost":10.0}],"noise":{"time":10,"category":"Sedang"},"fatigue":{"time":13,"score":55}}$j$::jsonb, 2),
  ('ritme-ideal', 'Ritme Ideal', 'Tidur 8 jam, satu kopi pagi, layar dilepas sejam sebelum tidur', $j${"wakeHour":6,"bedTime":22,"sleepHours":8,"targetSleepHours":8,"chronotype":"normal","caffeineSensitivity":"normal","mentalState":"baik","screenHours":6,"screenIntensity":"sedang","screenOffTime":21,"caffeine":[{"time":9,"mg":100}],"tasks":[{"hour":8,"load":"heavy"},{"hour":10,"load":"medium"},{"hour":14,"load":"light"},{"hour":16,"load":"medium"}],"recovery":[{"time":15,"boost":12.0}],"noise":null,"fatigue":null}$j$::jsonb, 3)
on conflict (slug) do nothing;

insert into public.app_config (key, value, description) values
  ('engine_constants', $j${"k_tidur":10.0,"E0_min":25.0,"B_dasar":2.5,"P_sirk":1.5,"P_larut":1.5,"dip_start":13,"dip_len":3,"late_start":22,"late_len":6,"w_layar":1.0,"I_layar":{"rendah":0.5,"sedang":1.0,"tinggi":1.5},"w_tugas":{"light":1.5,"medium":3.0,"heavy":5.0},"P_bising":{"Tenang":0.0,"Sedang":0.5,"Bising":1.5},"dur_bising":3,"w_lelah":0.02,"dur_lelah":4,"H":5.0,"s_k":{"rendah":0.8,"normal":1.0,"tinggi":1.4},"w_kafein":0.02,"cap_kafein":4.0,"rasio_kafein":0.6,"R_nap":0.4,"R_nap_max":12.0,"R_harian_max":20.0,"R_tidur":12.5,"q_min_kafein":300.0,"q_max_turun":0.6,"w_kt":0.3,"P_layar_30":10.0,"P_layar_0":20.0,"m_mental":{"baik":1.0,"biasa":1.05,"tertekan":1.2},"shift":{"morning":-1,"normal":0,"night":2},"zona_puncak":70.0,"zona_stabil":40.0,"zona_rendah":25.0,"kafein_aman_tidur":50.0,"kafein_acuan_cutoff":100.0,"caffeine_min_lead_h":8.0}$j$::jsonb, 'Konstanta mesin energi (PRD Tabel 7)'),
  ('ai_rate_limit_per_min', $j$10$j$::jsonb, 'Maks. permintaan AI per menit per IP'),
  ('ai_daily_cap', $j$500$j$::jsonb, 'Batas panggilan AI global per hari'),
  ('ai_timeout_ms', $j$12000$j$::jsonb, 'Batas waktu panggilan Gemini sebelum fallback')
on conflict (key) do nothing;

-- =====================================================================
-- Setelah membuat akun lewat aplikasi, jadikan admin dan akun juri lewat SQL Editor:
--   update public.profiles set role = 'admin'      where email = 'admin@contoh.com';
--   update public.profiles set role = 'demo_admin' where email = 'juri@contoh.com';
-- Matikan "Confirm email" di Authentication > Providers > Email (FR-02).
-- =====================================================================
