import { SAMPLE_WORDS } from "./mock.js";
export const dateKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parseDate = (s) => new Date(`${s}T12:00:00`);
export const addDays = (s, n) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return dateKey(d);
};
export function dates(start, end) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(start || "") ||
    !/^\d{4}-\d{2}-\d{2}$/.test(end || "") ||
    !Number.isFinite(parseDate(start).getTime()) ||
    !Number.isFinite(parseDate(end).getTime()) ||
    dateKey(parseDate(start)) !== start ||
    dateKey(parseDate(end)) !== end ||
    end < start
  )
    return [];
  const out = [];
  for (let s = start; s <= end; s = addDays(s, 1)) {
    out.push(s);
    if (out.length > 1096) break;
  }
  return out;
}
export function allocate(words, start, end, weekend = "even") {
  const ds = dates(start, end);
  if (!ds.length || ds.length > 1096)
    throw Error("Chọn khoảng ngày hợp lệ, tối đa 3 năm.");
  const weights = ds.map((d) =>
    weekend === "light" && [0, 6].includes(parseDate(d).getDay()) ? 0.5 : 1,
  );
  const total = weights.reduce((a, b) => a + b, 0);
  let consumed = 0;
  return Object.fromEntries(
    ds.map((d, i) => {
      const from = Math.round((consumed / total) * words.length);
      consumed += weights[i];
      const to =
        i === ds.length - 1
          ? words.length
          : Math.round((consumed / total) * words.length);
      return [d, words.slice(from, to).map((w) => w.id)];
    }),
  );
}

export function status(s) {
  return !s ? "new" : s.b >= 3 && !s.review ? "known" : "review";
}
export function rating(prev, grade, now = Date.now()) {
  const b =
    grade === 0
      ? 1
      : grade === 1
        ? Math.max(1, prev?.b || 1)
        : Math.min(6, (prev?.b || 1) + 2);
  const gap =
    grade === 0
      ? 600000
      : grade === 1
        ? 86400000
        : Math.max(4, 2 ** (b - 1)) * 86400000;
  return {
    b,
    d: Math.floor((now + gap) / 86400000),
    due: now + gap,
    review: grade === 0,
  };
}
export function normalize(tests) {
  const map = new Map();
  for (const t of tests)
    for (const v of t.vocab || []) {
      if (!v.w) continue;
      const id = v.w.toLowerCase().trim();
      const p = /P7/i.test(v.src)
        ? 7
        : /P6/i.test(v.src)
          ? 6
          : /P5/i.test(v.src)
            ? 5
            : +(String(v.src).match(/\d{3}/) || [])[0] >= 147
              ? 7
              : +(String(v.src).match(/\d{3}/) || [])[0] >= 131
                ? 6
                : 5;
      const sourceParts = v.sourceParts || [p];
      if (map.has(id)) {
        const o = map.get(id);
        o.tests = [...new Set([...o.tests, t.test])];
        o.parts = [...new Set([...o.parts, ...sourceParts])];
        o.examples = [
          ...new Map(
            [...(o.examples || []), ...(v.examples || [])].map((ex) => [
              (ex.src || "") + ex.ex,
              ex,
            ]),
          ).values(),
        ];
        if (!o.fam && v.fam) o.fam = v.fam;
      } else
        map.set(id, { ...v, id, tests: [t.test], parts: [...sourceParts] });
    }
  return [...map.values()];
}
export { SAMPLE_WORDS } from "./mock.js";
export const MOCK = Array.from({ length: 3900 }, (_, i) => ({
  ...SAMPLE_WORDS[i % SAMPLE_WORDS.length],
  id: `demo-${i}`,
  tests: [Math.floor(i / 390) + 1],
}));
export function demoState(today) {
  const start = addDays(today, -29),
    end = addDays(today, 30),
    plan = {
      start,
      end,
      test: "",
      tests: [],
      weekend: "even",
      days: allocate(MOCK, start, end),
    };
  const s = {
    srs: {},
    stars: { "demo-1": true, "demo-6": true },
    notes: {},
    activity: {},
    plan,
    xp: 1260,
  };
  // Điểm thông thạo cố định cho chế độ xem thử: xoay vòng đủ 5 rank (Chưa mở → Kim cương)
  // để thấy hết các kiểu thẻ ngay trang đầu. Dữ liệu thật không có trường này.
  const DEMO_SCORES = [0, 12, 35, 64, 92, 20, 48, 76, 100, 6];
  s.mastery = {};
  MOCK.forEach((w, i) => {
    s.mastery[w.id] = DEMO_SCORES[i % DEMO_SCORES.length];
    if (i % 5)
      s.srs[w.id] = {
        b: i % 3 ? 2 : 3,
        due: Date.now() + (i % 113 === 0 ? -1 : 1 + (i % 6)) * 864e5,
        d: 0,
      };
  });
  dates(start, today).forEach((d, i) => {
    const ids = plan.days[d],
      fraction = d === today ? 0.38 : [0, 0.25, 0.5, 0.75, 1, 1.15][i % 6];
    const count = Math.floor(ids.length * fraction);
    s.activity[d] = {
      learned: ids.slice(0, count),
      reviews: fraction ? 12 + (i % 10) : 0,
      quiz: fraction >= 1 ? 10 : 0,
    };
  });
  return s;
}
export function currentStreak(state, today = dateKey()) {
  const active = (d) => {
    const a = state.activity?.[d];
    return !!(
      a?.learned?.length ||
      a?.reviews ||
      a?.quiz ||
      state.days?.[Math.floor(parseDate(d).getTime() / 864e5)]
    );
  };
  let streak = 0,
    d = active(today) ? today : addDays(today, -1);
  while (active(d) && streak < 10000) {
    streak++;
    d = addDays(d, -1);
  }
  return streak;
}
export function isDue(word, state, time = Date.now()) {
  const s = state.srs?.[word.id];
  return !!s && (s.due ?? s.d * 864e5) <= time;
}
export function mastery(s) {
  return !s ? 0 : s.review ? 15 : s.b >= 3 ? 100 : Math.round((s.b / 3) * 100);
}
export function maskExample(v) {
  const ex = v.ex || "";
  const i = ex.toLowerCase().indexOf(v.w.toLowerCase());
  if (i < 0) return null;
  // phủ trọn cả từ khi câu dùng dạng có đuôi (purchase → purchased, update → updates)
  const end = i + v.w.length + (ex.slice(i + v.w.length).match(/^[a-z]*/i)?.[0].length || 0);
  return { before: ex.slice(0, i), word: ex.slice(i, end), after: ex.slice(end) };
}
