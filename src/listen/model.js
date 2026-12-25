// Logic thuần cho Luyện nghe & Chép chính tả: tách câu, căn thời gian câu theo khoảng lặng, chấm chính tả.

/* ---------------- tách câu ---------------- */
const ABBR = /^(?:Mr|Ms|Mrs|Dr|St|Jr|Sr|Inc|Co|Ltd|Corp|Ave|Blvd|Rd|No|vs|etc|approx|Dept|Mt|Ft)\.$|^(?:[A-Za-z]\.)+$/;

export function splitSentences(text) {
  const parts = [];
  // ranh giới câu: . ? ! (+ dấu nháy) rồi khoảng trắng rồi chữ hoa / số / dấu nháy
  const re = /[.?!]+["”’)]?(?=\s+["“‘A-Z0-9$])/g;
  let from = 0,
    m;
  while ((m = re.exec(text))) {
    const end = m.index + m[0].length;
    const word = text.slice(text.lastIndexOf(" ", m.index) + 1, end);
    if (m[0][0] === "." && ABBR.test(word)) continue; // "Ms." "a.m." "U.S." không phải hết câu
    parts.push(text.slice(from, end).trim());
    from = end;
  }
  if (text.slice(from).trim()) parts.push(text.slice(from).trim());
  // gộp câu quá ngắn ("OK." "Thanks.") vào câu sau để dễ căn thời gian
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const words = parts[i].split(/\s+/).length;
    if (words < 3 && i + 1 < parts.length) {
      parts[i + 1] = parts[i] + " " + parts[i + 1];
      continue;
    }
    out.push(parts[i]);
  }
  return out;
}

/* ---------------- đơn vị lời nói của một file audio ---------------- */
// Mỗi đơn vị: { text, kind: "cue" | "line", speaker? }. "cue" là phần đọc của đề (số câu, chữ cái, câu hỏi)
// chỉ dùng để căn thời gian; "line" là câu dùng để chép chính tả.
const KIND_P34 = { 3: "conversation", 4: "talk" };
// asked = false: audio chỉ có hội thoại, không đọc lại câu hỏi (bộ 600 từ vựng)
export function buildUnits(item, asked = true) {
  const u = [];
  const cue = (text) => u.push({ text, kind: "cue" });
  const line = (text, extra = {}) => u.push({ text, kind: "line", ...extra });
  if (item.part === 1) {
    cue(`Number ${item.q}.`);
    cue(`Look at the picture marked number ${item.q} in your test book.`);
    for (const k of "ABCD") {
      cue(k);
      line(item.options[k], { label: k });
    }
  } else if (item.part === 2) {
    cue(`Number ${item.q}.`);
    line(item.question, { label: "Q" });
    for (const k of "ABC") {
      cue(k);
      line(item.options[k], { label: k });
    }
  } else {
    const [a, b] = item.group.split("-");
    cue(`Questions ${+a} through ${+b} refer to the following ${KIND_P34[item.part]}.`);
    for (const t of item.turns) for (const s of splitSentences(t.t)) line(s, { speaker: t.s });
    if (asked) for (const q of item.questions) cue(`Number ${q.q}. ${q.question}`);
  }
  return u;
}

/* ---------------- phân tích năng lượng → các đoạn có tiếng ---------------- */
export const FRAME = 0.02; // giây

export function rmsFrames(channel, sampleRate) {
  const fr = Math.round(sampleRate * FRAME),
    n = Math.floor(channel.length / fr),
    out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = i * fr, e = j + fr; j < e; j++) s += channel[j] * channel[j];
    out[i] = Math.sqrt(s / fr);
  }
  return out;
}

const pct = (arr, p) => {
  const a = Array.from(arr).sort((x, y) => x - y);
  return a[Math.min(a.length - 1, Math.floor(p * a.length))] || 0;
};

// Trả về các đoạn có tiếng [start, end] (giây), tách nhau bởi khoảng lặng >= minGap.
export function speechChunks(rms, minGap = 0.18) {
  const floor = pct(rms, 0.1),
    hi = pct(rms, 0.95),
    th = floor + 0.06 * (hi - floor);
  const chunks = [];
  let start = -1,
    silent = 0;
  const gapFrames = Math.round(minGap / FRAME);
  for (let i = 0; i <= rms.length; i++) {
    const loud = i < rms.length && rms[i] >= th;
    if (loud) {
      if (start < 0) start = i;
      silent = 0;
    } else if (start >= 0) {
      silent++;
      if (silent >= gapFrames || i === rms.length) {
        const end = i - silent + 1;
        if ((end - start) * FRAME >= 0.08) chunks.push([start * FRAME, end * FRAME]);
        start = -1;
        silent = 0;
      }
    }
  }
  return chunks;
}

/* ---------------- căn thời gian bằng quy hoạch động ---------------- */
const weight = (u) => u.text.replace(/[^A-Za-z0-9]/g, "").length + 4;

// Gán mỗi đơn vị một dải đoạn-có-tiếng liên tiếp sao cho thời lượng nói gần với tỉ lệ số ký tự.
export function alignUnits(units, chunks, duration) {
  const K = units.length,
    M = chunks.length;
  const w = units.map(weight),
    W = w.reduce((a, b) => a + b, 0);
  const len = chunks.map(([a, b]) => b - a),
    total = len.reduce((a, b) => a + b, 0);
  if (!K) return [];
  if (M < K) return proportional(units, chunks, duration);
  const exp = w.map((x) => (x / W) * total);
  const pre = [0];
  for (const l of len) pre.push(pre[pre.length - 1] + l);
  const gapAfter = chunks.map((c, i) => (i + 1 < M ? chunks[i + 1][0] - c[1] : 0));
  const preGap = [0];
  for (const g of gapAfter) preGap.push(preGap[preGap.length - 1] + Math.max(0, g - 0.7));
  // cost(i, a, b): đơn vị i nhận các đoạn a..b
  const cost = (i, a, b) => {
    const d = pre[b + 1] - pre[a];
    const inner = preGap[b] - preGap[a]; // khoảng lặng dài bên trong một câu là bất thường
    return ((d - exp[i]) ** 2) / (exp[i] + 0.4) + inner * 3;
  };
  const INF = 1e18;
  // dp[i][j]: chi phí tốt nhất khi i đơn vị đầu dùng hết j đoạn đầu
  const dp = Array.from({ length: K + 1 }, () => new Float64Array(M + 1).fill(INF));
  const from = Array.from({ length: K + 1 }, () => new Int32Array(M + 1).fill(-1));
  dp[0][0] = 0;
  for (let i = 1; i <= K; i++) {
    const jMin = i,
      jMax = M - (K - i);
    for (let j = jMin; j <= jMax; j++) {
      let best = INF,
        arg = -1;
      for (let k = i - 1; k < j; k++) {
        if (dp[i - 1][k] >= INF) continue;
        const c = dp[i - 1][k] + cost(i - 1, k, j - 1);
        if (c < best) (best = c), (arg = k);
      }
      dp[i][j] = best;
      from[i][j] = arg;
    }
  }
  const ranges = [];
  for (let i = K, j = M; i > 0; i--) {
    const k = from[i][j];
    ranges.unshift([k, j - 1]);
    j = k;
  }
  return ranges.map(([a, b], i) => {
    const prevEnd = a > 0 ? chunks[a - 1][1] : 0,
      nextStart = b + 1 < M ? chunks[b + 1][0] : duration;
    return {
      ...units[i],
      start: Math.max(prevEnd, chunks[a][0] - 0.15, 0),
      end: Math.min(nextStart, chunks[b][1] + 0.25, duration),
    };
  });
}

function proportional(units, chunks, duration) {
  // Không đủ khoảng lặng: chia theo tỉ lệ ký tự trên trục thời gian có tiếng.
  const w = units.map(weight),
    W = w.reduce((a, b) => a + b, 0);
  const len = chunks.map(([a, b]) => b - a),
    total = len.reduce((a, b) => a + b, 0) || duration;
  const at = (s) => {
    if (!chunks.length) return (s / total) * duration;
    for (let i = 0; i < chunks.length; i++) {
      if (s <= len[i]) return chunks[i][0] + s;
      s -= len[i];
    }
    return chunks[chunks.length - 1][1];
  };
  let acc = 0;
  return units.map((u, i) => {
    const s = at(acc);
    acc += (w[i] / W) * total;
    return { ...u, start: Math.max(0, s - 0.1), end: Math.min(duration, at(acc) + 0.15) };
  });
}

/* ---------------- chấm chính tả ---------------- */
const CONTRACT = {
  "i'm": "i am", "you're": "you are", "we're": "we are", "they're": "they are", "he's": "he is", "she's": "she is",
  "it's": "it is", "that's": "that is", "there's": "there is", "what's": "what is", "who's": "who is", "where's": "where is",
  "here's": "here is", "let's": "let us", "i've": "i have", "you've": "you have", "we've": "we have", "they've": "they have",
  "i'll": "i will", "you'll": "you will", "we'll": "we will", "they'll": "they will", "he'll": "he will", "she'll": "she will",
  "it'll": "it will", "that'll": "that will", "i'd": "i would", "you'd": "you would", "we'd": "we would", "they'd": "they would",
  "don't": "do not", "doesn't": "does not", "didn't": "did not", "isn't": "is not", "aren't": "are not", "wasn't": "was not",
  "weren't": "were not", "haven't": "have not", "hasn't": "has not", "hadn't": "had not", "won't": "will not",
  "wouldn't": "would not", "can't": "cannot", "couldn't": "could not", "shouldn't": "should not", "mustn't": "must not",
};
const NUM = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
  "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];

// Chuẩn hóa một từ để so sánh (giữ lại bản gốc để hiển thị).
export function normWord(w) {
  let s = w.toLowerCase().replace(/[’‘`]/g, "'").replace(/^[^a-z0-9$']+|[^a-z0-9%']+$/g, "").replace(/^'+|'+$/g, "");
  s = s.replace(/,/g, "");
  const n = NUM.indexOf(s);
  if (n >= 0) return String(n);
  if (s === "e-mail" || s === "email") return "email";
  return s.replace(/-/g, "");
}

// Tách câu thành các token { raw, key }, mở rộng dạng rút gọn để "I'm" ≈ "I am".
export function tokens(text) {
  const out = [];
  for (const raw of text.replace(/[—–]/g, " ").split(/\s+/).filter(Boolean)) {
    const base = raw.toLowerCase().replace(/[’‘`]/g, "'").replace(/^[^a-z0-9$']+|[^a-z0-9%']+$/g, "");
    const exp = CONTRACT[base] || (base === "cannot" ? "cannot" : null);
    if (exp) {
      const parts = exp.split(" ");
      parts.forEach((p, i) => out.push({ raw: i === 0 ? raw : "", key: p, joined: i > 0 }));
    } else {
      const k = normWord(raw);
      if (k) out.push({ raw, key: k });
    }
  }
  return out;
}

// So khớp từ (LCS). Trả về danh sách hiển thị theo câu gốc và số từ đúng.
export function compare(expected, typed) {
  const A = tokens(expected),
    B = tokens(typed);
  const n = A.length,
    m = B.length;
  const L = Array.from({ length: n + 1 }, () => new Int16Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      L[i][j] = A[i].key === B[j].key ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const raw = [];
  let i = 0,
    j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && A[i].key === B[j].key) {
      raw.push({ t: "ok", exp: A[i], got: B[j] });
      i++, j++;
    } else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) {
      raw.push({ t: "miss", exp: A[i] });
      i++;
    } else {
      raw.push({ t: "extra", got: B[j] });
      j++;
    }
  }
  // Trong mỗi khoảng giữa hai từ đúng: ghép lần lượt từ thiếu với từ thừa thành "gõ sai".
  const marks = [];
  let gapMiss = [],
    gapExtra = [];
  const flush = () => {
    const k = Math.min(gapMiss.length, gapExtra.length);
    for (let x = 0; x < k; x++) marks.push({ t: "wrong", exp: gapMiss[x].exp, got: gapExtra[x].got });
    for (const x of gapMiss.slice(k)) marks.push(x);
    for (const x of gapExtra.slice(k)) marks.push(x);
    gapMiss = [];
    gapExtra = [];
  };
  for (const x of raw) {
    if (x.t === "ok") flush(), marks.push(x);
    else (x.t === "miss" ? gapMiss : gapExtra).push(x);
  }
  flush();
  const ok = marks.filter((x) => x.t === "ok").length,
    extra = marks.filter((x) => x.t === "extra").length;
  return { marks, ok, total: n, score: n ? Math.round((ok / (n + extra)) * 100) : 100 };
}

/* ---------------- điền từ (cloze) ---------------- */
const STOP = new Set("a an the of to in on at for and or but is are was were be been am i you he she it we they my your his her its our their this that these those with as by from".split(" "));
// Chọn các từ bị ẩn một cách ổn định theo id câu; level: tỉ lệ ẩn trong số từ có nghĩa.
export function clozeMask(text, seed, level) {
  const words = text.split(/\s+/).filter(Boolean);
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507)), (h = Math.imul(h ^ (h >>> 13), 3266489909)), ((h ^= h >>> 16) >>> 0) / 4294967296);
  const content = words.map((w, i) => [i, normWord(w)]).filter(([, k]) => k && !STOP.has(k));
  const want = Math.max(1, Math.round(content.length * level));
  const pick = new Set();
  const pool = content.slice();
  while (pick.size < want && pool.length) pick.add(pool.splice(Math.floor(rnd() * pool.length), 1)[0][0]);
  return words.map((w, i) => ({ w, hide: pick.has(i) }));
}

// Gợi ý: hiện chữ cái đầu của mỗi từ, phần còn lại thành gạch dưới.
export const hintOf = (text) =>
  text
    .split(/\s+/)
    .map((w) => w.replace(/^([^A-Za-z0-9]*[A-Za-z0-9])([A-Za-z0-9'’-]*)/, (_, a, b) => a + b.replace(/[A-Za-z0-9]/g, "_")))
    .join(" ");
