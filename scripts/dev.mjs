// ============================================================
// Dev server dengan dukungan URL /play/<slug> (mirip rewrite Cloudflare Pages).
// Jalankan: npm run dev
// ============================================================
import { createServer } from "node:http";
import next from "next";

const port = Number.parseInt(process.env.PORT ?? "3000", 10);
const hostname = process.env.HOST ?? "localhost";
const dev = process.env.NODE_ENV !== "production";

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

/** /play, /play/, /play/<slug>, /play/<slug>/ → /play (slug tetap di URL browser). */
function isPlayRoute(pathname) {
  return pathname === "/play" || pathname === "/play/" || /^\/play\/[^/]+\/?$/.test(pathname);
}

await app.prepare();

const server = createServer((req, res) => {
  try {
    const rawUrl = req.url ?? "/";
    const url = new URL(rawUrl, `http://${req.headers.host ?? `${hostname}:${port}`}`);
    if (isPlayRoute(url.pathname)) {
      req.url = `/play${url.search}`;
    }
  } catch {
    // URL tidak valid → biarkan Next menanganinya.
  }
  return handle(req, res);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`\nPort ${port} sudah dipakai. Hentikan proses lain atau jalankan dengan PORT lain, contoh: PORT=3001 npm run dev\n`);
  } else {
    console.error(error);
  }
  process.exit(1);
});

server.listen(port, () => {
  console.log(`\n  Dangerryous Game Arcade (dev)\n  ➜  Local:   http://${hostname}:${port}\n  ➜  Admin:   http://${hostname}:${port}/admin\n`);
});

function shutdown() {
  server.close(() => process.exit(0));
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
