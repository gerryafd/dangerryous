import { ArrowLeft } from "lucide-react";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";

type ArticlePageProps = {
  eyebrow: string;
  title: string;
  intro?: string;
  eyebrowClass?: string;
  children: React.ReactNode;
};

/** Kerangka halaman statis publik (About / FAQ / Privacy). */
export function ArticlePage({
  eyebrow,
  title,
  intro,
  eyebrowClass = "text-neon-cyan",
  children,
}: ArticlePageProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-void">
      <Navbar />
      <main className="flex-1">
        <article className="wrap max-w-3xl py-12 sm:py-16">
          <p
            className={`font-display text-xs font-bold uppercase tracking-[0.2em] sm:text-sm ${eyebrowClass}`}
          >
            {eyebrow}
          </p>
          <h1 className="mt-3 text-balance font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
            {title}
          </h1>
          {intro && (
            <p className="mt-4 text-base leading-relaxed text-tsecondary sm:text-lg">{intro}</p>
          )}

          <div className="mt-8 space-y-8 border-t border-line pt-8">{children}</div>

          <div className="mt-10 border-t border-line pt-6">
            <a
              href="/#games"
              className="btn-arcade inline-flex items-center gap-2 rounded-[10px] bg-neon-pink px-5 py-2.5 font-display text-sm font-bold uppercase tracking-[0.1em] text-white shadow-[0_0_20px_rgba(236,28,122,0.25)] hover:bg-[#ff2f8c]"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back to Arcade
            </a>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
