import {
  ChevronDown,
  Gamepad2,
  RotateCcw,
  Search,
  TriangleAlert,
  X,
} from "lucide-react";
import { SORT_OPTIONS, type Genre, type ModeFilter, type SortKey } from "@/lib/catalog";
import type { Game } from "@/lib/supabase/types";
import { GameCard } from "./GameCard";
import type { LoadStatus } from "./types";

const MODE_FILTER_LABEL: Record<ModeFilter, string> = {
  all: "",
  solo: "Solo",
  multiplayer: "Multiplayer Online",
};

type GameCatalogProps = {
  games: Game[];
  totalCount: number;
  status: LoadStatus;
  query: string;
  onQueryChange: (value: string) => void;
  genreFilter: Genre | null;
  onGenreChange: (genre: Genre | null) => void;
  modeFilter: ModeFilter;
  onModeChange: (mode: ModeFilter) => void;
  sort: SortKey;
  onSortChange: (sort: SortKey) => void;
  onClearAll: () => void;
  onRetry: () => void;
};

export function GameCatalog({
  games,
  totalCount,
  status,
  query,
  onQueryChange,
  genreFilter,
  onGenreChange,
  modeFilter,
  onModeChange,
  sort,
  onSortChange,
  onClearAll,
  onRetry,
}: GameCatalogProps) {
  const hasFilters = Boolean(query.trim() || genreFilter || modeFilter !== "all");
  const countLabel =
    status === "ready"
      ? games.length === totalCount
        ? `${totalCount} game${totalCount === 1 ? "" : "s"}`
        : `${games.length} of ${totalCount} games`
      : null;

  return (
    <section id="games" className="scroll-mt-24 border-b border-line bg-void py-10 sm:py-12">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-neon-cyan sm:text-base">
            Game Catalog
          </h2>
          {countLabel && (
            <p className="text-xs text-tmuted" aria-live="polite">
              {countLabel}
            </p>
          )}
        </div>

        {/* Search + sort */}
        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <label htmlFor="game-search" className="sr-only">
              Search games by title
            </label>
            <Search
              size={17}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tmuted"
            />
            <input
              id="game-search"
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Search games by title..."
              autoComplete="off"
              className="field-input pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-tmuted transition-colors hover:text-white"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="relative md:w-52">
            <label htmlFor="game-sort" className="sr-only">
              Sort games
            </label>
            <select
              id="game-sort"
              value={sort}
              onChange={(event) => onSortChange(event.target.value as SortKey)}
              className="field-input cursor-pointer appearance-none pr-9"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-tmuted"
            />
          </div>
        </div>

        {/* Active filter chips */}
        {hasFilters && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {genreFilter && <FilterChip label={genreFilter} onRemove={() => onGenreChange(null)} />}
            {modeFilter !== "all" && (
              <FilterChip
                label={MODE_FILTER_LABEL[modeFilter]}
                onRemove={() => onModeChange("all")}
              />
            )}
            {query.trim() && (
              <FilterChip label={`Search: “${query.trim()}”`} onRemove={() => onQueryChange("")} />
            )}
            <button
              type="button"
              onClick={onClearAll}
              className="ml-1 py-1 text-xs font-semibold text-tmuted underline decoration-tmuted/50 underline-offset-4 transition-colors hover:text-white"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Content */}
        <div className="mt-6">
          {status === "loading" && <CatalogSkeleton />}

          {status === "error" && (
            <div className="flex flex-col items-center justify-center rounded-xl border-[1.5px] border-dashed border-stroke bg-panel/60 px-6 py-14 text-center">
              <TriangleAlert size={34} className="text-neon-yellow" aria-hidden="true" />
              <h3 className="mt-3 font-display text-lg font-bold text-white">
                Games couldn&apos;t be loaded
              </h3>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-tsecondary">
                Check your internet connection and try again. Site owner: make sure the Supabase
                environment variables are set (see README).
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="btn-arcade mt-5 inline-flex items-center gap-2 rounded-[10px] border-[1.5px] border-neon-cyan/70 px-5 py-2.5 font-display text-sm font-bold uppercase tracking-[0.1em] text-white hover:bg-neon-cyan/10"
              >
                <RotateCcw size={16} aria-hidden="true" />
                Try Again
              </button>
            </div>
          )}

          {status === "ready" && games.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-xl border-[1.5px] border-dashed border-stroke bg-panel/60 px-6 py-14 text-center">
              <Gamepad2 size={36} className="text-tmuted" aria-hidden="true" />
              <h3 className="mt-3 font-display text-lg font-bold text-white">
                {totalCount === 0 ? "The arcade is warming up" : "No games match your filters"}
              </h3>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-tsecondary">
                {totalCount === 0
                  ? "No games have been published yet. New games are added regularly — check back soon!"
                  : "Try a different search term or clear the active filters to see all games."}
              </p>
              {totalCount > 0 && (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="btn-arcade mt-5 inline-flex items-center gap-2 rounded-[10px] border-[1.5px] border-neon-cyan/70 px-5 py-2.5 font-display text-sm font-bold uppercase tracking-[0.1em] text-white hover:bg-neon-cyan/10"
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  Clear Filters
                </button>
              )}
            </div>
          )}

          {status === "ready" && games.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {games.map((game) => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-neon-cyan/40 bg-neon-cyan/10 py-1 pl-3 pr-1.5 text-[11px] font-semibold text-neon-cyan">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove filter ${label}`}
        className="rounded-full p-0.5 transition-colors hover:bg-neon-cyan/20 hover:text-white"
      >
        <X size={12} aria-hidden="true" />
      </button>
    </span>
  );
}

function CatalogSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse rounded-xl border-[1.5px] border-stroke bg-panel p-4"
        >
          <div className="aspect-video rounded-lg bg-panel-hover" />
          <div className="mt-4 h-5 w-2/3 rounded bg-panel-hover" />
          <div className="mt-2 h-3.5 w-1/3 rounded bg-panel-hover" />
          <div className="mt-3.5 flex gap-2">
            <div className="h-5 w-16 rounded bg-panel-hover" />
            <div className="h-5 w-12 rounded bg-panel-hover" />
          </div>
          <div className="mt-3.5 h-3.5 w-full rounded bg-panel-hover" />
          <div className="mt-2 h-3.5 w-4/5 rounded bg-panel-hover" />
          <div className="mt-5 h-10 w-full rounded-[10px] bg-panel-hover" />
        </div>
      ))}
    </div>
  );
}
