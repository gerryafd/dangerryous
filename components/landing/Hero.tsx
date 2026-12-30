import { Play, Star } from "lucide-react";
import { HeroShapes } from "./HeroShapes";
import { SITE } from "@/lib/site";

export function Hero() {
  return (
    <section id="home" className="hero-bg relative scroll-mt-24 overflow-hidden border-b border-line">
      <HeroShapes />

      <div className="wrap relative z-10 py-16 text-center sm:py-20 lg:py-24">
        <div className="mx-auto max-w-4xl">
          <h1 className="mx-auto max-w-[16ch] text-balance font-pixel text-[22px] leading-[1.55] text-white [text-shadow:0_4px_0_rgba(0,0,0,0.35),0_0_30px_rgba(34,211,238,0.18)] sm:text-[34px] sm:leading-[1.45] lg:text-[44px] lg:leading-[1.4]">
            {SITE.heroTitle}
          </h1>

          <p className="mx-auto mt-6 font-display text-[13px] font-bold uppercase leading-relaxed tracking-[0.18em] text-neon-lime sm:text-base lg:text-lg">
            {SITE.tagline}
          </p>

          <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-tsecondary sm:text-base">
            {SITE.description}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:mt-9 sm:flex-row sm:gap-5">
            <a
              href="#games"
              className="btn-arcade inline-flex w-full max-w-xs items-center justify-center gap-3 rounded-[10px] bg-neon-pink px-7 py-3.5 font-display text-base font-bold uppercase tracking-[0.08em] text-white shadow-[0_0_26px_rgba(236,28,122,0.35)] hover:bg-[#ff2f8c] hover:shadow-[0_0_34px_rgba(236,28,122,0.5)] sm:w-auto sm:min-w-[232px] sm:max-w-none sm:px-8 sm:py-4"
            >
              <Play size={20} className="fill-white" aria-hidden="true" />
              Play Games
            </a>
            <a
              href="#top-rated"
              className="btn-arcade inline-flex w-full max-w-xs items-center justify-center gap-3 rounded-[10px] bg-neon-blue px-7 py-3.5 font-display text-base font-bold uppercase tracking-[0.08em] text-white shadow-[0_0_26px_rgba(29,99,237,0.4)] hover:bg-[#2f74f5] hover:shadow-[0_0_34px_rgba(29,99,237,0.55)] sm:w-auto sm:min-w-[232px] sm:max-w-none sm:px-8 sm:py-4"
            >
              <Star size={20} className="fill-white" aria-hidden="true" />
              View Top Games
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
