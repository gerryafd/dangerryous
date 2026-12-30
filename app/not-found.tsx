import { Play } from "lucide-react";
import { Footer } from "@/components/site/Footer";
import { Navbar } from "@/components/site/Navbar";
import { ArcadeLogo } from "@/components/ui/ArcadeLogo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-void">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-lg text-center">
          <ArcadeLogo className="mx-auto h-16 w-auto" />
          <p className="mt-6 font-pixel text-5xl text-neon-pink [text-shadow:0_0_26px_rgba(236,28,122,0.45)] sm:text-6xl">
            404
          </p>
          <h1 className="mt-6 font-display text-2xl font-bold text-white sm:text-3xl">
            GAME OVER — page not found
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-tsecondary sm:text-base">
            Looks like this level doesn&apos;t exist. Head back to the arcade and pick another game.
          </p>
          <a
            href="/"
            className="btn-arcade mt-7 inline-flex items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-6 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-white shadow-[0_0_22px_rgba(236,28,122,0.3)] hover:bg-[#ff2f8c]"
          >
            <Play size={16} className="fill-white" aria-hidden="true" />
            Back to Arcade
          </a>
        </div>
      </main>
      <Footer />
    </div>
  );
}
