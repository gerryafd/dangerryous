"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { ArcadeLogo } from "@/components/ui/ArcadeLogo";
import { SITE } from "@/lib/site";

type Section = "home" | "games" | "leaderboard" | "top" | "about" | null;

const NAV_ITEMS: { label: string; section: Exclude<Section, null> }[] = [
  { label: "HOME", section: "home" },
  { label: "GAMES", section: "games" },
  { label: "LEADERBOARD", section: "leaderboard" },
  { label: "TOP RATED", section: "top" },
  { label: "ABOUT", section: "about" },
];

/** Hash section di landing page (home & about tidak memakai hash). */
const SECTION_HASH: Partial<Record<Exclude<Section, null>, string>> = {
  games: "#games",
  leaderboard: "#leaderboard",
  top: "#top-rated",
};

function sectionFromHash(hash: string): Section {
  if (hash === "#games") return "games";
  if (hash === "#leaderboard") return "leaderboard";
  if (hash === "#top-rated") return "top";
  return "home";
}

/**
 * Navbar publik. PENTING: tidak ada link/tombol Admin di sini (lihat PRD).
 * Link memakai <a> biasa agar anchor (#games, #leaderboard, #top-rated)
 * smooth-scroll dan tetap bekerja pada static export.
 */
export function Navbar() {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<Section>(null);

  const syncSection = useCallback(() => {
    if (onHome) setSection(sectionFromHash(window.location.hash));
    else if (pathname === "/about") setSection("about");
    else setSection(null);
  }, [onHome, pathname]);

  useEffect(() => {
    setOpen(false);
    syncSection();
  }, [syncSection]);

  useEffect(() => {
    if (!onHome) return;
    window.addEventListener("hashchange", syncSection);
    return () => window.removeEventListener("hashchange", syncSection);
  }, [onHome, syncSection]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const hrefFor = (target: Exclude<Section, null>): string => {
    if (target === "about") return "/about";
    if (target === "home") return onHome ? "#home" : "/";
    const hash = SECTION_HASH[target] ?? "#games";
    return onHome ? hash : `/${hash}`;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-void/95 backdrop-blur supports-[backdrop-filter]:bg-void/85">
      <div className="wrap flex h-16 items-center justify-between gap-4 sm:h-[72px]">
        {/* Brand */}
        <a
          href={onHome ? "#home" : "/"}
          className="group flex shrink-0 items-center gap-2.5"
          aria-label={`${SITE.name} — beranda`}
          onClick={() => setOpen(false)}
        >
          <ArcadeLogo className="h-10 w-auto transition-transform duration-200 group-hover:-translate-y-0.5 sm:h-11" />
          <span className="flex flex-col leading-none">
            <span className="font-display text-[19px] font-bold tracking-[0.04em] text-white sm:text-[22px]">
              {SITE.brandTop}
            </span>
            <span className="mt-1 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-neon-pink sm:text-[11px]">
              {SITE.brandBottom}
            </span>
          </span>
        </a>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-5 md:flex lg:gap-8" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const active = section === item.section;
            return (
              <a
                key={item.section}
                href={hrefFor(item.section)}
                aria-current={active ? "page" : undefined}
                className={`btn-arcade relative py-2 font-display text-[13px] font-bold uppercase tracking-[0.12em] transition-colors lg:text-sm ${
                  active ? "text-white" : "text-tsecondary hover:text-white"
                }`}
              >
                {item.label}
                <span
                  className={`absolute inset-x-0 -bottom-[3px] h-[3px] rounded-full bg-neon-yellow transition-all duration-200 ${
                    active ? "opacity-100" : "scale-x-0 opacity-0"
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Mobile toggle */}
        <button
          type="button"
          className="btn-arcade inline-flex h-10 w-10 items-center justify-center rounded-lg border-[1.5px] border-stroke bg-panel text-white hover:border-neon-cyan md:hidden"
          aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Navigasi mobile"
          className="absolute inset-x-0 top-full border-b border-line bg-void shadow-[0_18px_40px_rgba(0,0,0,0.55)] md:hidden"
        >
          <div className="wrap flex flex-col py-2">
            {NAV_ITEMS.map((item) => {
              const active = section === item.section;
              return (
                <a
                  key={item.section}
                  href={hrefFor(item.section)}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between border-b border-line/70 px-1 py-3.5 font-display text-sm font-bold uppercase tracking-[0.14em] transition-colors last:border-b-0 ${
                    active ? "text-neon-yellow" : "text-tsecondary hover:text-white"
                  }`}
                >
                  {item.label}
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-neon-yellow" />}
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
