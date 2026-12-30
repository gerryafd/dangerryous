"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";
import { ArcadeLogo } from "@/components/ui/ArcadeLogo";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { AdminDashboard } from "./AdminDashboard";
import { AdminLogin } from "./AdminLogin";

/**
 * Root panel admin:
 * - undefined → sedang memeriksa sesi
 * - null      → belum login (tampilkan form login / lupa password)
 * - Session   → tampilkan dashboard
 */
export function AdminApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setSession(null);
      return;
    }

    const supabase = getSupabase();
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession ?? null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (session === undefined) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-void px-4">
        <ArcadeLogo className="h-12 w-auto" />
        <div className="flex items-center gap-2 text-sm text-tsecondary">
          <Loader2 size={18} className="animate-spin text-neon-cyan" aria-hidden="true" />
          Memeriksa sesi admin...
        </div>
      </div>
    );
  }

  if (!session) return <AdminLogin />;

  return <AdminDashboard session={session} />;
}
