// ============================================================
// Helper high score & leaderboard Dangerryous Game Arcade
// ------------------------------------------------------------
// Protokol game → player (iframe):
//   window.parent.postMessage({ type: "dangerryous:score", score: 123 }, "*")
// Player memvalidasi pesan (event.source harus iframe game), membandingkan
// dengan high score di database, lalu menampilkan form nama pemain bila skor
// tersebut memecahkan rekor. Skor akhir disimpan lewat RPC submit_high_score.
// ============================================================

/** Tipe pesan postMessage yang dikirim game saat skor akhirnya diketahui. */
export const SCORE_MESSAGE_TYPE = "dangerryous:score";

/** localStorage: mengingat nama pemain terakhir agar tidak perlu diketik ulang. */
export const PLAYER_NAME_STORAGE_KEY = "dangerryous:player-name";

export const MAX_PLAYER_NAME_LENGTH = 20;
/** Batas atas skor (sama dengan constraint database). */
export const MAX_SCORE = 1_000_000_000;

export type HighScoreInfo = {
  score: number;
  holder: string | null;
};

/** Data high score dari baris tabel games (null jika belum ada). */
export function highScoreOf(
  game: { high_score?: number | null; high_score_holder?: string | null } | null | undefined,
): HighScoreInfo | null {
  if (!game) return null;
  const score = Number(game.high_score ?? 0);
  if (!Number.isFinite(score) || score <= 0) return null;
  return {
    score: Math.min(MAX_SCORE, Math.floor(score)),
    holder: game.high_score_holder?.trim() || null,
  };
}

/** "  budi   santoso " -> "budi santoso" */
export function normalizePlayerName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

/** Pesan error (bahasa Inggris, untuk UI publik) atau null jika nama valid. */
export function validatePlayerName(raw: string): string | null {
  const name = normalizePlayerName(raw);
  if (!name) return "Enter your name first.";
  if (name.length > MAX_PLAYER_NAME_LENGTH) {
    return `Keep it to ${MAX_PLAYER_NAME_LENGTH} characters or fewer.`;
  }
  // eslint-disable-next-line no-control-regex
  if (/[<>\u0000-\u001f\u007f]/.test(name)) {
    return "That name contains characters we can't use. Try letters, numbers or spaces.";
  }
  return null;
}

/** 1240 -> "1,240" */
export function formatScore(score: number | null | undefined): string {
  const n = Number(score ?? 0);
  if (!Number.isFinite(n)) return "0";
  return Math.max(0, Math.floor(n)).toLocaleString("en-US");
}

/** Ambil skor dari pesan postMessage game; null jika bukan pesan skor yang valid. */
export function parseScoreMessage(data: unknown): number | null {
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  if (record.type !== SCORE_MESSAGE_TYPE) return null;
  const raw = typeof record.score === "number" ? record.score : Number(record.score);
  if (!Number.isFinite(raw)) return null;
  const score = Math.floor(raw);
  if (score <= 0 || score > MAX_SCORE) return null;
  return score;
}
