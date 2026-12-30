import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

// NEXT_PUBLIC_* di-inline saat build oleh Next.js.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured =
  /^https?:\/\//.test(supabaseUrl) && supabaseAnonKey.length > 20;

let browserClient: SupabaseClient<Database> | null = null;

/**
 * Supabase client untuk browser (anon key + RLS).
 * Dibuat lazy supaya proses prerender/static export tidak gagal
 * ketika environment variable belum diisi.
 */
export function getSupabase(): SupabaseClient<Database> {
  if (!isSupabaseConfigured) {
    throw new Error(
      "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local (lihat README.md).",
    );
  }
  if (!browserClient) {
    browserClient = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        // Link reset password dari email memakai token di URL hash, sehingga tetap
        // berfungsi walau link dibuka di browser/perangkat berbeda dari saat meminta reset.
        flowType: "implicit",
      },
    });
  }
  return browserClient;
}
