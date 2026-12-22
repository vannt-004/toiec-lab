// Thư viện đề luyện viết: email & luận lấy từ src/writing/*.js; câu từ khóa sinh từ kho từ vựng.
import { groupByTopic, TOPICS } from "./topics.js";
const files = import.meta.glob("./writing/*.js", { eager: true });
export const EMAILS = [];
export const ESSAYS = [];
for (const [file, mod] of Object.entries(files)) {
  const name = file.split("/").pop();
  (name.startsWith("emails") ? EMAILS : ESSAYS).push(...(mod.default || []));
}
const order = (a, b) => TOPICS.findIndex((t) => t.key === a.topic) - TOPICS.findIndex((t) => t.key === b.topic) || a.id.localeCompare(b.id);
EMAILS.sort(order);
ESSAYS.sort(order);

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);
const valid = (w) => /^[a-z]{3,}$/i.test(w.w) && (w.ex || "").length >= 20 && !/^(aux|prep|conj|det)/.test(w.pos || "");
const isPos = (w, p) => (w.pos || "").split(/[\/,]/).some((x) => x.trim().startsWith(p));

// Một bộ câu: mỗi câu gồm 2 từ khóa cùng chủ đề (ưu tiên 1 động từ/tính từ + 1 danh từ).
export function sentenceRound(words, topic = "", n = 5) {
  const groups = groupByTopic(words);
  const keys = (topic ? [topic] : TOPICS.map((t) => t.key)).filter((k) => (groups.get(k) || []).filter(valid).length >= 6);
  const used = new Set();
  const out = [];
  for (let i = 0; i < n && keys.length; i++) {
    const key = topic || pick(keys);
    const pool = shuffle((groups.get(key) || []).filter((w) => valid(w) && !used.has(w.id)));
    const nouns = pool.filter((w) => isPos(w, "n")),
      others = pool.filter((w) => !isPos(w, "n"));
    const pair = nouns.length && others.length ? [others[0], nouns[0]] : pool.slice(0, 2);
    if (pair.length < 2) continue;
    pair.forEach((w) => used.add(w.id));
    out.push({ id: `${key}:${pair.map((w) => w.id).join("+")}`, topic: key, words: pair });
  }
  return out;
}
