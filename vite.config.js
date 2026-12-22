import { defineConfig } from "vite";
import { copyFileSync, createReadStream, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";

// Audio và ảnh đề nghe nằm trong src/LISTENING; phục vụ tại /listening/... (dev) và chép vào dist/listening (build).
const LISTENING_MEDIA = {
  "/listening/audio/": "src/LISTENING/Audio/Audio",
  "/listening/img/": "src/LISTENING/img",
};
const TYPES = { ".mp3": "audio/mpeg", ".jpg": "image/jpeg", ".png": "image/png" };

function serveMedia(req, res, next) {
  const url = decodeURIComponent((req.url || "").split("?")[0]);
  const prefix = Object.keys(LISTENING_MEDIA).find((p) => url.startsWith(p));
  if (!prefix) return next();
  const name = normalize(url.slice(prefix.length));
  if (name.startsWith("..") || name.includes("/") || name.includes("\\")) return next();
  const file = join(LISTENING_MEDIA[prefix], name);
  if (!existsSync(file)) return next();
  const size = statSync(file).size;
  const headers = { "Content-Type": TYPES[extname(file)] || "application/octet-stream", "Accept-Ranges": "bytes", "Cache-Control": "max-age=3600" };
  // Range để thẻ <audio> tua được.
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
  if (m) {
    const start = m[1] ? +m[1] : size - +m[2],
      end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    res.writeHead(206, { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": end - start + 1 });
    createReadStream(file, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { ...headers, "Content-Length": size });
    createReadStream(file).pipe(res);
  }
}

function copyMedia() {
  for (const [prefix, dir] of Object.entries(LISTENING_MEDIA)) {
    if (!existsSync(dir)) continue;
    const out = join("dist", prefix);
    mkdirSync(out, { recursive: true });
    for (const f of readdirSync(dir)) {
      if (!TYPES[extname(f)]) continue;
      const src = join(dir, f),
        dst = join(out, f);
      if (existsSync(dst) && statSync(dst).size === statSync(src).size) continue; // build lại: bỏ qua file đã chép
      copyFileSync(src, dst);
    }
  }
}

export default defineConfig({
  base: "./",
  plugins: [
    {
      name: "listening-media",
      configureServer(server) {
        server.middlewares.use(serveMedia);
      },
      closeBundle: copyMedia,
    },
    {
      name: "preserve-existing-content",
      closeBundle() {
        for (const file of [
          "legacy-router.js",
          "translate-core.js",
          "ets-p5-vi.js",
          "ets-p6-vi.js",
          "grammar.js",
          "ets-2026-data.js",
          "legacy-base.css",
          "collections-data.js",
          "source-mode.js",
        ])
          copyFileSync(file, `dist/${file}`);
      },
    },
  ],
});
