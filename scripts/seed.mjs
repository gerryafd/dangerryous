// ============================================================
// Seed data demo Dangerryous Game Arcade
// ------------------------------------------------------------
// Pemakaian:
//   1. Isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
//      SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD di .env.local
//   2. (Disarankan) Kosongkan tabel `games` di Supabase dulu.
//   3. npm run seed
//
// Script login sebagai admin (Supabase Auth), lalu mengunggah file .html +
// thumbnail (SVG dikonversi ke PNG 1280x720 dengan sharp) ke Storage dan
// menambahkan barisnya ke tabel `games` (termasuk high score demo bila ada di
// manifest). Slug yang sudah ada akan dilewati, jadi script aman dijalankan ulang.
// ============================================================
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const { loadEnvConfig } = nextEnv;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SEED_DIR = path.join(ROOT, "supabase", "seed");
const MAX_HTML_BYTES = 5 * 1024 * 1024;
const MAX_THUMB_BYTES = 5 * 1024 * 1024;
const FILES_BUCKET = "game-files";
const THUMBS_BUCKET = "game-thumbnails";

loadEnvConfig(ROOT, false, { info: () => {}, error: console.error });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "";

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

if (!/^https?:\/\//.test(SUPABASE_URL) || SUPABASE_ANON_KEY.length < 20) {
  fail(
    "NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY belum diisi di .env.local.\n  Salin .env.example menjadi .env.local lalu isi nilainya (lihat README.md).",
  );
}
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  fail(
    "SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD belum diisi di .env.local.\n  Gunakan akun admin yang sudah kamu buat di Supabase → Authentication → Users.",
  );
}

function friendlyAuthError(message) {
  const m = String(message).toLowerCase();
  if (m.includes("invalid login credentials")) return "Email atau password admin salah.";
  if (m.includes("email not confirmed")) return "Email admin belum dikonfirmasi di Supabase Auth.";
  if (m.includes("failed to fetch") || m.includes("fetch failed")) return "Tidak bisa terhubung ke Supabase. Periksa URL proyek & koneksi internet.";
  return message;
}

function resolveInside(base, relative) {
  const target = path.resolve(base, relative);
  if (target !== base && !target.startsWith(base + path.sep)) {
    throw new Error(`Path tidak aman di manifest: ${relative}`);
  }
  return target;
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

console.log("\n🔐 Login sebagai admin seed...");
const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
  email: ADMIN_EMAIL,
  password: ADMIN_PASSWORD,
});
if (authError || !authData?.session) {
  fail(`Login admin gagal: ${friendlyAuthError(authError?.message ?? "Sesi tidak dibuat.")}`);
}
console.log(`   ✓ Masuk sebagai ${authData.user?.email ?? ADMIN_EMAIL}`);

// Pastikan sesi terpasang di client untuk request selanjutnya.
await supabase.auth.setSession({
  access_token: authData.session.access_token,
  refresh_token: authData.session.refresh_token,
});

const manifestPath = path.join(SEED_DIR, "manifest.json");
if (!existsSync(manifestPath)) fail("File supabase/seed/manifest.json tidak ditemukan.");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const games = Array.isArray(manifest.games) ? manifest.games : [];
if (!games.length) fail("Manifest seed tidak berisi game.");

// Ambil slug yang sudah ada supaya seed idempoten.
const { data: existingRows, error: existingError } = await supabase
  .from("games")
  .select("slug, is_featured, is_published");
if (existingError) fail(`Gagal membaca tabel games: ${existingError.message}`);
const existingSlugs = new Set((existingRows ?? []).map((row) => row.slug));
const existingFeatured = (existingRows ?? []).filter((row) => row.is_featured);
if (existingFeatured.length) {
  console.log(
    "   ℹ Sudah ada game unggulan di database; game unggulan dari seed akan menggantikannya.",
  );
}

const summary = { inserted: 0, skipped: 0, failed: 0, featured: null, firstError: null };

for (const game of games) {
  const label = `${game.title ?? game.slug} (${game.slug})`;

  if (existingSlugs.has(game.slug)) {
    console.log(`⏭  Lewati  ${label} — slug sudah ada.`);
    summary.skipped++;
    continue;
  }

  const uploaded = [];
  try {
    // ---------- 1) Baca & validasi file HTML ----------
    const htmlPath = resolveInside(SEED_DIR, game.html);
    if (!/\.html?$/i.test(htmlPath)) throw new Error("File game harus berekstensi .html.");
    const htmlBuffer = await readFile(htmlPath);
    if (htmlBuffer.length === 0) throw new Error("File game kosong (0 byte).");
    if (htmlBuffer.length > MAX_HTML_BYTES) throw new Error("Ukuran file game lebih dari 5 MB.");

    // ---------- 2) Render thumbnail SVG → PNG 1280x720 ----------
    let thumbBuffer = null;
    if (game.thumbnail) {
      const thumbPath = resolveInside(SEED_DIR, game.thumbnail);
      const svgBuffer = await readFile(thumbPath);
      thumbBuffer = await sharp(svgBuffer, { density: 144 })
        .resize(1280, 720, { fit: "cover" })
        .png({ compressionLevel: 9, quality: 90 })
        .toBuffer();
      if (thumbBuffer.length > MAX_THUMB_BYTES) {
        throw new Error("Ukuran thumbnail hasil konversi lebih dari 5 MB.");
      }
    }

    // ---------- 2b) Validasi high score demo (opsional) ----------
    let highScore = null;
    let highScoreHolder = null;
    if (game.highScore !== undefined && game.highScore !== null) {
      highScore = Number(game.highScore);
      highScoreHolder = String(game.highScoreHolder ?? "").replace(/\s+/g, " ").trim();
      if (!Number.isInteger(highScore) || highScore <= 0 || highScore > 1_000_000_000) {
        throw new Error("highScore di manifest harus bilangan bulat 1–1.000.000.000.");
      }
      if (highScoreHolder.length < 1 || highScoreHolder.length > 20) {
        throw new Error("highScoreHolder di manifest harus 1–20 karakter.");
      }
    }

    // ---------- 3) Upload ke Supabase Storage ----------
    const id = randomUUID();
    const stamp = Date.now();
    const htmlObjectPath = `${id}/game-${stamp}.html`;

    const { error: htmlUploadError } = await supabase.storage
      .from(FILES_BUCKET)
      .upload(htmlObjectPath, new Blob([htmlBuffer], { type: "text/html" }), {
        contentType: "text/html",
        cacheControl: "3600",
        upsert: false,
      });
    if (htmlUploadError) throw new Error(`Upload file game gagal: ${htmlUploadError.message}`);
    uploaded.push({ bucket: FILES_BUCKET, objectPath: htmlObjectPath });
    const htmlUrl = supabase.storage.from(FILES_BUCKET).getPublicUrl(htmlObjectPath).data.publicUrl;

    let thumbUrl = null;
    if (thumbBuffer) {
      const thumbObjectPath = `${id}/thumb-${stamp}.png`;
      const { error: thumbUploadError } = await supabase.storage
        .from(THUMBS_BUCKET)
        .upload(thumbObjectPath, new Blob([thumbBuffer], { type: "image/png" }), {
          contentType: "image/png",
          cacheControl: "3600",
          upsert: false,
        });
      if (thumbUploadError) throw new Error(`Upload thumbnail gagal: ${thumbUploadError.message}`);
      uploaded.push({ bucket: THUMBS_BUCKET, objectPath: thumbObjectPath });
      thumbUrl = supabase.storage.from(THUMBS_BUCKET).getPublicUrl(thumbObjectPath).data.publicUrl;
    }

    // ---------- 4) Insert baris game ----------
    const createdAt = new Date(Date.now() - Number(game.ageDays ?? 0) * 86_400_000).toISOString();
    const { error: insertError } = await supabase.from("games").insert({
      id,
      title: game.title,
      slug: game.slug,
      creator: game.creator ?? "Dangerryous",
      description: game.description,
      genre: game.genre,
      mode: game.mode,
      html_url: htmlUrl,
      thumbnail_url: thumbUrl,
      is_featured: Boolean(game.featured),
      is_published: Boolean(game.published),
      play_count: Number(game.playCount ?? 0),
      rating: Number(game.rating ?? 0),
      high_score: highScore,
      high_score_holder: highScoreHolder,
      high_score_at: highScore !== null ? new Date().toISOString() : null,
      created_at: createdAt,
    });
    if (insertError) throw new Error(`Insert ke tabel games gagal: ${insertError.message}`);

    summary.inserted++;
    if (game.featured && game.published) summary.featured = game.title;
    const tags = [game.genre, game.mode, game.published ? "Publik" : "Draft", game.featured ? "Featured" : null]
      .filter(Boolean)
      .join(" · ");
    const scoreTag = highScore !== null ? ` · HS ${highScore} (${highScoreHolder})` : "";
    console.log(`✓ Tambah  ${label} — ${tags}${scoreTag}`);
  } catch (err) {
    summary.failed++;
    const message = err instanceof Error ? err.message : String(err);
    if (!summary.firstError) summary.firstError = message;
    console.error(`✖ Gagal   ${label} — ${message}`);

    // Rollback file yang sudah terlanjur diunggah untuk game ini.
    for (const item of uploaded) {
      try {
        await supabase.storage.from(item.bucket).remove([item.objectPath]);
      } catch {
        /* abaikan */
      }
    }
  }
}

console.log("\n──────────────────────────────────────────────");
console.log(`Selesai: ${summary.inserted} ditambahkan, ${summary.skipped} dilewati, ${summary.failed} gagal.`);
if (summary.featured) console.log(`Featured Game: ${summary.featured}`);
if (summary.inserted > 0) {
  console.log("\nLangkah berikutnya:");
  console.log("  • npm run dev  → buka http://localhost:3000");
  console.log(`  • Panel admin  → http://localhost:3000/admin (login: ${ADMIN_EMAIL})`);
  console.log("  • Game contoh dengan mode Multiplayer Online: /play/dr-puzzle-duo");
}
if (summary.failed > 0) {
  console.error(`\nAda ${summary.failed} game yang gagal di-seed.${summary.firstError ? ` Error pertama: ${summary.firstError}` : ""}`);
  console.error("Pastikan migration SQL sudah dijalankan dan akun email terdaftar sebagai admin.");
  process.exit(1);
}
console.log("");
