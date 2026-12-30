import {
  Blocks,
  Flag,
  Flame,
  Mountain,
  Puzzle,
  Swords,
  Volleyball,
  type LucideIcon,
} from "lucide-react";
import { GENRES, GENRE_META, type Genre } from "@/lib/catalog";

const GENRE_ICONS: Record<Genre, LucideIcon> = {
  Action: Flame,
  Adventure: Mountain,
  Puzzle: Puzzle,
  Platformer: Blocks,
  RPG: Swords,
  Sports: Volleyball,
  Racing: Flag,
};

type GenreBrowserProps = {
  activeGenre: Genre | null;
  onSelect: (genre: Genre) => void;
};

export function GenreBrowser({ activeGenre, onSelect }: GenreBrowserProps) {
  return (
    <section id="genres" className="scroll-mt-24 border-b border-line bg-void py-8 sm:py-10">
      <div className="wrap">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-neon-purple sm:text-base">
            Browse by Genre
          </h2>
          <p className="hidden text-xs text-tmuted sm:block">Tap a genre to filter the catalog</p>
        </div>

        <div className="scrollbar-none -mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-7">
          {GENRES.map((genre) => {
            const Icon = GENRE_ICONS[genre];
            const color = GENRE_META[genre].color;
            const active = activeGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                aria-pressed={active}
                title={active ? `Remove ${genre} filter` : `Filter by ${genre}`}
                onClick={() => onSelect(genre)}
                className={`btn-arcade group flex min-w-[104px] snap-start flex-col items-center justify-center gap-2.5 rounded-xl border-[1.5px] px-2 py-4 sm:min-w-0 sm:py-5 ${
                  active
                    ? ""
                    : "border-stroke bg-panel hover:-translate-y-0.5 hover:border-neon-cyan hover:bg-panel-hover hover:shadow-[0_0_18px_rgba(34,211,238,0.16)]"
                }`}
                style={
                  active
                    ? {
                        borderColor: color,
                        backgroundColor: `${color}1a`,
                        boxShadow: `0 0 22px ${color}40`,
                      }
                    : undefined
                }
              >
                <Icon
                  size={30}
                  strokeWidth={2.1}
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:scale-110"
                  style={{ color }}
                />
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.08em] text-white sm:text-xs">
                  {genre}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
