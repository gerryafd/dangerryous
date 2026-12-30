import { ChevronRight, Clock, Gamepad2, Play, Star, type LucideIcon } from "lucide-react";
import { GenreBadge, ModeBadges, NewBadge } from "@/components/ui/Badges";
import { GameThumb } from "@/components/ui/GameThumb";
import { isNewGame, playHref } from "@/lib/catalog";
import type { Game } from "@/lib/supabase/types";
import type { LoadStatus, QuickAction } from "./types";

type QuickLink = {
  action: QuickAction;
  label: string;
  icon: LucideIcon;
  iconClass: string;
  fillIcon?: boolean;
};

const QUICK_LINKS: QuickLink[] = [
  { action: "play", label: "Play Games", icon: Play, iconClass: "text-neon-lime", fillIcon: true },
  { action: "top", label: "Top Rated", icon: Star, iconClass: "text-neon-yellow", fillIcon: true },
  { action: "multiplayer", label: "Multiplayer Online", icon: Gamepad2, iconClass: "text-neon-pink" },
  { action: "recent", label: "Recently Added", icon: Clock, iconClass: "text-[#4f8ff7]" },
];

type FeaturedAndLinksProps = {
  featured: Game | null;
  status: LoadStatus;
  onQuickLink: (action: QuickAction) => void;
};

export function FeaturedAndLinks({ featured, status, onQuickLink }: FeaturedAndLinksProps) {
  return (
    <section className="border-b border-line bg-void">
      <div className="wrap grid grid-cols-1 gap-8 py-8 sm:py-10 lg:grid-cols-[1.12fr_0.88fr] lg:gap-0">
        {/* ---------- Featured Game ---------- */}
        <div className="lg:pr-8 xl:pr-10">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-neon-pink sm:text-base">
            Featured Game
          </h2>
          <div className="mt-4">
            {status === "loading" && <FeaturedSkeleton />}
            {status === "error" && (
              <NoticePanel message="Couldn't load the featured game right now. Please refresh the page in a moment." />
            )}
            {status === "ready" && !featured && (
              <NoticePanel message="No games published yet. The arcade is warming up — check back soon!" />
            )}
            {status === "ready" && featured && <FeaturedCard game={featured} />}
          </div>
        </div>

        {/* ---------- Quick Links ---------- */}
        <div className="lg:border-l lg:border-line lg:pl-8 xl:pl-10">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-neon-cyan sm:text-base">
            Quick Links
          </h2>
          <div className="mt-4 flex flex-col gap-2.5">
            {QUICK_LINKS.map(({ action, label, icon: Icon, iconClass, fillIcon }) => (
              <button
                key={action}
                type="button"
                onClick={() => onQuickLink(action)}
                className="btn-arcade group flex w-full items-center gap-3.5 rounded-[10px] border-[1.5px] border-stroke bg-panel px-4 py-3.5 text-left hover:border-neon-cyan hover:bg-panel-hover hover:shadow-[0_0_18px_rgba(34,211,238,0.16)]"
              >
                <Icon
                  size={22}
                  aria-hidden="true"
                  className={`shrink-0 transition-transform duration-200 group-hover:scale-110 ${iconClass} ${fillIcon ? "fill-current" : ""}`}
                />
                <span className="flex-1 font-display text-[13px] font-bold uppercase tracking-[0.08em] text-white sm:text-sm">
                  {label}
                </span>
                <ChevronRight
                  size={18}
                  aria-hidden="true"
                  className="shrink-0 text-tmuted transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-neon-cyan"
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function FeaturedCard({ game }: { game: Game }) {
  const href = playHref(game.slug);
  const isNew = isNewGame(game.created_at);

  return (
    <article className="rounded-xl border-[1.5px] border-stroke bg-panel p-4 transition-colors duration-200 hover:border-neon-pink/60 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:gap-5">
        <a
          href={href}
          aria-label={`Play ${game.title}`}
          className="block aspect-video w-full shrink-0 overflow-hidden rounded-lg border border-stroke sm:aspect-[4/3] sm:w-[44%]"
        >
          <GameThumb
            src={game.thumbnail_url}
            title={game.title}
            seed={game.slug}
            className="h-full w-full"
            eager
          />
        </a>

        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="font-display text-xl font-bold leading-tight text-white sm:text-2xl">
            <a href={href} className="transition-colors hover:text-neon-cyan">
              {game.title}
            </a>
          </h3>
          <p className="mt-1 text-sm text-tsecondary">
            By <span className="font-semibold text-neon-pink">{game.creator || "Dangerryous"}</span>
          </p>
          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-tsecondary sm:line-clamp-4">
            {game.description}
          </p>
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
            <GenreBadge genre={game.genre} />
            <ModeBadges mode={game.mode} />
            {isNew && <NewBadge />}
          </div>
        </div>
      </div>

      <a
        href={href}
        className="btn-arcade mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-white shadow-[0_0_20px_rgba(236,28,122,0.3)] hover:bg-[#ff2f8c] hover:shadow-[0_0_28px_rgba(236,28,122,0.5)] sm:text-base"
      >
        <Play size={18} className="fill-white" aria-hidden="true" />
        Play Now
      </a>
    </article>
  );
}

function NoticePanel({ message }: { message: string }) {
  return (
    <div className="flex min-h-[240px] items-center justify-center rounded-xl border-[1.5px] border-dashed border-stroke bg-panel/60 p-6 text-center">
      <p className="max-w-sm text-sm leading-relaxed text-tsecondary">{message}</p>
    </div>
  );
}

function FeaturedSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border-[1.5px] border-stroke bg-panel p-4 sm:p-5" aria-hidden="true">
      <div className="flex flex-col gap-4 sm:flex-row sm:gap-5">
        <div className="aspect-video w-full shrink-0 rounded-lg bg-panel-hover sm:aspect-[4/3] sm:w-[44%]" />
        <div className="flex flex-1 flex-col gap-3 pt-1">
          <div className="h-6 w-3/4 rounded bg-panel-hover" />
          <div className="h-4 w-1/3 rounded bg-panel-hover" />
          <div className="h-3.5 w-full rounded bg-panel-hover" />
          <div className="h-3.5 w-11/12 rounded bg-panel-hover" />
          <div className="h-3.5 w-2/3 rounded bg-panel-hover" />
          <div className="mt-1 flex gap-2">
            <div className="h-5 w-16 rounded bg-panel-hover" />
            <div className="h-5 w-24 rounded bg-panel-hover" />
          </div>
        </div>
      </div>
      <div className="mt-4 h-12 w-full rounded-[10px] bg-panel-hover" />
    </div>
  );
}
