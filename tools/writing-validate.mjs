// Kiểm tra dữ liệu đề viết (src/writing/*.js) và chạy bài mẫu qua bộ chấm: bài mẫu phải đạt mọi mục.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const root = path.resolve(import.meta.dirname, "..");
const C = await import(pathToFileURL(path.join(root, "src/writing-check.js")).href);
const TOPICS = "hr office finance marketing manufacturing travel dining property tech health legal media".split(" ");
const dir = path.join(root, "src/writing");
const only = process.argv[2];
let bad = 0, count = 0;
const ids = new Set();
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".js") && (!only || f.startsWith(only)))) {
  const list = (await import(pathToFileURL(path.join(dir, f)).href + "?t=" + Date.now())).default;
  const kind = f.startsWith("emails") ? "email" : "essay";
  list.forEach((t, i) => {
    count++;
    const err = (m) => (bad++, console.log(`${f} #${i} ${t.id || ""}: ${m}`));
    if (!t.id || ids.has(t.id)) err("id thiếu/trùng"); else ids.add(t.id);
    if (!TOPICS.includes(t.topic)) err("topic không hợp lệ: " + t.topic);
    const s = (x) => typeof x === "string" && x.trim().length > 2;
    if (kind === "email") {
      if (![t.title, t.from, t.subject, t.task, t.taskVi].every(s)) err("thiếu title/from/subject/task/taskVi");
      if (!Array.isArray(t.body) || !t.body.length || t.body.length !== t.bodyVi?.length) err("body/bodyVi lệch");
      if (!Array.isArray(t.points) || t.points.length < 2 || t.points.some((p) => !s(p.vi) || !Array.isArray(p.keys) || !p.keys.length)) err("points cần ≥2 mục có vi + keys");
      if (!Number.isInteger(t.minWords) || t.minWords < 40) err("minWords");
      if (!t.sample || !t.sample.en?.length || t.sample.en.length !== t.sample.vi?.length) err("sample en/vi lệch");
      if (!Array.isArray(t.phrases) || t.phrases.length < 3 || t.phrases.some((p) => !s(p.en) || !s(p.vi))) err("phrases cần ≥3 mục {en, vi}");
      if (t.sample?.en) {
        const bad2 = C.checkEmail(t.sample.en.join("\n\n"), t).filter((c) => c.status !== "ok");
        if (bad2.length) err("bài mẫu không đạt: " + bad2.map((c) => c.label).join(" | "));
      }
    } else {
      if (![t.title, t.question, t.questionVi].every(s)) err("thiếu title/question/questionVi");
      if (!Number.isInteger(t.minWords) || t.minWords < 100) err("minWords");
      if (!Array.isArray(t.keywords) || t.keywords.length < 4) err("keywords ≥4");
      if (!t.ideas || !Array.isArray(t.ideas.agree) || !Array.isArray(t.ideas.disagree) || t.ideas.agree.length < 2 || t.ideas.disagree.length < 2) err("ideas.agree/disagree ≥2 ý (tiếng Việt)");
      if (!t.sample || !t.sample.en?.length || t.sample.en.length < 3 || t.sample.en.length !== t.sample.vi?.length) err("sample cần ≥3 đoạn en/vi khớp");
      if (t.sample?.en) {
        const bad2 = C.checkEssay(t.sample.en.join("\n\n"), t).filter((c) => c.status !== "ok");
        if (bad2.length) err("bài mẫu không đạt: " + bad2.map((c) => c.label).join(" | "));
      }
    }
  });
}
console.log(`${count} đề, ${bad} lỗi`);
