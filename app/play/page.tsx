import type { Metadata } from "next";
import { GamePlayer } from "@/components/player/GamePlayer";

export const metadata: Metadata = {
  title: "Play",
  description: "Play a mini game on Dangerryous Game Arcade.",
};

/**
 * Halaman player untuk URL /play/:slug.
 * Cloudflare Pages me-rewrite /play/* → /play.html (public/_redirects),
 * lalu GamePlayer membaca slug dari path browser.
 */
export default function PlayPage() {
  return <GamePlayer />;
}
