"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  TriangleAlert,
} from "lucide-react";
import { ArcadeLogo } from "@/components/ui/ArcadeLogo";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";

type Status = "checking" | "ready" | "invalid" | "done";

/**
 * Halaman tujuan link "Lupa Password" dari email Supabase:
 * /admin/reset-password?code=... (PKCE) atau #access_token=...&type=recovery (implicit).
 * Client dibuat dengan flowType "implicit" sehingga link tetap jalan walau dibuka
 * di browser/perangkat berbeda.
 */
export default function ResetPasswordPage() {
  const [status, setStatus] = useState<Status>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setStatus("invalid");
      return;
    }

    const url = new URL(window.location.href);
    const hashParams = new URLSearchParams(url.hash.replace(/^#/, ""));
    const hasErrorParam = Boolean(
      url.searchParams.get("error") ||
        url.searchParams.get("error_code") ||
        hashParams.get("error") ||
        hashParams.get("error_code"),
    );
    if (hasErrorParam) {
      setStatus("invalid");
      return;
    }

    const supabase = getSupabase();
    let active = true;

    const markReady = () => {
      if (active) setStatus((prev) => (prev === "done" ? prev : "ready"));
    };

    // Token recovery di URL hash diproses otomatis oleh supabase-js (detectSessionInUrl).
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
        markReady();
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) markReady();
    });

    const timer = window.setTimeout(() => {
      if (active) setStatus((prev) => (prev === "checking" ? "invalid" : prev));
    }, 5000);

    return () => {
      active = false;
      window.clearTimeout(timer);
      sub.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    setError(null);

    if (password.length < 8) {
      setError("Password baru minimal 8 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi password tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const supabase = getSupabase();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        const msg = updateError.message.toLowerCase();
        if (msg.includes("should be different") || msg.includes("same password")) {
          setError("Password baru harus berbeda dari password lama.");
        } else if (msg.includes("should be at least")) {
          setError("Password terlalu pendek.");
        } else if (msg.includes("weak")) {
          setError("Password terlalu lemah. Gunakan kombinasi yang lebih kuat.");
        } else {
          setError(`Gagal mengubah password: ${updateError.message}`);
        }
        return;
      }

      // Selesaikan sesi recovery, lalu minta admin login ulang dengan password baru.
      try {
        await supabase.auth.signOut();
      } catch {
        /* ignore */
      }
      setPassword("");
      setConfirm("");
      setStatus("done");
    } catch (err) {
      setError(
        err instanceof Error ? `Gagal mengubah password: ${err.message}` : "Terjadi kesalahan. Coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-void px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(29,99,237,0.28),transparent_70%)]"
      />

      <div className="relative w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <ArcadeLogo className="h-12 w-auto" />
          <p className="mt-3 font-display text-xl font-bold tracking-[0.05em] text-white">
            DANGERRYOUS
          </p>
          <p className="mt-1 font-display text-[11px] font-bold uppercase tracking-[0.32em] text-neon-pink">
            Admin Panel
          </p>
        </div>

        <div className="rounded-2xl border-[1.5px] border-stroke bg-panel p-6 shadow-[0_24px_60px_rgba(0,0,0,0.55)] sm:p-8">
          {status === "checking" && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <Loader2 size={30} className="animate-spin text-neon-cyan" aria-hidden="true" />
              <p className="text-sm text-tsecondary">Memeriksa link reset password...</p>
            </div>
          )}

          {status === "invalid" && (
            <div className="text-center">
              <TriangleAlert size={38} className="mx-auto text-neon-yellow" aria-hidden="true" />
              <h1 className="mt-4 font-display text-xl font-bold text-white">
                Link tidak valid atau kedaluwarsa
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-tsecondary">
                Link reset password hanya bisa dipakai sekali dan berlaku terbatas. Minta link baru
                dari halaman login.
              </p>
              <a
                href="/admin"
                className="btn-arcade mt-5 inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-white hover:bg-[#ff2f8c]"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Ke Halaman Login
              </a>
            </div>
          )}

          {status === "done" && (
            <div className="text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-neon-lime/50 bg-neon-lime/10">
                <Check size={28} className="text-neon-lime" aria-hidden="true" />
              </span>
              <h1 className="mt-4 font-display text-xl font-bold text-white">
                Password berhasil diubah
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-tsecondary">
                Silakan masuk kembali dengan password baru kamu.
              </p>
              <a
                href="/admin?reset=1"
                className="btn-arcade mt-5 inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-white hover:bg-[#ff2f8c]"
              >
                Ke Halaman Login
              </a>
            </div>
          )}

          {status === "ready" && (
            <>
              <p className="font-display text-[11px] font-bold uppercase tracking-[0.22em] text-neon-cyan">
                Reset Password
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold text-white">Buat Password Baru</h1>
              <p className="mt-1.5 text-sm text-tsecondary">
                Masukkan password baru untuk akun admin kamu (minimal 8 karakter).
              </p>

              <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4" noValidate>
                <div>
                  <label htmlFor="new-password" className="field-label">
                    Password Baru
                  </label>
                  <div className="relative">
                    <Lock
                      size={16}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tmuted"
                    />
                    <input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Minimal 8 karakter"
                      disabled={loading}
                      className="field-input pl-10 pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-tmuted transition-colors hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff size={16} aria-hidden="true" />
                      ) : (
                        <Eye size={16} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="confirm-password" className="field-label">
                    Konfirmasi Password Baru
                  </label>
                  <div className="relative">
                    <Lock
                      size={16}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tmuted"
                    />
                    <input
                      id="confirm-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={confirm}
                      onChange={(event) => setConfirm(event.target.value)}
                      placeholder="Ulangi password baru"
                      disabled={loading}
                      className="field-input pl-10"
                    />
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-neon-pink/50 bg-neon-pink/10 px-3.5 py-3 text-sm leading-relaxed text-[#ffd3e4]"
                  >
                    <TriangleAlert
                      size={17}
                      className="mt-0.5 shrink-0 text-neon-pink"
                      aria-hidden="true"
                    />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-arcade mt-1 inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-white shadow-[0_0_22px_rgba(236,28,122,0.3)] hover:bg-[#ff2f8c]"
                >
                  {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                  {loading ? "Menyimpan..." : "Simpan Password Baru"}
                </button>
              </form>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-tmuted">
          <a href="/admin" className="transition-colors hover:text-white">
            ← Kembali ke halaman login
          </a>
        </p>
      </div>
    </div>
  );
}
