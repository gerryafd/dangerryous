import { Heart } from "lucide-react";
import { SITE } from "@/lib/site";

/** Footer publik — tanpa link/tombol Admin. */
export function Footer() {
  return (
    <footer className="border-t border-line bg-void">
      <div className="wrap flex flex-col items-center gap-6 py-8 text-center md:flex-row md:justify-between md:gap-4 md:text-left">
        <div className="flex items-center gap-2.5">
          <Heart size={22} className="shrink-0 fill-neon-pink text-neon-pink" aria-hidden="true" />
          <p className="font-display text-[12px] font-semibold uppercase leading-relaxed tracking-[0.16em] text-tsecondary">
            Made with passion.
            <br />
            Played by you.
          </p>
        </div>

        <p className="order-first font-pixel text-lg tracking-wide text-neon-lime [text-shadow:0_0_18px_rgba(124,252,0,0.4)] md:order-none md:text-xl">
          {SITE.gameOn}
        </p>

        <nav
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-tmuted sm:gap-x-4"
          aria-label="Tautan footer"
        >
          <a href="/about" className="py-1 transition-colors hover:text-white">
            About
          </a>
          <span className="text-stroke" aria-hidden="true">
            |
          </span>
          <a href="/faq" className="py-1 transition-colors hover:text-white">
            FAQ
          </a>
          <span className="text-stroke" aria-hidden="true">
            |
          </span>
          <a href="/privacy" className="py-1 transition-colors hover:text-white">
            Privacy
          </a>
        </nav>
      </div>
    </footer>
  );
}
