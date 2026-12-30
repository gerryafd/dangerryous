import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Admin — Dangerryous Game Arcade" },
  description: "Hidden admin panel for Dangerryous Game Arcade.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
