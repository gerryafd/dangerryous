# Design System: Dangerryous Game Arcade

Panduan visual dan sistem desain untuk **Dangerryous Game Arcade** (`dangerryous.com`), diadaptasi dari estetika *Retro-Neon Arcade* pada gambar referensi.

---

## 1. Filosofi Visual
* **Tema Utama:** *Dark Retro-Neon Arcade* — latar belakang biru malam yang pekat dengan aksen warna neon cerah (magenta, cyan, kuning, dan hijau limau) serta ornamen bentuk geometris melayang (segitiga, persegi, zig-zag, lingkaran).
* **Kesan:** Nostalgia mesin *arcade* klasik yang dikemas modern, responsif, dan ramah dimainkan di HP, tablet, maupun desktop.
* **Hierarki Visual:** Kontras tinggi antara teks putih/terang di atas panel gelap berbingkai tipis (*subtle neon borders*).

---

## 2. Palet Warna (Color Palette)

### Latar Belakang & Permukaan (Backgrounds & Surfaces)
| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `bg-void` | `#09091B` | Latar belakang utama halaman & area luar |
| `bg-hero` | `#0D0E29` | Gradasi latar belakang *Hero Section* |
| `bg-panel` | `#121432` | Latar belakang kartu (*cards*), *Quick Links*, dan panel admin |
| `bg-panel-hover` | `#1A1D42` | State *hover* pada kartu & baris *Quick Links* |
| `border-subtle` | `#242856` | Garis tepi standar pada kartu & input |

### Aksen Neon (Brand & Semantic Accents)
| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `neon-pink` | `#EC1C7A` | Tombol CTA utama (*PLAY GAMES*, *PLAY NOW*), label *Featured Game*, badge *Action* |
| `neon-blue` | `#1D63ED` | Tombol CTA sekunder (*VIEW TOP GAMES*), *outline* tombol bawah |
| `neon-cyan` | `#22D3EE` | Sub-judul *Quick Links*, *What's New*, kategori *Puzzle*, badge *Multiplayer Online* |
| `neon-lime` | `#7CFC00` | *Tagline* hero, ikon *Play*, kategori *Adventure*, teks *GAME ON.* di footer |
| `neon-yellow` | `#FFC700` | Garis bawah menu aktif, bintang rating, kategori *Platformer*, tombol *Vote Now* |
| `neon-purple` | `#9D4EDD` | Sub-judul *Browse by Genre*, tombol *Sign Up*, kategori *RPG* |
| `neon-orange` | `#F59E0B` | Kategori *Sports* / indikator status *Draft* di halaman admin |

### Teks (Typography Colors)
| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `text-primary` | `#FFFFFF` | Judul utama, nama game, angka penting |
| `text-secondary` | `#B8BCE0` | Deskripsi game, sub-teks, paragraf pembuka |
| `text-muted` | `#6E74A3` | Teks footer, metadata kecil, *placeholder* input |

---

## 3. Tipografi (Typography)

Rekomendasi font gratis dari **Google Fonts**:
* **Display / Headline (Pixel Retro):** `'Press Start 2P'` atau `'Silkscreen'`
  * Digunakan untuk: Judul besar *Hero* (`PLAY. RATE. REPEAT.`), teks `GAME ON.` di footer, dan angka peringkat *leaderboard*.
* **UI / Headings (Geometric Bold):** `'Chakra Petch'` atau `'Fredoka'`
  * Digunakan untuk: Nama brand **Dangerryous Game Arcade**, judul kartu, menu navigasi, tombol, dan judul *section* (`FEATURED GAME`, `BROWSE BY GENRE`).
* **Body Text (Clean Sans):** `'Inter'`
  * Digunakan untuk: Deskripsi game, metadata, form di halaman admin, dan tabel.

| Elemen | Font | Ukuran (Desktop / Mobile) | Berat (Weight) |
| :--- | :--- | :--- | :--- |
| Hero Title | `Press Start 2P` | `36px–44px` / `24px–28px` | 400 (Regular) |
| Section Header | `Chakra Petch` | `18px–20px` | 700 (Bold, Uppercase) |
| Card Title | `Chakra Petch` | `18px–22px` | 700 (Bold) |
| Body / Deskripsi | `Inter` | `14px` | 400 (Regular) |
| Badge / Tag | `Inter` | `10px–11px` | 600 (SemiBold, Uppercase) |

---

## 4. Komponen UI Utama

### A. Navbar (Header)
* Tinggi: `64px–72px`, latar solid `#09091B` dengan garis bawah tipis `#1E224A`.
* Kiri: Ikon mesin *arcade* neon + teks **DANGERRYOUS** (putih) & **GAME ARCADE** (magenta `#EC1C7A`).
* Kanan: Link navigasi (`HOME`, `GAMES`, `TOP RATED`, `ABOUT`). Link aktif memiliki garis bawah kuning `#FFC700`.
* **Penting:** Tidak ada tombol *Admin* atau *Login* di Navbar maupun Footer halaman publik.

### B. Hero Section
* Rata tengah dengan latar `#0D0E29` yang dihiasi partikel *confetti* geometris retro (SVG ringan/CSS) dengan opasitas rendah di sisi kiri dan kanan.
* Headline besar, *tagline* berwarna hijau limau `#7CFC00`, deskripsi singkat 2–3 baris, serta 2 tombol sejajar:
  1. Primary: `#EC1C7A` (sudut membulat `8px–10px`, teks putih tebal).
  2. Secondary: `#1D63ED` (sudut membulat `8px–10px`, teks putih tebal).

### C. Kartu Game (Game Card)
* Latar `#121432`, border `1.5px solid #242856`, `border-radius: 12px`, `padding: 16px`.
* Efek *hover*: border berubah menjadi `#22D3EE` (cyan) atau `#EC1C7A` (pink) dengan *box-shadow* tipis (`0 0 18px rgba(34, 211, 238, 0.2)`).
* **Elemen Wajib di Kartu Game:**
  1. **Thumbnail** rasio `16:9` atau `1:1` (sudut `8px`).
  2. **Judul Game** & nama pembuat (opsional).
  3. **Deskripsi Singkat** (maks 2 baris, *truncate* jika panjang).
  4. **Baris Badge/Tag:** Genre (*Puzzle*, *Action*, dll.), label mode (**Multiplayer Online** / **Solo**), dan label **BARU** jika baru diupload.
  5. **Baris Statistik:** Ikon play + jumlah dimainkan (contoh: `1.240 dimainkan`) & bintang rating (contoh: `4.8`).
  6. **Tombol `PLAY NOW`** berwarna `#EC1C7A`.

### D. Kategori / Browse by Genre
* Deretan kartu kotak simetris (`Action`, `Adventure`, `Puzzle`, `Platformer`, `RPG`, `Sports`, `Racing`).
* Masing-masing memiliki ikon dengan warna neon khasnya di tengah dan label *uppercase* di bawahnya.

### E. Panel Admin (`/admin`)
* Tetap memakai tema gelap `#09091B` / `#121432` yang konsisten, namun lebih minimalis & fokus pada produktivitas:
  * Font `Chakra Petch` untuk judul dan `Inter` untuk tabel/form.
  * Form upload file `.html` dengan area *drag & drop* berbingkai garis putus-putus (*dashed border*) `#22D3EE`.
  * Tombol status toggle *Published* (hijau limau) vs *Draft* (kuning/oranye).

---

## 5. Responsivitas (Breakpoints)
* **Mobile (`< 640px`):** Grid kartu 1 kolom, kategori *Browse by Genre* bisa *horizontal scroll* atau 2 kolom, tombol Hero bertumpuk vertikal.
* **Tablet (`640px – 1024px`):** Grid kartu 2 kolom, *Featured Game* dan *Quick Links* bertumpuk atau 2 kolom proporsional.
* **Desktop (`> 1024px`):** Lebar konten maksimal `1200px` (`max-w-6xl` atau `max-w-7xl`), rata tengah.