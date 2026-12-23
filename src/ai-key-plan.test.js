import { test } from "node:test";
import assert from "node:assert/strict";
import { planKeySync, keyFp, validKey } from "./ai-key-plan.js";

const KEY = "test-gemini-key-0123456789abcdef";
const synced = (extra = {}) => {
  const c = { key: KEY, model: "gemini-flash", synced: true, syncedAt: 100, ...extra };
  return { ...c, syncFp: extra.syncFp ?? keyFp(c) };
};
const remote = (updatedAt = 100) => ({ id: "f1", updatedAt });

test("máy chưa có key tự nhận key từ Drive", () => {
  assert.equal(planKeySync({ conf: { key: "" }, remote: remote() }), "pull");
});

test("người dùng vừa tự gỡ key ở máy này thì không tự kéo lại", () => {
  assert.equal(planKeySync({ conf: { key: "" }, remote: remote(), pending: { noAuto: true } }), "none");
});

test("Drive có bản mới hơn từ máy khác → kéo về", () => {
  assert.equal(planKeySync({ conf: synced(), remote: remote(200) }), "pull");
});

test("không có gì đổi → không làm gì", () => {
  assert.equal(planKeySync({ conf: synced(), remote: remote(100) }), "none");
});

test("máy này đổi model hoặc key → đẩy lên", () => {
  assert.equal(planKeySync({ conf: synced({ model: "gemini-pro", syncFp: `${KEY}|gemini-flash` }), remote: remote() }), "push");
  assert.equal(planKeySync({ conf: synced(), remote: remote(), pending: { push: true } }), "push");
});

test("file trên Drive đã bị xoá ở máy khác → gỡ key máy này", () => {
  assert.equal(planKeySync({ conf: synced(), remote: null }), "clear-local");
  assert.equal(planKeySync({ conf: synced(), remote: null, pending: { push: true } }), "clear-local");
});

test("máy không đồng bộ, Drive không có file → không làm gì", () => {
  assert.equal(planKeySync({ conf: { key: KEY }, remote: null }), "none");
  assert.equal(planKeySync({ conf: { key: "" }, remote: null }), "none");
});

test("máy có key riêng không đồng bộ thì không bị key Drive ghi đè", () => {
  assert.equal(planKeySync({ conf: { key: KEY, model: "x" }, remote: remote(999) }), "none");
});

test("lệnh xoá còn treo được ưu tiên", () => {
  assert.equal(planKeySync({ conf: { key: "" }, remote: remote(), pending: { del: true } }), "delete-remote");
  assert.equal(planKeySync({ conf: { key: "" }, remote: null, pending: { del: true } }), "done-delete");
});

test("kiểm tra định dạng key", () => {
  assert.ok(validKey(KEY));
  assert.ok(!validKey("short"));
  assert.ok(!validKey("AIza key with spaces 1234567890"));
  assert.ok(!validKey(null));
});
