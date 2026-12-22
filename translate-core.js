/* Luyện dịch: dựng câu hoàn chỉnh + bản dịch chuẩn từ dữ liệu đề, và chấm độ khớp bản dịch tiếng Việt.
   Script thường (không cần bundler): gắn window.ETS_TRANSLATE; trong Node dùng module.exports để kiểm thử. */
(function (root) {
  "use strict";
  const BLANK = /_{3,}/;
  const clean = (s) => String(s == null ? "" : s).normalize("NFC");
  const squash = (s) => clean(s).replace(/\s+/g, " ").trim();

  /* ---------- dựng câu và bản dịch chuẩn ---------- */
  // Part 5 / Part 6 của bộ có phần "Dịch nghĩa:" trong exp. Bộ không có phần này (ETS 2026) → không có bản dịch chuẩn.
  function parseExp(exp) {
    const m = clean(exp).match(/^\s*Dịch nghĩa:\s*\n([\s\S]*?)(?:\n\s*\n|\n\s*Giải thích:|$)/);
    if (!m) return null;
    const lines = m[1].split("\n").map((x) => x.trim()).filter(Boolean);
    const opts = {};
    const body = [];
    for (const l of lines) {
      const o = l.match(/^\(([A-D])\)\s*(.*)$/);
      if (o) opts[o[1]] = o[2].trim();
      else body.push(l);
    }
    return { sentence: body.join(" "), opts };
  }
  const stripEnd = (s) => squash(s).replace(/[.!?。]+$/, "");
  // Tách câu: sau . ! ? rồi tới chữ hoa / số / ngoặc, hoặc xuống dòng.
  function splitSentences(text) {
    const out = [];
    for (const line of clean(text).split(/\n+/)) {
      const parts = line.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ỹ0-9\[("'“-])/u);
      for (const p of parts) if (p.trim()) out.push(p.trim());
    }
    return out;
  }
  // extraVi: bản dịch biên soạn riêng (ETS 2026 không có "Dịch nghĩa" trong dữ liệu gốc), chỉ cho câu Part 5.
  const LEAD = /^\(?[A-D][\).:]?\s+/;
  const optText = (opts, i) => squash(opts.length === 4 && opts.every((o) => LEAD.test(String(o))) ? String(opts[i]).replace(LEAD, "") : opts[i]);
  // Part 6 không có "Dịch nghĩa" (ETS): câu tiếng Anh chứa chỗ trống, mọi chỗ trống trong câu đó được điền đáp án đúng.
  function part6English(q) {
    if (!q || q.part !== 6 || !q.passage || !q.opts) return null;
    const sibs = q.sibs && q.sibs.length ? q.sibs : [q];
    const tag = new RegExp("\\[" + q.n + "\\]");
    const s = splitSentences(q.passage).find((x) => tag.test(x));
    if (!s) return null;
    let en = s;
    for (const b of sibs) {
      const i = "ABCD".indexOf(b.ans);
      if (i < 0 || b.opts[i] == null) return null;
      en = en.replace(new RegExp("\\[" + b.n + "\\]", "g"), optText(b.opts, i));
    }
    if (/\[\d+\]/.test(en)) return null;
    return { en: squash(en), answer: optText(q.opts, "ABCD".indexOf(q.ans)) };
  }
  function buildReference(q, extraVi) {
    if (!q) return null;
    const ans = "ABCD".indexOf(q.ans);
    if (ans < 0 || !q.opts || q.opts[ans] == null) return null;
    // Một số bộ dữ liệu để sẵn nhãn "A ", "(B) "… trong đáp án → bỏ nhãn khi cả bốn đáp án đều có.
    const lead = /^\(?[A-D][\).:]?\s+/;
    const enAns = squash(q.opts.length === 4 && q.opts.every((o) => lead.test(String(o))) ? String(q.opts[ans]).replace(lead, "") : q.opts[ans]);
    const info = parseExp(q.exp);
    if (!info) {
      if (extraVi && q.part === 6) {
        const p = part6English(q);
        return p ? { en: p.en, vi: squash(extraVi), answer: p.answer, kind: "gap", curated: true } : null;
      }
      if (extraVi && q.part === 5 && q.q && BLANK.test(q.q))
        return { en: squash(q.q.replace(BLANK, enAns)), vi: squash(extraVi), answer: enAns, kind: "sentence", curated: true };
      return null;
    }
    const viAns = info.opts[q.ans];
    if (q.part === 5 || (q.q && String(q.q).trim())) {
      if (!q.q || !info.sentence) return null;
      const hasBlank = BLANK.test(q.q);
      if (hasBlank && !viAns) return null;
      const en = squash(hasBlank ? q.q.replace(BLANK, enAns) : q.q);
      const vi = squash(hasBlank ? info.sentence.replace(BLANK, viAns) : info.sentence);
      return { en, vi, answer: enAns, kind: "sentence" };
    }
    if (q.part === 6 && q.passage && q.translation && viAns) {
      const enS = splitSentences(q.passage);
      const viS = splitSentences(q.translation);
      if (enS.length !== viS.length) return null; // lệch số câu → không đoán
      const tag = new RegExp("\\[" + q.n + "\\]");
      const vtag = new RegExp("--\\(" + q.n + "\\)--");
      const i = enS.findIndex((s) => tag.test(s));
      if (i < 0 || !vtag.test(viS[i])) return null;
      const fill = (s, t, rep) => s.replace(t, rep).replace(/\[\d+\]|--\(\d+\)--/g, "…");
      const en = squash(fill(enS[i], tag, enAns));
      const vi = squash(fill(viS[i], vtag, viAns));
      if (/…/.test(en) || /…/.test(vi)) return null; // câu còn chỗ trống khác → thiếu thông tin
      return { en, vi, answer: enAns, kind: "gap" };
    }
    return null;
  }

  /* ---------- chấm bản dịch ---------- */
  const STOP = new Set(
    "và của là các những được đã sẽ đang một cho với trong để này đó thì mà cũng bởi tại từ như khi có không rằng nên vì nếu hay hoặc bị về ở".split(" "),
  );
  const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
  function tokenize(text) {
    const s = clean(text);
    const out = [];
    const re = /[\p{L}\p{N}]+/gu;
    let m;
    while ((m = re.exec(s))) {
      const t = m[0].toLowerCase();
      out.push({ raw: m[0], t, f: fold(t), start: m.index, end: m.index + m[0].length });
    }
    return out;
  }
  function lev1(a, b) {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
  }
  // Mức khớp của một cặp từ: 1 chính xác · .85 khác dấu thanh · .7 sai một ký tự (từ ≥4 ký tự).
  function quality(u, r) {
    if (u.t === r.t) return 1;
    if (u.f === r.f) return 0.85;
    if (u.f.length >= 4 && r.f.length >= 4 && lev1(u.f, r.f)) return 0.7;
    return 0;
  }
  const wt = (tok) => (STOP.has(tok.t) ? 0.5 : 1);
  const f1 = (p, r) => (p + r ? (2 * p * r) / (p + r) : 0);

  function compare(userText, refText) {
    const U = tokenize(userText);
    const R = tokenize(refText);
    const res = { score: 0, label: "", user: U, ref: R, userHit: U.map(() => 0), refHit: R.map(() => 0), lcsF: 0, bagF: 0, biF: 0 };
    if (!U.length || !R.length) return Object.assign(res, grade(0));
    const rW = R.reduce((a, t) => a + wt(t), 0);
    const uW = U.reduce((a, t) => a + wt(t), 0);

    // 1) LCS có trọng số (giữ đúng thứ tự từ) — cũng dùng để tô khác biệt.
    const n = U.length, m = R.length;
    const Q = U.map((u) => R.map((r) => quality(u, r)));
    const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
    for (let i = 1; i <= n; i++)
      for (let j = 1; j <= m; j++) {
        const q = Q[i - 1][j - 1];
        D[i][j] = Math.max(D[i - 1][j], D[i][j - 1], q ? D[i - 1][j - 1] + q * wt(R[j - 1]) : 0);
      }
    let i = n, j = m, lcs = 0;
    while (i > 0 && j > 0) {
      const q = Q[i - 1][j - 1];
      if (q && D[i][j] === D[i - 1][j - 1] + q * wt(R[j - 1]) && D[i][j] !== D[i - 1][j]) {
        res.userHit[i - 1] = q; res.refHit[j - 1] = q; lcs += q * wt(R[j - 1]); i--; j--;
      } else if (D[i - 1][j] >= D[i][j - 1]) i--;
      else j--;
    }
    res.lcsF = f1(lcs / uW, lcs / rW);

    // 2) Túi từ (cho phép đảo trật tự: chủ động/bị động, đảo vế câu) — ghép tham lam theo mức khớp.
    const used = new Array(m).fill(false);
    let bag = 0;
    const pairs = [];
    for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) if (Q[a][b]) pairs.push([Q[a][b] * wt(R[b]), a, b]);
    pairs.sort((x, y) => y[0] - x[0]);
    const uu = new Array(n).fill(false);
    for (const [v, a, b] of pairs) if (!uu[a] && !used[b]) { uu[a] = used[b] = true; bag += v; }
    res.bagF = f1(bag / uW, bag / rW);

    // 3) Cặp từ liền kề (cụm từ) — bắt cụm đúng dù từ lệch vị trí.
    const bi = (T) => { const o = new Map(); for (let k = 0; k + 1 < T.length; k++) { const key = T[k].f + " " + T[k + 1].f; o.set(key, (o.get(key) || 0) + 1); } return o; };
    const bu = bi(U), br = bi(R);
    let hit = 0, bt = 0, bu_t = 0;
    br.forEach((c, k) => { bt += c; hit += Math.min(c, bu.get(k) || 0); });
    bu.forEach((c) => (bu_t += c));
    res.biF = bt && bu_t ? f1(hit / bu_t, hit / bt) : Math.min(res.lcsF, res.bagF);

    const raw = 0.4 * res.lcsF + 0.3 * res.bagF + 0.3 * res.biF;
    // Phạt nhẹ khi quá ngắn/dài so với chuẩn (tránh dịch thiếu ý nhưng vẫn trúng nhiều từ).
    const ratio = Math.min(U.length, R.length) / Math.max(U.length, R.length);
    const score = Math.round(100 * raw * (ratio < 0.6 ? 0.85 + 0.25 * ratio : 1));
    return Object.assign(res, grade(Math.max(0, Math.min(100, score))));
  }
  function grade(score) {
    const label = score >= 85 ? "Rất sát bản dịch chuẩn" : score >= 65 ? "Khá tốt" : score >= 45 ? "Đúng một phần" : "Cần xem lại";
    const tone = score >= 85 ? "ok" : score >= 65 ? "good" : score >= 45 ? "mid" : "bad";
    return { score, label, tone };
  }
  // Tô HTML từ văn bản gốc: các từ khớp / thiếu / thừa. missing=true → tô từ của bản chuẩn mà người học chưa dịch.
  function markup(text, tokens, hits, esc, cls) {
    let out = "", pos = 0;
    tokens.forEach((t, k) => {
      out += esc(text.slice(pos, t.start));
      const c = hits[k] >= 1 ? "tr-hit" : hits[k] > 0 ? "tr-near" : cls;
      out += `<span class="${c}">${esc(text.slice(t.start, t.end))}</span>`;
      pos = t.end;
    });
    return out + esc(text.slice(pos));
  }

  const api = { part6English, buildReference, parseExp, splitSentences, tokenize, compare, grade, markup };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ETS_TRANSLATE = api;
})(typeof window !== "undefined" ? window : globalThis);
