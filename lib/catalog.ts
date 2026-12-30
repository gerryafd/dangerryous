import { highScoreOf } from "@/lib/highscore";
import type { Game } from "@/lib/supabase/types";

export const GENRES = [
  "Action",
  "Adventure",
  "Puzzle",
  "Platformer",
  "RPG",
  "Sports",
  "Racing",
] as const;

export type Genre = (typeof GENRES)[number];

export const MODES = ["Solo", "Multiplayer Online", "Solo & Multiplayer Online"] as const;

export type GameMode = (typeof MODES)[number];

export const MODE_FILTERS = ["all", "solo", "multiplayer"] as const;
export type ModeFilter = (typeof MODE_FILTERS)[number];

export type SortKey = "newest" | "top" | "popular" | "az";

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "top", label: "Top Rated" },
  { key: "popular", label: "Most Played" },
  { key: "az", label: "Title A–Z" },
];

/** Warna neon khas tiap genre (lihat design.md). */
export const GENRE_META: Record<Genre, { color: string }> = {
  Action: { color: "#EC1C7A" },
  Adventure: { color: "#7CFC00" },
  Puzzle: { color: "#22D3EE" },
  Platformer: { color: "#FFC700" },
  RPG: { color: "#9D4EDD" },
  Sports: { color: "#F59E0B" },
  Racing: { color: "#38BDF8" },
};

export function isGenre(value: string): value is Genre {
  return (GENRES as readonly string[]).includes(value);
}

export function isGameMode(value: string): value is GameMode {
  return (MODES as readonly string[]).includes(value);
}

export function genreColor(genre: string): string {
  return isGenre(genre) ? GENRE_META[genre].color : "#22D3EE";
}

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** "Dr. Puzzle Duo!" -> "dr-puzzle-duo" */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/g, "");
}

/** 1240 -> "1,240", 12400 -> "12K", 1500000 -> "1.5M" */
export function formatPlayCount(count: number): string {
  const n = Number.isFinite(count) ? Math.max(0, count) : 0;
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
  }
  if (n >= 10_000) return `${Math.round(n / 1000)}K`;
  return n.toLocaleString("en-US");
}

const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** Badge NEW! otomatis untuk game yang diupload < 7 hari yang lalu. */
export function isNewGame(createdAt: string, now: number = Date.now()): boolean {
  const t = new Date(createdAt).getTime();
  if (Number.isNaN(t)) return false;
  return now - t < NEW_WINDOW_MS;
}

export function hasMultiplayer(mode: string): boolean {
  return /multiplayer/i.test(mode);
}

export function isSoloOnly(mode: string): boolean {
  return !hasMultiplayer(mode);
}

/** Rating 0 dianggap belum ada rating. */
export function formatRating(rating: number | null | undefined): string {
  const n = Number(rating ?? 0);
  return Number.isFinite(n) && n > 0 ? n.toFixed(1) : "—";
}

export function playHref(slug: string): string {
  return `/play/${slug}`;
}

function timeValue(iso: string): number {
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? 0 : t;
}

/** Rating tertinggi dulu, lalu play_count, lalu terbaru. */
export function compareTopRated(a: Game, b: Game): number {
  return (
    (b.rating ?? 0) - (a.rating ?? 0) ||
    (b.play_count ?? 0) - (a.play_count ?? 0) ||
    timeValue(b.created_at) - timeValue(a.created_at)
  );
}

export function compareNewest(a: Game, b: Game): number {
  return timeValue(b.created_at) - timeValue(a.created_at);
}

export function sortGames(games: Game[], sort: SortKey): Game[] {
  const list = [...games];
  switch (sort) {
    case "top":
      return list.sort(compareTopRated);
    case "popular":
      return list.sort((a, b) => (b.play_count ?? 0) - (a.play_count ?? 0) || compareTopRated(a, b));
    case "az":
      return list.sort((a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }));
    case "newest":
    default:
      return list.sort(compareNewest);
  }
}

export function topRatedGames(games: Game[], limit = 3): Game[] {
  return [...games].sort(compareTopRated).slice(0, limit);
}

export function latestGames(games: Game[], limit = 3): Game[] {
  return [...games].sort(compareNewest).slice(0, limit);
}

/** Leaderboard: high score tertinggi dulu, lalu judul A–Z; game tanpa high score di bawah. */
export function leaderboardGames(games: Game[]): Game[] {
  return [...games].sort((a, b) => {
    const scoreA = highScoreOf(a)?.score ?? 0;
    const scoreB = highScoreOf(b)?.score ?? 0;
    if (scoreA !== scoreB) return scoreB - scoreA;
    return a.title.localeCompare(b.title, "en", { sensitivity: "base" });
  });
}
