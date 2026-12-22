import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const dir = path.resolve(import.meta.dirname, "../src/texts");
let bad = 0, np = 0, nd = 0;
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".js"))) {
  const m = (await import(pathToFileURL(path.join(dir, f)).href + "?t=" + Date.now())).default;
  const err = (msg) => (bad++, console.log(f, msg));
  for (const [i, p] of (m.passages || []).entries()) {
    np++;
    if (!p.title || !p.kind) err(`passage ${i}: thiếu title/kind`);
    if (!Array.isArray(p.en) || !Array.isArray(p.vi) || p.en.length !== p.vi.length || !p.en.length) err(`passage ${i} "${p.title}": en/vi lệch (${p.en?.length}/${p.vi?.length})`);
    else if ([...p.en, ...p.vi].some((s) => typeof s !== "string" || s.trim().length < 10)) err(`passage ${i}: đoạn rỗng/ngắn`);
  }
  for (const [i, d] of (m.dialogues || []).entries()) {
    nd++;
    if (!d.title || !Array.isArray(d.lines) || d.lines.length < 4) err(`dialogue ${i}: ít lượt lời`);
    else d.lines.forEach((l, j) => (!Array.isArray(l) || l.length !== 3 || l.some((x) => typeof x !== "string" || !x.trim())) && err(`dialogue ${i} dòng ${j}: sai định dạng`));
  }
}
console.log(`${np} đoạn văn, ${nd} hội thoại, ${bad} lỗi`);
