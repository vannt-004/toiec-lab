import test from "node:test";
import assert from "node:assert/strict";
import { splitSentences, compare, buildUnits, clozeMask, hintOf } from "./model.js";

test("splitSentences giữ nguyên Ms./a.m. và số thập phân", () => {
  assert.deepEqual(splitSentences("Hi, Ms. Kim. The tour starts at 9 a.m. tomorrow. It costs $3.25 per person."), [
    "Hi, Ms. Kim.",
    "The tour starts at 9 a.m. tomorrow.",
    "It costs $3.25 per person.",
  ]);
});

test("splitSentences gộp câu quá ngắn vào câu sau", () => {
  assert.deepEqual(splitSentences("OK. I can do that. Thanks so much for your help."), ["OK. I can do that.", "Thanks so much for your help."]);
});

test("compare: đúng hết, bỏ qua hoa/thường, dấu câu và dạng rút gọn", () => {
  const r = compare("I'm sure we could do that.", "i am sure we could do that");
  assert.equal(r.score, 100);
});

test("compare: từ sai, thiếu, thừa", () => {
  const r = compare("The woman is carrying a tray of food.", "The women is carrying tray of the food");
  const t = r.marks.map((x) => x.t);
  assert.deepEqual(t, ["ok", "wrong", "ok", "ok", "miss", "ok", "ok", "extra", "ok"]);
  assert.equal(r.ok, 6);
});

test("compare: ghép từ gõ sai với đúng từ bị thiếu", () => {
  const r = compare("for our new spicy cheddar cheese?", "for our new spicy chedar");
  assert.deepEqual(r.marks.map((x) => x.t), ["ok", "ok", "ok", "ok", "wrong", "miss"]);
  assert.equal(r.marks[4].exp.raw, "cheddar");
});

test("compare: số viết bằng chữ hay chữ số đều đúng", () => {
  assert.equal(compare("We need five copies.", "we need 5 copies").score, 100);
});

test("buildUnits: Part 1 có 4 câu chép và các mốc đọc của đề", () => {
  const u = buildUnits({ part: 1, q: 1, options: { A: "a b c.", B: "d e f.", C: "g h i.", D: "j k l." } });
  assert.equal(u.filter((x) => x.kind === "line").length, 4);
  assert.equal(u.length, 10);
});

test("clozeMask ổn định theo seed và luôn ẩn ít nhất một từ", () => {
  const a = clozeMask("The projector needs to be fixed before our presentation.", "x", 0.3);
  const b = clozeMask("The projector needs to be fixed before our presentation.", "x", 0.3);
  assert.deepEqual(a, b);
  assert.ok(a.some((w) => w.hide));
});

test("hintOf giữ chữ cái đầu", () => {
  assert.equal(hintOf("Some people are"), "S___ p_____ a__");
});
