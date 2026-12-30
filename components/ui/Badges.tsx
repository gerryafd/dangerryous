import { genreColor, hasMultiplayer } from "@/lib/catalog";

export function GenreBadge({ genre, className = "" }: { genre: string; className?: string }) {
  const color = genreColor(genre);
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase leading-none tracking-[0.08em] ${className}`}
      style={{ color, borderColor: `${color}80`, backgroundColor: `${color}1a` }}
    >
      {genre}
    </span>
  );
}

/** Label mode: "Solo", "Multiplayer Online", atau keduanya. */
export function ModeBadges({ mode, className = "" }: { mode: string; className?: string }) {
  const multiplayer = hasMultiplayer(mode);
  const solo = /solo/i.test(mode);

  return (
    <span className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}>
      {solo && (
        <span className="inline-flex items-center whitespace-nowrap rounded-md border border-tmuted/50 bg-tmuted/10 px-2 py-0.5 text-[10px] font-semibold uppercase leading-none tracking-[0.08em] text-tsecondary">
          Solo
        </span>
      )}
      {multiplayer && (
        <span className="inline-flex items-center whitespace-nowrap rounded-md border border-neon-cyan/60 bg-neon-cyan/10 px-2 py-0.5 text-[10px] font-semibold uppercase leading-none tracking-[0.08em] text-neon-cyan">
          Multiplayer Online
        </span>
      )}
    </span>
  );
}

export function NewBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-md bg-neon-lime px-2 py-1 font-display text-[10px] font-bold uppercase leading-none tracking-[0.08em] text-[#0b1600] shadow-[0_0_12px_rgba(124,252,0,0.35)] ${className}`}
    >
      NEW!
    </span>
  );
}
