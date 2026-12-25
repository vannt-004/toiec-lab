// Phát âm: ưu tiên bản đọc của sách nếu bộ đang chọn có (wordAudio, kể cả cụm từ), rồi tới bản ghi âm người thật (Free Dictionary API) cho từ đơn,
// sau đó dùng giọng máy tốt nhất trình duyệt có (neural/online), người dùng có thể tự chọn
// hoặc để ngẫu nhiên (trộn giọng Mỹ/Anh/Úc như đề TOEIC).
// Trạng thái đọc (loading → playing → idle) phát qua sự kiện "ets-say" để giao diện hiển thị.

const PREF_KEY = "ets-voice";
const AUDIO_KEY = "ets-voice-audio-v1";
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|kathy|fred|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley/i;
const GOOD = /aria|jenny|guy|ava|andrew|emma|brian|michelle|christopher|eric|steffan|sonia|libby|ryan|maisie|thomas|samantha|daniel|serena|karen|moira|tessa|allison|susan|evan|nathan|zoe|joelle|noelle|natasha|william/i;
const DEF = { accent: "en-US", rate: 0.9, human: true, random: false, us: "", gb: "" };
// Chờ từ điển tối đa chừng này; quá thì đọc bằng giọng máy ngay (kết quả vẫn được lưu cho lần sau).
const HUMAN_WAIT = 900;

export function readPref() {
  try {
    return { ...DEF, ...JSON.parse(localStorage.getItem(PREF_KEY) || "{}") };
  } catch {
    return { ...DEF };
  }
}
export function savePref(p) {
  localStorage.setItem(PREF_KEY, JSON.stringify(p));
  dispatchEvent(new CustomEvent("ets-voice-changed"));
}

export const accentOf = (lang) => {
  const l = String(lang).toUpperCase();
  return /GB|IE/.test(l) ? "Anh" : /AU|NZ/.test(l) ? "Úc" : /CA/.test(l) ? "Canada" : /IN/.test(l) ? "Ấn" : "Mỹ";
};
export const quality = (v) =>
  /natural|neural|premium|enhanced|siri/i.test(v.name) ? "Neural" : /google|online/i.test(v.name) ? "Online" : "Máy";

// Điểm chất lượng của một giọng cho một accent.
export function scoreVoice(v, accent) {
  if (!/^en/i.test(v.lang) || NOVELTY.test(v.name)) return -1;
  const lang = v.lang.replace("_", "-");
  let s = 0;
  if (lang.toLowerCase() === accent.toLowerCase()) s += 40;
  else if (accent === "en-GB" ? /en-(GB|IE|AU)/i.test(lang) : /en-(US|CA)/i.test(lang)) s += 15;
  if (/natural/i.test(v.name)) s += 100; // Edge: Microsoft … Online (Natural) — neural
  if (/google/i.test(v.name)) s += 60; // Chrome: Google US English / UK English
  if (/premium|enhanced|neural|siri/i.test(v.name)) s += 70; // Apple tải thêm
  if (/online/i.test(v.name)) s += 20;
  if (GOOD.test(v.name)) s += 20;
  if (/david|zira|mark|hazel|george|james|catherine|richard|linda|heera/i.test(v.name) && !/natural/i.test(v.name)) s -= 15; // SAPI cũ, máy móc
  return s;
}
export function voicesFor(accent) {
  if (!window.speechSynthesis) return [];
  return speechSynthesis
    .getVoices()
    .map((v) => ({ v, s: scoreVoice(v, accent) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.v);
}
// Nhóm giọng cho chế độ ngẫu nhiên: mọi giọng tiếng Anh, bỏ giọng "Máy" nếu có giọng tốt hơn.
export function randomPool() {
  if (!window.speechSynthesis) return [];
  const all = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang) && !NOVELTY.test(v.name));
  const good = all.filter((v) => quality(v) !== "Máy");
  return good.length >= 2 ? good : all;
}
let lastRandom = "";
export function pickVoice(accent) {
  const p = readPref();
  if (p.random) {
    const pool = randomPool();
    const choices = pool.length > 1 ? pool.filter((v) => v.voiceURI !== lastRandom) : pool;
    const v = choices[Math.floor(Math.random() * choices.length)] || null;
    if (v) lastRandom = v.voiceURI;
    return v;
  }
  accent = accent || p.accent;
  const want = accent === "en-GB" ? p.gb : p.us;
  const list = voicesFor(accent);
  return (want && list.find((v) => v.voiceURI === want)) || list[0] || null;
}

// Giọng tải không đồng bộ ở Chrome/Edge: gọi lại khi có danh sách.
export function onVoices(fn) {
  if (!window.speechSynthesis) return () => {};
  speechSynthesis.addEventListener?.("voiceschanged", fn);
  return () => speechSynthesis.removeEventListener?.("voiceschanged", fn);
}

// ---- Trạng thái đọc ----
let token = 0;
let origin = null; // nút vừa được bấm để phát âm
let lastClick = { el: null, t: 0 };
if (typeof document !== "undefined")
  document.addEventListener(
    "click",
    (e) => {
      lastClick = { el: e.target.closest?.("button, a, [role=button], [data-say]"), t: performance.now() };
    },
    true,
  );
function emit(state, detail = {}) {
  if (origin) {
    if (state === "idle") origin.removeAttribute("data-voice");
    else origin.dataset.voice = state;
  }
  dispatchEvent(new CustomEvent("ets-say", { detail: { state, ...detail } }));
  if (state === "idle") origin = null;
}
function begin(word) {
  if (origin) origin.removeAttribute("data-voice");
  origin = performance.now() - lastClick.t < 600 ? lastClick.el : null;
  const id = ++token;
  emit("loading", { word });
  return id;
}

export function stopSpeaking() {
  token++;
  current?.pause?.();
  window.speechSynthesis?.cancel();
  emit("idle");
}

export function speakTTS(text, { accent, rate = readPref().rate, onend, onstart, id, word, voice } = {}) {
  if (!window.speechSynthesis) {
    emit("idle");
    return null;
  }
  const mine = id ?? begin(word || text);
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = voice || pickVoice(accent);
  u.lang = v?.lang || accent || readPref().accent;
  if (v) u.voice = v;
  u.rate = rate;
  const label = v ? `${v.name.replace(/^(Microsoft|Google|Apple)\s+/i, "").replace(/\s*Online\s*\(Natural\)|\s*-\s*English.*$/gi, "")}` : "";
  u.onstart = () => {
    if (mine === token) emit("playing", { word: word || text, voice: label, accent: accentOf(u.lang), source: "tts" });
    onstart?.();
  };
  u.onend = u.onerror = () => {
    if (mine === token) emit("idle");
    onend?.();
  };
  speechSynthesis.speak(u);
  return u;
}

// ---- Bản ghi âm người thật ----
let audioCache;
const cache = () => {
  if (!audioCache) {
    try {
      audioCache = JSON.parse(localStorage.getItem(AUDIO_KEY) || "{}");
    } catch {
      audioCache = {};
    }
  }
  return audioCache;
};
const persist = () => {
  try {
    localStorage.setItem(AUDIO_KEY, JSON.stringify(audioCache));
  } catch {}
};
// Chuẩn hóa: "removal / remove" → "removal", bỏ chú thích trong ngoặc.
const clean = (w) => String(w).replace(/\(.*?\)/g, " ").split("/")[0].trim().toLowerCase();
const pending = new Map();

function lookupAudio(word) {
  const c = cache();
  if (word in c) return Promise.resolve(c[word]);
  if (pending.has(word)) return pending.get(word);
  const job = (async () => {
    try {
      const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
      if (!r.ok && r.status !== 404) return null; // lỗi tạm thời: không lưu cache
      const data = r.ok ? await r.json() : [];
      const urls = data.flatMap((e) => (e.phonetics || []).map((p) => p.audio)).filter(Boolean);
      const found = {
        us: urls.find((u) => /-us\.mp3$/i.test(u)) || "",
        uk: urls.find((u) => /-uk\.mp3$/i.test(u)) || "",
        au: urls.find((u) => /-au\.mp3$/i.test(u)) || "",
        any: urls[0] || "",
      };
      c[word] = found.any ? found : 0;
      persist();
      return c[word];
    } catch {
      return null;
    } finally {
      pending.delete(word);
    }
  })();
  pending.set(word, job);
  return job;
}
const humanUrl = (rec, accent, random) => {
  if (!rec) return null;
  if (random) {
    const opts = [["us", "Mỹ"], ["uk", "Anh"], ["au", "Úc"]].filter(([k]) => rec[k]);
    if (opts.length) {
      const [k, a] = opts[Math.floor(Math.random() * opts.length)];
      return { url: rec[k], accent: a };
    }
  }
  if (accent === "en-GB" && rec.uk) return { url: rec.uk, accent: "Anh" };
  if (rec.us) return { url: rec.us, accent: "Mỹ" };
  if (rec.uk) return { url: rec.uk, accent: "Anh" };
  if (rec.au) return { url: rec.au, accent: "Úc" };
  return rec.any ? { url: rec.any, accent: "" } : null;
};
// Giữ sẵn đối tượng Audio đã tải để lần sau phát tức thì.
const audios = new Map();
const audioFor = (url) => {
  if (!audios.has(url)) {
    const a = new Audio(url);
    a.preload = "auto";
    audios.set(url, a);
    if (audios.size > 60) audios.delete(audios.keys().next().value);
  }
  return audios.get(url);
};

// Đọc một từ và chờ tới khi đọc XONG (bản ghi đã tải + phát hết, hoặc giọng máy nói xong).
// Cũng kết thúc khi lỗi, khi bị một lần đọc khác thay thế, hoặc quá maxMs (phòng trình duyệt không báo onend).
export function sayWordUntilDone(raw, accent, maxMs = 5000) {
  return new Promise((resolve) => {
    let mine = null, done = false, timer = 0;
    const finish = () => {
      if (done) return;
      done = true;
      removeEventListener("ets-say", on);
      clearTimeout(timer);
      resolve();
    };
    const on = (e) => {
      if (mine === null) return;
      if (token !== mine || e.detail?.state === "idle") finish();
    };
    addEventListener("ets-say", on);
    timer = setTimeout(finish, maxMs);
    sayWord(raw, accent).then((r) => r === "stale" && finish(), finish);
    mine = token; // begin() chạy đồng bộ trong sayWord trước lần await đầu tiên
  });
}

// Bản đọc từng từ kèm theo bộ đang chọn (600 từ vựng): từ chữ thường → "01-05" (listening/words-600/01-05.mp3).
const bookAudio = (raw) => {
  const map = globalThis.window?.ETS_ACTIVE_SOURCE?.wordAudio;
  const key = [String(raw).trim().toLowerCase(), clean(raw)].find((k) => map && Object.hasOwn(map, k));
  return key ? { url: `listening/words-600/${map[key]}.mp3`, accent: "Mỹ" } : null;
};

let current;
export async function sayWord(raw, accent) {
  const p = readPref();
  accent = accent || p.accent;
  const word = clean(raw);
  current?.pause?.();
  window.speechSynthesis?.cancel();
  const id = begin(String(raw));
  const tts = () => speakTTS(String(raw).replace(/\(.*?\)/g, " "), { accent: p.random ? undefined : accent, rate: p.rate, id, word: String(raw) });
  // Phát một bản ghi âm; trả về "human" | "stale", hoặc null nếu không phát được.
  const playHuman = async (pick) => {
    const a = audioFor(pick.url);
    current = a;
    a.currentTime = 0;
    a.playbackRate = Math.max(0.7, Math.min(1.1, p.rate + 0.1));
    a.onplaying = () => id === token && emit("playing", { word: raw, voice: "Người thật", accent: pick.accent, source: "human" });
    a.onended = () => id === token && emit("idle");
    // lỗi khi đang phát mới báo xong; lỗi tải thì play() bị từ chối và rơi xuống nguồn kế tiếp
    a.onerror = null;
    try {
      await a.play();
      a.onerror = () => id === token && emit("idle");
      return "human";
    } catch {
      // không phát được bản ghi → chuyển sang nguồn khác; gỡ handler để thẻ audio lỗi
      // về sau không báo "đọc xong" nhầm trong lúc giọng máy còn đang nói
      a.onplaying = a.onended = a.onerror = null;
      return id === token ? null : "stale";
    }
  };
  const book = p.human && bookAudio(raw);
  if (book) {
    const r = await playHuman(book);
    if (r) return r;
  }
  // Chỉ từ đơn (có thể có gạch nối) mới có bản ghi âm trong từ điển.
  if (p.human && /^[a-z][a-z'-]*$/.test(word) && navigator.onLine !== false) {
    const rec = await Promise.race([lookupAudio(word), new Promise((r) => setTimeout(() => r(undefined), HUMAN_WAIT))]);
    if (id !== token) return "stale";
    const pick = humanUrl(rec, accent, p.random);
    const r = pick && (await playHuman(pick));
    if (r) return r;
  }
  tts();
  return "tts";
}
