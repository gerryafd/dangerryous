"use client";

import { useEffect, useMemo, useState } from "react";
import { Footer } from "@/components/site/Footer";
import { Navbar } from "@/components/site/Navbar";
import {
  hasMultiplayer,
  isSoloOnly,
  latestGames,
  sortGames,
  topRatedGames,
  type Genre,
  type ModeFilter,
  type SortKey,
} from "@/lib/catalog";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Game } from "@/lib/supabase/types";
import { FeaturedAndLinks } from "./FeaturedAndLinks";
import { GameCatalog } from "./GameCatalog";
import { GenreBrowser } from "./GenreBrowser";
import { Hero } from "./Hero";
import { Leaderboard } from "./Leaderboard";
import { LowerSections } from "./LowerSections";
import type { LoadStatus, QuickAction } from "./types";

function scrollToSection(id: string) {
  window.requestAnimationFrame(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

export function ArcadeHome() {
  const [games, setGames] = useState<Game[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [reloadKey, setReloadKey] = useState(0);

  // Filter/sort state katalog (dikendalikan Quick Links, genre, search, sort).
  const [query, setQuery] = useState("");
  const [genreFilter, setGenreFilter] = useState<Genre | null>(null);
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");
  const [sort, setSort] = useState<SortKey>("newest");

  useEffect(() => {
    if (!isSupabaseConfigured) {
      console.error("[arcade] NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY belum diisi.");
      setStatus("error");
      return;
    }

    let cancelled = false;
    setStatus("loading");

    (async () => {
      try {
        // Hanya game berstatus publish yang boleh dibaca publik (RLS).
        const { data, error } = await getSupabase()
          .from("games")
          .select("*")
          .eq("is_published", true)
          .order("created_at", { ascending: false });

        if (cancelled) return;
        if (error) {
          console.error("[arcade] gagal memuat games:", error.message);
          setStatus("error");
          return;
        }
        setGames(data ?? []);
        setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        console.error("[arcade] gagal memuat games:", err);
        setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Game unggulan: yang ditandai admin; jika belum ada, pakai game terbaru.
  const featured = useMemo(
    () => games.find((game) => game.is_featured) ?? games[0] ?? null,
    [games],
  );
  const whatsNew = useMemo(() => latestGames(games, 3), [games]);
  const topRated = useMemo(() => topRatedGames(games, 3), [games]);

  const visibleGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = games.filter((game) => {
      if (genreFilter && game.genre !== genreFilter) return false;
      if (modeFilter === "multiplayer" && !hasMultiplayer(game.mode)) return false;
      if (modeFilter === "solo" && !isSoloOnly(game.mode)) return false;
      if (q) {
        const haystack = `${game.title} ${game.creator ?? ""} ${game.genre}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    return sortGames(filtered, sort);
  }, [games, query, genreFilter, modeFilter, sort]);

  const resetFilters = () => {
    setQuery("");
    setGenreFilter(null);
    setModeFilter("all");
  };

  const handleQuickLink = (action: QuickAction) => {
    resetFilters();
    if (action === "top") setSort("top");
    else if (action === "multiplayer") {
      setModeFilter("multiplayer");
      setSort("newest");
    } else setSort("newest");
    scrollToSection("games");
  };

  const handleGenreSelect = (genre: Genre) => {
    setGenreFilter((prev) => (prev === genre ? null : genre));
    scrollToSection("games");
  };

  const handleViewAllNew = () => {
    resetFilters();
    setSort("newest");
    scrollToSection("games");
  };

  const handleViewLeaderboard = () => {
    scrollToSection("leaderboard");
  };

  return (
    <div className="flex min-h-dvh flex-col bg-void">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <FeaturedAndLinks featured={featured} status={status} onQuickLink={handleQuickLink} />
        <GenreBrowser activeGenre={genreFilter} onSelect={handleGenreSelect} />
        <GameCatalog
          games={visibleGames}
          totalCount={games.length}
          status={status}
          query={query}
          onQueryChange={setQuery}
          genreFilter={genreFilter}
          onGenreChange={setGenreFilter}
          modeFilter={modeFilter}
          onModeChange={setModeFilter}
          sort={sort}
          onSortChange={setSort}
          onClearAll={resetFilters}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
        <Leaderboard games={games} status={status} />
        <LowerSections
          whatsNew={whatsNew}
          topRated={topRated}
          status={status}
          onViewAllNew={handleViewAllNew}
          onViewLeaderboard={handleViewLeaderboard}
        />
      </main>
      <Footer />
    </div>
  );
}
