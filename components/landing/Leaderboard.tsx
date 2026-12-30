import type { ReactNode } from "react";
import { ArrowRight, Crown, Gamepad2, TriangleAlert, Trophy } from "lucide-react";
import { GameThumb } from "@/components/ui/GameThumb";
import { leaderboardGames, playHref } from "@/lib/catalog";
import { formatScore, highScoreOf, type HighScoreInfo } from "@/lib/highscore";
import type { Game } from "@/lib/supabase/types";
import type { LoadStatus } from "./types";

type LeaderboardProps = {
  games: Game[];
  status: LoadStatus;
};

type Row = {
  game: Game;
  high: HighScoreInfo | null;
};

const RANK_BADGE = [
  "border-neon-yellow/70 bg-neon-yellow/15 text-neon-yellow shadow-[0_0_16px_rgba(255,199,0,0.25)]",
  "border-[#c7cdf5]/50 bg-[#c7cdf5]/10 text-[#dfe3ff]",
  "border-neon-orange/60 bg-neon-orange/10 text-neon-orange",
];

const SCORE_GLOW = "[text-shadow:0_0_14px_rgba(255,199,0,0.45)]";

function RankBadge({ rank }: { rank: number }) {
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-[1.5px] font-pixel text-[11px] ${
        RANK_BADGE[rank - 1] ?? "border-stroke bg-void text-tmuted"
      }`}
    >
      {rank}
    </span>
  );
}

function Thumb({ game, className }: { game: Game; className: string }) {
  return (
    <span className={`block shrink-0 overflow-hidden rounded-md border border-stroke ${className}`}>
      <GameThumb
        src={game.thumbnail_url}
        title={game.title}
        seed={game.slug}
        className="h-full w-full"
      />
    </span>
  );
}

export function Leaderboard({ games, status }: LeaderboardProps) {
  const rows: Row[] = leaderboardGames(games).map((game) => ({
    game,
    high: highScoreOf(game),
  }));
  const champions = rows.filter((row) => row.high).length;

  return (
    <section
      id="leaderboard"
      className="relative scroll-mt-24 overflow-hidden border-b border-line bg-hero py-10 sm:py-12"
    >
      {/* Dekorasi glow halus */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 top-4 h-64 w-64 rounded-full bg-neon-yellow/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 h-56 w-56 rounded-full bg-neon-pink/10 blur-3xl"
      />

      <div className="wrap relative">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 font-pixel text-[10px] uppercase tracking-[0.16em] text-neon-yellow">
              <Trophy size={13} aria-hidden="true" />
              Hall of Fame
            </p>
            <h2 className="mt-3 font-display text-2xl font-bold uppercase leading-tight tracking-[0.03em] text-white sm:text-3xl">
              High Score{" "}
              <span className={`text-neon-yellow ${SCORE_GLOW}`}>Leaderboard</span>
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-tsecondary sm:text-[15px]">
              The best score in every game. Beat a record and you get to sign your name to it —
              your game, your name and your score stay up here for the whole arcade to see.
            </p>
          </div>

          <div className="hidden shrink-0 items-center gap-3 rounded-xl border-[1.5px] border-neon-yellow/40 bg-neon-yellow/[0.06] px-4 py-3 lg:flex">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neon-yellow/50 bg-neon-yellow/10">
              <Crown size={18} className="text-neon-yellow" aria-hidden="true" />
            </span>
            <p className="max-w-[210px] text-xs leading-snug text-tsecondary">
              <span className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-neon-yellow">
                How to get on the board
              </span>
              Set a new high score in any game, then type your name.
            </p>
          </div>
        </div>

        {status === "loading" && <LeaderboardSkeleton />}

        {status === "error" && (
          <LeaderboardState
            icon={<TriangleAlert size={28} className="text-neon-yellow" aria-hidden="true" />}
            title="Couldn't load the leaderboard"
            text="Check your connection, then refresh the page to see the latest high scores."
          />
        )}

        {status === "ready" && rows.length === 0 && (
          <LeaderboardState
            icon={<Gamepad2 size={28} className="text-tmuted" aria-hidden="true" />}
            title="No games on the board yet"
            text="The leaderboard fills up as soon as games are published. Check back soon!"
          />
        )}

        {status === "ready" && rows.length > 0 && (
          <>
            {/* ---------- Desktop / tablet (mulai md) ---------- */}
            <div className="mt-6 hidden overflow-hidden rounded-xl border-[1.5px] border-stroke bg-panel md:block">
              <div className="grid grid-cols-[3.25rem_minmax(0,2.1fr)_minmax(0,1.5fr)_minmax(0,0.8fr)_4.75rem] items-center gap-3 border-b border-line bg-[#0e1029] px-5 py-3 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-tmuted">
                <span className="text-center">Rank</span>
                <span>Game</span>
                <span>High Score Holder</span>
                <span className="text-right">Score</span>
                <span className="sr-only">Play</span>
              </div>
              <div className="divide-y divide-line/80">
                {rows.map(({ game, high }, index) => (
                  <a
                    key={game.id}
                    href={playHref(game.slug)}
                    className="group grid grid-cols-[3.25rem_minmax(0,2.1fr)_minmax(0,1.5fr)_minmax(0,0.8fr)_4.75rem] items-center gap-3 px-5 py-3.5 transition-colors hover:bg-panel-hover/45"
                  >
                    <span className="flex justify-center">
                      <RankBadge rank={index + 1} />
                    </span>

                    <span className="flex min-w-0 items-center gap-3">
                      <Thumb game={game} className="h-11 w-16" />
                      <span className="min-w-0">
                        <span className="block truncate font-display text-[15px] font-bold text-white transition-colors group-hover:text-neon-cyan">
                          {game.title}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-tmuted">
                          {game.genre} · {game.mode}
                        </span>
                      </span>
                    </span>

                    <span className="min-w-0">
                      {high ? (
                        <span className="flex min-w-0 items-center gap-1.5">
                          <Crown
                            size={14}
                            aria-hidden="true"
                            className="shrink-0 text-neon-yellow"
                          />
                          <span
                            className="truncate font-display text-[15px] font-bold text-white"
                            title={high.holder ?? undefined}
                          >
                            {high.holder ?? "Unknown"}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neon-cyan">
                          No score yet — be the first!
                        </span>
                      )}
                    </span>

                    <span
                      className={`text-right font-pixel text-[13px] ${
                        high ? `text-neon-yellow ${SCORE_GLOW}` : "text-tmuted"
                      }`}
                    >
                      {high ? formatScore(high.score) : "—"}
                    </span>

                    <span className="flex justify-end">
                      <span className="btn-arcade inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-stroke bg-void px-2.5 py-2 font-display text-[11px] font-bold uppercase tracking-[0.1em] text-tsecondary group-hover:border-neon-pink group-hover:bg-neon-pink group-hover:text-white">
                        Play
                        <ArrowRight size={13} aria-hidden="true" />
                      </span>
                    </span>
                  </a>
                ))}
              </div>
            </div>

            {/* ---------- Mobile ---------- */}
            <div className="mt-6 overflow-hidden rounded-xl border-[1.5px] border-stroke bg-panel md:hidden">
              <div className="flex items-center justify-between gap-2 border-b border-line bg-[#0e1029] px-3.5 py-2.5">
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-tmuted">
                  Game · High Score Holder
                </span>
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-tmuted">
                  Score
                </span>
              </div>
              <div className="divide-y divide-line/80">
                {rows.map(({ game, high }, index) => (
                  <a
                    key={game.id}
                    href={playHref(game.slug)}
                    className="group flex items-center gap-3 px-3.5 py-3.5 transition-colors active:bg-panel-hover/60"
                  >
                    <RankBadge rank={index + 1} />

                    <Thumb game={game} className="h-11 w-14" />

                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-sm font-bold text-white">
                        {game.title}
                      </span>
                      {high ? (
                        <span className="mt-1 flex min-w-0 items-center gap-1.5">
                          <Crown
                            size={12}
                            aria-hidden="true"
                            className="shrink-0 text-neon-yellow"
                          />
                          <span className="truncate text-xs font-semibold text-tsecondary">
                            {high.holder ?? "Unknown"}
                          </span>
                        </span>
                      ) : (
                        <span className="mt-1 block truncate text-xs font-semibold text-neon-cyan">
                          Be the first!
                        </span>
                      )}
                    </span>

                    <span className="shrink-0 text-right">
                      <span
                        className={`block font-pixel text-[13px] ${
                          high ? `text-neon-yellow ${SCORE_GLOW}` : "text-tmuted"
                        }`}
                      >
                        {high ? formatScore(high.score) : "—"}
                      </span>
                      <span className="mt-1 block font-display text-[9px] font-bold uppercase tracking-[0.14em] text-tmuted">
                        {high ? "points" : "empty"}
                      </span>
                    </span>
                  </a>
                ))}
              </div>
            </div>

            <p className="mt-3 text-xs text-tmuted" aria-live="polite">
              {champions === 1
                ? "1 game has a champion so far."
                : `${champions} of ${rows.length} games have a champion so far.`}{" "}
              Tap any row to play and chase the record.
            </p>
          </>
        )}
      </div>
    </section>
  );
}

function LeaderboardState({
  icon,
  title,
  text,
}: {
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-stroke bg-panel/60 px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-stroke bg-void">
        {icon}
      </span>
      <p className="mt-3 font-display text-base font-bold text-white">{title}</p>
      <p className="mt-1 max-w-md text-sm leading-relaxed text-tsecondary">{text}</p>
    </div>
  );
}

function LeaderboardSkeleton() {
  return (
    <div className="mt-6 overflow-hidden rounded-xl border-[1.5px] border-stroke bg-panel" aria-hidden="true">
      <div className="h-10 border-b border-line bg-[#0e1029]" />
      <div className="divide-y divide-line/80">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex animate-pulse items-center gap-3 px-5 py-4">
            <div className="h-9 w-9 shrink-0 rounded-lg bg-panel-hover" />
            <div className="h-11 w-16 shrink-0 rounded-md bg-panel-hover" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-4 w-2/5 rounded bg-panel-hover" />
              <div className="h-3 w-1/4 rounded bg-panel-hover" />
            </div>
            <div className="hidden h-4 w-24 rounded bg-panel-hover sm:block" />
            <div className="h-5 w-14 rounded bg-panel-hover" />
          </div>
        ))}
      </div>
    </div>
  );
}
