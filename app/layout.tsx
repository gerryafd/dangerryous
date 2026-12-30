import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Inter, Press_Start_2P } from "next/font/google";
import "./globals.css";

const pressStart = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-press-start",
  display: "swap",
});

const chakra = Chakra_Petch({
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-chakra",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const siteDescription =
  "Play awesome mini games, rate your favorites, and help build the best arcade online. New games added regularly — check back often!";

export const metadata: Metadata = {
  metadataBase: new URL("https://dangerryous.pages.dev"),
  title: {
    default: "Dangerryous Game Arcade — Play. Rate. Repeat.",
    template: "%s | Dangerryous Game Arcade",
  },
  description: siteDescription,
  applicationName: "Dangerryous Game Arcade",
  keywords: ["mini games", "arcade", "browser games", "multiplayer online", "Dangerryous"],
  openGraph: {
    title: "Dangerryous Game Arcade — Play. Rate. Repeat.",
    description: siteDescription,
    siteName: "Dangerryous Game Arcade",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Dangerryous Game Arcade — Play. Rate. Repeat.",
    description: siteDescription,
  },
};

export const viewport: Viewport = {
  themeColor: "#09091B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${pressStart.variable} ${chakra.variable} ${inter.variable}`}>
      <body className="min-h-dvh bg-void font-body text-white antialiased">{children}</body>
    </html>
  );
}
