-- ============================================================================
-- Dangerryous Game Arcade — Initial Database Migration
-- ============================================================================
-- Jalankan seluruh file ini di Supabase Dashboard → SQL Editor → New query → Run.
-- File ini idempotent (aman dijalankan ulang).
--
-- Isi:
--   1. Tabel public.games + kolom high score + constraint + index
--   2. Trigger: updated_at, single featured game
--   3. Fungsi RPC: increment_play_count(game_id), submit_high_score(...)
--   4. Row Level Security + grant untuk tabel games
--   5. Bucket Storage: game-files, game-thumbnails + policies
--
-- Catatan: jika kamu sudah menjalankan versi lama file ini, cukup jalankan
-- 20261230000100_high_scores.sql (atau jalankan ulang file ini — idempotent).
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. TABEL GAMES
-- ----------------------------------------------------------------------------
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  title varchar(100) not null,
  slug varchar(120) unique not null,
  creator varchar(60) default 'Dangerryous',
  description text not null,
  genre varchar(40) not null,
  mode varchar(40) not null,
  html_url text not null,
  thumbnail_url text,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  play_count integer not null default 0,
  rating numeric(2,1) not null default 0.0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint games_genre_check
    check (genre in ('Action', 'Adventure', 'Puzzle', 'Platformer', 'RPG', 'Sports', 'Racing')),
  constraint games_mode_check
    check (mode in ('Solo', 'Multiplayer Online', 'Solo & Multiplayer Online')),
  constraint games_rating_check
    check (rating >= 0 and rating <= 5),
  constraint games_play_count_check
    check (play_count >= 0),
  constraint games_slug_format_check
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

comment on table public.games is 'Katalog game Dangerryous Game Arcade.';
comment on column public.games.rating is 'Rating 0.0–5.0 (diisi manual oleh admin lewat panel /admin; 0 = belum ada rating).';
comment on column public.games.play_count is 'Bertambah otomatis lewat RPC increment_play_count saat halaman /play/:slug dibuka.';

-- Kolom high score / leaderboard (satu high score per game; null = belum ada).
-- Ditulis lewat ALTER agar database lama yang sudah punya tabel games ikut terbarui.
alter table public.games
  add column if not exists high_score integer,
  add column if not exists high_score_holder varchar(20),
  add column if not exists high_score_at timestamptz;

comment on column public.games.high_score is 'High score publik game (null = belum ada). Hanya berubah lewat RPC submit_high_score.';
comment on column public.games.high_score_holder is 'Nama pemain yang mencetak high_score (1–20 karakter).';
comment on column public.games.high_score_at is 'Waktu high_score terakhir dicetak.';

alter table public.games drop constraint if exists games_high_score_check;
alter table public.games add constraint games_high_score_check
  check (high_score is null or (high_score > 0 and high_score <= 1000000000));

alter table public.games drop constraint if exists games_high_score_holder_check;
alter table public.games add constraint games_high_score_holder_check
  check (
    (high_score is null and high_score_holder is null)
    or (
      high_score is not null
      and high_score_holder is not null
      and char_length(btrim(high_score_holder)) between 1 and 20
    )
  );

-- Index untuk query landing page (game publik terbaru & teratas).
create index if not exists games_published_created_idx
  on public.games (is_published, created_at desc);

create index if not exists games_published_rating_idx
  on public.games (is_published, rating desc, play_count desc);


-- ----------------------------------------------------------------------------
-- 2. TRIGGER
-- ----------------------------------------------------------------------------

-- 2a. updated_at otomatis (hanya saat metadata berubah; play_count tidak dihitung).
create or replace function public.set_games_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists games_set_updated_at on public.games;
create trigger games_set_updated_at
  before update of title, slug, creator, description, genre, mode,
                   html_url, thumbnail_url, is_featured, is_published, rating
  on public.games
  for each row
  execute function public.set_games_updated_at();

-- 2b. Hanya boleh ada SATU game unggulan (is_featured = true).
--     Saat sebuah game dijadikan unggulan, game unggulan lain otomatis dilepas.
create or replace function public.enforce_single_featured_game()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_featured then
    update public.games
       set is_featured = false
     where is_featured = true
       and id <> new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists games_enforce_single_featured on public.games;
create trigger games_enforce_single_featured
  before insert or update of is_featured
  on public.games
  for each row
  execute function public.enforce_single_featured_game();


-- ----------------------------------------------------------------------------
-- 3. RPC: increment_play_count(game_id)
--    Dipanggil halaman /play/:slug (role anon). Hanya menambah game yang publik.
-- ----------------------------------------------------------------------------
create or replace function public.increment_play_count(game_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.games
     set play_count = play_count + 1
   where id = game_id
     and is_published = true;
end;
$$;

revoke all on function public.increment_play_count(uuid) from public;
grant execute on function public.increment_play_count(uuid) to anon, authenticated, service_role;


-- ----------------------------------------------------------------------------
-- 3b. RPC: submit_high_score(p_game_id, p_player_name, p_score)
--     Dipanggil halaman /play/:slug (role anon) saat pemain selesai bermain.
--     Skor hanya dicatat jika LEBIH TINGGI dari high_score saat ini; nama
--     dirapikan & divalidasi (1–20 karakter, tanpa karakter kontrol / < >).
-- ----------------------------------------------------------------------------
create or replace function public.submit_high_score(
  p_game_id uuid,
  p_player_name text,
  p_score integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_prev_score integer;
  v_prev_holder varchar(20);
  v_score integer;
  v_holder varchar(20);
begin
  if p_score is null or p_score <= 0 or p_score > 1000000000 then
    raise exception 'Invalid score' using errcode = '22023';
  end if;

  v_name := btrim(regexp_replace(coalesce(p_player_name, ''), '\s+', ' ', 'g'));
  if char_length(v_name) < 1
     or char_length(v_name) > 20
     or v_name ~ '[[:cntrl:]<>]' then
    raise exception 'Invalid player name' using errcode = '22023';
  end if;

  select high_score, high_score_holder
    into v_prev_score, v_prev_holder
    from public.games
   where id = p_game_id
     and is_published = true;

  if not found then
    raise exception 'Game not found' using errcode = 'P0002';
  end if;

  -- Update bersyarat & atomik: hanya satu pengiriman yang bisa menang.
  update public.games
     set high_score = p_score,
         high_score_holder = v_name,
         high_score_at = now()
   where id = p_game_id
     and is_published = true
     and (high_score is null or p_score > high_score)
  returning high_score, high_score_holder into v_score, v_holder;

  if found then
    return jsonb_build_object(
      'is_new_high_score', true,
      'high_score', v_score,
      'high_score_holder', v_holder,
      'previous_score', v_prev_score,
      'previous_holder', v_prev_holder
    );
  end if;

  -- Skor tidak lebih tinggi (atau kalah balapan dengan submit lain).
  select high_score, high_score_holder
    into v_score, v_holder
    from public.games
   where id = p_game_id
     and is_published = true;

  return jsonb_build_object(
    'is_new_high_score', false,
    'high_score', v_score,
    'high_score_holder', v_holder,
    'previous_score', v_prev_score,
    'previous_holder', v_prev_holder
  );
end;
$$;

revoke all on function public.submit_high_score(uuid, text, integer) from public;
grant execute on function public.submit_high_score(uuid, text, integer)
  to anon, authenticated, service_role;


-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY + GRANT (tabel games)
--    anon          : hanya SELECT game dengan is_published = true
--    authenticated : SELECT / INSERT / UPDATE / DELETE semua baris
--    (Sign-up publik dinonaktifkan di Supabase Auth, jadi hanya akun admin
--     yang dibuat manual di dashboard yang bisa login.)
-- ----------------------------------------------------------------------------
alter table public.games enable row level security;

drop policy if exists "Public can view published games" on public.games;
create policy "Public can view published games"
  on public.games
  for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "Admins can view all games" on public.games;
create policy "Admins can view all games"
  on public.games
  for select
  to authenticated
  using (true);

drop policy if exists "Admins can insert games" on public.games;
create policy "Admins can insert games"
  on public.games
  for insert
  to authenticated
  with check (true);

drop policy if exists "Admins can update games" on public.games;
create policy "Admins can update games"
  on public.games
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admins can delete games" on public.games;
create policy "Admins can delete games"
  on public.games
  for delete
  to authenticated
  using (true);

-- Hak akses tabel eksplisit (RLS tetap yang membatasi baris).
revoke all on table public.games from anon;
grant select on table public.games to anon;
grant select, insert, update, delete on table public.games to authenticated;
grant all on table public.games to service_role;


-- ----------------------------------------------------------------------------
-- 5. STORAGE: bucket publik + policies
--    game-files      : file .html (maks 5 MB, text/html)
--    game-thumbnails : gambar .png/.jpg/.webp (maks 5 MB)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('game-files', 'game-files', true, 5242880, array['text/html']),
  ('game-thumbnails', 'game-thumbnails', true, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Semua orang boleh membaca file game & thumbnail (bucket publik).
drop policy if exists "Public can read game media" on storage.objects;
create policy "Public can read game media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id in ('game-files', 'game-thumbnails'));

-- Hanya admin (authenticated) yang boleh upload / ganti / hapus file.
drop policy if exists "Admins can upload game media" on storage.objects;
create policy "Admins can upload game media"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id in ('game-files', 'game-thumbnails'));

drop policy if exists "Admins can update game media" on storage.objects;
create policy "Admins can update game media"
  on storage.objects
  for update
  to authenticated
  using (bucket_id in ('game-files', 'game-thumbnails'))
  with check (bucket_id in ('game-files', 'game-thumbnails'));

drop policy if exists "Admins can delete game media" on storage.objects;
create policy "Admins can delete game media"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id in ('game-files', 'game-thumbnails'));


-- ----------------------------------------------------------------------------
-- 6. Reload schema cache PostgREST agar RPC & tabel langsung dikenali API.
-- ----------------------------------------------------------------------------
notify pgrst, 'reload schema';
