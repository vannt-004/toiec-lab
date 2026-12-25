import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";
import { normalize } from "./model.js";
import { listeningTests } from "./listen/vocab-merge.js";
import { KEEP_2026 } from "./vocab-keep-2026.js";
import { viewState } from "./trash.js";
import "../translate-core.js";

// Bộ ETS 2027 (sinh bởi tools/toeic2027/build.py): đủ câu, đủ bản dịch, ảnh, và kho từ không lặp lại ETS 2026.
const at = (p) => new URL("../" + p, import.meta.url);
const json = (p) => JSON.parse(readFileSync(at(p), "utf8"));
const ctx = {};
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ["ets-2026-data.js", "ets-2027-data.js"]) vm.runInContext(readFileSync(at(f), "utf8"), ctx);
const SRC = ctx.ETS_COLLECTIONS["ets-2027"];
const TESTS = SRC.data.tests;
const pad = (t) => String(t).padStart(2, "0");
const lines = (s) => s.split("\n").filter((l) => l.trim()).length;
const marks = (s) => [...s.matchAll(/\[(\d+)\]/g)].map((m) => m[1]).join();
const full = (s) => typeof s === "string" && s.trim().length > 0;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

test("ETS 2027 · phần đọc: 10 đề, mỗi đề đủ câu 101–200 với 4 phương án, đáp án và giải thích", () => {
  assert.deepEqual([...TESTS.map((t) => t.test)], range(1, 10));
  for (const t of TESTS) {
    const qs = [...t.part5, ...t.part6.flatMap((p) => p.qs), ...t.part7.flatMap((p) => p.qs)];
    assert.deepEqual([...qs.map((q) => q.n)], range(101, 200), `Test ${t.test}`);
    for (const q of qs) {
      assert.ok(q.opts.length === 4 && q.opts.every(full) && /^[A-D]$/.test(q.ans) && full(q.exp), `${t.test}-${q.n}`);
      if (q.n < 131) assert.equal(q.q.match(/_{3,}/g)?.length, 1, `${t.test}-${q.n}: ô trống`);
    }
    for (const p of t.part6) assert.equal(marks(p.text), p.qs.map((q) => q.n).join(), `${t.test} ${p.range}`);
    for (const p of t.part7) if (p.qs.some((q) => q.type === "insert")) assert.match(p.docs.map((d) => marks(d.text)).join(), /1,2,3,4/, `${t.test} ${p.range}`);
  }
});

test("ETS 2027 · bản dịch phần đọc: đủ mục và bằng số dòng với bản gốc", () => {
  for (const t of TESTS) {
    const vi = json(`src/reading/vi-2027/T${pad(t.test)}.json`);
    const opts = (v, id) => assert.ok(v?.opts.length === 4 && v.opts.every(full), id);
    for (const q of t.part5) assert.ok(full(vi.p5[q.n].q), `${t.test}-${q.n}`), opts(vi.p5[q.n], `${t.test}-${q.n}`);
    for (const p of t.part6) {
      assert.equal(lines(vi.p6[p.range].text), lines(p.text), `${t.test} ${p.range}`);
      for (const q of p.qs) opts(vi.p6[p.range].qs[q.n], `${t.test}-${q.n}`);
    }
    for (const p of t.part7) {
      p.docs.forEach((d, i) => {
        assert.equal(lines(vi.p7[p.range].docs[i].text), lines(d.text), `${t.test} ${p.range}`);
        assert.equal(marks(vi.p7[p.range].docs[i].text), marks(d.text), `${t.test} ${p.range}`);
      });
      for (const q of p.qs) assert.ok(full(vi.p7[p.range].qs[q.n].q)), opts(vi.p7[p.range].qs[q.n], `${t.test}-${q.n}`);
    }
  }
});

test("ETS 2027 · luyện dịch: mọi câu Part 5 và gần hết Part 6 có bản dịch chuẩn", () => {
  let p5 = 0,
    p6 = 0;
  for (const t of TESTS) {
    for (const q of t.part5) if (globalThis.ETS_TRANSLATE.buildReference({ ...q, part: 5 }, SRC.trVi[`${t.test}-${q.n}`])) p5++;
    for (const p of t.part6)
      for (const q of p.qs) if (globalThis.ETS_TRANSLATE.buildReference({ ...q, part: 6, passage: p.text, sibs: p.qs }, SRC.trVi[`${t.test}-${q.n}`])) p6++;
  }
  assert.equal(p5, 300);
  assert.ok(p6 >= 150, `Part 6: ${p6}`);
});

test("ETS 2027 · phần nghe: đủ 100 câu mỗi đề, có bản dịch và ảnh", () => {
  const data = json("src/listen/data-2027.json");
  assert.equal(data.length, 10);
  for (const { test: t, items } of data) {
    const vi = json(`src/listen/vi-2027/T${pad(t)}.json`);
    const ns = [];
    for (const x of items) {
      const v = vi[x.id];
      const qs = x.group ? x.questions : [x];
      assert.equal(x.audio, x.id + ".mp3");
      if (x.turns) {
        assert.equal(v.turns.length, x.turns.length, x.id);
        assert.ok(x.turns.every((s) => full(s.t)) && v.turns.every(full), x.id);
      }
      for (const q of qs) {
        ns.push(q.q);
        const keys = x.part === 2 ? "ABC" : "ABCD";
        assert.equal(Object.keys(q.options).join(""), keys, `${x.id} ${q.q}`);
        assert.ok(keys.includes(q.answer) && [...keys].every((k) => full(q.options[k]) && full(v.qs[q.q].options[k])), `${x.id} ${q.q}`);
        if (x.part > 1) assert.ok(full(q.question) && full(v.qs[q.q].question), `${x.id} ${q.q}`);
        if (x.part > 2) assert.ok(v.qs[q.q].why.includes(`(${q.answer})`), `${x.id} ${q.q}`);
      }
      const img = x.image || x.graphic;
      assert.equal(!!img, x.part === 1 || qs.some((q) => /look at the graphic/i.test(q.question)), x.id);
      if (img) assert.ok(existsSync(at("src/LISTENING/img-2027/" + img)), img);
    }
    assert.deepEqual(ns, range(1, 100), `Test ${t}`);
  }
});

test("ETS 2027 · từ vựng: kho học đúng danh sách chọn tay, không trùng ETS 2026, từ ngoài kho vẫn tra được", () => {
  const ids = (tests) => new Set(normalize(tests).map((w) => w.id));
  const old = ids([...ctx.DATA.tests, ...listeningTests(json("src/listen/vocab.json"))]);
  const words = normalize([...TESTS, ...listeningTests(SRC.listenVocab)]);
  assert.equal(words.length, SRC.vocabCount);
  const keep = readFileSync(at("tools/toeic2027/vocab-keep.txt"), "utf8").split(/\r?\n/).filter((l) => !l.startsWith("#")).flatMap((l) => l.split(";")).map((w) => w.trim()).filter(Boolean);
  assert.deepEqual(words.map((w) => w.id).sort(), [...keep].sort(), "kho học đúng bằng danh sách chọn tay");
  assert.deepEqual(words.filter((w) => old.has(w.id) || old.has(w.id + "s") || old.has(w.id.replace(/s$/, ""))).map((w) => w.id), []);
  for (const w of words) assert.ok(full(w.vi) && full(w.ipa) && full(w.pos) && full(w.ex), w.id);
  const known = ids([...TESTS.map((t) => ({ test: t.test, vocab: t.known })), ...listeningTests(SRC.listenVocab, true)]);
  assert.ok(known.size > 1500 && ![...known].some((k) => words.some((w) => w.id === k)));
});

test("ETS 2026 · kho học chọn tay: mọi từ trong danh sách đều có thật trong dữ liệu; lịch học bỏ từ ngoài kho", () => {
  const all = new Set(normalize([...ctx.DATA.tests, ...listeningTests(json("src/listen/vocab.json"))]).map((w) => w.id));
  assert.deepEqual([...KEEP_2026].filter((w) => !all.has(w)), []);
  for (const w of ["work", "receive", "staff", "oratorio"]) assert.ok(all.has(w) && !KEEP_2026.has(w), w);
  const st = { srs: { work: { b: 3 } }, plan: { days: { d: ["work", "invoice"] } } };
  const v = viewState(st, (id) => !KEEP_2026.has(id));
  assert.deepEqual(v.plan.days.d, ["invoice"]);
  assert.equal(v.srs, st.srs, "tiến độ giữ nguyên");
  assert.equal(viewState(st), st);
});
