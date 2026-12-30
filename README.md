# Dangerryous Game Arcade

Portal mini game bergaya **retro-neon arcade** yang bisa langsung dimainkan dari HP, tablet, maupun komputer. Semua game berupa file `.html` tunggal yang disimpan di Supabase Storage, dimainkan di dalam `<iframe>` pada halaman `/play/:slug`, dan dikelola pemilik lewat panel admin tersembunyi di `/admin`.

- **Frontend & hosting:** Next.js 16 (static export ke folder `out/`) + Tailwind CSS v4 + Cloudflare Pages
- **Backend:** Supabase (PostgreSQL + Row Level Security, Auth, Storage)
- **Domain gratis:** `https://dangerryous.pages.dev`

---

## 1. Fitur

**Halaman publik (`/`) — bahasa Inggris**

- Navbar (Home, Games, Leaderboard, Top Rated, About) dan footer (`GAME ON.`, About, FAQ, Privacy) — **tanpa link ke admin**.
- Hero retro-pixel dengan CTA `Play Games` dan `View Top Games`.
- **Featured Game** (hanya satu, dipilih admin) + **Quick Links**: Play Games, Top Rated, Multiplayer Online, Recently Added.
- **Browse by Genre**: Action, Adventure, Puzzle, Platformer, RPG, Sports, Racing.
- **Katalog game**: pencarian judul, badge genre, mode (`Solo` / `Multiplayer Online`), badge `NEW!` otomatis untuk game berumur < 7 hari, jumlah dimainkan, rating, tombol `PLAY NOW`, serta urutan (`Newest`, `Top Rated`, `Most Played`) dan filter mode.
- **High Score Leaderboard** (`#leaderboard`): papan peringkat berisi **judul game**, **nama pemegang high score**, dan **skor** untuk setiap game — diurutkan dari skor tertinggi; game yang belum punya high score tetap tampil di bagian bawah dengan ajakan *"No score yet — be the first!"*. Klik baris mana pun untuk langsung bermain.
- **What's New?** (3 game terbaru) dan **Top Rated / Most Played** (3 game teratas).
- Halaman statis `/about`, `/faq`, `/privacy` — teksnya mudah diganti di [`content/pages.ts`](content/pages.ts).

**Halaman player (`/play/:slug`)**

- Menjalankan file `.html` game di dalam `<iframe>` dengan `sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups"`, `allow="fullscreen; autoplay; clipboard-write; gamepad; pointer-lock"`, dan `allowFullScreen` — sehingga game P2P seperti *Dr. Puzzle Duo* (PeerJS + clipboard) berjalan penuh.
- Bar kontrol: judul game, badge `Multiplayer Online`, tombol **Fullscreen**, dan **Back to Arcade**.
- Saat halaman dibuka, memanggil RPC `increment_play_count(game_id)` satu kali (hanya untuk game berstatus publik).
- **High score & nama pemain**: setiap game mengirim skor akhirnya ke halaman player lewat `postMessage`. Jika skor itu lebih tinggi dari high score tersimpan, muncul overlay **NEW HIGH SCORE!** dengan form nama (1–20 karakter, tanpa `<` `>` / karakter kontrol). Nama disimpan lewat RPC `submit_high_score`, diingat di `localStorage` untuk lain kali, dan pemain boleh menekan **Skip** / `Esc`. Jika dalam waktu bersamaan pemain lain mencetak skor lebih tinggi, overlay menampilkan siapa pemegang high score terbaru.

**Panel admin (`/admin`) — bahasa Indonesia, `noindex, nofollow`**

- Login email & password, **Lupa Password**, dan halaman **reset password** (`/admin/reset-password`).
- Statistik: Total Game, Game Publik, Game Draft, Total Plays.
- Tabel semua game (termasuk draft) dengan pencarian, filter status, kolom **High Score** (skor + nama pemegang), dan aksi Edit / Hapus.
- Di form **Edit** ada opsi **Reset high score saat disimpan** untuk mengosongkan papan high score game tersebut (mis. jika tidak adil atau game dirombak).
- Form tambah/edit game: upload file `.html` (wajib, maks 5 MB), thumbnail `.png/.jpg/.webp` (opsional, maks 5 MB), judul, slug otomatis, deskripsi, creator (default `Dangerryous`), genre, mode, rating manual 0–5 (step 0.1; 0 = belum dirating, tampil `—`), checkbox `Featured Game`, toggle `Publish`/`Draft`.
- Mengganti file `.html` dengan versi baru tidak mereset `play_count`. Menghapus game otomatis menghapus baris di tabel beserta file `.html` dan thumbnail di Storage.

**Aturan data penting**

- Hanya boleh ada **satu** game unggulan. Trigger database otomatis melepas `is_featured` dari game lain saat sebuah game dijadikan unggulan. Jika belum ada yang unggulan, landing page memakai game terbaru sebagai fallback.
- `Top Rated` mengurutkan `rating` tertinggi → `play_count` terbanyak → terbaru (sepanjang waktu, bukan bulanan).
- `increment_play_count` hanya menambah `play_count` untuk game dengan `is_published = true` dan tidak mengubah `updated_at`.
- **Satu high score per game** disimpan di kolom `high_score`, `high_score_holder`, `high_score_at` pada tabel `games`. High score hanya bisa naik (skor lebih tinggi menggantikan yang lama secara atomik) dan hanya lewat RPC `submit_high_score`; skor sama atau lebih rendah ditolak tanpa error. High score tidak memengaruhi `updated_at`.
- Game draft tidak terlihat oleh publik dan tidak bisa diakses lewat `/play/:slug` (dan ditolak oleh `submit_high_score`).

---

## 2. Struktur Proyek

```
app/                      Halaman Next.js App Router
  page.tsx                Landing page (/)
  play/page.tsx           Halaman player (dilayani untuk /play/<slug> lewat rewrite)
  admin/                  Panel admin (/admin, /admin/reset-password)
  about|faq|privacy/      Halaman statis
components/
  landing/                Hero, Featured + Quick Links, Genre, Katalog, Leaderboard, What's New, Top Rated
  player/GamePlayer.tsx   Iframe player, fullscreen, RPC play count, listener skor postMessage
  player/HighScorePrompt.tsx  Overlay "NEW HIGH SCORE!" (form nama, simpan/skip, sukses/kalah balapan)
  admin/                  AdminApp, AdminLogin, AdminDashboard, GameFormModal
  site/                   Navbar, Footer, ArticlePage
  ui/                     GameThumb (placeholder gradient), Badges, RatingStars, ArcadeLogo
content/pages.ts          Teks halaman About / FAQ / Privacy (bahasa Inggris)
lib/                      Konstanta katalog, helper Storage, highscore.ts (validasi nama, format skor), tipe & client Supabase
public/_redirects         Rewrite Cloudflare Pages: /play/* → /play (WAJIB)
scripts/
  dev.mjs                 Dev server lokal + dukungan URL /play/<slug>
  serve-out.mjs           Preview statis folder out/ (meniru Cloudflare Pages)
  seed.mjs                Seed data demo ke Supabase (login admin + upload)
supabase/
  migrations/20261230000000_init.sql          Tabel, trigger, RPC, RLS, bucket & policy Storage (instalasi baru)
  migrations/20261230000100_high_scores.sql   Kolom high score + RPC submit_high_score (update database lama)
  seed/manifest.json      Daftar game demo (metadata, rating, play count, high score demo, featured, dll.)
  seed/games/*.html       File game demo (termasuk dr-puzzle-duo.html)
  seed/thumbnails/*.svg   Thumbnail sumber (dikonversi ke PNG 1280×720 saat seed)
```

---

## 3. Persiapan Supabase

Kamu sudah punya proyek Supabase. Lakukan 4 langkah berikut di [Supabase Dashboard](https://supabase.com/dashboard).

### 3.1 Jalankan migration SQL

1. Buka **SQL Editor → New query**.
2. **Instalasi baru:** salin seluruh isi [`supabase/migrations/20261230000000_init.sql`](supabase/migrations/20261230000000_init.sql), lalu klik **Run**. File ini sudah mencakup fitur high score.
3. **Database yang sudah pernah menjalankan `init.sql` sebelumnya:** cukup jalankan [`supabase/migrations/20261230000100_high_scores.sql`](supabase/migrations/20261230000100_high_scores.sql) (kolom high score + RPC `submit_high_score`). Bisa juga menjalankan ulang `init.sql` karena keduanya idempotent (aman dijalankan ulang).

File migration membuat:

- Tabel `public.games` beserta constraint (`genre`, `mode`, `rating` 0–5, format `slug`) dan index.
- Kolom high score: `high_score` (integer > 0, maks 1.000.000.000), `high_score_holder` (varchar 20), `high_score_at` (timestamptz), beserta constraint konsistensinya.
- Trigger `updated_at` (tidak terpengaruh perubahan high score) dan trigger `games_enforce_single_featured` (satu game unggulan).
- Fungsi RPC `increment_play_count(game_id)` dan `submit_high_score(p_game_id, p_player_name, p_score)`.
- Row Level Security: `anon` hanya bisa `SELECT` game `is_published = true`; `authenticated` (admin) bisa CRUD semua baris. Kolom high score hanya bisa diubah lewat RPC (atau admin).
- Bucket publik `game-files` (`text/html`, maks 5 MB) dan `game-thumbnails` (`image/png`, `image/jpeg`, `image/webp`, maks 5 MB) beserta policy Storage-nya.

> Setelah menjalankan migration baru, RPC langsung dikenali API berkat `notify pgrst, 'reload schema'`. Jika browser sudah membuka halaman lama, refresh sekali.

> Jika muncul error terkait `storage.objects` / `storage.buckets`, pastikan query dijalankan sebagai role `postgres` (default di SQL Editor), bukan role lain.

### 3.2 Atur Authentication

Buka **Authentication**:

1. **Sign In / Providers → Email**: pastikan **Enable Email provider** aktif, lalu matikan **Allow new users to sign up** (tidak ada registrasi publik — akun admin dibuat manual).
2. **URL Configuration**:
   - **Site URL:** `https://dangerryous.pages.dev`
   - **Redirect URLs** (tambahkan semuanya):
     - `https://dangerryous.pages.dev/admin/reset-password`
     - `http://localhost:3000/admin/reset-password`
     - `http://localhost:4173/admin/reset-password` (untuk `npm run preview`)
   - Jika nanti memakai domain kustom, tambahkan juga `https://domainmu.com/admin/reset-password` dan ubah Site URL.
3. **Users → Add user → Create new user**: isi email & password admin, centang **Auto Confirm User** (agar tidak perlu verifikasi email), lalu klik **Create user**.
   - Ulangi langkah ini jika butuh lebih dari satu admin.
   - Jangan bagikan email/password admin. Tidak ada halaman registrasi di aplikasi.

> Link reset password dari email memakai `{{ .ConfirmationURL }}` (template bawaan Supabase) dan diarahkan ke `/admin/reset-password`. Aplikasi memakai `flowType: "implicit"` sehingga link tetap berfungsi walau dibuka di browser/perangkat lain.

### 3.3 Ambil URL & anon key

Buka **Project Settings → API** (atau **Data API**):

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **anon / public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

> Cukup anon key yang dipakai di frontend (keamanan dijaga RLS). Jangan pernah menaruh `service_role` key di `NEXT_PUBLIC_*` atau di repo.

### 3.4 Siapkan `.env.local`

Salin `.env.example` menjadi `.env.local`, lalu isi:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...

# Hanya untuk `npm run seed` (tidak ikut ter-bundle ke frontend)
SEED_ADMIN_EMAIL=admin@emailmu.com
SEED_ADMIN_PASSWORD=password-admin-kamu
```

`.env.local` sudah masuk `.gitignore` — jangan di-commit.

---

## 4. Menjalankan Secara Lokal

Butuh **Node.js 22+** (lihat `.nvmrc`) dan npm.

```bash
npm install

# Development (mendukung URL /play/<slug>)
npm run dev
# → http://localhost:3000

# Cek tipe & build static export ke folder out/
npm run typecheck
npm run build

# Preview hasil build (meniru rewrite Cloudflare Pages)
npm run preview
# → http://localhost:4173
```

Halaman penting:

| URL | Keterangan |
| --- | --- |
| `http://localhost:3000/` | Landing page publik |
| `http://localhost:3000/play/dr-puzzle-duo` | Player game (slug dibaca dari URL) |
| `http://localhost:3000/admin` | Panel admin (tersembunyi) |
| `http://localhost:3000/admin/reset-password` | Halaman reset password dari link email |
| `/about`, `/faq`, `/privacy` | Halaman statis |

Catatan:

- `npm run dev` memakai `scripts/dev.mjs` yang me-rewrite `/play`, `/play/`, dan `/play/<slug>` ke halaman `/play` tanpa mengubah URL di browser. `npm run dev:next` tersedia jika ingin menjalankan Next dev apa adanya (tanpa rewrite `/play/<slug>`).
- Tanpa `.env.local`, halaman publik tetap terbuka namun menampilkan pesan bahwa Supabase belum dikonfigurasi.

---

## 5. Seed Data Demo

Tersedia 9 game contoh di `supabase/seed/` (8 publik + 1 draft):

| Slug | Genre | Mode | Rating | Plays | High Score (demo) | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `dr-puzzle-duo` | Puzzle | Solo & Multiplayer Online | 4.8 | 1240 | 400 · Bintang | Publik · **Featured** |
| `neon-snake` | Action | Solo | 4.6 | 860 | 320 · PixelRani | Publik |
| `memory-matrix` | Puzzle | Solo | 4.3 | 540 | 880 · Kak Nadia | Publik |
| `brick-blaster` | Platformer | Solo | 4.5 | 720 | 1240 · BrickBayu | Publik |
| `rune-runner` | RPG | Solo | 4.1 | 330 | 1380 · RuneDewi | Publik |
| `turbo-lane` | Racing | Solo | 4.4 | 610 | 860 · TurboJoko | Publik |
| `hoop-shot` | Sports | Solo | 3.9 | 250 | 36 · SwishSari | Publik |
| `cloud-hop` | Adventure | Solo | 4.0 | 190 | 180 · CloudTono | Publik |
| `star-defender` | Action | Solo | 0 (—) | 0 | — (belum ada) | Draft |

`dr-puzzle-duo.html` adalah game P2P asli (PeerJS); delapan lainnya adalah game orisinal mandiri tanpa dependensi eksternal. Semua game sudah terhubung ke sistem high score: skor akhir dikirim ke halaman player saat *game over* (lihat [bagian 10](#10-high-score-api-untuk-pembuat-game)).

Setelah `.env.local` terisi dan migration dijalankan:

```bash
npm run seed
```

Yang dilakukan `scripts/seed.mjs`:

1. Login sebagai admin memakai `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (butuh akun admin dari langkah 3.2).
2. Melewati game yang `slug`-nya sudah ada di tabel (aman dijalankan ulang).
3. Mengunggah file `.html` ke `game-files/{id}/game-{timestamp}.html` dengan `contentType: text/html`.
4. Mengonversi thumbnail SVG menjadi PNG 1280×720 (memakai `sharp`) lalu mengunggahnya ke `game-thumbnails/{id}/thumb-{timestamp}.png`.
5. Menyisipkan baris `games` dengan `id`, `rating`, `play_count`, `is_featured`, `is_published`, `created_at = sekarang − ageDays` (sehingga badge `NEW!`, What's New, dan Recently Added langsung bervariasi), serta high score demo dari manifest (`highScore` / `highScoreHolder`, opsional) agar leaderboard langsung terisi.
6. Jika salah satu langkah gagal, file yang sudah terlanjur diunggah untuk game tersebut dihapus kembali (rollback).

Mau seed ulang dari nol? Kosongkan tabel `games` (dan bucket jika mau bersih total) lewat SQL Editor:

```sql
delete from public.games;
-- Opsional: hapus file Storage lewat Dashboard → Storage, atau:
-- delete from storage.objects where bucket_id in ('game-files', 'game-thumbnails');
```

Lalu jalankan `npm run seed` lagi.

> **Catatan featured:** jika database sudah memiliki game unggulan lain, game unggulan dari seed (`dr-puzzle-duo`) akan **menggantikannya** (trigger hanya mengizinkan satu game unggulan).

Metadata seed bisa diubah di [`supabase/seed/manifest.json`](supabase/seed/manifest.json) sebelum menjalankan seed.

---

## 6. Panduan Panel Admin

Buka `https://dangerryous.pages.dev/admin` (lokal: `http://localhost:3000/admin`) langsung lewat URL — tidak ada tombol/link dari halaman publik.

1. **Login** dengan akun yang dibuat di Supabase Auth.
2. **Lupa password?** Klik tautan di bawah form login, masukkan email admin, lalu buka link di email. Link akan mengarah ke `/admin/reset-password` untuk membuat password baru, lalu kembali ke dashboard.
3. **Dashboard** menampilkan statistik dan tabel seluruh game.
4. **Tambah Game**: isi form, unggah file `.html` (wajib) dan thumbnail (opsional), atur rating, genre, mode, featured, dan status publish.
5. **Edit**: ubah metadata, ganti file `.html` dan/atau thumbnail bila perlu. `play_count` tidak berubah. Di bagian bawah form ada info **High Score & Leaderboard** serta opsi **Reset high score saat disimpan** jika ingin mengosongkan rekor game tersebut.
6. **Hapus**: konfirmasi lewat dialog; baris database, file `.html`, dan thumbnail ikut dihapus.
7. **Logout** mengakhiri sesi di browser tersebut.

Tips:

- File `.html` harus mandiri (tanpa build step) dan sebaiknya memakai `100dvh` serta layout responsif agar pas di iframe full-height.
- Rating diisi manual (0–5, satu angka desimal). Nilai `0` berarti belum dirating dan tampil `—` di publik.
- Jika thumbnail kosong, kartu game memakai placeholder gradient otomatis.
- Menjadikan sebuah game sebagai Featured otomatis melepas status Featured dari game lain.

---

## 7. Deploy ke Cloudflare Pages

Proyek Cloudflare Pages: **`dangerryous`** → `https://dangerryous.pages.dev`.

### Opsi A — Integrasi Git (disarankan)

1. Push repo ini ke GitHub/GitLab.
2. Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**, pilih repo.
3. Isi konfigurasi build:
   - **Framework preset:** `None`
   - **Build command:** `npm run build`
   - **Build output directory:** `out`
   - **Environment variables** (Production & Preview):
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `NODE_VERSION=22` (atau biarkan Cloudflare membaca `.nvmrc`)
4. **Save and Deploy**. Setiap push ke branch produksi akan otomatis build & deploy ulang.
5. Buka **Custom domains** jika ingin memasang `dangerryous.com` (jangan lupa menambah URL di Supabase Auth seperti langkah 3.2).

> `NEXT_PUBLIC_*` di-inline saat build. Jika URL/key Supabase berubah, lakukan deploy ulang (re-build), bukan hanya mengubah env var.

### Opsi B — Deploy langsung dari komputer

```bash
# Pastikan .env.local berisi NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run build
npx wrangler login        # sekali saja
npm run deploy            # = npx wrangler pages deploy out --project-name=dangerryous
```

### Penting: `public/_redirects`

Static export menghasilkan `out/play.html` (yang dilayani Cloudflare Pages di URL bersih `/play`), sedangkan URL publik berbentuk `/play/<slug>`. File [`public/_redirects`](public/_redirects) berisi:

```
/play/*  /play  200
```

File ini otomatis tersalin ke `out/_redirects` saat build dan memberi tahu Cloudflare Pages agar melayani halaman `/play` untuk semua `/play/<slug>` (status 200, URL di address bar tetap). **Jangan hapus file ini** dan jangan ganti tujuan rewrite menjadi `/play.html`: Cloudflare Pages melakukan redirect `308` dari `/play.html` ke `/play`, sehingga slug di URL bisa hilang (player lalu menampilkan "Game not found"). `scripts/serve-out.mjs` (`npm run preview`) meniru aturan rewrite yang sama untuk uji lokal. `/admin/reset-password`, `/about`, `/faq`, `/privacy` sudah berupa file HTML statis terpisah sehingga tidak memerlukan rewrite tambahan.

---

## 8. Mengubah Teks Halaman Statis

Teks `/about`, `/faq`, dan `/privacy` (bahasa Inggris) tersimpan di [`content/pages.ts`](content/pages.ts). Ubah string di sana lalu build/deploy ulang. Teks antarmuka publik lainnya (hero, tagline, dsb.) ada di `lib/site.ts` dan komponen terkait di `components/landing/`.

---

## 9. Keamanan

- **Tidak ada registrasi publik**: sign-up dimatikan di Supabase Auth; akun admin dibuat manual di dashboard.
- **RLS**: pengunjung anonim hanya bisa membaca game `is_published = true`, memanggil `increment_play_count`, dan membaca file di bucket publik. Insert/update/delete hanya untuk user terautentikasi.
- **RPC** `increment_play_count` dan `submit_high_score` memakai `security definer` dengan `search_path = ''`; keduanya hanya bekerja untuk game `is_published = true`. `submit_high_score` memvalidasi skor (1–1.000.000.000) dan nama (dirapikan, 1–20 karakter, menolak `<`, `>`, dan karakter kontrol), lalu hanya menaikkan `high_score` bila skor baru lebih tinggi (atomik, aman dari balapan). Pengunjung anonim tidak bisa mengubah kolom lain maupun menurunkan high score.
- **Admin tidak terindeks**: `/admin` dan `/admin/reset-password` memiliki meta `noindex, nofollow`, dan tidak ada link dari halaman publik.
- **Anon key aman di frontend** selama RLS + policy Storage terpasang (sudah termasuk di migration). Jangan pernah memakai `service_role` key di frontend.
- File `.html` game berjalan di iframe dengan `sandbox`; hanya unggah game yang kamu percaya. Player mengambil HTML game dari Storage lalu menyajikannya ke iframe lewat **Blob URL** (`text/html`) — lihat Troubleshooting untuk alasannya.

---

## 10. High Score API (untuk pembuat game)

Setiap game cukup mengirim **satu pesan** ke halaman player saat permainan selesai (game over / menang / waktu habis). Halaman player yang membandingkan dengan high score di database, menampilkan form nama, dan menyimpannya.

```js
// Panggil di dalam file HTML game saat skor akhir diketahui.
function reportScore(score) {
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        { type: "dangerryous:score", score: Math.max(0, Math.floor(Number(score) || 0)) },
        "*"
      );
    }
  } catch (e) {}
}
```

Aturan & perilaku:

- `score` harus bilangan bulat positif; `0` atau negatif diabaikan. Saat game dibuka mandiri (bukan di iframe), `window.parent === window` sehingga pesan tidak dikirim.
- Player hanya menerima pesan yang benar-benar berasal dari iframe game (`event.source === iframe.contentWindow`).
- Boleh memanggil `reportScore()` setiap kali permainan berakhir — player mengabaikan skor yang tidak lebih tinggi dari high score yang diketahuinya, dan server tetap menjadi penentu akhir (skor sama/lebih rendah tidak menimpa rekor).
- `reportScore` sudah tertanam di 9 game seed. Skor yang dilaporkan:

| Game | Skor yang dilaporkan |
| --- | --- |
| `dr-puzzle-duo` | `state.score` saat permainan selesai (solo maupun online; sekali per pertandingan) |
| `neon-snake` | `score` saat game over / papan penuh |
| `brick-blaster` | `score` saat kalah atau papan habis |
| `memory-matrix` | `max(50, 1000 − max(0, moves − 8) × 15 − elapsed × 4)` — makin sedikit langkah & makin cepat makin tinggi |
| `rune-runner` | Saat berhasil kabur: `max(50, 1000 + hp × 100 − moves × 10)` (kalah tidak dilaporkan) |
| `turbo-lane` | Jarak tempuh (meter) |
| `star-defender` | `score` saat pesawat hancur |
| `cloud-hop` | Ketinggian yang dicapai (meter) |
| `hoop-shot` | `score` saat waktu habis |

Cara kerja penyimpanan (RPC `submit_high_score(p_game_id, p_player_name, p_score)`):

- Mengembalikan JSON `{ is_new_high_score, high_score, high_score_holder, previous_score, previous_holder }`.
- `is_new_high_score: true` → rekor tersimpan atas nama pemain; `false` → skor kalah (mis. pemain lain keburu mencetak lebih tinggi) dan `high_score` / `high_score_holder` berisi rekor terkini.
- Nama dirapikan (spasi ganda → satu, trim) dan disimpan di `high_score_holder`. Nama terakhir yang berhasil disimpan diingat di browser (`localStorage` key `dangerryous:player-name`).

---

## 11. Troubleshooting

| Gejala | Penyebab & solusi |
| --- | --- |
| Halaman publik kosong / "Supabase belum dikonfigurasi" | `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` belum diisi di `.env.local` (lokal) atau di env var Cloudflare (produksi), atau belum build ulang setelah mengubahnya. |
| `/play/slug` 404 / redirect ke `/play` (lalu "Game not found") di Cloudflare Pages | 1) Pastikan `out/_redirects` ikut ter-deploy (berasal dari `public/_redirects`) dan file tidak dihapus. 2) Pastikan isinya `/play/*  /play  200` (tujuan `/play`, **bukan** `/play.html` — target `.html` memicu redirect `308` yang membuang slug). 3) Deploy ulang setelah mengubah `_redirects`. Di lokal gunakan `npm run dev` atau `npm run preview`, bukan `npm run dev:next`. |
| Login admin gagal "Invalid login credentials" | Akun belum dibuat di Supabase Auth, password salah, atau sign-up tidak relevan (akun harus dibuat manual). Cek juga `SEED_ADMIN_EMAIL`/`PASSWORD` untuk seed. |
| Email reset password tidak datang | Cek folder spam, pastikan Redirect URL `/admin/reset-password` sudah terdaftar (Site URL + Redirect URLs) dan template email memakai `{{ .ConfirmationURL }}`. |
| Link reset password error / kedaluwarsa | Link hanya berlaku sekali dan dalam waktu terbatas. Minta ulang link baru dari halaman Lupa Password. |
| Upload gagal "mime type not supported" | Bucket `game-files` hanya menerima `text/html`; pastikan file `.html` dan migration sudah dijalankan. Thumbnail harus PNG/JPG/WEBP ≤ 5 MB. |
| `npm run seed` gagal login | Jalankan dulu migration, buat akun admin (Auto Confirm), lalu isi `SEED_ADMIN_EMAIL` & `SEED_ADMIN_PASSWORD` di `.env.local`. |
| `npm run seed` melewati semua game | Semua slug sudah ada di tabel. Kosongkan tabel `games` dulu jika ingin seed ulang. |
| Game baru tidak muncul di publik | Pastikan toggle `Publish` aktif (bukan Draft). Draft hanya terlihat di panel admin. |
| Featured tidak berubah sesuai keinginan | Hanya satu game boleh Featured; menjadikan game lain Featured akan melepas yang lama. Muat ulang daftar game di admin untuk melihat status terbaru. |
| Build Cloudflare gagal karena versi Node | Tambahkan env var `NODE_VERSION=22` atau pastikan `.nvmrc` terbaca (isinya `22`). |
| `npm run dev` gagal "Port 3000 sudah dipakai" | Hentikan proses lain atau jalankan `PORT=3001 npm run dev` (PowerShell: `$env:PORT=3001; npm run dev`). |
| `npm run seed` tidak menemukan `.env.local` | Pastikan file ada di root proyek (sejajar `package.json`) dan sudah berisi keempat variabel. |
| Halaman `/play/slug` menampilkan **kode sumber HTML** game (bukan game yang berjalan) | Supabase Storage menyajikan file `.html` dengan `Content-Type: text/plain` + header CSP `sandbox`, sehingga URL Storage tidak bisa dipasang langsung ke `<iframe>`. `components/player/GamePlayer.tsx` sudah mengatasinya: HTML di-`fetch` lalu diputar lewat Blob URL `text/html`, jadi tidak ada yang perlu diubah di Supabase. Jika masih terlihat source, pastikan build/dev server memakai kode terbaru (restart `npm run dev` / build ulang) dan file game benar-benar berisi dokumen HTML. |
| Ingin memperbarui game yang sudah diunggah (mis. `dr-puzzle-duo.html` versi tema retro-neon) | Buka `/admin` → **Edit** game → unggah ulang file HTML dari root proyek (`dr-puzzle-duo.html`, sama dengan `supabase/seed/games/dr-puzzle-duo.html`). File di Storage bersifat statis; mengubah file di repo tidak otomatis mengubah game yang sudah ter-upload. |
| Game di `/play/slug` hanya menampilkan layar "Loading game..." | Player sedang mengambil file HTML dari Storage. Jika koneksi ke Storage gagal (CORS/diblokir), player otomatis memakai URL asli sebagai fallback; pastikan bucket `game-files` publik dan policy Storage dari migration sudah terpasang. |
| Leaderboard di landing page kosong / setiap game bertuliskan "No score yet" | Database belum menjalankan migration high score, atau memang belum ada pemain yang mencetak skor. Jalankan `supabase/migrations/20261230000100_high_scores.sql` di SQL Editor, lalu jalankan ulang `npm run seed` (untuk data demo) atau mainkan game dan cetak skor. |
| Overlay "NEW HIGH SCORE!" tidak muncul setelah game over | 1) File game di Storage mungkin versi lama yang belum memanggil `reportScore` — unggah ulang file HTML terbaru lewat `/admin` → Edit. 2) Pastikan `dr-puzzle-duo.html` diunggah dari root proyek / `supabase/seed/games/`. 3) Cek Console browser untuk error; jika skor tidak lebih tinggi dari high score saat ini, overlay memang tidak muncul. |
| Muncul pesan "Couldn't save your score" / error `submit_high_score` | Migration high score belum dijalankan di Supabase (RPC belum ada), atau koneksi terputus. Jalankan `supabase/migrations/20261230000100_high_scores.sql`, tunggu beberapa detik (schema reload), lalu klik **Try Again** di overlay. Jangan lupa refresh halaman lama setelah migration. |
| Ingin mengosongkan high score sebuah game | Buka `/admin` → **Edit** game → centang **Reset high score saat disimpan** → Simpan. Atau lewat SQL: `update public.games set high_score = null, high_score_holder = null, high_score_at = null where slug = 'nama-slug';` (perlu role admin/postgres di SQL Editor). |
