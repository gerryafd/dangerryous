import { Star } from "lucide-react";

type RatingStarsProps = {
  rating: number;
  size?: number;
  className?: string;
};

/** Bintang rating 5 buah dengan isi parsial sesuai nilai 0–5. */
export function RatingStars({ rating, size = 14, className = "" }: RatingStarsProps) {
  const value = Math.max(0, Math.min(5, Number(rating) || 0));
  const pct = (value / 5) * 100;

  return (
    <span
      className={`relative inline-flex shrink-0 align-middle ${className}`}
      role="img"
      aria-label={`Rating ${value.toFixed(1)} dari 5`}
    >
      <span className="flex text-stroke">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} size={size} strokeWidth={1.5} className="shrink-0 fill-current" />
        ))}
      </span>
      <span
        className="absolute inset-y-0 left-0 flex overflow-hidden text-neon-yellow"
        style={{ width: `${pct}%` }}
        aria-hidden="true"
      >
        <span className="flex w-max">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} size={size} strokeWidth={1.5} className="shrink-0 fill-current" />
          ))}
        </span>
      </span>
    </span>
  );
}
