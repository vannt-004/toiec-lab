import { test } from "node:test";
import assert from "node:assert/strict";
import { check, TESTS } from "../../tools/reading/vi.mjs";

// Mỗi đề đọc có file bản dịch (src/reading/vi/TXX.json) khớp đúng với data/testN.json + testN_p7.json:
// đủ mọi câu và phương án, giữ đúng ô trống [131]… / vị trí [1]–[4], số dòng bằng bản gốc.
for (const t of TESTS) {
  test(`bản dịch phần đọc — Test ${t}`, () => {
    assert.deepEqual(check(t), []);
  });
}
