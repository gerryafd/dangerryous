"use client";

import { useEffect, useState } from "react";

const PLACEHOLDER_PALETTES: [string, string][] = [
  ["#4a1160", "#ec1c7a"],
  ["#0b2a6b", "#22d3ee"],
  ["#1d3f12", "#7cfc00"],
  ["#5b2a04", "#ffc700"],
  ["#3a1266", "#9d4edd"],
  ["#0e3a52", "#1d63ed"],
  ["#5a0f3d", "#f59e0b"],
];

function hashString(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) >>> 0;
  return h;
}

type GameThumbProps = {
  src?: string | null;
  title: string;
  seed?: string;
  className?: string;
  /** Eager-load untuk thumbnail yang tampil di atas fold (mis. Featured Game). */
  eager?: boolean;
};

/**
 * Thumbnail game dengan fallback gradient placeholder otomatis
 * (dipakai jika thumbnail kosong atau gagal dimuat).
 */
export function GameThumb({ src, title, seed, className = "", eager = false }: GameThumbProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showImage = Boolean(src) && !failed;
  const initial = (title.trim()[0] ?? "?").toUpperCase();
  const [from, to] =
    PLACEHOLDER_PALETTES[hashString(seed || title || "arcade") % PLACEHOLDER_PALETTES.length];

  return (
    <div
      className={`relative isolate overflow-hidden ${className}`}
      style={{ backgroundImage: `linear-gradient(135deg, ${from} 0%, ${to} 100%)` }}
    >
      {showImage ? (
        // Thumbnail berasal dari Supabase Storage (domain dinamis) → pakai <img> biasa.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src ?? undefined}
          alt=""
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div
          role="img"
          aria-label={`${title} — placeholder thumbnail`}
          className="absolute inset-0 flex items-center justify-center"
        >
          <div className="arcade-grid absolute inset-0 opacity-45" />
          <div className="absolute -right-5 -top-5 h-24 w-24 rotate-12 rounded-lg border-4 border-white/15" />
          <div className="absolute -bottom-6 -left-4 h-20 w-20 -rotate-12 rounded-md border-4 border-black/15" />
          <span
            className="relative font-pixel text-4xl text-white/95 sm:text-5xl"
            style={{ textShadow: "3px 3px 0 rgba(0,0,0,0.35)" }}
          >
            {initial}
          </span>
          <span className="absolute bottom-2 left-2.5 font-display text-[9px] font-bold uppercase tracking-[0.2em] text-white/75">
            Dangerryous Arcade
          </span>
        </div>
      )}
    </div>
  );
}
