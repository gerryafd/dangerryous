import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fully static export -> deployed to Cloudflare Pages (output directory: `out`).
  // All Supabase access happens in the browser (anon key + RLS).
  output: "export",
  trailingSlash: false,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
