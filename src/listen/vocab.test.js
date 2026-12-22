import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalize } from "../model.js";
import { parseItemId, partOfQ, listeningTests, listeningIndex } from "./vocab-merge.js";
import { classifyItem } from "./topic.js";

const VOCAB = JSON.parse(readFileSync(new URL("./vocab.json", import.meta.url), "utf8"));
const DATA = JSON.parse(readFileSync(new URL("./data.json", import.meta.url), "utf8"));

test("parseItemId reads test, question and part", () => {
  assert.deepEqual(parseItemId("T01-07"), { test: 1, q: 7, part: 2, label: "7" });
  assert.deepEqual(parseItemId("T10-71-73"), { test: 10, q: 71, part: 4, label: "71–73" });
  assert.equal(parseItemId("nope"), null);
  assert.deepEqual([1, 6, 7, 31, 32, 70, 71, 98].map(partOfQ), [1, 1, 2, 2, 3, 3, 4, 4]);
});

test("listening vocab merges into normalize() with Part 1-4 and examples", () => {
  const reading = [{ test: 1, vocab: [{ w: "budget", pos: "n", vi: "ngân sách", ex: "a reading example", src: "Q105" }] }];
  const map = { "T01-44-46": [{ w: "budget", pos: "n", vi: "ngân sách", ex: "Revise a budget" }], "T02-01": [{ w: "potted plant", pos: "n", vi: "cây chậu" }] };
  const words = normalize([...reading, ...listeningTests(map)]);
  const budget = words.find((w) => w.id === "budget");
  assert.deepEqual(budget.parts.sort(), [3, 5]);
  assert.equal(budget.ex, "a reading example", "reading data stays primary");
  assert.equal(budget.examples[0].src, "Nghe · Test 1 · Part 3 · Câu 44–46");
  const plant = words.find((w) => w.id === "potted plant");
  assert.deepEqual(plant.tests, [2]);
  assert.deepEqual(plant.parts, [1]);
  assert.deepEqual(listeningIndex(map).get("budget"), ["T01-44-46"]);
});

test("generated vocab.json: every entry has a meaning and a known item", () => {
  const ids = new Set(DATA.flatMap((t) => t.items.map((x) => x.id)));
  let n = 0;
  for (const [id, list] of Object.entries(VOCAB)) {
    assert.ok(ids.has(id), id);
    for (const v of list) {
      assert.ok(v.w && v.vi, `${id}: ${JSON.stringify(v)}`);
      n++;
    }
  }
  assert.ok(n > 1500, `only ${n} terms`);
});

test("every listening item has a topic", () => {
  const keys = new Set(["hr", "office", "finance", "marketing", "manufacturing", "travel", "dining", "property", "tech", "health", "legal", "media", "general"]);
  for (const t of DATA) for (const x of t.items) assert.ok(keys.has(classifyItem(x)), x.id);
  // fallback classifier for items without a stored label
  assert.equal(classifyItem({ part: 2, question: "Let's take a taxi to the airport for our flight.", options: {} }), "travel");
});
