"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  Crown,
  Loader2,
  PartyPopper,
  RotateCcw,
  Save,
  TriangleAlert,
  Trophy,
  X,
} from "lucide-react";
import {
  formatScore,
  MAX_PLAYER_NAME_LENGTH,
  normalizePlayerName,
  PLAYER_NAME_STORAGE_KEY,
  validatePlayerName,
} from "@/lib/highscore";
import { getSupabase } from "@/lib/supabase/client";
import type { HighScoreSubmitResult } from "@/lib/supabase/types";

type Phase = "form" | "saving" | "success" | "beaten" | "error";

type HighScorePromptProps = {
  gameId: string;
  gameTitle: string;
  score: number;
  onClose: () => void;
  onHighScoreChange: (highScore: { score: number; holder: string | null }) => void;
};

const SCORE_GLOW = "[text-shadow:0_0_16px_rgba(255,199,0,0.45)]";

function readStoredName(): string {
  try {
    return window.localStorage.getItem(PLAYER_NAME_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/**
 * Overlay "New High Score" di halaman player. Muncul saat game di iframe
 * mengirim skor yang mengalahkan high score tersimpan; pemain bisa menulis
 * namanya (1–20 karakter) untuk masuk ke leaderboard landing page.
 */
export function HighScorePrompt({
  gameId,
  gameTitle,
  score,
  onClose,
  onHighScoreChange,
}: HighScorePromptProps) {
  const [phase, setPhase] = useState<Phase>("form");
  const [name, setName] = useState<string>(readStoredName);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<HighScoreSubmitResult | null>(null);
  const [savedName, setSavedName] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const busy = phase === "saving";

  // Fokus ke input saat form tampil.
  useEffect(() => {
    if (phase !== "form") return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // Escape menutup overlay (kecuali sedang menyimpan).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onCloseRef.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy]);

  // Setelah sukses, tampilkan sebentar lalu kembali ke game otomatis.
  useEffect(() => {
    if (phase !== "success") return;
    const timer = window.setTimeout(() => onCloseRef.current(), 2800);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const save = useCallback(async () => {
    const clean = normalizePlayerName(name);
    const validation = validatePlayerName(name);
    if (validation) {
      setError(validation);
      setPhase("form");
      window.setTimeout(() => inputRef.current?.focus(), 0);
      return;
    }

    setError(null);
    setPhase("saving");

    try {
      const { data, error: rpcError } = await getSupabase().rpc("submit_high_score", {
        p_game_id: gameId,
        p_player_name: clean,
        p_score: score,
      });
      if (rpcError) throw new Error(rpcError.message);
      const res = data as HighScoreSubmitResult | null;
      if (!res || typeof res.is_new_high_score !== "boolean") {
        throw new Error("Unexpected response from submit_high_score.");
      }

      setResult(res);

      if (res.is_new_high_score) {
        const holder = res.high_score_holder ?? clean;
        setSavedName(holder);
        try {
          window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, clean);
        } catch {
          /* localStorage bisa diblokir (mode privat) — abaikan */
        }
        onHighScoreChange({ score: res.high_score ?? score, holder });
        setPhase("success");
      } else {
        // Balapan: pemain lain keburu mencetak skor lebih tinggi.
        onHighScoreChange({ score: res.high_score ?? 0, holder: res.high_score_holder ?? null });
        setPhase("beaten");
      }
    } catch (err) {
      console.error("[player] gagal menyimpan high score:", err);
      setError(
        "We couldn't save your score right now. Check your connection and try again.",
      );
      setPhase("error");
    }
  }, [gameId, name, onHighScoreChange, score]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!busy) void save();
  };

  const finalScore = result?.high_score ?? score;
  const beatenHolder = result?.high_score_holder?.trim() || "Another player";

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#05050f]/85 p-3 backdrop-blur-sm sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hs-title"
        aria-describedby="hs-desc"
        className="modal-in relative my-auto w-full max-w-md overflow-hidden rounded-2xl border-[1.5px] border-neon-yellow/60 bg-[#0f1130] shadow-[0_0_60px_rgba(255,199,0,0.16),0_30px_80px_rgba(0,0,0,0.7)]"
      >
        <div
          aria-hidden="true"
          className="h-1.5 w-full bg-gradient-to-r from-neon-pink via-neon-yellow to-neon-cyan"
        />

        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close and skip saving the score"
          className="btn-arcade absolute right-3 top-4 rounded-lg p-2 text-tmuted transition-colors hover:bg-panel-hover hover:text-white disabled:opacity-40"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className="px-5 pb-5 pt-5 text-center sm:px-7 sm:pb-7">
          {/* ---------------- Form nama ---------------- */}
          {(phase === "form" || phase === "saving") && (
            <>
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-[1.5px] border-neon-yellow/60 bg-neon-yellow/10 shadow-[0_0_28px_rgba(255,199,0,0.25)]">
                <Trophy size={26} className="text-neon-yellow" aria-hidden="true" />
              </span>
              <p className="mt-4 font-pixel text-[10px] uppercase tracking-[0.16em] text-neon-yellow">
                New High Score!
              </p>
              <h2
                id="hs-title"
                className="mt-3 font-display text-2xl font-bold leading-tight text-white"
              >
                You beat {gameTitle}!
              </h2>
              <p id="hs-desc" className="mt-2 text-sm leading-relaxed text-tsecondary">
                Top score! Type your name to claim your spot on the arcade leaderboard.
              </p>

              <div className="mt-4 rounded-xl border border-stroke bg-void/70 px-4 py-3">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-tmuted">
                  Your score
                </p>
                <p
                  className={`mt-1.5 font-pixel text-2xl text-neon-yellow sm:text-3xl ${SCORE_GLOW}`}
                >
                  {formatScore(score)}
                </p>
                <p className="mt-1.5 text-[11px] text-tmuted">points</p>
              </div>

              <form onSubmit={handleSubmit} className="mt-4 text-left" noValidate>
                <label htmlFor="hs-name" className="sr-only">
                  Your name for the leaderboard
                </label>
                <input
                  ref={inputRef}
                  id="hs-name"
                  name="player-name"
                  type="text"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (error) setError(null);
                  }}
                  maxLength={MAX_PLAYER_NAME_LENGTH}
                  placeholder="Type your name"
                  autoComplete="off"
                  autoCapitalize="words"
                  spellCheck={false}
                  disabled={busy}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "hs-error" : "hs-name-hint"}
                  className={`field-input text-center font-display text-base font-bold tracking-wide ${
                    error ? "field-input-error" : ""
                  }`}
                />
                <div className="mt-1.5 flex items-start justify-between gap-2 text-[11px] text-tmuted">
                  {error ? (
                    <p id="hs-error" role="alert" className="font-medium leading-relaxed text-[#ff8fb8]">
                      {error}
                    </p>
                  ) : (
                    <p id="hs-name-hint">Shown on the landing page leaderboard.</p>
                  )}
                  <span className="shrink-0 tabular-nums">
                    {name.length}/{MAX_PLAYER_NAME_LENGTH}
                  </span>
                </div>

                <div className="mt-4 flex flex-col-reverse gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={busy}
                    className="btn-arcade inline-flex items-center justify-center rounded-[10px] border-[1.5px] border-stroke px-4 py-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-tsecondary hover:border-neon-cyan hover:text-white"
                  >
                    Skip
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-arcade inline-flex flex-1 items-center justify-center gap-2 rounded-[10px] bg-neon-yellow px-5 py-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-[#1c1400] shadow-[0_0_22px_rgba(255,199,0,0.3)] hover:bg-[#ffd53d]"
                  >
                    {busy ? (
                      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Save size={16} aria-hidden="true" />
                    )}
                    {busy ? "Saving..." : "Save Score"}
                  </button>
                </div>
              </form>
            </>
          )}

          {/* ---------------- Sukses ---------------- */}
          {phase === "success" && (
            <>
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-[1.5px] border-neon-yellow/60 bg-neon-yellow/10 shadow-[0_0_28px_rgba(255,199,0,0.25)]">
                <PartyPopper size={26} className="text-neon-yellow" aria-hidden="true" />
              </span>
              <p className="mt-4 font-pixel text-[10px] uppercase tracking-[0.16em] text-neon-yellow">
                Leaderboard Updated
              </p>
              <h2
                id="hs-title"
                className="mt-3 font-display text-2xl font-bold leading-tight text-white"
              >
                You&apos;re on the board!
              </h2>
              <p id="hs-desc" className="mt-2 text-sm leading-relaxed text-tsecondary">
                Your name now sits beside the top score in{" "}
                <span className="font-semibold text-white">{gameTitle}</span>.
              </p>

              <div className="mt-4 rounded-xl border border-neon-yellow/40 bg-neon-yellow/[0.07] px-4 py-3.5">
                <p className="flex items-center justify-center gap-1.5 font-display text-base font-bold text-white">
                  <Crown size={16} className="shrink-0 text-neon-yellow" aria-hidden="true" />
                  <span className="break-words">{savedName}</span>
                </p>
                <p
                  className={`mt-1.5 font-pixel text-2xl text-neon-yellow sm:text-3xl ${SCORE_GLOW}`}
                >
                  {formatScore(finalScore)}
                </p>
                <p className="mt-1.5 text-[11px] uppercase tracking-[0.14em] text-tmuted">
                  High score
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="btn-arcade mt-5 inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.08em] text-white hover:bg-[#ff2f8c]"
              >
                Back to Game
              </button>
              <p className="mt-2 text-[11px] text-tmuted">
                See it on the landing page leaderboard.
              </p>
            </>
          )}

          {/* ---------------- Kalah balapan ---------------- */}
          {phase === "beaten" && (
            <>
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-[1.5px] border-neon-orange/60 bg-neon-orange/10">
                <Crown size={26} className="text-neon-orange" aria-hidden="true" />
              </span>
              <p className="mt-4 font-pixel text-[10px] uppercase tracking-[0.16em] text-neon-orange">
                So Close!
              </p>
              <h2
                id="hs-title"
                className="mt-3 font-display text-2xl font-bold leading-tight text-white"
              >
                Someone just raised the bar
              </h2>
              <p id="hs-desc" className="mt-2 text-sm leading-relaxed text-tsecondary">
                While you were playing,{" "}
                <span className="font-semibold text-white">{beatenHolder}</span> set the{" "}
                {gameTitle} high score to{" "}
                <span className="font-pixel text-[13px] text-neon-yellow">
                  {formatScore(finalScore)}
                </span>
                . Beat it and the board is yours!
              </p>

              <button
                type="button"
                onClick={onClose}
                className="btn-arcade mt-5 inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.08em] text-white hover:bg-[#ff2f8c]"
              >
                Back to Game
              </button>
            </>
          )}

          {/* ---------------- Error sistem ---------------- */}
          {phase === "error" && (
            <>
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-[1.5px] border-neon-pink/60 bg-neon-pink/10">
                <TriangleAlert size={26} className="text-neon-pink" aria-hidden="true" />
              </span>
              <p className="mt-4 font-pixel text-[10px] uppercase tracking-[0.16em] text-neon-pink">
                Score Not Saved
              </p>
              <h2
                id="hs-title"
                className="mt-3 font-display text-2xl font-bold leading-tight text-white"
              >
                Couldn&apos;t save your score
              </h2>
              <p id="hs-desc" role="alert" className="mt-2 text-sm leading-relaxed text-tsecondary">
                {error ?? "Something went wrong. Please try again."}
              </p>

              <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-arcade inline-flex items-center justify-center rounded-[10px] border-[1.5px] border-stroke px-4 py-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-tsecondary hover:border-neon-cyan hover:text-white"
                >
                  Skip
                </button>
                <button
                  type="button"
                  onClick={() => void save()}
                  className="btn-arcade inline-flex flex-1 items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-5 py-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-white hover:bg-[#ff2f8c]"
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  Try Again
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
