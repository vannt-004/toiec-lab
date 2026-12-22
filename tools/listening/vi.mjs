// Bản dịch tiếng Việt + giải thích đáp án cho phần nghe (src/listen/vi/T01.json … T10.json).
//
//   node tools/listening/vi.mjs dump <test> [part]      in đề (gọn) để biên soạn
//   node tools/listening/vi.mjs merge <test> <a.json>…  ghép các file mảnh → src/listen/vi/TXX.json rồi kiểm tra
//   node tools/listening/vi.mjs check [test]            kiểm tra đủ mục, đủ phương án, số lượt thoại khớp
//
// Định dạng một file TXX.json (khóa = id bài trong data.json):
//   { "T01-01":    { "qs": { "1":  { "options": {A,B,C,D}, "why": "…" } } },
//     "T01-07":    { "qs": { "7":  { "question": "…", "options": {A,B,C}, "why": "…" } } },
//     "T01-32-34": { "turns": ["…", …], "qs": { "32": { "question": "…", "options": {A,B,C,D}, "why": "…" }, … } } }
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const DATA = JSON.parse(readFileSync(join(ROOT, "src/listen/data.json"), "utf8"));
const OUT = join(ROOT, "src/listen/vi");
const tag = (t) => "T" + String(t).padStart(2, "0");
const fileOf = (t) => join(OUT, tag(t) + ".json");
const itemsOf = (t) => {
  const T = DATA.find((d) => d.test === +t);
  if (!T) throw new Error("Không có test " + t);
  return T.items;
};
const qsOf = (x) => (x.group ? x.questions : [{ q: x.q, question: x.question, options: x.options, answer: x.answer }]);

function dump(t, part) {
  for (const x of itemsOf(t)) {
    if (part && x.part !== +part) continue;
    const head = [`## ${x.id} · Part ${x.part}`];
    if (x.image) head.push(`ảnh: src/LISTENING/img/${x.image}`);
    if (x.graphic) head.push(`hình: src/LISTENING/img/${x.graphic}`);
    console.log(head.join(" · "));
    (x.turns || []).forEach((u, i) => console.log(`  turn ${i} [${u.s || "-"}] ${u.t}`));
    for (const q of qsOf(x)) {
      if (q.question) console.log(`  Q${q.q}. ${q.question}`);
      else console.log(`  Q${q.q}.`);
      for (const [k, v] of Object.entries(q.options)) console.log(`    ${k === q.answer ? "*" : " "}(${k}) ${v}`);
    }
    console.log();
  }
}

export function check(t) {
  const errs = [];
  const file = fileOf(t);
  if (!existsSync(file)) return [`${tag(t)}: chưa có ${file}`];
  let vi;
  try {
    vi = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    return [`${tag(t)}: JSON lỗi — ${e.message}`];
  }
  const ids = new Set(itemsOf(t).map((x) => x.id));
  for (const k of Object.keys(vi)) if (!ids.has(k)) errs.push(`${k}: id thừa (không có trong data.json)`);
  const str = (v) => typeof v === "string" && v.trim().length > 0;
  for (const x of itemsOf(t)) {
    const v = vi[x.id];
    if (!v) {
      errs.push(`${x.id}: thiếu`);
      continue;
    }
    if (x.turns) {
      if (!Array.isArray(v.turns) || v.turns.length !== x.turns.length) errs.push(`${x.id}: turns cần ${x.turns.length} mục, có ${v.turns?.length ?? 0}`);
      else v.turns.forEach((s, i) => !str(s) && errs.push(`${x.id}: turns[${i}] rỗng`));
    } else if (v.turns) errs.push(`${x.id}: Part ${x.part} không có turns`);
    for (const q of qsOf(x)) {
      const w = v.qs?.[q.q];
      if (!w) {
        errs.push(`${x.id}: thiếu qs.${q.q}`);
        continue;
      }
      if (q.question && !str(w.question)) errs.push(`${x.id}: qs.${q.q}.question thiếu`);
      if (!q.question && w.question) errs.push(`${x.id}: qs.${q.q} Part 1 không có question`);
      const want = Object.keys(q.options).sort().join(""),
        got = Object.keys(w.options || {}).sort().join("");
      if (want !== got) errs.push(`${x.id}: qs.${q.q}.options cần ${want}, có ${got || "—"}`);
      for (const [k, s] of Object.entries(w.options || {})) if (!str(s)) errs.push(`${x.id}: qs.${q.q}.options.${k} rỗng`);
      if (!str(w.why)) errs.push(`${x.id}: qs.${q.q}.why thiếu`);
      else if (!w.why.includes(`(${q.answer})`)) errs.push(`${x.id}: qs.${q.q}.why phải nhắc đáp án đúng dạng "(${q.answer})"`);
    }
    for (const k of Object.keys(v.qs || {})) if (!qsOf(x).some((q) => String(q.q) === k)) errs.push(`${x.id}: qs.${k} thừa`);
  }
  return errs;
}

function merge(t, files) {
  const all = {};
  for (const f of files) Object.assign(all, JSON.parse(readFileSync(f, "utf8")));
  const sorted = {};
  for (const x of itemsOf(t)) if (all[x.id]) sorted[x.id] = all[x.id];
  for (const k of Object.keys(all)) if (!(k in sorted)) sorted[k] = all[k]; // để check báo id thừa
  mkdirSync(OUT, { recursive: true });
  writeFileSync(fileOf(t), JSON.stringify(sorted, null, 1) + "\n");
  console.log(`Đã ghi ${fileOf(t)} (${Object.keys(sorted).length} bài)`);
}

export const TESTS = DATA.map((d) => d.test);

function main([cmd, t, ...rest]) {
  if (cmd === "dump" && t) return dump(t, rest[0]);
  if (cmd === "merge" && t && rest.length) {
    merge(t, rest);
    const e = check(t);
    console.log(e.length ? e.join("\n") : `${tag(t)}: OK`);
    return (process.exitCode = e.length ? 1 : 0);
  }
  if (cmd === "check") {
    let bad = 0;
    for (const x of t ? [t] : TESTS) {
      const e = check(x);
      bad += e.length;
      console.log(e.length ? e.join("\n") : `${tag(x)}: OK`);
    }
    return (process.exitCode = bad ? 1 : 0);
  }
  console.log("Dùng: node tools/listening/vi.mjs dump <test> [part] | merge <test> <file…> | check [test]");
  process.exitCode = 2;
}
// Chạy như CLI; khi được import (test) thì chỉ xuất check/TESTS.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
