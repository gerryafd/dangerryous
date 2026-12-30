// ============================================================
// Preview hasil static export (`out/`) secara lokal.
// Meniru perilaku Cloudflare Pages:
//   - /play/<slug>  → out/play.html (sesuai public/_redirects)
//   - /admin/reset-password → out/admin/reset-password.html
//   - /about → out/about.html (atau out/about/index.html)
// Jalankan setelah `npm run build`: npm run preview
// ============================================================
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";

const port = Number.parseInt(process.env.PORT ?? "4173", 10);
const hostname = process.env.HOST ?? "localhost";
const root = resolve(process.cwd(), "out");

if (!existsSync(join(root, "index.html"))) {
  console.error("Folder out/ belum ada. Jalankan `npm run build` terlebih dahulu.");
  process.exit(1);
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json; charset=utf-8",
};

function isFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

/** Cari file di out/ untuk sebuah pathname (clean URL). */
function resolveFile(pathname) {
  const clean = pathname.replace(/\\/g, "/");
  const safe = normalize(clean).replace(/^([/\\])+/, "");
  // Coba path apa adanya; jika tidak ketemu dan berakhiran "/", coba tanpa slash
  // (mis. /admin/ → admin.html) agar mirip perilaku clean URL Cloudflare Pages.
  const tries = [safe];
  const trimmed = safe.replace(/[\\/]+$/, "");
  if (trimmed && trimmed !== safe) tries.push(trimmed);

  for (const candidateSafe of tries) {
    const base = resolve(root, candidateSafe);
    if (base !== root && !base.startsWith(root + sep)) return null;

    const candidates = [];
    if (candidateSafe === "" || candidateSafe.endsWith("/")) {
      candidates.push(join(base, "index.html"));
    } else {
      candidates.push(base, `${base}.html`, join(base, "index.html"));
    }

    for (const candidate of candidates) {
      if (isFile(candidate)) return candidate;
    }
  }
  return null;
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? `${hostname}:${port}`}`);
  let file = null;

  // Aturan rewrite Cloudflare Pages (public/_redirects)
  if (/^\/play\/[^/]+\/?$/.test(url.pathname)) {
    file = join(root, "play.html");
  } else {
    file = resolveFile(url.pathname);
  }

  if (file) {
    const type = MIME[extname(file).toLowerCase()] ?? "application/octet-stream";
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" });
    createReadStream(file).pipe(res);
    return;
  }

  const notFound = join(root, "404.html");
  res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
  if (existsSync(notFound)) createReadStream(notFound).pipe(res);
  else res.end("404 Not Found");
});

server.on("error", (error) => {
  console.error(error.code === "EADDRINUSE" ? `Port ${port} sudah dipakai.` : error);
  process.exit(1);
});

server.listen(port, () => {
  console.log(`\n  Dangerryous Game Arcade (preview out/)\n  ➜  Local: http://${hostname}:${port}\n`);
});
