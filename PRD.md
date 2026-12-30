# PRD: Dangerryous Game Arcade

**Nama Produk:** Dangerryous Game Arcade  
**Domain:** `dangerryous.com` (publik) & `dangerryous.com/admin` (panel admin tersembunyi)  
**Dokumen Desain Terkait:** `design.md`  
**Arsitektur:** Frontend Web (HTML/Tailwind/JS atau Vite/Next.js) + **Supabase** (Auth, Database, Storage)

---

## 1. Tujuan Produk
Membangun portal/landing page bergaya *retro-neon arcade* yang menampung dan mempublikasikan seluruh koleksi mini game `.html` (seperti *Dr. Puzzle Duo* dan game lainnya), agar dapat langsung dimainkan siapa saja dari HP, tablet, maupun komputer. Pemilik dapat menambah, memperbarui, dan menghapus game kapan saja melalui halaman admin terpisah (`/admin`) dengan cara mengunggah file `.html`.

---

## 2. Target Pengguna
1. **Pemain (Publik):** Teman, keluarga, pasangan, atau pengunjung internet yang membuka `dangerryous.com` untuk mencari dan memainkan mini game langsung di browser.
2. **Admin (Pemilik):** Anda, yang mengakses `dangerryous.com/admin` secara langsung melalui URL untuk mengelola katalog game dan mengunggah file `.html` baru.

---

## 3. Arsitektur & Teknologi (Gratis / Free Tier)
* **Frontend & Hosting:** Vercel / Netlify / Cloudflare Pages (mendukung *clean URL* seperti `/admin` dan `/play/:slug`).
* **Database:** **Supabase PostgreSQL** — menyimpan metadata game, jumlah dimainkan, rating, dan status *publish*.
* **Storage:** **Supabase Storage** — menyimpan file game `.html` dan gambar thumbnail `.png/.jpg/.webp` di *bucket* publik (mis. `game-files` & `game-thumbnails`).
* **Autentikasi:** **Supabase Auth** (Email & Password) — hanya akun admin terdaftar yang diizinkan melakukan *upload*, *edit*, dan *delete*.

---

## 4. Fitur Utama

### A. Halaman Landing Page Publik (`dangerryous.com`)
1. **Header / Navbar:** Logo *Dangerryous Game Arcade*, menu navigasi (`Home`, `Games`, `Top Rated`, `About`). **Tanpa tombol/link Admin.**
2. **Hero Section:** Headline bergaya *retro pixel*, *tagline*, deskripsi singkat, dan tombol CTA (`Play Games`, `View Top Games`).
3. **Featured Game & Quick Links:**
   * Menampilkan 1 game unggulan yang dipilih oleh admin (`is_featured = true`).
   * Daftar pintasan cepat: *Play Games*, *Top Rated*, *Multiplayer Online*, *Recently Added*.
4. **Browse by Genre:** Filter cepat berdasarkan kategori (`Action`, `Adventure`, `Puzzle`, `Platformer`, `RPG`, `Sports`, `Racing`).
5. **Katalog Kartu Game (Game Grid):**
   * Pencarian berdasarkan judul game.
   * Setiap kartu menampilkan:
     * Thumbnail game.
     * Judul & pembuat.
     * Deskripsi singkat.
     * **Badge/Label:** Kategori, **Multiplayer Online** / **Solo**, dan badge **NEW!** (otomatis untuk game berumur < 7 hari).
     * **Jumlah Dimainkan (`play_count`):** Diperbarui otomatis setiap kali tombol `PLAY NOW` ditekan.
     * **Rating:** Nilai rata-rata (opsional).
     * Tombol **PLAY NOW**.
6. **Section Bawah (Sesuai Referensi Desain):**
   * *What's New?* — daftar 3 game terbaru.
   * *Top Rated / Most Played* — daftar peringkat 3 game teratas.
7. **Footer:** Logo/tagline `GAME ON.`, link `About`, `FAQ`, `Privacy`. **Tanpa tombol/link Admin.**

### B. Halaman Player Game (`dangerryous.com/play/:slug`)
* Menjalankan file `.html` yang tersimpan di Supabase Storage di dalam `<iframe>` dengan atribut keamanan:
  ```html
  sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups"
  ```
* Bar kontrol ringkas di bagian atas/bawah:
  * Judul game & badge *Multiplayer Online* (jika ada).
  * Tombol **Layar Penuh (Fullscreen)**.
  * Tombol **Kembali ke Arcade**.
* Saat halaman dibuka, memanggil fungsi RPC Supabase `increment_play_count(game_id)` untuk menambah `play_count` sebesar `+1`.

### C. Halaman Admin Terpisah (`dangerryous.com/admin`)
* **Tidak terhubung dari halaman publik** (tidak ada tombol di Navbar/Footer, dan disarankan menambah `<meta name="robots" content="noindex, nofollow">` agar tidak diindeks Google).
* **1. Halaman Login:** Email & Password menggunakan `supabase.auth.signInWithPassword()`.
* **2. Dashboard Ringkas:**
  * Statistik: Total Game, Game Publik, Game Draft, Total *Plays* keseluruhan.
  * Tabel daftar seluruh game (Thumbnail, Judul, Kategori, Mode, Plays, Featured, Status, Aksi).
* **3. Form Upload / Tambah Game Baru:**
  * **File Game (`.html`)** — wajib, validasi ekstensi `.html`, batas ukuran maks 5 MB.
  * **Thumbnail (`.png/.jpg/.webp`)** — opsional (jika kosong memakai *gradient placeholder* otomatis).
  * **Judul Game** & **Slug** (otomatis terisi dari judul, bisa diubah).
  * **Deskripsi Singkat**.
  * **Pembuat (Creator)** (default: `Dangerryous`).
  * **Genre / Kategori** (pilihan: *Action*, *Adventure*, *Puzzle*, *Platformer*, *RPG*, *Sports*, *Racing*).
  * **Mode Permainan:** *Solo*, *Multiplayer Online*, atau *Solo & Multiplayer Online*.
  * **Checkbox `Featured Game`:** Menjadikan game tampil di slot unggulan *Landing Page*.
  * **Toggle `Publish`:** *Publik* atau *Draft*.
* **4. Edit & Hapus Game:**
  * Mengubah metadata atau **mengganti file `.html`** ke versi baru (update) tanpa mereset `play_count`.
  * Menghapus game (otomatis menghapus data di tabel `games` serta file `.html` & thumbnail di Storage).

---

## 5. Skema Database Supabase (SQL)

### Tabel `games`
```sql
CREATE TABLE games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(100) NOT NULL,
  slug VARCHAR(120) UNIQUE NOT NULL,
  creator VARCHAR(60) DEFAULT 'Dangerryous',
  description TEXT NOT NULL,
  genre VARCHAR(40) NOT NULL,
  mode VARCHAR(40) NOT NULL, -- 'Solo', 'Multiplayer Online', 'Solo & Multiplayer'
  html_url TEXT NOT NULL,
  thumbnail_url TEXT,
  is_featured BOOLEAN DEFAULT false,
  is_published BOOLEAN DEFAULT true,
  play_count INTEGER DEFAULT 0,
  rating NUMERIC(2,1) DEFAULT 0.0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### Fungsi RPC untuk Menambah Jumlah Dimainkan
```sql
CREATE OR REPLACE FUNCTION increment_play_count(game_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE games
  SET play_count = play_count + 1
  WHERE id = game_id;
END;
$$;
```

### Aturan Keamanan (Row Level Security / RLS)
* **Publik (`anon`):** Hanya boleh `SELECT` pada tabel `games` di mana `is_published = true`, serta memanggil RPC `increment_play_count`.
* **Admin (`authenticated`):** Boleh `SELECT`, `INSERT`, `UPDATE`, `DELETE` semua baris di tabel `games` dan mengelola file di *bucket* Storage `game-files` & `game-thumbnails`.

---

## 6. Roadmap Pengerjaan
1. **Tahap 1 — Setup Supabase:** Buat proyek Supabase gratis, jalankan SQL tabel `games`, buat 2 *bucket* publik (`game-files`, `game-thumbnails`), dan buat 1 akun Admin di menu *Authentication*.
2. **Tahap 2 — Landing Page (`/`):** Bangun tampilan publik sesuai `design.md` yang mengambil data dari Supabase.
3. **Tahap 3 — Player Page (`/play/:slug`):** Bangun halaman pemutar `<iframe>` dengan tombol Fullscreen & pencatat `play_count`.
4. **Tahap 4 — Panel Admin (`/admin`):** Bangun halaman login & CRUD + upload file `.html` ke Supabase Storage.
5. **Tahap 5 — Deploy & Domain:** Deploy ke Vercel/Netlify dan hubungkan domain `dangerryous.com`.