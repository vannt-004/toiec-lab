// Gộp bài mẫu (topic-texts.js) với các bài bổ sung trong src/texts/<chủ-đề>.js.
import { TOPIC_TEXTS } from "./topic-texts.js";
const extra = import.meta.glob("./texts/*.js", { eager: true });
export const TOPIC_LIB = {};
for (const [key, base] of Object.entries(TOPIC_TEXTS))
  TOPIC_LIB[key] = { passages: [base.passage], dialogues: [base.dialogue] };
for (const [file, mod] of Object.entries(extra)) {
  const key = file.match(/\/([^/]+)\.js$/)[1];
  const m = mod.default || {};
  const lib = (TOPIC_LIB[key] ||= { passages: [], dialogues: [] });
  lib.passages.push(...(m.passages || []));
  lib.dialogues.push(...(m.dialogues || []));
}
// Toàn bộ câu tiếng Anh của một chủ đề (để đo độ phủ từ vựng).
export const libLines = (lib) => [
  ...lib.passages.flatMap((p) => p.en),
  ...lib.dialogues.flatMap((d) => d.lines.map((l) => l[1])),
];
