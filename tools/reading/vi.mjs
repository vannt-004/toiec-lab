// Bản dịch tiếng Việt cho đề đọc Part 5–7 (src/reading/vi/T01.json … T10.json), dùng khi chữa bài ở màn Luyện đề.
//
//   node tools/reading/vi.mjs dump <test> [part] [from-to]   in đề (gọn) để biên soạn, ví dụ: dump 3 7 147-175
//   node tools/reading/vi.mjs merge <test> <a.json>…         ghép các file mảnh → src/reading/vi/TXX.json rồi kiểm tra
//   node tools/reading/vi.mjs check [test]                   kiểm tra đủ mục, đủ phương án, giữ đúng ô trống / số dòng
//
// Định dạng một file TXX.json (khóa = số câu / dải câu như trong data/testN.json, testN_p7.json):
//   { "p5": { "101": { "q": "Câu đã điền đáp án đúng, dịch tự nhiên.", "opts": ["…", "…", "…", "…"] } },
//     "p6": { "131-134": { "title": "Tờ rơi", "text": "… [131] <nội dung đáp án đúng> … [132] …", "qs": { "131": { "opts": [4 chuỗi] } } } },
//     "p7": { "147-148": { "docs": [{ "title": "Thông báo", "text": "… giữ nguyên số dòng, giữ [1]…[4] nếu có …" }],
//                          "qs": { "147": { "q": "…", "opts": [4 chuỗi] } } } } }
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const TESTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const pad = (t) => String(t).padStart(2, "0");
const fileOf = (t) => join(ROOT, "src", "reading", "vi", `T${pad(t)}.json`);

// Giống legacy-router.js: bỏ tiền tố "(A) " / "A " của phương án.
const cleanOpt = (o) => String(o).replace(/^\(?[A-D][).:]\s+/, "").replace(/^\([A-D]\)\s*/, "");
const cleanOpts = (a = []) => {
  const o = a.map(cleanOpt);
  return o.every((x, i) => x.startsWith("ABCD"[i] + " ")) ? o.map((x) => x.slice(2)) : o;
};

export function source(t) {
  const base = JSON.parse(readFileSync(join(ROOT, "data", `test${t}.json`), "utf8"));
  const p7 = JSON.parse(readFileSync(join(ROOT, "data", `test${t}_p7.json`), "utf8")).part7 || [];
  return {
    p5: (base.part5 || []).map((q) => ({ n: q.n, q: q.q, opts: cleanOpts(q.opts), ans: q.ans })),
    p6: (base.part6 || []).map((p) => ({ range: p.range, title: p.title, text: p.text, qs: p.qs.map((q) => ({ n: q.n, opts: cleanOpts(q.opts), ans: q.ans, type: q.type })) })),
    p7: p7.map((s) => ({ range: s.range, kind: s.kind, docs: s.docs || [], qs: s.qs.map((q) => ({ n: q.n, q: q.q, opts: cleanOpts(q.opts), ans: q.ans })) })),
  };
}

const L = "ABCD";
const markers = (s) => [...String(s || "").matchAll(/\[(\d+)\]/g)].map((m) => m[1]).sort().join(",");
const lines = (s) => String(s || "").split("\n").filter((l) => l.trim()).length;
const str = (v) => typeof v === "string" && v.trim().length > 0;

function dump(t, part, range) {
  const s = source(t);
  const [from, to] = range ? range.split("-").map(Number) : [0, 999];
  const inRange = (n) => n >= from && n <= to;
  const out = [];
  if (!part || part == 5) {
    out.push(`===== TEST ${t} · PART 5 (khóa "p5") =====`);
    for (const q of s.p5.filter((q) => inRange(q.n))) {
      out.push(`${q.n}. ${q.q}   [đáp án ${q.ans}: ${q.opts[L.indexOf(q.ans)]}]`);
      out.push("    " + q.opts.map((o, i) => `${L[i]}) ${o}`).join("   "));
    }
  }
  if (!part || part == 6) {
    out.push(`===== TEST ${t} · PART 6 (khóa "p6") =====`);
    for (const p of s.p6.filter((p) => inRange(+p.range.split("-")[0]))) {
      out.push(`----- "${p.range}" · ${p.title} -----`);
      out.push(p.text);
      for (const q of p.qs) {
        out.push(`  ${q.n} [đáp án ${q.ans}] (${q.type})`);
        q.opts.forEach((o, i) => out.push(`     ${L[i]}) ${o}`));
      }
    }
  }
  if (!part || part == 7) {
    out.push(`===== TEST ${t} · PART 7 (khóa "p7") =====`);
    for (const p of s.p7.filter((p) => inRange(+p.range.split("-")[0]))) {
      out.push(`----- "${p.range}" · ${p.kind} · ${p.docs.length} văn bản -----`);
      p.docs.forEach((d, i) => {
        out.push(`  <doc ${i + 1}> title: ${d.title || ""} · ${lines(d.text)} dòng`);
        out.push(d.text);
      });
      for (const q of p.qs) {
        out.push(`  ${q.n}. ${q.q}   [đáp án ${q.ans}]`);
        q.opts.forEach((o, i) => out.push(`     ${L[i]}) ${o}`));
      }
    }
  }
  return out.join("\n");
}

/** Danh sách lỗi của bản dịch một đề ([] = đạt). */
export function check(t) {
  const f = fileOf(t);
  if (!existsSync(f)) return [`T${pad(t)}: chưa có file ${f}`];
  let vi;
  try {
    vi = JSON.parse(readFileSync(f, "utf8"));
  } catch (e) {
    return [`T${pad(t)}: JSON lỗi: ${e.message}`];
  }
  const s = source(t);
  const err = [];
  const optsOk = (where, src, got) => {
    if (!Array.isArray(got) || got.length !== src.length) return err.push(`${where}: cần ${src.length} phương án, có ${Array.isArray(got) ? got.length : 0}`);
    got.forEach((o, i) => !str(o) && err.push(`${where}: phương án ${L[i]} trống`));
  };
  const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase() && String(a).length > 25;

  const v5 = vi.p5 || {};
  for (const q of s.p5) {
    const v = v5[q.n];
    if (!v) {
      err.push(`P5 ${q.n}: thiếu`);
      continue;
    }
    if (!str(v.q)) err.push(`P5 ${q.n}: thiếu câu dịch`);
    else if (/_{3,}/.test(v.q)) err.push(`P5 ${q.n}: câu dịch phải điền đáp án đúng, không để "____"`);
    else if (same(v.q, q.q)) err.push(`P5 ${q.n}: câu dịch còn nguyên tiếng Anh`);
    optsOk(`P5 ${q.n}`, q.opts, v.opts);
  }
  for (const k of Object.keys(v5)) if (!s.p5.some((q) => String(q.n) === k)) err.push(`P5 ${k}: không có trong đề`);

  const v6 = vi.p6 || {};
  for (const p of s.p6) {
    const v = v6[p.range];
    if (!v) {
      err.push(`P6 ${p.range}: thiếu`);
      continue;
    }
    if (!str(v.title)) err.push(`P6 ${p.range}: thiếu tiêu đề dịch`);
    if (!str(v.text)) err.push(`P6 ${p.range}: thiếu đoạn dịch`);
    else {
      const want = p.qs.map((q) => String(q.n)).sort().join(",");
      if (markers(v.text) !== want) err.push(`P6 ${p.range}: đoạn dịch phải giữ đúng mỗi ô [${p.qs.map((q) => q.n).join("] [")}] một lần (đang có: ${markers(v.text) || "không"})`);
      if (lines(v.text) !== lines(p.text)) err.push(`P6 ${p.range}: cần ${lines(p.text)} dòng như bản gốc, đang có ${lines(v.text)}`);
    }
    for (const q of p.qs) {
      const vq = v.qs?.[q.n];
      if (!vq) err.push(`P6 ${q.n}: thiếu`);
      else optsOk(`P6 ${q.n}`, q.opts, vq.opts);
    }
  }
  for (const k of Object.keys(v6)) if (!s.p6.some((p) => p.range === k)) err.push(`P6 ${k}: không có trong đề`);

  const v7 = vi.p7 || {};
  for (const p of s.p7) {
    const v = v7[p.range];
    if (!v) {
      err.push(`P7 ${p.range}: thiếu`);
      continue;
    }
    if (!Array.isArray(v.docs) || v.docs.length !== p.docs.length) err.push(`P7 ${p.range}: cần ${p.docs.length} văn bản dịch, có ${Array.isArray(v.docs) ? v.docs.length : 0}`);
    else
      p.docs.forEach((d, i) => {
        const vd = v.docs[i] || {};
        const where = `P7 ${p.range} văn bản ${i + 1}`;
        if (d.title && !str(vd.title)) err.push(`${where}: thiếu tiêu đề dịch`);
        if (!str(vd.text)) return err.push(`${where}: trống`);
        if (lines(vd.text) !== lines(d.text)) err.push(`${where}: cần ${lines(d.text)} dòng như bản gốc, đang có ${lines(vd.text)}`);
        if (markers(vd.text) !== markers(d.text)) err.push(`${where}: phải giữ đúng các vị trí ${markers(d.text) ? "[" + markers(d.text).split(",").join("] [") + "]" : "(không có)"} như bản gốc`);
        if (same(vd.text, d.text)) err.push(`${where}: còn nguyên tiếng Anh`);
      });
    for (const q of p.qs) {
      const vq = v.qs?.[q.n];
      if (!vq) {
        err.push(`P7 ${q.n}: thiếu`);
        continue;
      }
      if (!str(vq.q)) err.push(`P7 ${q.n}: thiếu câu hỏi dịch`);
      else if (same(vq.q, q.q)) err.push(`P7 ${q.n}: câu hỏi còn nguyên tiếng Anh`);
      optsOk(`P7 ${q.n}`, q.opts, vq.opts);
    }
  }
  for (const k of Object.keys(v7)) if (!s.p7.some((p) => p.range === k)) err.push(`P7 ${k}: không có trong đề`);
  return err;
}

function merge(t, files) {
  const f = fileOf(t);
  const cur = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {};
  for (const file of files) {
    const x = JSON.parse(readFileSync(file, "utf8"));
    for (const p of ["p5", "p6", "p7"]) if (x[p]) cur[p] = { ...(cur[p] || {}), ...x[p] };
  }
  const byNum = (o = {}) => Object.fromEntries(Object.entries(o).sort((a, b) => parseInt(a[0]) - parseInt(b[0])));
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, JSON.stringify({ p5: byNum(cur.p5), p6: byNum(cur.p6), p7: byNum(cur.p7) }, null, 1) + "\n");
  return f;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const [cmd, t, ...rest] = process.argv.slice(2);
  if (cmd === "dump" && t) console.log(dump(+t, rest[0], rest[1]));
  else if (cmd === "merge" && t && rest.length) {
    console.log("đã ghi", merge(+t, rest));
    const e = check(+t);
    console.log(e.length ? e.join("\n") + `\n→ ${e.length} lỗi` : `T${pad(t)}: đạt`);
    process.exitCode = e.length ? 1 : 0;
  } else if (cmd === "check") {
    const list = t ? [+t] : TESTS;
    let n = 0;
    for (const x of list) {
      const e = check(x);
      n += e.length;
      console.log(e.length ? e.slice(0, 60).join("\n") + (e.length > 60 ? `\n… và ${e.length - 60} lỗi nữa` : "") + `\n→ T${pad(x)}: ${e.length} lỗi` : `T${pad(x)}: đạt`);
    }
    process.exitCode = n ? 1 : 0;
  } else console.log("Dùng: node tools/reading/vi.mjs dump <test> [part] [from-to] | merge <test> <file…> | check [test]");
}
