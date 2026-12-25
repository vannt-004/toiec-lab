// Câu thật trong đề chứa một từ vựng: Part 5 (đã điền đáp án), Part 6 (điền chỗ trống), Part 7 (văn bản).
import { stem } from "./exposure.js";
import { names } from "./test-label.js";
const TOKEN = /[A-Za-z]+/g;
const toks = (text) => {
  const out = [];
  for (const m of String(text).matchAll(TOKEN))
    out.push({ s: stem(m[0].toLowerCase()), i: m.index, e: m.index + m[0].length });
  return out;
};
const splitSentences = (text) =>
  String(text || "")
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+(?=[A-Z"“(])/))
    .map((s) => s.trim())
    .filter((s) => {
      const n = (s.match(TOKEN) || []).length;
      return n >= 5 && n <= 45 && !/\[\d{3}\]|_{3,}|\.{3}|…/.test(s);
    });
// Một số đáp án có tiền tố chữ cái ("B In addition to"): bỏ khi cả bốn đáp án đều có.
const opt = (q) => {
  const o = q.opts || [];
  const lettered = o.length === 4 && o.every((x, i) => new RegExp(`^\\(?${"ABCD"[i]}[\\).:]?\\s+`).test(x));
  const v = o["ABCD".indexOf(q.ans)] || "";
  return lettered ? v.replace(/^\(?[A-D][\).:]?\s+/, "") : v;
};

export function buildSentenceCorpus(tests = []) {
  const out = [];
  const seen = new Set();
  const add = (text, src, part) => {
    const key = text.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ text, src, part });
  };
  for (const t of tests) {
    for (const q of t.part5 || []) {
      const full = String(q.q || "").replace(/_{2,}/, opt(q));
      for (const s of splitSentences(full)) add(s, `${names.label(t.test)} · Câu ${q.n}`, 5);
    }
    for (const g of t.part6 || []) {
      let text = String(g.text || "");
      for (const q of g.qs || []) text = text.replace(`[${q.n}]`, opt(q));
      for (const s of splitSentences(text)) add(s, `${names.label(t.test)} · Part 6 (${g.range})`, 6);
    }
    for (const g of t.part7 || [])
      for (const d of g.docs || [])
        for (const s of splitSentences(typeof d === "string" ? d : d.text))
          add(s, `${names.label(t.test)} · Part 7 (${g.range})`, 7);
  }
  return out;
}

export function createSentenceIndex(tests) {
  const corpus = buildSentenceCorpus(tests).map((c) => ({ ...c, t: toks(c.text) }));
  const inv = new Map();
  corpus.forEach((c, k) => {
    for (const s of new Set(c.t.map((x) => x.s))) {
      if (!inv.has(s)) inv.set(s, []);
      inv.get(s).push(k);
    }
  });
  const cache = new Map();
  const find = (word, limit = 6) => {
    const key = word.id ?? word.w;
    if (!cache.has(key)) {
      const wt = toks(word.w).map((x) => x.s);
      const found = [];
      if (wt.length)
        for (const k of inv.get(wt[0]) || []) {
          const c = corpus[k];
          for (let j = 0; j + wt.length <= c.t.length; j++) {
            if (!wt.every((s, n) => c.t[j + n].s === s)) continue;
            const a = c.t[j].i, b = c.t[j + wt.length - 1].e;
            found.push({
              text: c.text, src: c.src, part: c.part,
              before: c.text.slice(0, a), match: c.text.slice(a, b), after: c.text.slice(b),
              len: c.t.length,
            });
            break;
          }
        }
      // ưu tiên câu độ dài vừa phải (10–25 từ), Part 5 trước vì ngắn và sát đề thi
      found.sort((x, y) => Math.abs(x.len - 16) - Math.abs(y.len - 16) || x.part - y.part);
      cache.set(key, found);
    }
    return cache.get(key).slice(0, limit);
  };
  return { find, has: (w) => find(w, 1).length > 0, size: corpus.length };
}

let shared = { data: null, index: null };
export function sentenceIndex() {
  const data = window.DATA;
  if (shared.data !== data) shared = { data, index: createSentenceIndex(data?.tests || []) };
  return shared.index;
}
