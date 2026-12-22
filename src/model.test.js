import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allocate,
  dates,
  addDays,
  rating,
  MOCK,
  status,
  normalize,
} from "./model.js";
test("allocation preserves all 3900 IDs exactly once, balanced over inclusive dates", () => {
  const p = allocate(MOCK, "2026-12-01", "2027-03-31");
  const ids = Object.values(p).flat();
  assert.equal(ids.length, 3900);
  assert.equal(new Set(ids).size, 3900);
  const sizes = Object.values(p).map((x) => x.length);
  assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1);
});
test("date arithmetic crosses year and leap day without UTC shift", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(dates("2026-12-09", "2026-12-09").length, 1);
  assert.throws(() => allocate(MOCK, "2027-01-01", "2026-12-01"));
});
test("SRS honors ten minutes, one day and four days and flags wrong answers", () => {
  const now = 1800000000000;
  assert.equal(rating(null, 0, now).due, now + 600000);
  assert.equal(rating(null, 1, now).due, now + 86400000);
  assert.equal(rating(null, 2, now).due, now + 4 * 86400000);
  assert.equal(status(rating(null, 0, now)), "review");
  assert.equal(status(rating(null, 2, now)), "known");
});
test("normalize preserves deduplicated word test references and family", () => {
  const w = normalize([
    { test: 1, vocab: [{ w: "Book", vi: "sách", src: "P5" }] },
    { test: 2, vocab: [{ w: "book", fam: "booking", src: "P7" }] },
  ]);
  assert.equal(w.length, 1);
  assert.deepEqual(w[0].tests, [1, 2]);
  assert.deepEqual(w[0].parts, [5, 7]);
  assert.equal(w[0].fam, "booking");
});

test("weekend light plan preserves every word and halves weekend load", () => {
  const plan = allocate(MOCK, "2026-12-07", "2026-12-20", "light");
  assert.equal(new Set(Object.values(plan).flat()).size, 3900);
  assert.ok(
    Math.abs(plan["2026-12-12"].length * 2 - plan["2026-12-11"].length) <= 2,
  );
  assert.equal(Object.values(plan).flat().length, 3900);
});
test("demo contains 28 complete distinct words and a 60-day varied heatmap", async () => {
  const { SAMPLE_WORDS, demoState } = await import("./model.js");
  assert.equal(new Set(SAMPLE_WORDS.map((w) => w.w)).size, 28);
  assert.ok(
    SAMPLE_WORDS.every(
      (w) => w.ipa && w.fam && w.syn && w.context && w.ex.includes(w.w),
    ),
  );
  const s = demoState("2026-12-09");
  assert.equal(Object.keys(s.plan.days).length, 60);
  assert.ok(s.activity["2026-12-09"].learned.length > 0);
  assert.ok(Object.values(s.activity).some((a) => !a.learned.length));
  assert.ok(
    Object.entries(s.activity).some(
      ([d, a]) => a.learned.length >= s.plan.days[d].length,
    ),
  );
});
test("due query is safe for empty progress", async () => {
  const { isDue } = await import("./model.js");
  assert.equal(isDue(MOCK[0], {}), false);
});

test("dictionary checks normalized local library before requesting translation", async () => {
  const { lookupTerm } = await import("./lookup-model.js");
  let calls = 0;
  const result = await lookupTerm(
    "  PURCHASE! ",
    [{ id: "purchase", w: "purchase", vi: "mua" }],
    {
      translate: async () => {
        calls++;
        return "không được gọi";
      },
    },
  );
  assert.equal(result.source, "library");
  assert.equal(result.word.vi, "mua");
  assert.equal(calls, 0);
});
test("dictionary translates only a missing term and preserves related local suggestions", async () => {
  const { lookupTerm } = await import("./lookup-model.js");
  const calls = [];
  const found = await lookupTerm(
    "allocate",
    [{ w: "allocation", vi: "sự phân bổ" }],
    {
      translate: async (term) => {
        calls.push(term);
        return "phân bổ";
      },
    },
  );
  assert.equal(found.source, "translation");
  assert.equal(found.translation, "phân bổ");
  assert.deepEqual(calls, ["allocate"]);
  const missing = await lookupTerm("unknown", []);
  assert.equal(missing.source, "missing");
});
test("online translation reports errors instead of displaying a quota message as meaning", async () => {
  const { translateOnline } = await import("./lookup-model.js");
  await assert.rejects(
    () =>
      translateOnline("quota-test", {
        fetcher: async () => ({
          ok: true,
          json: async () => ({
            responseStatus: 403,
            responseDetails: "Quota reached",
          }),
        }),
      }),
    /Quota/,
  );
  await assert.rejects(() => translateOnline("a".repeat(481)), /480/);
});

test("Collection import preserves 1000 questions, 966 vocabulary headwords and 10 tests", async () => {
  const fs = await import("node:fs/promises");
  const { sourceCounts } = await import("./collections-model.js");
  const text = await fs.readFile(
    new URL("../collections-data.js", import.meta.url),
    "utf8",
  );
  const collections = JSON.parse(
    text.slice(text.indexOf("=") + 1).replace(/;\s*$/, ""),
  );
  const data = collections["collection-1"].data;
  assert.deepEqual(sourceCounts(data), {
    tests: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    vocabulary: 966,
    questions: 1000,
  });
  for (const t of data.tests) {
    assert.equal(t.part5.length, 30);
    assert.equal(t.part6.flatMap((p) => p.qs).length, 16);
    assert.equal(t.part7.flatMap((p) => p.qs).length, 54);
    assert.ok(t.part6.every((p) => p.translation && p.text));
    assert.ok(t.part7.every((p) => p.docs[0].text && p.translation));
    assert.ok(
      [
        ...t.part5,
        ...t.part6.flatMap((p) => p.qs),
        ...t.part7.flatMap((p) => p.qs),
      ].every((q) => q.exp && q.opts.length === 4 && /^[A-D]$/.test(q.ans)),
    );
  }
  assert.equal(sourceCounts(collections["collection-3"].data).questions, 46);
  assert.deepEqual(sourceCounts(collections["collection-3"].data).tests, [2]);
});
test("shared words are highlighted across sources, not from repeats within one source", async () => {
  const { sharedWordIndex } = await import("./collections-model.js");
  const index = sharedWordIndex([
    {
      id: "ets",
      label: "ETS",
      data: {
        tests: [
          { vocab: [{ w: "Purchase" }, { w: "only ETS" }] },
          { vocab: [{ w: "purchase" }] },
        ],
      },
    },
    {
      id: "collection",
      label: "Collection",
      data: {
        tests: [{ vocab: [{ w: "  PURCHASE  " }, { w: "only Collection" }] }],
      },
    },
  ]);
  assert.equal(index.size, 1);
  assert.deepEqual(
    index.get("purchase").map((s) => s.id),
    ["ets", "collection"],
  );
  assert.equal(index.has("only ets"), false);
});
test("source mode preserves existing ETS storage key and isolates Collection progress", async () => {
  const fs = await import("node:fs/promises"),
    vm = await import("node:vm");
  const code = await fs.readFile(
    new URL("../source-mode.js", import.meta.url),
    "utf8",
  );
  function boot(id) {
    const ets = { tests: [{ test: 1, vocab: [{ w: "ets" }] }] },
      collection = { tests: [{ test: 1, vocab: [{ w: "collection" }] }] };
    const context = {
      window: {
        DATA: ets,
        ETS_COLLECTIONS: {
          "collection-1": { label: "Collection 1", data: collection },
        },
      },
      location: { search: id ? "?collection=" + id : "" },
      localStorage: { getItem: () => null },
      document: { title: "" },
      URLSearchParams,
    };
    vm.runInNewContext(code, context);
    return context.window;
  }
  assert.equal(boot().ETS_PROGRESS_KEY, "ets-reading-2026-v1");
  assert.equal(
    boot("collection-1").ETS_PROGRESS_KEY,
    "ets-reading-collection-1-v1",
  );
  assert.equal(boot("collection-1").DATA.tests[0].vocab[0].w, "collection");
  assert.equal(boot("invalid").ETS_ACTIVE_SOURCE.id, "ets-2026");
});
import {
  buildQuestionIndex,
  computeExposure,
  masteryScore,
  levelOf,
} from "./exposure.js";
test("exposure: gặp từ trong đề đã làm làm tăng thông thạo, kể cả biến thể và cụm từ", () => {
  const tests = [
    {
      test: 1,
      part5: [
        { n: 101, q: "Staff updated the schedule.", opts: ["(A) a", "(B) b"] },
        { n: 102, q: "Please be able to attend.", opts: ["x", "y"] },
      ],
      part6: [{ text: "An update is coming.", qs: [{ n: 131, opts: ["a"] }] }],
      part7: [
        {
          docs: [{ text: "Schedule changes" }],
          qs: [{ n: 147, q: "What is true?", opts: ["z"] }],
        },
      ],
    },
  ];
  const idx = buildQuestionIndex(tests);
  const words = [
    { id: "update", w: "update" },
    { id: "schedule", w: "schedule" },
    { id: "be able to", w: "be able to" },
    { id: "ghost", w: "ghost" },
  ];
  const ans = {
    "1-101": { ok: true },
    "1-131": { ok: false, n: 3 },
    "1-147": { ok: true },
    "1-102": { ok: false },
    "9-999": { ok: true },
  };
  const s = computeExposure(idx, words, ans);
  assert.equal(s.get("update").q, 2);
  assert.equal(s.get("schedule").q, 2);
  assert.equal(s.get("be able to").q, 1);
  assert.equal(s.has("ghost"), false);
  assert.equal(s.get("update").points, 5 + 3 + 5 + 4);
  assert.equal(computeExposure(idx, words, {}).size, 0);
  assert.ok(masteryScore(null, s.get("update")) > masteryScore(null, null));
  assert.equal(masteryScore({ b: 6 }, { points: 999 }), 100);
  assert.equal(levelOf(0).key, "new");
  assert.equal(levelOf(100).key, "master");
});

import { createSentenceIndex } from "./sentences.js";
test("sentences: tìm câu thật chứa từ (kể cả biến thể và cụm từ), điền sẵn đáp án Part 5/6", () => {
  const idx = createSentenceIndex([
    {
      test: 3,
      part5: [{ n: 105, q: "Employees must update the schedule before noon, ______ it is posted.", opts: ["so", "but"], ans: "A" }],
      part6: [{ range: "131-134", text: "We updated the policy for all staff members. Please be able to attend the meeting on [131] time.", qs: [{ n: 131, opts: ["on", "late"], ans: "A" }] }],
      part7: [{ range: "147-148", docs: [{ text: "The updating process will take two days to finish." }] }],
    },
  ]);
  const u = idx.find({ id: "update", w: "update" }, 10);
  assert.equal(u.length, 3);
  assert.ok(u.some((s) => s.src === "Test 3 · Câu 105" && s.match === "update"));
  assert.ok(u.some((s) => s.match === "updated"));
  assert.ok(u.some((s) => s.match === "updating"));
  const p = idx.find({ id: "be able to", w: "be able to" });
  assert.equal(p[0].match, "be able to");
  assert.ok(p[0].text.includes("on time"));
  assert.equal(idx.has({ id: "ghost", w: "ghost" }), false);
});

import "../translate-core.js";
const TR = globalThis.ETS_TRANSLATE;
test("luyện dịch: dựng câu hoàn chỉnh và bản dịch chuẩn từ Dịch nghĩa", () => {
  const ref = TR.buildReference({
    part: 5, n: 1, q: "The ______ shop will close.", opts: ["last", "lasts"], ans: "A",
    exp: "Dịch nghĩa:\nCửa hàng ______ sẽ đóng cửa.\n(A) cuối cùng\n(B) kéo dài\n\nGiải thích:\nx",
  });
  assert.equal(ref.en, "The last shop will close.");
  assert.equal(ref.vi, "Cửa hàng cuối cùng sẽ đóng cửa.");
  assert.equal(TR.buildReference({ part: 5, n: 1, q: "A ____ b", opts: ["x"], ans: "A", exp: "Giải thích ngắn" }), null);
});
test("luyện dịch: chấm điểm đúng thứ hạng", () => {
  const ref = "Trong suốt chương trình onboarding, nhân viên mới phát triển những thói quen hiệu quả.";
  const s = (u) => TR.compare(u, ref).score;
  assert.equal(s(ref), 100);
  assert.ok(s("Trong suốt chương trình onboarding nhan vien moi phat trien nhung thoi quen hieu qua") >= 80, "thiếu dấu vẫn khớp");
  assert.ok(s("Nhân viên mới phát triển thói quen hiệu quả") > s("Hôm nay trời đẹp quá"));
  assert.ok(s("Hôm nay trời đẹp quá, tôi muốn đi chơi") < 20);
  assert.equal(s(""), 0);
});
test("luyện dịch ETS: 298 câu Part 5 có bản dịch bổ sung, câu ghép đúng và bỏ nhãn đáp án", async () => {
  const fs = await import("node:fs"), vm = await import("node:vm");
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
  for (const f of ["ets-2026-data.js", "ets-p5-vi.js"]) vm.runInContext(fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"), ctx);
  let n = 0;
  for (const t of ctx.DATA.tests) for (const q of t.part5) {
    const r = TR.buildReference({ ...q, part: 5 }, ctx.ETS_P5_VI[`${t.test}-${q.n}`]);
    if (r) { n++; assert.ok(r.vi.length > 8); }
  }
  assert.equal(n, 298);
  const r = TR.buildReference({ part: 5, n: 101, q: "Reliable ______ gas.", opts: ["A so", "B but", "C and", "D nor"], ans: "C" }, "x y z w v u t s");
  assert.equal(r.en, "Reliable and gas.");
});
test("luyện dịch ETS Part 6: câu chứa chỗ trống được ghép đủ đáp án và có bản dịch", async () => {
  const fs = await import("node:fs"), vm = await import("node:vm");
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
  for (const f of ["ets-2026-data.js", "ets-p6-vi.js"]) vm.runInContext(fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"), ctx);
  let n = 0;
  for (const t of ctx.DATA.tests) for (const p of t.part6) for (const q of p.qs) {
    const r = TR.buildReference({ ...q, part: 6, passage: p.text, sibs: p.qs }, ctx.ETS_P6_VI[`${t.test}-${q.n}`]);
    if (r) { n++; assert.ok(!/\[\d+\]/.test(r.en)); }
  }
  assert.equal(n, Object.keys(ctx.ETS_P6_VI).length);
  assert.ok(n >= 140);
});

// ---- Thùng rác từ vựng ----
import { withTrash, activeWords, trashedWords, viewState, isTrashed, trashCount } from "./trash.js";
test("thùng rác: đưa vào / khôi phục không làm mất tiến độ SRS và không sửa state cũ", () => {
  const s0 = { srs: { a: { b: 3 } }, stars: {}, trash: {} };
  const s1 = withTrash(s0, ["a", "b"], true, 111);
  assert.deepEqual(s1.trash, { a: 111, b: 111 });
  assert.deepEqual(s0.trash, {}, "state cũ giữ nguyên");
  assert.equal(s1.srs, s0.srs, "tiến độ SRS không bị đụng tới");
  const s2 = withTrash(s1, ["a"], false);
  assert.equal(isTrashed(s2, "a"), false);
  assert.equal(isTrashed(s2, "b"), true);
  assert.equal(trashCount(s2), 1);
  assert.equal(trashCount({}), 0, "state cũ chưa có trường trash vẫn dùng được");
});
test("thùng rác: activeWords / trashedWords tách đúng, thùng rác trống giữ nguyên tham chiếu", () => {
  const words = [{ id: "a" }, { id: "b" }, { id: "c" }];
  assert.equal(activeWords(words, {}), words);
  assert.equal(activeWords(words, { trash: {} }), words);
  const st = { trash: { b: 1 } };
  assert.deepEqual(activeWords(words, st).map((w) => w.id), ["a", "c"]);
  assert.deepEqual(trashedWords(words, st).map((w) => w.id), ["b"]);
});
test("thùng rác: viewState bỏ từ khỏi lịch học nhưng giữ nguyên chuỗi ngày học (activity)", () => {
  const state = {
    trash: { b: 1 },
    plan: { start: "2026-01-01", end: "2026-01-02", days: { "2026-01-01": ["a", "b"], "2026-01-02": ["b", "c"] } },
    activity: { "2026-01-01": { learned: ["b"], reviews: 0, quiz: 0 } },
  };
  const v = viewState(state);
  assert.deepEqual(v.plan.days, { "2026-01-01": ["a"], "2026-01-02": ["c"] });
  assert.equal(v.activity, state.activity);
  assert.deepEqual(state.plan.days["2026-01-01"], ["a", "b"], "state gốc không bị sửa");
  const none = { plan: state.plan };
  assert.equal(viewState(none), none, "không có thùng rác thì trả nguyên state");
});
