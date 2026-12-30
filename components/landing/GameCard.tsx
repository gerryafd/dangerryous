import { Play, Star } from "lucide-react";
import { GenreBadge, ModeBadges } from "@/components/ui/Badges";
import { GameThumb } from "@/components/ui/GameThumb";
import { RatingStars } from "@/components/ui/RatingStars";
import { formatPlayCount, isNewGame, playHref } from "@/lib/catalog";
import type { Game } from "@/lib/supabase/types";

export function GameCard({ game }: { game: Game }) {
  const href = playHref(game.slug);
  const isNew = isNewGame(game.created_at);
  const rating = Number(game.rating ?? 0);
  const hasRating = rating > 0;

  return (
    <article className="group flex flex-col rounded-xl border-[1.5px] border-stroke bg-panel p-4 transition duration-200 hover:-translate-y-1 hover:border-neon-cyan hover:bg-panel-hover/60 hover:shadow-[0_0_22px_rgba(34,211,238,0.18)]">
      <a
        href={href}
        aria-label={`Play ${game.title}`}
        className="relative block aspect-video overflow-hidden rounded-lg border border-stroke"
      >
        <GameThumb src={game.thumbnail_url} title={game.title} seed={game.slug} className="h-full w-full" />
        {isNew && (
          <span className="absolute left-2.5 top-2.5 rounded-md bg-neon-lime px-2 py-1 font-display text-[10px] font-bold uppercase leading-none tracking-[0.08em] text-[#0b1600] shadow-[0_0_12px_rgba(124,252,0,0.4)]">
            NEW!
          </span>
        )}
      </a>

      <div className="mt-3.5 flex flex-1 flex-col">
        <h3 className="font-display text-lg font-bold leading-snug text-white">
          <a href={href} className="transition-colors group-hover:text-neon-cyan">
            {game.title}
          </a>
        </h3>
        <p className="mt-0.5 text-xs text-tmuted">
          by <span className="font-medium text-tsecondary">{game.creator || "Dangerryous"}</span>
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <GenreBadge genre={game.genre} />
          <ModeBadges mode={game.mode} />
        </div>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-tsecondary">{game.description}</p>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 text-xs text-tsecondary">
            <span className="inline-flex items-center gap-1.5" title="Times played">
              <Play size={13} className="fill-neon-cyan text-neon-cyan" aria-hidden="true" />
              <span className="font-semibold text-white">{formatPlayCount(game.play_count)}</span>
              <span>played</span>
            </span>

            {hasRating ? (
              <span className="inline-flex items-center gap-1.5" title={`Rated ${rating.toFixed(1)} out of 5`}>
                <RatingStars rating={rating} size={13} />
                <span className="font-semibold text-white">{rating.toFixed(1)}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-tmuted" title="No rating yet">
                <Star size={13} aria-hidden="true" />
                Unrated
              </span>
            )}
          </div>

          <a
            href={href}
            className="btn-arcade mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-4 py-2.5 font-display text-sm font-bold uppercase tracking-[0.1em] text-white shadow-[0_0_18px_rgba(236,28,122,0.25)] hover:bg-[#ff2f8c] hover:shadow-[0_0_24px_rgba(236,28,122,0.45)]"
          >
            <Play size={16} className="fill-white" aria-hidden="true" />
            Play Now
          </a>
        </div>
      </div>
    </article>
  );
}
