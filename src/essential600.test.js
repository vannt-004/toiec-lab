import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import vm from "node:vm";
import { normalize } from "./model.js";

// Bộ 600 Essential Words (sinh bởi tools/essential600/build.py): đủ bài, đủ từ, đủ bản dịch và file nghe.
const at = (p) => new URL("../" + p, import.meta.url);
const json = (p) => JSON.parse(readFileSync(at(p), "utf8"));
const pad = (n) => String(n).padStart(2, "0");
const full = (s) => typeof s === "string" && s.trim().length > 0;
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(at("essential-600-data.js"), "utf8"), ctx);
const SRC = ctx.window.ETS_COLLECTIONS["essential-600"];
const TESTS = SRC.data.tests;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const plain = (x) => JSON.parse(JSON.stringify(x));
const junk = /[~{}•|]|�|\s{3,}/;

test("600 từ · phần đọc: 50 bài câu 10–23, 10 bài ôn tập câu 1–19, đủ phương án, đáp án, giải thích", () => {
  assert.deepEqual(plain(TESTS.map((t) => t.test)), range(1, 60));
  for (const t of TESTS) {
    const qs = [...t.part5, ...t.part6.flatMap((g) => g.qs), ...t.part7.flatMap((g) => g.qs)];
    assert.deepEqual(plain(qs.map((q) => q.n)), t.test <= 50 ? range(10, 23) : range(1, 19), "bài " + t.test);
    for (const q of qs) {
      const id = `${t.test}-${q.n}`;
      assert.ok(q.opts.length === 4 && q.opts.every(full) && new Set(q.opts).size === 4, id);
      assert.ok("ABCD".includes(q.ans) && full(q.exp), id);
      assert.ok(!junk.test(q.opts.join(" ") + (q.q || "")), id);
    }
    for (const q of t.part5) assert.ok(q.q.includes("______"), `${t.test}-${q.n}`);
    for (const g of t.part6) for (const q of g.qs) assert.ok(g.text.includes(`[${q.n}]`), `${t.test}-${q.n}`);
  }
});

test("600 từ · bản dịch phần đọc: đủ mục và bằng số dòng với bản gốc", () => {
  const lines = (s) => s.split("\n").length;
  const opts = (v, id) => assert.ok(v?.opts.length === 4 && v.opts.every(full), id);
  for (const t of TESTS) {
    const vi = json(`src/reading/vi-600/T${pad(t.test)}.json`);
    for (const q of t.part5) assert.ok(full(vi.p5[q.n].q) && full(SRC.trVi[`${t.test}-${q.n}`]), `${t.test}-${q.n}`), opts(vi.p5[q.n], `${t.test}-${q.n}`);
    for (const g of t.part6) {
      assert.equal(lines(vi.p6[g.range].text), lines(g.text), `${t.test} ${g.range}`);
      for (const q of g.qs) assert.ok(vi.p6[g.range].text.includes(`[${q.n}]`), `${t.test}-${q.n}`), opts(vi.p6[g.range].qs[q.n], `${t.test}-${q.n}`);
    }
    for (const g of t.part7) {
      g.docs.forEach((d, i) => assert.equal(lines(vi.p7[g.range].docs[i].text), lines(d.text), `${t.test} ${g.range}`));
      for (const q of g.qs) assert.ok(full(vi.p7[g.range].qs[q.n].q)), opts(vi.p7[g.range].qs[q.n], `${t.test}-${q.n}`);
    }
  }
});

test("600 từ · từ vựng: mỗi bài 12 từ, đủ nghĩa, phiên âm, hai ví dụ có dịch; bài ôn tập không có từ", () => {
  for (const t of TESTS) {
    assert.equal(t.vocab.length, t.test <= 50 ? 12 : 0, "bài " + t.test);
    for (const w of t.vocab) {
      assert.ok(full(w.vi) && full(w.pos) && /^\/.+\/$/.test(w.ipa) && full(w.cefr), `${t.test} ${w.w}`);
      assert.ok(w.examples.length === 2 && w.examples.every((e) => full(e.ex) && full(e.vi) && !junk.test(e.ex)), `${t.test} ${w.w}`);
    }
  }
  assert.equal(normalize(plain(TESTS)).length, SRC.vocabCount);
  for (const name of Object.values(SRC.wordAudio)) assert.ok(existsSync(at(`src/LISTENING/words-600/${name}.mp3`)), name);
});

test("600 từ · phần nghe: 27 bài, mỗi bài 9 câu, có audio, ảnh, bản dịch và giải thích", () => {
  const data = json("src/listen/data-600.json");
  assert.deepEqual(data.map((t) => t.test), [1, 12, ...range(26, 50)]);
  for (const t of data) {
    const vi = json(`src/listen/vi-600/T${pad(t.test)}.json`);
    const ns = [];
    for (const x of t.items) {
      assert.ok(statSync(at("src/LISTENING/audio-600/" + x.audio)).size > 20000, x.audio);
      if (x.part === 1) assert.ok(existsSync(at("src/LISTENING/img-600/" + x.image)), x.image);
      const qs = x.questions || [x];
      for (const q of qs) {
        ns.push(q.q);
        const keys = x.part === 2 ? ["A", "B", "C"] : ["A", "B", "C", "D"];
        assert.deepEqual(Object.keys(q.options), keys, x.id);
        assert.ok(keys.includes(q.answer) && !junk.test(JSON.stringify(Object.values(q.options))), x.id);
        const v = vi[x.id].qs[q.q];
        assert.ok(keys.every((k) => full(v.options[k])) && full(v.why) && (x.part === 1 || full(v.question)), `${x.id} ${q.q}`);
      }
      if (x.turns) assert.equal(vi[x.id].turns.length, x.turns.length, x.id);
    }
    assert.deepEqual(ns, range(1, 9), "bài " + t.test);
  }
});
