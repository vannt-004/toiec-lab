// Âm nền tập trung — nhạc ambient sinh tự động bằng Web Audio (không tải tệp, không lặp lại y hệt).
// Mỗi cảnh: vòng hợp âm pad ấm chuyển rất chậm + bass khẽ + nốt piano/chuông ngũ cung thưa
// + một lớp thiên nhiên rất khẽ phía sau (mưa, gió lá, lửa âm ỉ…).
// Không lẫn với bài nghe: mọi lần phát <audio>/new Audio() hoặc speechSynthesis đều làm
// âm nền hạ về 0 trong ~0.3s và chỉ trở lại sau khi âm đó dừng; có thể tắt hẳn ở trang Luyện nghe.
import { audioContext, audioSettings, setAudioSettings, makeReverb, softClip } from "./sound.js";

export const AMBIENTS = {
  thuy: { name: "Mưa đêm & piano", desc: "Hợp âm ấm, piano thưa, mưa rất khẽ phía xa." },
  moc: { name: "Sớm mai", desc: "Pad trong trẻo, nốt nhạc nhẹ, gió lá rất khẽ." },
  hoa: { name: "Lò sưởi ấm", desc: "Hợp âm trầm ấm, lửa âm ỉ phía sau." },
  tho: { name: "Chiều đồng quê", desc: "Giai điệu ngũ cung mộc mạc, thong thả." },
  kim: { name: "Chuông thiền", desc: "Pad tĩnh lặng, chuông ngân dài, rất thưa." },
};

const R = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

let ctx, chain, duckGain, bus;
let current = null; // { key, gain, nodes, events, stopAt }
let previewTimer = 0;
let ducked = false;
let unduckTimer = 0;
let ticker = 0;

/* ---------------- nền tảng ---------------- */
const buffers = {};
function noiseBuffer(kind) {
  if (buffers[kind]) return buffers[kind];
  const len = ctx.sampleRate * 8, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === "white") d[i] = w * 0.5;
    else if (kind === "pink") { // Paul Kellet
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    } else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } // brown
  }
  // nối vòng liền mạch: trừ độ lệch tuyến tính để mẫu cuối khớp mẫu đầu (không "cụp" mỗi vòng)
  const drift = d[len - 1] - d[0];
  for (let i = 0; i < len; i++) d[i] -= (drift * i) / (len - 1);
  return (buffers[kind] = b);
}
const filt = (type, f, q = 0.7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
// 5 vị trí trái/phải dùng chung cho mỗi cảnh, không tạo node mới cho từng sự kiện
const PANS = [-0.6, -0.3, 0, 0.3, 0.6];
function panTo(m, v) {
  if (!m.pans) m.pans = PANS.map((x) => {
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1);
    if (p.pan) p.pan.value = x;
    p.connect(m.gain);
    return p;
  });
  let k = 0;
  for (let i = 1; i < PANS.length; i++) if (Math.abs(PANS[i] - v) < Math.abs(PANS[k] - v)) k = i;
  return m.pans[k];
}

function loop(m, kind, filters, vol) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(kind); src.loop = true;
  const g = gain(vol);
  let n = src;
  for (const fl of filters) n = n.connect(fl);
  n.connect(g).connect(m.gain);
  src.start(ctx.currentTime, Math.random() * 3);
  m.nodes.push(src);
  return { g, f: filters[0] };
}
function lfo(m, param, rate, depth) {
  const o = ctx.createOscillator(), g = gain(depth);
  o.frequency.value = rate; o.connect(g).connect(param); o.start(); m.nodes.push(o);
}
function chirp(m, t, { f, to, dur = 0.08, vol = 0.03, p = 0, type = "sine", attack = 0.012 }) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(panTo(m, p)); o.start(t); o.stop(t + dur + 0.05);
}
function bell(m, t, { f, vol = 0.04, dur = 3.5, p = 0, partials = [[1, 1], [2.76, 0.32], [5.4, 0.12]] }) {
  for (const [k, a] of partials) chirp(m, t, { f: f * k, vol: vol * a, dur: dur / Math.sqrt(k), p, attack: 0.01 });
}

/* ---------------- nhạc: pad, bass, piano ---------------- */
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
// Pad: mỗi nốt 2 dao động (tam giác + sine lệch vài cent) → lọc thấp chung; vào 5s, ra 8s.
function padNote(m, t, f, vol, len, types = [["triangle", -4], ["sine", 5]]) {
  const g = ctx.createGain(), A = 5, REL = 8;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + A);
  g.gain.setValueAtTime(vol, t + len);
  g.gain.linearRampToValueAtTime(0, t + len + REL);
  g.connect(m.padBus);
  for (const [type, det] of types) {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = f; o.detune.value = det;
    o.connect(g); o.start(t); o.stop(t + len + REL + 0.1);
  }
}
// Piano điện êm: cơ bản + bội 2 rất khẽ, âm bật mềm 25ms, ngân ~4.5s, lọc thấp.
function keys(m, t, f, vol, p = 0) {
  const g = ctx.createGain(), lp = filt("lowpass", 1900, 0.3);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.025);
  g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 4.6);
  g.connect(lp).connect(panTo(m, p));
  for (const [k, a] of [[1, 1], [2, 0.16], [3, 0.04]]) {
    const o = ctx.createOscillator(), og = gain(a);
    o.frequency.value = f * k; o.connect(og).connect(g); o.start(t); o.stop(t + 4.7);
  }
}
// Một cảnh nhạc: trả về các sự kiện [khoảng cách, phát, lần đầu sau (giây)].
function music(m, { chords, scale, len = 20, cutoff = 950, padVol = 0.028, bassVol = 0.04, keyVol = 0.034, keyGap = [5, 10], voice = keys }) {
  m.padBus = filt("lowpass", cutoff, 0.3);
  m.padBus.connect(m.gain);
  lfo(m, m.padBus.frequency, 0.02, cutoff * 0.22); // độ sáng pad "thở" rất chậm
  let i = 0;
  const chord = (t) => {
    const c = chords[i++ % chords.length];
    for (const n of c.pad) padNote(m, t, midi(n), padVol, len);
    padNote(m, t, midi(c.bass), bassVol, len, [["sine", 0]]);
  };
  const melody = (t) => {
    voice(m, t, midi(pick(scale)), keyVol * R(0.7, 1), R(-0.5, 0.5));
    if (Math.random() < 0.3) voice(m, t + R(0.6, 1.1), midi(pick(scale)), keyVol * R(0.5, 0.75), R(-0.5, 0.5));
  };
  return [[() => len, chord, 0.1], [() => R(...keyGap), melody, R(3, 6)]];
}

/* ---------------- 5 cảnh âm ----------------
   Mỗi cảnh: lớp nền liên tục (noise lọc + LFO) và các sự kiện ngẫu nhiên.
   events: [ [hàm khoảng cách (giây), hàm phát(t)] ] */
const SCENES = {
  // Nguyên tắc: nhạc là chính, thiên nhiên chỉ là lớp không khí rất khẽ; không có âm bật gắt.
  thuy(m) { // Fa trưởng: Fmaj9 → Dm7 → B♭maj7 → Csus2, mưa xa
    loop(m, "pink", [filt("highpass", 200), filt("lowpass", 1500)], 0.1);
    return music(m, {
      len: 22, keyGap: [5, 11],
      chords: [{ bass: 41, pad: [57, 60, 64, 67] }, { bass: 38, pad: [57, 60, 62, 65] }, { bass: 46, pad: [57, 62, 65, 69] }, { bass: 36, pad: [55, 60, 62, 67] }],
      scale: [72, 74, 77, 79, 81, 84],
    });
  },
  moc(m) { // Rê trưởng sáng: D6/9 → Gmaj7 → Bm7 → Asus, gió lá rất khẽ
    const wind = loop(m, "pink", [filt("bandpass", 450, 0.6)], 0.07);
    lfo(m, wind.g.gain, 0.03, 0.025);
    return music(m, {
      len: 18, cutoff: 1200, keyGap: [4, 9],
      chords: [{ bass: 38, pad: [57, 61, 64, 66] }, { bass: 43, pad: [59, 62, 66, 69] }, { bass: 47, pad: [57, 62, 66, 69] }, { bass: 45, pad: [57, 62, 64, 66] }],
      scale: [74, 76, 78, 81, 83, 86],
    });
  },
  hoa(m) { // Si giáng trưởng trầm ấm: B♭maj7 → Gm9 → E♭maj7 → F6, lửa âm ỉ
    const fire = loop(m, "brown", [filt("lowpass", 300)], 0.12);
    lfo(m, fire.g.gain, 0.04, 0.02);
    return music(m, {
      len: 24, cutoff: 760, keyVol: 0.03, keyGap: [7, 13],
      chords: [{ bass: 34, pad: [53, 57, 62, 65] }, { bass: 43, pad: [50, 53, 57, 62] }, { bass: 39, pad: [51, 55, 58, 62] }, { bass: 41, pad: [50, 53, 57, 60] }],
      scale: [70, 72, 74, 77, 79, 82],
    });
  },
  tho(m) { // Sol trưởng ngũ cung mộc mạc: G6 → Em7 → Cmaj7 → Dsus4, gió đồng trầm
    loop(m, "brown", [filt("lowpass", 260)], 0.1);
    return music(m, {
      len: 20, cutoff: 900, keyGap: [5, 10],
      chords: [{ bass: 43, pad: [52, 55, 59, 62] }, { bass: 40, pad: [50, 55, 59, 62] }, { bass: 36, pad: [52, 55, 59, 64] }, { bass: 38, pad: [50, 55, 57, 62] }],
      scale: [67, 69, 71, 74, 76, 79],
    });
  },
  kim(m) { // Đô trưởng tĩnh lặng: Cadd9 → Am7 → Fmaj7 → G6, chuông thiền ngân dài
    loop(m, "pink", [filt("bandpass", 600, 0.5)], 0.03);
    const bowl = (mm, t, f, vol, p) => bell(mm, t, { f, vol: vol * 0.7, dur: R(6, 8), p, partials: [[1, 1], [2.76, 0.05]] });
    return music(m, {
      len: 26, cutoff: 850, keyVol: 0.03, keyGap: [7, 14], voice: bowl,
      chords: [{ bass: 36, pad: [52, 55, 60, 62] }, { bass: 45, pad: [52, 55, 57, 60] }, { bass: 41, pad: [52, 57, 60, 64] }, { bass: 43, pad: [50, 55, 59, 64] }],
      scale: [72, 74, 76, 79, 81, 84],
    });
  },
};

/* ---------------- vòng đời ---------------- */
function ensureChain() {
  if (chain) return true;
  ctx = audioContext();
  if (!ctx) return false;
  const limiter = softClip(ctx);
  limiter.connect(ctx.destination);
  bus = gain(0);
  duckGain = gain(1);
  const soften = filt("lowpass", 3600, 0.5);
  bus.connect(duckGain).connect(soften).connect(limiter);
  const wet = gain(0.3); // vang rộng: nốt nhạc tan dần vào không gian
  soften.connect(wet).connect(makeReverb(ctx, 3.5)).connect(limiter);
  chain = true;
  ticker = setInterval(schedule, 120);
  return true;
}

function startScene(key) {
  const m = { key, gain: gain(0), nodes: [] };
  m.gain.connect(bus);
  // lần phát đầu cũng giãn theo nhịp riêng → không chồng âm ngay lúc bật
  m.events = SCENES[key](m).map(([gap, fire, first]) => ({ gap, fire, next: ctx.currentTime + (first ?? 1.5 + gap() * R(0.2, 0.8)) }));
  m.gain.gain.setTargetAtTime(1, ctx.currentTime, 0.6);
  return m;
}
function stopScene(m, fade = 0.5) {
  if (!m) return;
  m.events = [];
  m.gain.gain.setTargetAtTime(0, ctx.currentTime, fade);
  setTimeout(() => {
    for (const n of m.nodes) { try { n.stop(); } catch { /* đã dừng */ } }
    m.gain.disconnect();
  }, fade * 6000);
}
function schedule() {
  if (!current || ctx.state !== "running") return;
  const until = ctx.currentTime + 0.4;
  for (const e of current.events) {
    if (e.next < ctx.currentTime) e.next = ctx.currentTime + 0.02; // tab ngủ dậy: không dồn sự kiện
    while (e.next < until) { e.fire(e.next); e.next += e.gap(); }
  }
}

const onListening = () => /^#\/listening/.test(location.hash);
function wantedKey(s = audioSettings()) {
  if (previewTimer) return current?.key;
  if (!s.amb) return null;
  return s.ambMode === "auto" ? document.documentElement.dataset.el || "thuy" : s.ambMode;
}
function applyLevels(s = audioSettings()) {
  if (!chain) return;
  const t = ctx.currentTime;
  bus.gain.setTargetAtTime(s.ambVol * 0.9, t, 0.15);
  const mute = (s.duck && ducked) || (s.muteListen && onListening() && !previewTimer);
  duckGain.gain.setTargetAtTime(mute ? 0 : 1, t, mute ? 0.08 : 0.7);
}
export function syncAmbient() {
  const key = wantedKey();
  if (!key) { if (current) { stopScene(current); current = null; } return; }
  if (!ensureChain()) return;
  if (ctx.state === "suspended") ctx.resume();
  if (current?.key !== key) { stopScene(current, 0.7); current = startScene(key); }
  applyLevels();
}
// Nghe thử một cảnh ~8 giây (kể cả khi âm nền đang tắt); bỏ qua chế độ tắt ở trang Luyện nghe.
export function previewAmbient(key) {
  clearTimeout(previewTimer);
  if (!ensureChain()) return;
  if (ctx.state === "suspended") ctx.resume();
  previewTimer = setTimeout(() => { previewTimer = 0; syncAmbient(); }, 8000);
  if (current?.key !== key) { stopScene(current, 0.4); current = startScene(key); }
  applyLevels();
}
export const ambientKey = () => current?.key || null;

/* ---------------- tránh lẫn với bài nghe ---------------- */
const media = new Set();
function mediaBusy() {
  for (const m of media) if (!m.paused && !m.ended) return true;
  return !!(window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending));
}
function updateDuck() {
  const busy = mediaBusy();
  if (busy) {
    clearTimeout(unduckTimer);
    if (!ducked) { ducked = true; applyLevels(); }
  } else if (ducked) {
    clearTimeout(unduckTimer);
    unduckTimer = setTimeout(() => { if (!mediaBusy()) { ducked = false; applyLevels(); } }, 700);
  }
}
function watchMedia() {
  const P = HTMLMediaElement.prototype, play = P.play;
  P.play = function (...a) {
    if (!this.__ambWatch) {
      this.__ambWatch = true;
      for (const ev of ["play", "playing"]) this.addEventListener(ev, () => { media.add(this); updateDuck(); });
      for (const ev of ["pause", "ended", "emptied", "error"]) this.addEventListener(ev, () => { media.delete(this); updateDuck(); });
    }
    media.add(this);
    updateDuck();
    const r = play.apply(this, a);
    r?.catch?.(() => { media.delete(this); updateDuck(); });
    return r;
  };
  if (window.speechSynthesis) {
    const speak = speechSynthesis.speak.bind(speechSynthesis);
    let poll = 0;
    speechSynthesis.speak = (u) => {
      speak(u);
      updateDuck();
      clearInterval(poll);
      poll = setInterval(() => { updateDuck(); if (!mediaBusy()) clearInterval(poll); }, 200);
    };
  }
}

let installed = false;
export function installAmbient() {
  if (installed) return;
  installed = true;
  watchMedia();
  addEventListener("ets-audio-changed", () => { syncAmbient(); applyLevels(); });
  addEventListener("hashchange", () => setTimeout(() => { syncAmbient(); applyLevels(); }, 0));
  // Trình duyệt chỉ cho phát âm sau thao tác đầu tiên của người dùng.
  const kick = () => { if (audioSettings().amb) syncAmbient(); };
  addEventListener("pointerdown", kick, { once: true, capture: true });
  addEventListener("keydown", kick, { once: true, capture: true });
}
export const toggleAmbient = () => setAudioSettings({ amb: !audioSettings().amb });
