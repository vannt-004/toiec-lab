import { test } from "node:test";
import assert from "node:assert/strict";
import { check, TESTS } from "../../tools/listening/vi.mjs";

// Mỗi đề nghe có file bản dịch + giải thích (src/listen/vi/TXX.json) khớp đúng với data.json:
// đủ mọi bài và câu hỏi, đủ phương án, số lượt thoại bằng bản gốc, giải thích nêu đúng đáp án.
for (const t of TESTS) {
  test(`bản dịch & giải thích phần nghe — Test ${t}`, () => {
    assert.deepEqual(check(t), []);
  });
}
