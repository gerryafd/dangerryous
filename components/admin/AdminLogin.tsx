"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  TriangleAlert,
} from "lucide-react";
import { ArcadeLogo } from "@/components/ui/ArcadeLogo";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";

function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Email atau password salah.";
  if (m.includes("email not confirmed"))
    return "Email belum dikonfirmasi. Konfirmasi dulu lewat email dari Supabase.";
  if (m.includes("failed to fetch") || m.includes("networkerror") || m.includes("load failed"))
    return "Tidak dapat terhubung ke server Supabase. Periksa koneksi internet.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.";
  if (m.includes("for security purposes"))
    return "Terlalu cepat. Tunggu beberapa detik lalu coba lagi.";
  if (m.includes("password should be")) return "Password terlalu lemah (minimal 6 karakter).";
  return message;
}

export function AdminLogin() {
  const [view, setView] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [forgotSent, setForgotSent] = useState(false);

  // Pesan setelah reset password berhasil (?reset=1).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("reset") === "1") {
      setInfo("Password berhasil diperbarui. Silakan masuk dengan password baru.");
    }
  }, []);

  const switchView = (next: "login" | "forgot") => {
    setView(next);
    setError(null);
    setInfo(null);
    setForgotSent(false);
  };

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    setError(null);
    setInfo(null);

    if (!email.trim() || !password) {
      setError("Email dan password wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const { error: signInError } = await getSupabase().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) setError(friendlyAuthError(signInError.message));
      // Jika sukses, onAuthStateChange di AdminApp otomatis membuka dashboard.
    } catch (err) {
      setError(friendlyAuthError(err instanceof Error ? err.message : "Terjadi kesalahan."));
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    setError(null);
    setInfo(null);

    const target = email.trim();
    if (!target) {
      setError("Masukkan email admin terlebih dahulu.");
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await getSupabase().auth.resetPasswordForEmail(target, {
        redirectTo: `${window.location.origin}/admin/reset-password`,
      });
      if (resetError) {
        setError(friendlyAuthError(resetError.message));
      } else {
        setForgotSent(true);
        setInfo(
          "Jika email terdaftar, link reset password sudah dikirim. Cek inbox atau folder spam.",
        );
      }
    } catch (err) {
      setError(friendlyAuthError(err instanceof Error ? err.message : "Terjadi kesalahan."));
    } finally {
      setLoading(false);
    }
  };

  const isForgot = view === "forgot";

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-void px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(29,99,237,0.28),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-[radial-gradient(50%_100%_at_50%_100%,rgba(236,28,122,0.14),transparent_70%)]"
      />

      <div className="relative w-full max-w-md">
        {/* Brand */}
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
          {!isSupabaseConfigured ? (
            <div className="text-center">
              <TriangleAlert size={38} className="mx-auto text-neon-yellow" aria-hidden="true" />
              <h1 className="mt-4 font-display text-xl font-bold text-white">
                Supabase belum dikonfigurasi
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-tsecondary">
                Isi <code className="text-neon-cyan">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
                <code className="text-neon-cyan">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> di{" "}
                <code className="text-neon-cyan">.env.local</code> (lokal) atau di Environment
                Variables Cloudflare Pages, lalu build ulang. Lihat <code>README.md</code> untuk
                panduan lengkap.
              </p>
            </div>
          ) : isForgot ? (
            <>
              <button
                type="button"
                onClick={() => switchView("login")}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-tsecondary transition-colors hover:text-white"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                Kembali ke login
              </button>

              <h1 className="mt-4 font-display text-2xl font-bold text-white">Lupa Password</h1>
              <p className="mt-1.5 text-sm leading-relaxed text-tsecondary">
                Masukkan email admin. Kami akan mengirim link untuk mengatur ulang password ke
                email tersebut.
              </p>

              <form onSubmit={handleForgot} className="mt-6 flex flex-col gap-4" noValidate>
                <div>
                  <label htmlFor="forgot-email" className="field-label">
                    Email Admin
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tmuted"
                    />
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="admin@dangerryous.com"
                      disabled={loading || forgotSent}
                      className="field-input pl-10"
                    />
                  </div>
                </div>

                {error && <AlertBox>{error}</AlertBox>}
                {info && <InfoBox>{info}</InfoBox>}

                {forgotSent ? (
                  <button
                    type="button"
                    onClick={() => switchView("login")}
                    className="btn-arcade inline-flex w-full items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-neon-cyan/70 px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-white hover:bg-neon-cyan/10"
                  >
                    <ArrowLeft size={16} aria-hidden="true" />
                    Kembali ke Login
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-arcade inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-white shadow-[0_0_22px_rgba(236,28,122,0.3)] hover:bg-[#ff2f8c]"
                  >
                    {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                    {loading ? "Mengirim..." : "Kirim Link Reset"}
                  </button>
                )}
              </form>
            </>
          ) : (
            <>
              <p className="font-display text-[11px] font-bold uppercase tracking-[0.22em] text-neon-cyan">
                Admin Area
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold text-white">Admin Login</h1>
              <p className="mt-1.5 text-sm text-tsecondary">
                Masuk untuk mengelola katalog game.
              </p>

              <form onSubmit={handleLogin} className="mt-6 flex flex-col gap-4" noValidate>
                <div>
                  <label htmlFor="admin-email" className="field-label">
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tmuted"
                    />
                    <input
                      id="admin-email"
                      type="email"
                      required
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="admin@dangerryous.com"
                      disabled={loading}
                      className="field-input pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-password" className="field-label">
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      size={16}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tmuted"
                    />
                    <input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="••••••••"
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

                {error && <AlertBox>{error}</AlertBox>}
                {info && <InfoBox>{info}</InfoBox>}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-arcade mt-1 inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-white shadow-[0_0_22px_rgba(236,28,122,0.3)] hover:bg-[#ff2f8c]"
                >
                  {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                  {loading ? "Memproses..." : "Masuk"}
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-tmuted">
                  <Lock size={12} aria-hidden="true" />
                  Khusus admin terdaftar
                </span>
                <button
                  type="button"
                  onClick={() => switchView("forgot")}
                  className="text-xs font-semibold text-tsecondary underline decoration-tmuted/50 underline-offset-4 transition-colors hover:text-white"
                >
                  Lupa password?
                </button>
              </div>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-tmuted">
          <a href="/" className="transition-colors hover:text-white">
            ← Kembali ke Dangerryous Game Arcade
          </a>
        </p>
      </div>
    </div>
  );
}

function AlertBox({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-lg border border-neon-pink/50 bg-neon-pink/10 px-3.5 py-3 text-sm leading-relaxed text-[#ffd3e4]"
    >
      <TriangleAlert size={17} className="mt-0.5 shrink-0 text-neon-pink" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

function InfoBox({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-lg border border-neon-lime/40 bg-neon-lime/10 px-3.5 py-3 text-sm leading-relaxed text-[#dcffb8]"
    >
      <Check size={17} className="mt-0.5 shrink-0 text-neon-lime" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
