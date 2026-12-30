"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Gamepad2,
  Loader2,
  Maximize,
  Minimize,
  Play,
  RotateCcw,
  TriangleAlert,
} from "lucide-react";
import { formatPlayCount, hasMultiplayer } from "@/lib/catalog";
import { highScoreOf, parseScoreMessage, type HighScoreInfo } from "@/lib/highscore";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Game } from "@/lib/supabase/types";
import { HighScorePrompt } from "./HighScorePrompt";

type PlayerStatus = "loading" | "ready" | "notfound" | "error";

/**
 * URL /play/:slug pada Cloudflare Pages di-rewrite ke /play.html (lihat public/_redirects),
 * sehingga slug dibaca dari path browser: /play/<slug>.
 */
function slugFromPathname(pathname: string | null): string {
  if (!pathname) return "";
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] !== "play" || !parts[1]) return "";
  try {
    return decodeURIComponent(parts[1]).toLowerCase();
  } catch {
    return parts[1].toLowerCase();
  }
}

/** Atribut sandbox iframe game sesuai PRD. */
const IFRAME_SANDBOX =
  "allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups";
/**
 * Delegasi Permissions Policy untuk game di dalam iframe (Blob URL, origin aplikasi):
 * - clipboard-write : tombol "Salin Kode Room" (dr-puzzle-duo.html)
 * - fullscreen      : game yang meminta fullscreen sendiri
 * - autoplay/gamepad/pointer-lock : game audio, controller, FPS
 */
const IFRAME_ALLOW = "fullscreen; autoplay; clipboard-write; gamepad; pointer-lock";

export function GamePlayer() {
  const pathname = usePathname();
  const slug = slugFromPathname(pathname);

  const [game, setGame] = useState<Game | null>(null);
  const [status, setStatus] = useState<PlayerStatus>("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const [frameSrc, setFrameSrc] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pseudoFullscreen, setPseudoFullscreen] = useState(false);

  // High score & leaderboard: high score tersimpan + skor baru yang menunggu nama pemain.
  const [highScore, setHighScore] = useState<HighScoreInfo | null>(null);
  const [scorePrompt, setScorePrompt] = useState<{ score: number } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const countedIdRef = useRef<string | null>(null);

  // Muat game berdasarkan slug, lalu catat +1 play_count sekali per pembukaan halaman.
  useEffect(() => {
    if (!slug) {
      setGame(null);
      setStatus("notfound");
      return;
    }
    if (!isSupabaseConfigured) {
      console.error("[player] Supabase belum dikonfigurasi (lihat README.md).");
      setStatus("error");
      return;
    }

    let cancelled = false;
    setStatus("loading");
    setGame(null);
    setHighScore(null);
    setScorePrompt(null);

    (async () => {
      try {
        const supabase = getSupabase();
        const { data, error } = await supabase
          .from("games")
          .select("*")
          .eq("slug", slug)
          .eq("is_published", true)
          .maybeSingle();

        if (cancelled) return;

        if (error) {
          console.error("[player] gagal memuat game:", error.message);
          setStatus("error");
          return;
        }
        if (!data) {
          setStatus("notfound");
          return;
        }

        setGame(data);
        setHighScore(highScoreOf(data));
        setStatus("ready");

        // increment_play_count(game_id) — ref guard mencegah hitungan ganda saat StrictMode.
        if (countedIdRef.current !== data.id) {
          countedIdRef.current = data.id;
          supabase
            .rpc("increment_play_count", { game_id: data.id })
            .then(({ error: rpcError }) => {
              if (rpcError) console.warn("[player] gagal menambah play_count:", rpcError.message);
            });
        }
      } catch (err) {
        if (cancelled) return;
        console.error("[player] gagal memuat game:", err);
        setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, reloadKey]);

  // Ambil HTML game lalu sajikan lewat Blob URL bertipe text/html.
  // Supabase Storage menyajikan file .html dengan Content-Type: text/plain +
  // header CSP `sandbox`, sehingga kalau URL-nya dipasang langsung ke iframe
  // yang muncul justru kode sumbernya (bukan game yang berjalan).
  useEffect(() => {
    if (status !== "ready" || !game) {
      setFrameSrc(null);
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;
    setFrameSrc(null);

    (async () => {
      let nextSrc = game.html_url;
      try {
        const res = await fetch(game.html_url, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const html = await res.text();
        // Jaga-jaga: pastikan yang diambil benar-benar dokumen HTML.
        if (!/<!doctype\s+html|<html[\s>]/i.test(html)) {
          throw new Error("Respons bukan dokumen HTML.");
        }
        objectUrl = URL.createObjectURL(new Blob([html], { type: "text/html" }));
        nextSrc = objectUrl;
      } catch (err) {
        // Fallback: pakai URL asli (mis. game dari host lain yang memang menyajikan text/html).
        console.warn("[player] gagal mengambil HTML game, memakai URL langsung:", err);
      }
      if (cancelled) {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        return;
      }
      setFrameSrc(nextSrc);
    })();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [status, game]);

  // Terima skor akhir dari game (iframe) lewat postMessage. Jika skor lebih tinggi
  // dari high score tersimpan, tampilkan overlay untuk menuliskan nama pemain.
  useEffect(() => {
    if (status !== "ready" || !game) return;

    const onMessage = (event: MessageEvent) => {
      const frame = iframeRef.current;
      // Hanya terima pesan yang benar-benar berasal dari iframe game ini.
      if (!frame || event.source !== frame.contentWindow) return;

      const score = parseScoreMessage(event.data);
      if (score === null) return;
      if (score <= (highScore?.score ?? 0)) return;

      // Satu overlay dalam satu waktu; skor yang lebih tinggi berikutnya menunggu giliran.
      setScorePrompt((current) => current ?? { score });
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [status, game, highScore]);

  const handleHighScoreChange = useCallback(
    (next: { score: number; holder: string | null }) => {
      setHighScore(next.score > 0 ? { score: Math.floor(next.score), holder: next.holder } : null);
    },
    [],
  );

  const closeScorePrompt = useCallback(() => setScorePrompt(null), []);

  // Judul tab mengikuti judul game.
  useEffect(() => {
    document.title = game
      ? `${game.title} | Dangerryous Game Arcade`
      : "Play | Dangerryous Game Arcade";
  }, [game]);

  // Sinkronkan status fullscreen native.
  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const stage = stageRef.current;
    if (!stage) return;

    if (pseudoFullscreen) {
      setPseudoFullscreen(false);
      return;
    }
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        /* ignore */
      }
      return;
    }
    if (typeof stage.requestFullscreen === "function") {
      try {
        await stage.requestFullscreen();
        return;
      } catch {
        /* jatuh ke fallback CSS di bawah */
      }
    }
    // Fallback (mis. iOS Safari yang tidak mendukung Fullscreen API untuk elemen biasa).
    setPseudoFullscreen(true);
  }, [pseudoFullscreen]);

  // Escape untuk keluar dari pseudo-fullscreen.
  useEffect(() => {
    if (!pseudoFullscreen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPseudoFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pseudoFullscreen]);

  const fullscreenActive = isFullscreen || pseudoFullscreen;
  const multiplayer = game ? hasMultiplayer(game.mode) : false;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-void">
      <header className="relative z-20 grid h-14 shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-line bg-void px-2.5 sm:h-16 sm:gap-4 sm:px-5">
        <a
          href="/#games"
          aria-label="Back to Arcade"
          className="btn-arcade inline-flex items-center gap-1.5 rounded-lg border border-stroke bg-panel px-2.5 py-2 font-display text-xs font-bold uppercase tracking-[0.08em] text-tsecondary hover:border-neon-cyan hover:text-white sm:px-3.5"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span className="hidden sm:inline">Back to Arcade</span>
        </a>

        <div className="min-w-0 text-center">
          <h1 className="truncate font-display text-sm font-bold leading-tight text-white sm:text-lg">
            {game ? game.title : status === "loading" ? "Loading..." : "Dangerryous Arcade"}
          </h1>
          {game && (
            <div className="mt-0.5 flex items-center justify-center gap-2 text-[10px] leading-none text-tmuted">
              {multiplayer && (
                <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.08em] text-neon-cyan">
                  <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-neon-cyan opacity-70" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-neon-cyan" />
                  </span>
                  Multiplayer Online
                </span>
              )}
              <span className="hidden items-center gap-1 sm:inline-flex">
                <Play size={10} className="fill-tmuted text-tmuted" aria-hidden="true" />
                {formatPlayCount(game.play_count)} played
              </span>
              <span className="hidden text-stroke sm:inline" aria-hidden="true">
                •
              </span>
              <span className="hidden sm:inline">{game.genre}</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={toggleFullscreen}
          disabled={status !== "ready"}
          aria-label={fullscreenActive ? "Exit fullscreen" : "Enter fullscreen"}
          className="btn-arcade inline-flex items-center gap-1.5 rounded-lg border border-stroke bg-panel px-2.5 py-2 font-display text-xs font-bold uppercase tracking-[0.08em] text-tsecondary hover:border-neon-cyan hover:text-white sm:px-3.5"
        >
          {fullscreenActive ? (
            <Minimize size={15} aria-hidden="true" />
          ) : (
            <Maximize size={15} aria-hidden="true" />
          )}
          <span className="hidden md:inline">
            {fullscreenActive ? "Exit Fullscreen" : "Fullscreen"}
          </span>
        </button>
      </header>

      <main
        ref={stageRef}
        className={`player-stage relative flex-1 overflow-hidden bg-[#05050f] ${
          pseudoFullscreen ? "fixed inset-0 z-[100]" : ""
        }`}
      >
        {(status === "loading" || (status === "ready" && !frameSrc)) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-tsecondary">
            <Loader2 size={34} className="animate-spin text-neon-cyan" aria-hidden="true" />
            <p className="font-display text-sm font-semibold uppercase tracking-[0.14em]">
              Loading game...
            </p>
          </div>
        )}

        {status === "notfound" && (
          <div className="absolute inset-0 flex items-center justify-center overflow-y-auto p-4">
            <div className="w-full max-w-md rounded-2xl border-[1.5px] border-stroke bg-panel p-6 text-center sm:p-8">
              <Gamepad2 size={40} className="mx-auto text-neon-pink" aria-hidden="true" />
              <h2 className="mt-4 font-display text-2xl font-bold text-white">Game not found</h2>
              <p className="mt-2 text-sm leading-relaxed text-tsecondary">
                This game doesn&apos;t exist or hasn&apos;t been published yet. Head back to the
                arcade and find something else to play.
              </p>
              <a
                href="/#games"
                className="btn-arcade mt-5 inline-flex items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-6 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-white hover:bg-[#ff2f8c]"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Back to Arcade
              </a>
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="absolute inset-0 flex items-center justify-center overflow-y-auto p-4">
            <div className="w-full max-w-md rounded-2xl border-[1.5px] border-stroke bg-panel p-6 text-center sm:p-8">
              <TriangleAlert size={40} className="mx-auto text-neon-yellow" aria-hidden="true" />
              <h2 className="mt-4 font-display text-2xl font-bold text-white">
                Couldn&apos;t load this game
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-tsecondary">
                Check your internet connection and try again.
              </p>
              <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className="btn-arcade inline-flex items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-5 py-2.5 font-display text-sm font-bold uppercase tracking-[0.1em] text-white hover:bg-[#ff2f8c]"
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  Try Again
                </button>
                <a
                  href="/#games"
                  className="btn-arcade inline-flex items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-stroke px-5 py-2.5 font-display text-sm font-bold uppercase tracking-[0.1em] text-white hover:border-neon-cyan"
                >
                  Back to Arcade
                </a>
              </div>
            </div>
          </div>
        )}

        {status === "ready" && game && frameSrc && (
          <iframe
            key={game.id}
            ref={iframeRef}
            src={frameSrc}
            title={`${game.title} — playable game`}
            sandbox={IFRAME_SANDBOX}
            allow={IFRAME_ALLOW}
            allowFullScreen
            className="absolute inset-0 h-full w-full border-0 bg-[#05050f]"
          />
        )}

        {status === "ready" && game && scorePrompt && (
          <HighScorePrompt
            key={`${game.id}-${scorePrompt.score}`}
            gameId={game.id}
            gameTitle={game.title}
            score={scorePrompt.score}
            onClose={closeScorePrompt}
            onHighScoreChange={handleHighScoreChange}
          />
        )}
      </main>
    </div>
  );
}
