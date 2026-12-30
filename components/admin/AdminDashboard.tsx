"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  Check,
  Crown,
  ExternalLink,
  Gamepad2,
  Loader2,
  LogOut,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { GenreBadge, ModeBadges } from "@/components/ui/Badges";
import { GameThumb } from "@/components/ui/GameThumb";
import { ArcadeLogo } from "@/components/ui/ArcadeLogo";
import { formatPlayCount, formatRating } from "@/lib/catalog";
import {
  GAME_FILES_BUCKET,
  GAME_THUMBNAILS_BUCKET,
  removeStorageObjectByUrl,
} from "@/lib/storage";
import { getSupabase } from "@/lib/supabase/client";
import type { Game } from "@/lib/supabase/types";
import { GameFormModal } from "./GameFormModal";

type Toast = { id: number; type: "success" | "error"; message: string };
type ModalState = { mode: "create" } | { mode: "edit"; game: Game } | null;

const STAT_ICON_BUTTON =
  "btn-arcade inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-stroke bg-void disabled:opacity-50";

export function AdminDashboard({ session }: { session: Session }) {
  const supabase = getSupabase();

  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [deleting, setDeleting] = useState<Game | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const showToast = useCallback((type: Toast["type"], message: string) => {
    setToast({ id: Date.now(), type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadGames = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setLoading(true);
      setLoadError(null);
      try {
        const { data, error } = await supabase
          .from("games")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) {
          setLoadError(error.message);
          return;
        }
        setGames(data ?? []);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : "Gagal memuat data.");
      } finally {
        setLoading(false);
      }
    },
    [supabase],
  );

  useEffect(() => {
    void loadGames(true);
  }, [loadGames]);

  const stats = useMemo(() => {
    const total = games.length;
    const published = games.filter((game) => game.is_published).length;
    const totalPlays = games.reduce((sum, game) => sum + (Number(game.play_count) || 0), 0);
    return { total, published, drafts: total - published, totalPlays };
  }, [games]);

  const statCards = [
    { label: "Total Game", value: stats.total.toLocaleString("id-ID"), icon: Gamepad2, color: "#22D3EE" },
    { label: "Game Publik", value: stats.published.toLocaleString("id-ID"), icon: Check, color: "#7CFC00" },
    { label: "Game Draft", value: stats.drafts.toLocaleString("id-ID"), icon: Pencil, color: "#F59E0B" },
    { label: "Total Plays", value: stats.totalPlays.toLocaleString("id-ID"), icon: Play, color: "#EC1C7A" },
  ];

  // ---- Toggle cepat: Publish & Featured ----
  const togglePublished = async (game: Game) => {
    if (busyId) return;
    setBusyId(game.id);
    const next = !game.is_published;
    const { error } = await supabase.from("games").update({ is_published: next }).eq("id", game.id);
    setBusyId(null);
    if (error) {
      showToast("error", `Gagal mengubah status "${game.title}": ${error.message}`);
      return;
    }
    await loadGames();
    showToast("success", `"${game.title}" sekarang ${next ? "Publik" : "Draft"}.`);
  };

  const toggleFeatured = async (game: Game) => {
    if (busyId) return;
    setBusyId(game.id);
    const next = !game.is_featured;
    // Trigger DB enforce_single_featured_game otomatis melepas unggulan lain.
    const { error } = await supabase.from("games").update({ is_featured: next }).eq("id", game.id);
    setBusyId(null);
    if (error) {
      showToast("error", `Gagal mengubah status unggulan "${game.title}": ${error.message}`);
      return;
    }
    await loadGames();
    showToast(
      "success",
      next
        ? `"${game.title}" sekarang menjadi Featured Game.`
        : `"${game.title}" tidak lagi menjadi Featured Game.`,
    );
  };

  // ---- Hapus game + file Storage ----
  const confirmDelete = async () => {
    if (!deleting || deleteBusy) return;
    const target = deleting;
    setDeleteBusy(true);

    // 1) Hapus file .html & thumbnail di Storage (best-effort; error hanya di-log).
    await Promise.all([
      removeStorageObjectByUrl(supabase, GAME_FILES_BUCKET, target.html_url),
      removeStorageObjectByUrl(supabase, GAME_THUMBNAILS_BUCKET, target.thumbnail_url),
    ]);

    // 2) Hapus baris di tabel games.
    const { error } = await supabase.from("games").delete().eq("id", target.id);
    setDeleteBusy(false);

    if (error) {
      showToast("error", `Gagal menghapus "${target.title}": ${error.message}`);
      return;
    }

    setDeleting(null);
    await loadGames();
    showToast("success", `"${target.title}" berhasil dihapus.`);
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) showToast("error", `Gagal keluar: ${error.message}`);
  };

  const handleSaved = async (message: string) => {
    setModal(null);
    await loadGames();
    showToast("success", message);
  };

  return (
    <div className="min-h-dvh bg-void">
      {/* ---------- Admin header ---------- */}
      <header className="sticky top-0 z-30 border-b border-line bg-void/95 backdrop-blur supports-[backdrop-filter]:bg-void/85">
        <div className="wrap flex h-16 items-center justify-between gap-3">
          <a href="/admin" className="flex shrink-0 items-center gap-2.5" aria-label="Dashboard admin">
            <ArcadeLogo className="h-9 w-auto" />
            <span className="flex flex-col leading-none">
              <span className="font-display text-base font-bold tracking-[0.04em] text-white sm:text-lg">
                DANGERRYOUS
              </span>
              <span className="mt-1 font-display text-[9px] font-bold uppercase tracking-[0.28em] text-neon-pink sm:text-[10px]">
                Admin Panel
              </span>
            </span>
          </a>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="btn-arcade hidden items-center gap-1.5 rounded-lg border-[1.5px] border-stroke bg-panel px-3 py-2 font-display text-xs font-bold uppercase tracking-[0.08em] text-tsecondary hover:border-neon-cyan hover:text-white sm:inline-flex"
            >
              <ExternalLink size={14} aria-hidden="true" />
              Lihat Situs
            </a>
            <span className="hidden max-w-[200px] truncate text-xs text-tmuted lg:inline">
              {session.user.email}
            </span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="btn-arcade inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-stroke bg-panel px-3 py-2 font-display text-xs font-bold uppercase tracking-[0.08em] text-tsecondary hover:border-neon-pink hover:text-white"
            >
              <LogOut size={14} aria-hidden="true" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="wrap py-7 sm:py-9">
        {/* ---------- Judul + tombol tambah ---------- */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.22em] text-neon-cyan">
              Dashboard
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">
              Katalog Game
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-tmuted">
              Kelola game Dangerryous Game Arcade — tambah game baru, ganti file .html, atur game
              unggulan, publikasi, atau hapus game.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModal({ mode: "create" })}
            className="btn-arcade inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.08em] text-white shadow-[0_0_22px_rgba(236,28,122,0.3)] hover:bg-[#ff2f8c]"
          >
            <Plus size={18} aria-hidden="true" />
            Tambah Game
          </button>
        </div>

        {/* ---------- Statistik ---------- */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {statCards.map(({ label, value, icon: Icon, color }) => (
            <div
              key={label}
              className="rounded-xl border-[1.5px] border-stroke bg-panel p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-tmuted sm:text-xs">
                  {label}
                </p>
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                  style={{ borderColor: `${color}55`, backgroundColor: `${color}14`, color }}
                  aria-hidden="true"
                >
                  <Icon size={17} />
                </span>
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
                {loading ? (
                  <span className="inline-block h-8 w-16 animate-pulse rounded bg-panel-hover" />
                ) : (
                  value
                )}
              </p>
            </div>
          ))}
        </div>

        {/* ---------- Tabel game ---------- */}
        <div className="mt-6 overflow-hidden rounded-xl border-[1.5px] border-stroke bg-panel">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
            <div>
              <h2 className="font-display text-base font-bold text-white sm:text-lg">
                Daftar Game
              </h2>
              <p className="mt-0.5 text-xs text-tmuted">
                {loading ? "Memuat data..." : `${games.length} game terdaftar`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadGames(true)}
              disabled={loading}
              className="btn-arcade inline-flex items-center gap-2 rounded-lg border-[1.5px] border-stroke bg-void px-3 py-2 text-xs font-semibold text-tsecondary hover:border-neon-cyan hover:text-white"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
              Muat Ulang
            </button>
          </div>

          {loading && <TableSkeleton />}

          {!loading && loadError && (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <TriangleAlert size={30} className="text-neon-yellow" aria-hidden="true" />
              <p className="mt-3 font-display text-base font-bold text-white">
                Gagal memuat daftar game
              </p>
              <p className="mt-1 max-w-md break-words text-sm text-tsecondary">{loadError}</p>
              <button
                type="button"
                onClick={() => void loadGames(true)}
                className="btn-arcade mt-4 inline-flex items-center gap-2 rounded-[10px] border-[1.5px] border-neon-cyan/70 px-4 py-2.5 font-display text-xs font-bold uppercase tracking-[0.1em] text-white hover:bg-neon-cyan/10"
              >
                <RefreshCw size={14} aria-hidden="true" />
                Coba Lagi
              </button>
            </div>
          )}

          {!loading && !loadError && games.length === 0 && (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <Gamepad2 size={36} className="text-tmuted" aria-hidden="true" />
              <p className="mt-3 font-display text-lg font-bold text-white">Belum ada game</p>
              <p className="mt-1 max-w-sm text-sm leading-relaxed text-tsecondary">
                Mulai dengan mengunggah game pertamamu — cukup file .html dan metadata singkat.
              </p>
              <button
                type="button"
                onClick={() => setModal({ mode: "create" })}
                className="btn-arcade mt-5 inline-flex items-center gap-2 rounded-[10px] bg-neon-pink px-5 py-2.5 font-display text-sm font-bold uppercase tracking-[0.1em] text-white hover:bg-[#ff2f8c]"
              >
                <Plus size={16} aria-hidden="true" />
                Tambah Game
              </button>
            </div>
          )}

          {!loading && !loadError && games.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-[#0e1029] font-display text-[11px] font-bold uppercase tracking-[0.12em] text-tmuted">
                    <th scope="col" className="px-3 py-3 sm:px-4">
                      Game
                    </th>
                    <th scope="col" className="px-2.5 py-3">
                      Kategori
                    </th>
                    <th scope="col" className="px-2.5 py-3">
                      Mode
                    </th>
                    <th scope="col" className="px-2.5 py-3">
                      Plays
                    </th>
                    <th scope="col" className="px-2.5 py-3">
                      High Score
                    </th>
                    <th scope="col" className="px-2.5 py-3">
                      Rating
                    </th>
                    <th scope="col" className="px-2.5 py-3">
                      Featured
                    </th>
                    <th scope="col" className="px-2.5 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 text-right sm:px-5">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {games.map((game) => {
                    const isBusy = busyId === game.id;
                    const hasRating = Number(game.rating) > 0;
                    return (
                      <tr
                        key={game.id}
                        className="border-b border-line/70 transition-colors last:border-b-0 hover:bg-panel-hover/35"
                      >
                        <td className="px-3 py-3.5 sm:px-4">
                          <div className="flex items-center gap-3">
                            <div className="h-11 w-16 shrink-0 overflow-hidden rounded-md border border-stroke">
                              <GameThumb
                                src={game.thumbnail_url}
                                title={game.title}
                                seed={game.slug}
                                className="h-full w-full"
                              />
                            </div>
                            <div className="min-w-0">
                              <p
                                className="max-w-[220px] truncate font-display text-[15px] font-bold text-white"
                                title={game.title}
                              >
                                {game.title}
                              </p>
                              <p
                                className="mt-0.5 max-w-[220px] truncate font-mono text-[11px] text-tmuted"
                                title={`/play/${game.slug}`}
                              >
                                /play/{game.slug}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-2.5 py-3.5">
                          <GenreBadge genre={game.genre} />
                        </td>

                        <td className="px-2.5 py-3.5">
                          <ModeBadges mode={game.mode} className="max-w-[170px]" />
                        </td>

                        <td className="whitespace-nowrap px-2.5 py-3.5 font-semibold text-white">
                          {game.play_count.toLocaleString("id-ID")}
                        </td>

                        <td className="px-2.5 py-3.5">
                          {Number(game.high_score ?? 0) > 0 ? (
                            <div className="flex items-center gap-2">
                              <Crown
                                size={14}
                                aria-hidden="true"
                                className="shrink-0 text-neon-yellow"
                              />
                              <div className="min-w-0">
                                <p className="whitespace-nowrap font-pixel text-[11px] text-neon-yellow">
                                  {Number(game.high_score).toLocaleString("id-ID")}
                                </p>
                                <p
                                  className="max-w-[100px] truncate text-[11px] text-tsecondary"
                                  title={game.high_score_holder ?? undefined}
                                >
                                  {game.high_score_holder || "—"}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <span className="text-tmuted">—</span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-2.5 py-3.5">
                          <span className="inline-flex items-center gap-1.5 text-tsecondary">
                            <Star
                              size={13}
                              aria-hidden="true"
                              className={hasRating ? "fill-neon-yellow text-neon-yellow" : "text-tmuted"}
                            />
                            {formatRating(game.rating)}
                          </span>
                        </td>

                        <td className="px-2.5 py-3.5">
                          <button
                            type="button"
                            onClick={() => void toggleFeatured(game)}
                            disabled={isBusy}
                            aria-pressed={game.is_featured}
                            title={
                              game.is_featured
                                ? "Lepas dari Featured Game"
                                : "Jadikan Featured Game (menggantikan yang lama)"
                            }
                            className={`btn-arcade inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border-[1.5px] px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] ${
                              game.is_featured
                                ? "border-neon-yellow/60 bg-neon-yellow/10 text-neon-yellow hover:bg-neon-yellow/20"
                                : "border-stroke bg-transparent text-tmuted hover:border-neon-yellow/50 hover:text-white"
                            }`}
                          >
                            {isBusy ? (
                              <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                            ) : (
                              <Star
                                size={13}
                                aria-hidden="true"
                                className={game.is_featured ? "fill-neon-yellow" : ""}
                              />
                            )}
                            {game.is_featured ? "Featured" : "Set Featured"}
                          </button>
                        </td>

                        <td className="px-2.5 py-3.5">
                          <button
                            type="button"
                            onClick={() => void togglePublished(game)}
                            disabled={isBusy}
                            aria-pressed={game.is_published}
                            title={game.is_published ? "Ubah ke Draft" : "Publikasikan"}
                            className={`btn-arcade inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border-[1.5px] px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] ${
                              game.is_published
                                ? "border-neon-lime/50 bg-neon-lime/10 text-neon-lime hover:bg-neon-lime/20"
                                : "border-neon-orange/60 bg-neon-orange/10 text-neon-orange hover:bg-neon-orange/20"
                            }`}
                          >
                            {isBusy ? (
                              <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                            ) : (
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  game.is_published ? "bg-neon-lime" : "bg-neon-orange"
                                }`}
                                aria-hidden="true"
                              />
                            )}
                            {game.is_published ? "Publik" : "Draft"}
                          </button>
                        </td>

                        <td className="px-3 py-3.5 sm:px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setModal({ mode: "edit", game })}
                              disabled={isBusy}
                              aria-label={`Edit ${game.title}`}
                              title="Edit game"
                              className={`${STAT_ICON_BUTTON} text-tsecondary hover:border-neon-cyan hover:text-neon-cyan`}
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleting(game)}
                              disabled={isBusy}
                              aria-label={`Hapus ${game.title}`}
                              title="Hapus game"
                              className={`${STAT_ICON_BUTTON} text-tsecondary hover:border-neon-pink hover:text-neon-pink`}
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mt-3 text-xs leading-relaxed text-tmuted">
          Catatan: menghapus game akan menghapus baris di database sekaligus file .html dan
          thumbnail-nya di Supabase Storage. Mengganti file .html saat edit tidak mereset jumlah
          dimainkan. Total plays keseluruhan saat ini:{" "}
          <span className="font-semibold text-tsecondary">{formatPlayCount(stats.totalPlays)}</span>.
        </p>
      </main>

      {/* ---------- Modal tambah/edit ---------- */}
      {modal && (
        <GameFormModal
          key={modal.mode === "edit" ? `edit-${modal.game.id}` : "create"}
          game={modal.mode === "edit" ? modal.game : null}
          onClose={() => setModal(null)}
          onSaved={(message) => void handleSaved(message)}
        />
      )}

      {/* ---------- Dialog konfirmasi hapus ---------- */}
      {deleting && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleteBusy) setDeleting(null);
          }}
        >
          <div className="modal-in w-full max-w-md rounded-2xl border-[1.5px] border-stroke bg-[#0f1130] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.6)] sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neon-pink/50 bg-neon-pink/10">
                <Trash2 size={19} className="text-neon-pink" aria-hidden="true" />
              </span>
              <button
                type="button"
                onClick={() => setDeleting(null)}
                disabled={deleteBusy}
                aria-label="Tutup dialog"
                className="btn-arcade rounded-lg p-2 text-tmuted transition-colors hover:bg-panel-hover hover:text-white"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <h2 id="delete-title" className="mt-3 font-display text-xl font-bold text-white">
              Hapus game ini?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-tsecondary">
              <span className="font-semibold text-white">&ldquo;{deleting.title}&rdquo;</span>{" "}
              beserta file .html dan thumbnail-nya akan dihapus permanen dari database dan Storage.
              Tindakan ini tidak bisa dibatalkan.
            </p>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                disabled={deleteBusy}
                className="btn-arcade inline-flex items-center justify-center rounded-[10px] border-[1.5px] border-stroke px-4 py-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-tsecondary hover:border-neon-cyan hover:text-white"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={deleteBusy}
                className="btn-arcade inline-flex items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-5 py-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-white hover:bg-[#ff2f8c]"
              >
                {deleteBusy ? (
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 size={16} aria-hidden="true" />
                )}
                {deleteBusy ? "Menghapus..." : "Hapus Permanen"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- Toast ---------- */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          className={`toast-in fixed bottom-4 left-1/2 z-[70] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-[0_16px_40px_rgba(0,0,0,0.5)] sm:bottom-6 ${
            toast.type === "success"
              ? "border-neon-lime/50 bg-[#101c0c] text-[#dcffb8]"
              : "border-neon-pink/60 bg-[#1f0c18] text-[#ffd3e4]"
          }`}
        >
          {toast.type === "success" ? (
            <Check size={17} className="mt-0.5 shrink-0 text-neon-lime" aria-hidden="true" />
          ) : (
            <TriangleAlert size={17} className="mt-0.5 shrink-0 text-neon-pink" aria-hidden="true" />
          )}
          <span className="flex-1 leading-relaxed">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="shrink-0 rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="divide-y divide-line/70" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="flex animate-pulse items-center gap-4 px-4 py-4 sm:px-5">
          <div className="h-11 w-16 shrink-0 rounded-md bg-panel-hover" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-1/3 rounded bg-panel-hover" />
            <div className="h-3 w-1/4 rounded bg-panel-hover" />
          </div>
          <div className="hidden h-6 w-16 rounded bg-panel-hover sm:block" />
          <div className="hidden h-6 w-20 rounded bg-panel-hover md:block" />
          <div className="h-7 w-24 rounded-lg bg-panel-hover" />
        </div>
      ))}
    </div>
  );
}
