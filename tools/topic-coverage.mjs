// Đo độ phủ từ vựng của bài đọc/hội thoại theo chủ đề.
// Dùng: node tools/topic-coverage.mjs <topic-key> [--list]   (hoặc "all" để xem tổng quan)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const root = path.resolve(import.meta.dirname, "..");
globalThis.window = {};
new Function("window", fs.readFileSync(path.join(root, "ets-2026-data.js"), "utf8"))(window);
const T = await import(pathToFileURL(path.join(root, "src/topics.js")).href);
const { TOPIC_TEXTS: base } = await import(pathToFileURL(path.join(root, "src/topic-texts.js")).href);
const seen = new Map();
for (const t of window.DATA.tests) for (const v of t.vocab || []) {
  const k = v.w.toLowerCase();
  if (!seen.has(k)) seen.set(k, v);
}
const words = [...seen.values()], idx = T.buildIndex(words);
async function load(key) {
  const out = { passages: [], dialogues: [] };
  if (base[key]) { out.passages.push(base[key].passage); out.dialogues.push(base[key].dialogue); }
  const f = path.join(root, "src/texts", key + ".js");
  if (fs.existsSync(f)) {
    const m = (await import(pathToFileURL(f).href + "?t=" + Date.now())).default;
    out.passages.push(...(m.passages || [])); out.dialogues.push(...(m.dialogues || []));
  }
  return out;
}
const lines = (x) => [...x.passages.flatMap((p) => p.en), ...x.dialogues.flatMap((d) => d.lines.map((l) => l[1]))];
const arg = process.argv[2];
const keys = arg === "all" ? T.TOPICS.map((t) => t.key) : [arg];
for (const key of keys) {
  const own = words.filter((w) => T.classifyWord(w).key === key);
  const x = await load(key);
  const hit = new Set();
  for (const t of lines(x)) for (const p of T.segment(t, idx)) if (p.word) for (const g of p.group) hit.add(g.w);
  const miss = own.filter((w) => !hit.has(w.w));
  console.log(`${key}: ${own.length - miss.length}/${own.length} (${Math.round(((own.length - miss.length) / own.length) * 100)}%) · ${x.passages.length} đoạn văn, ${x.dialogues.length} hội thoại`);
  if (process.argv.includes("--list")) for (const w of miss) console.log(`  ${w.w} = ${w.vi}`);
}
