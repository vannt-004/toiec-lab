// Chủ đề của một bài nghe, dùng cùng bộ chủ đề với kho từ vựng (src/topics.js).
// Part 3–4: nhãn gán tay trong dữ liệu (tools/listening/topics_p34.json).
// Part 1–2: câu ngắn nên chấm theo từ khóa; tín hiệu yếu → "general".
import { TOPICS, OTHER } from "../topics.js";
import { stem } from "../exposure.js";

const SETS = TOPICS.map((t) => ({ key: t.key, en: new Set(t.en_words.map((w) => stem(w.toLowerCase()))) }));
const toks = (s) => (String(s || "").toLowerCase().match(/[a-z]+/g) || []).map(stem);

export function itemText(x) {
  return [
    x.question || "",
    ...Object.values(x.options || {}),
    ...(x.turns || []).map((t) => t.t),
    ...(x.questions || []).flatMap((q) => [q.question, ...Object.values(q.options)]),
  ].join(" ");
}

export function classifyItem(x, vocab = []) {
  if (x.topic) return x.topic;
  const text = toks(itemText(x));
  const voc = vocab.flatMap((v) => toks(v.w));
  let best = { key: OTHER.key, score: 0 },
    second = 0;
  for (const s of SETS) {
    const seen = new Set();
    let v = 0;
    for (const t of text)
      if (s.en.has(t)) {
        v += seen.has(t) ? 0.3 : 1;
        seen.add(t);
      }
    for (const t of voc) if (s.en.has(t)) v += 1;
    if (v > best.score) {
      second = best.score;
      best = { key: s.key, score: v };
    } else if (v > second) second = v;
  }
  return best.score >= 2 && best.score - second >= 1 ? best.key : OTHER.key;
}

export const topicInfo = (key) => TOPICS.find((t) => t.key === key) || OTHER;
