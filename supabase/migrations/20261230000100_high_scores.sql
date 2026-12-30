-- ============================================================================
-- Dangerryous Game Arcade — High Score & Leaderboard Migration
-- ============================================================================
-- Jalankan file ini di Supabase Dashboard → SQL Editor → New query → Run
-- jika database kamu sudah pernah menjalankan 20261230000000_init.sql.
-- File ini idempotent (aman dijalankan ulang).
--
-- Isi:
--   1. Kolom high_score, high_score_holder, high_score_at di public.games
--      + constraint
--   2. Fungsi RPC: submit_high_score(p_game_id, p_player_name, p_score)
--   3. Grant execute untuk anon, authenticated, service_role
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. KOLOM HIGH SCORE DI TABEL GAMES
--    Satu high score per game (null = belum ada yang mencetak skor).
--    Kolom ini tidak mengubah updated_at (trigger hanya memantau metadata).
-- ----------------------------------------------------------------------------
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


-- ----------------------------------------------------------------------------
-- 2. RPC: submit_high_score(p_game_id, p_player_name, p_score)
--    Dipanggil halaman /play/:slug (role anon) saat pemain mencetak skor.
--    Skor hanya dicatat jika LEBIH TINGGI dari high_score saat ini.
--    Nama dirapikan (trim + spasi ganda dijadikan satu) dan divalidasi.
--    Return: { is_new_high_score, high_score, high_score_holder,
--              previous_score, previous_holder }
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

  -- Skor tidak lebih tinggi (atau kalah balapan dengan submit lain):
  -- kembalikan high score terkini supaya pemain tahu siapa yang masih memimpin.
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
-- 3. Reload schema cache PostgREST agar RPC langsung dikenali API.
-- ----------------------------------------------------------------------------
notify pgrst, 'reload schema';
