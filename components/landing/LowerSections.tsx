import { ArrowRight, ChevronRight } from "lucide-react";
import { NewBadge } from "@/components/ui/Badges";
import { GameThumb } from "@/components/ui/GameThumb";
import { RatingStars } from "@/components/ui/RatingStars";
import {
  formatPlayCount,
  formatRating,
  isNewGame,
  playHref,
} from "@/lib/catalog";
import type { Game } from "@/lib/supabase/types";
import type { LoadStatus } from "./types";

type LowerSectionsProps = {
  whatsNew: Game[];
  topRated: Game[];
  status: LoadStatus;
  onViewAllNew: () => void;
  onViewLeaderboard: () => void;
};

export function LowerSections({
  whatsNew,
  topRated,
  status,
  onViewAllNew,
  onViewLeaderboard,
}: LowerSectionsProps) {
  return (
    <section id="top-rated" className="scroll-mt-24 bg-void py-10 sm:py-12">
      <div className="wrap grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* ---------- What's New ---------- */}
        <div className="flex flex-col rounded-xl border-[1.5px] border-stroke bg-panel p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-neon-cyan sm:text-base">
              What&apos;s New?
            </h2>
            <span className="text-[11px] uppercase tracking-[0.12em] text-tmuted">Latest 3</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-tmuted">
            Fresh from the arcade — the newest games added to the catalog.
          </p>

          <div className="mt-3 flex-1">
            {status === "loading" && <ListSkeleton />}
            {status === "error" && <ListPlaceholder text="Couldn't load the latest games." />}
            {status === "ready" && whatsNew.length === 0 && (
              <ListPlaceholder text="Nothing here yet. New games are on the way!" />
            )}
            {status === "ready" && whatsNew.length > 0 && (
              <div className="flex flex-col divide-y divide-line/80">
                {whatsNew.map((game) => {
                  const isNew = isNewGame(game.created_at);
                  return (
                    <a
                      key={game.id}
                      href={playHref(game.slug)}
                      className="group flex items-center gap-3 py-3 first:pt-2"
                    >
                      <div className="h-12 w-16 shrink-0 overflow-hidden rounded-md border border-stroke">
                        <GameThumb
                          src={game.thumbnail_url}
                          title={game.title}
                          seed={game.slug}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-bold text-white transition-colors group-hover:text-neon-cyan sm:text-[15px]">
                          {game.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-tmuted">
                          {game.genre} · {game.mode}
                        </p>
                      </div>
                      {isNew ? (
                        <NewBadge className="shrink-0" />
                      ) : (
                        <ChevronRight
                          size={16}
                          aria-hidden="true"
                          className="shrink-0 text-tmuted transition-all group-hover:translate-x-0.5 group-hover:text-neon-cyan"
                        />
                      )}
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onViewAllNew}
            className="btn-arcade mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-neon-blue/70 px-4 py-2.5 font-display text-xs font-bold uppercase tracking-[0.1em] text-white hover:border-neon-blue hover:bg-neon-blue/15 sm:text-sm"
          >
            View All New Games
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>

        {/* ---------- Top Rated ---------- */}
        <div className="flex flex-col rounded-xl border-[1.5px] border-stroke bg-panel p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-neon-yellow sm:text-base">
              Top Rated
            </h2>
            <span className="text-[11px] uppercase tracking-[0.12em] text-tmuted">All-time top 3</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-tmuted">
            The highest rated games in the arcade, ranked by players&apos; favorites.
          </p>

          <div className="mt-3 flex-1">
            {status === "loading" && <ListSkeleton />}
            {status === "error" && <ListPlaceholder text="Couldn't load the leaderboard." />}
            {status === "ready" && topRated.length === 0 && (
              <ListPlaceholder text="The leaderboard is empty until games are published." />
            )}
            {status === "ready" && topRated.length > 0 && (
              <div className="flex flex-col divide-y divide-line/80">
                {topRated.map((game, index) => (
                  <a
                    key={game.id}
                    href={playHref(game.slug)}
                    className="group flex items-center gap-3 py-3 first:pt-2"
                  >
                    <span className="w-6 shrink-0 text-center font-pixel text-sm text-neon-yellow sm:text-base">
                      {index + 1}
                    </span>
                    <div className="h-11 w-14 shrink-0 overflow-hidden rounded-md border border-stroke">
                      <GameThumb
                        src={game.thumbnail_url}
                        title={game.title}
                        seed={game.slug}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-bold text-white transition-colors group-hover:text-neon-cyan sm:text-[15px]">
                        {game.title}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <RatingStars rating={game.rating} size={12} />
                        <span className="text-[11px] text-tmuted">
                          {Number(game.rating) > 0
                            ? `${formatPlayCount(game.play_count)} played`
                            : "Unrated"}
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 font-display text-base font-bold text-white sm:text-lg">
                      {formatRating(game.rating)}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onViewLeaderboard}
            className="btn-arcade mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-neon-blue/70 px-4 py-2.5 font-display text-xs font-bold uppercase tracking-[0.1em] text-white hover:border-neon-blue hover:bg-neon-blue/15 sm:text-sm"
          >
            View Leaderboard
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

function ListPlaceholder({ text }: { text: string }) {
  return (
    <div className="flex min-h-[180px] items-center justify-center rounded-lg border border-dashed border-stroke px-4 py-6 text-center">
      <p className="text-sm text-tsecondary">{text}</p>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-4 py-2" aria-hidden="true">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-3">
          <div className="h-12 w-16 shrink-0 rounded-md bg-panel-hover" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-1/2 rounded bg-panel-hover" />
            <div className="h-3 w-2/5 rounded bg-panel-hover" />
          </div>
          <div className="h-5 w-10 rounded bg-panel-hover" />
        </div>
      ))}
    </div>
  );
}
