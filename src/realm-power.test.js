import test from "node:test";
import assert from "node:assert/strict";
import { elementPower, levelOf } from "./realm-power.js";

const day = (ok, no = 0, s = 0) => ({ practice: { ok, no, s } });

test("cấp tăng theo mốc 200, 600, 1200", () => {
  assert.equal(levelOf(0).level, 1);
  assert.equal(levelOf(199).level, 1);
  assert.equal(levelOf(200).level, 2);
  assert.deepEqual(levelOf(1200), { level: 4, from: 1200, to: 2000 });
});

test("chưa học thì khí lực 0, hệ số 1", () => {
  assert.deepEqual(elementPower({ days: {} }, "hoa", "2026-12-25"), { power: 0, level: 1, from: 0, to: 200, streak: 0, boost: 1 });
});

test("cộng câu đúng, câu sai, phút học; chuỗi ngày nhân hệ số", () => {
  const log = { days: { "2026-12-23": day(10, 5, 120), "2026-12-24": day(10) } };
  const p = elementPower(log, "hoa", "2026-12-25");
  assert.equal(p.power, 112 + 110);
  assert.equal(p.streak, 2);
  assert.equal(p.boost, 1.2);
});

test("đứt chuỗi thì hệ số về 1; hành khác không lẫn vào", () => {
  const log = { days: { "2026-12-20": day(10), "2026-12-22": { ...day(10), grammar: { ok: 50, no: 0, s: 0 } } } };
  const p = elementPower(log, "hoa", "2026-12-25");
  assert.deepEqual([p.power, p.streak, p.boost], [200, 0, 1]);
  assert.equal(elementPower(log, "tho", "2026-12-25").power, 500);
  assert.equal(elementPower(log, "kim", "2026-12-25").power, 700 );
});
