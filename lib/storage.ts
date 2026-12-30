import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

export const GAME_FILES_BUCKET = "game-files";
export const GAME_THUMBNAILS_BUCKET = "game-thumbnails";

export const MAX_HTML_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_THUMB_BYTES = 5 * 1024 * 1024; // 5 MB

/** Ambil path objek Storage dari public URL Supabase. */
export function storagePathFromPublicUrl(
  url: string | null | undefined,
  bucket: string,
): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const raw = url.slice(idx + marker.length).split("?")[0];
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export type ThumbnailExt = "png" | "jpg" | "webp";

export function thumbnailExtension(file: File): ThumbnailExt {
  const name = file.name.toLowerCase();
  if (file.type === "image/png" || name.endsWith(".png")) return "png";
  if (file.type === "image/webp" || name.endsWith(".webp")) return "webp";
  return "jpg";
}

export function thumbnailContentType(ext: ThumbnailExt): string {
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  return "image/jpeg";
}

export function validateHtmlFile(file: File): string | null {
  if (!/\.html?$/i.test(file.name)) return "File game harus berekstensi .html.";
  if (file.size === 0) return "File game kosong (0 byte).";
  if (file.size > MAX_HTML_BYTES) return "Ukuran file game maksimal 5 MB.";
  return null;
}

export function validateThumbnailFile(file: File): string | null {
  const okType = ["image/png", "image/jpeg", "image/webp"].includes(file.type);
  const okName = /\.(png|jpe?g|webp)$/i.test(file.name);
  if (!okType && !okName) return "Thumbnail harus berekstensi .png, .jpg, atau .webp.";
  if (file.size === 0) return "File thumbnail kosong (0 byte).";
  if (file.size > MAX_THUMB_BYTES) return "Ukuran thumbnail maksimal 5 MB.";
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

/** Hapus objek Storage berdasarkan public URL (fire-and-forget, error hanya di-log). */
export async function removeStorageObjectByUrl(
  supabase: SupabaseClient<Database>,
  bucket: string,
  url: string | null | undefined,
): Promise<void> {
  const path = storagePathFromPublicUrl(url, bucket);
  if (!path) return;
  try {
    const { error } = await supabase.storage.from(bucket).remove([path]);
    if (error) console.warn(`[storage] gagal menghapus ${bucket}/${path}:`, error.message);
  } catch (err) {
    console.warn(`[storage] gagal menghapus ${bucket}/${path}:`, err);
  }
}
