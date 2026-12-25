import { defineConfig } from "vite";
import { copyFileSync, createReadStream, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";

// Audio và ảnh đề nghe nằm trong src/LISTENING; phục vụ tại /listening/... (dev) và chép vào dist/listening (build).
const flat = (dir) => ({
  file: (name) => join(dir, name),
  list: () => (existsSync(dir) ? readdirSync(dir).map((f) => [f, join(dir, f)]) : []),
});
// Audio ETS 2027 để nguyên trong src/TOEIC 2027 (…/t1/32-34.mp3) và được phục vụ dưới tên T01-32-34.mp3.
// Tên thư mục tiếng Việt có thể ở dạng Unicode tách dấu nên tìm bằng cách quét, không ghi cứng đường dẫn.
const audio2027 = (() => {
  let root;
  const find = (dir, depth) => {
    if (!existsSync(dir)) return null;
    const subs = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory());
    if (subs.some((d) => d.name === "t1") && subs.some((d) => d.name === "t10")) return dir;
    for (const d of depth ? subs : []) {
      const hit = find(join(dir, d.name), depth - 1);
      if (hit) return hit;
    }
    return null;
  };
  const base = () => (root ??= find("src/TOEIC 2027", 4) || "");
  const num = (s) => String(+s);
  return {
    file(name) {
      const m = /^T(\d\d)-(\d+)(?:-(\d+))?\.mp3$/.exec(name);
      return m && base() ? join(base(), "t" + num(m[1]), num(m[2]) + (m[3] ? "-" + num(m[3]) : "") + ".mp3") : "";
    },
    list() {
      if (!base()) return [];
      return Array.from({ length: 10 }, (_, i) => i + 1).flatMap((t) =>
        readdirSync(join(base(), "t" + t)).flatMap((f) => {
          const m = /^(\d+)(?:-(\d+))?\.mp3$/.exec(f);
          return m ? [[`T${String(t).padStart(2, "0")}-${m[1].padStart(2, "0")}${m[2] ? "-" + m[2] : ""}.mp3`, join(base(), "t" + t, f)]] : [];
        }),
      );
    },
  };
})();
const LISTENING_MEDIA = {
  "/listening/audio/": flat("src/LISTENING/Audio/Audio"),
  "/listening/img/": flat("src/LISTENING/img"),
  "/listening/audio-2027/": audio2027,
  "/listening/img-2027/": flat("src/LISTENING/img-2027"),
  // 600 Essential Words: bài nghe, ảnh Part 1 và bản đọc từng từ của sách
  "/listening/audio-600/": flat("src/LISTENING/audio-600"),
  "/listening/img-600/": flat("src/LISTENING/img-600"),
  "/listening/words-600/": flat("src/LISTENING/words-600"),
};
const TYPES = { ".mp3": "audio/mpeg", ".jpg": "image/jpeg", ".png": "image/png" };

function serveMedia(req, res, next) {
  const url = decodeURIComponent((req.url || "").split("?")[0]);
  const prefix = Object.keys(LISTENING_MEDIA).find((p) => url.startsWith(p));
  if (!prefix) return next();
  const name = normalize(url.slice(prefix.length));
  if (name.startsWith("..") || name.includes("/") || name.includes("\\")) return next();
  const file = LISTENING_MEDIA[prefix].file(name);
  if (!file || !existsSync(file)) return next();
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

let outDir = "dist"; // theo --outDir của lần build
function copyMedia() {
  for (const [prefix, media] of Object.entries(LISTENING_MEDIA)) {
    const files = media.list();
    if (!files.length) continue;
    const out = join(outDir, prefix);
    mkdirSync(out, { recursive: true });
    for (const [f, src] of files) {
      if (!TYPES[extname(f)]) continue;
      const dst = join(out, f);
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
      configResolved(config) {
        outDir = resolve(config.root, config.build.outDir);
      },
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
          "ets-2027-data.js",
          "essential-600-data.js",
          "source-mode.js",
        ])
          if (existsSync(file)) copyFileSync(file, join(outDir, file));
      },
    },
  ],
});
