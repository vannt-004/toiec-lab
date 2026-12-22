// Âm thanh giao diện tổng hợp bằng Web Audio (không cần tệp âm thanh).
// Mỗi âm ngắn, nhỏ, dịu kiểu iOS. Bật/tắt lưu ở localStorage "ets-sound".
const KEY = "ets-sound";
let ctx = null;
let master = null;
let fxBus = null; // bus riêng cho âm Ngũ hành (to hơn âm thao tác thường)
let out = null; // nơi các nốt đang phát được nối vào
let last = 0;

// Cài đặt âm thanh chung (màn "Âm thanh & tập trung"); ambient.js dùng chung khoá này.
const AKEY = "ets-audio";
const DEF = { uiVol: 0.8, fx: true, amb: false, ambMode: "auto", ambVol: 0.5, duck: true, muteListen: true, flipSay: true };
export const audioSettings = () => {
  try {
    return { ...DEF, ...JSON.parse(localStorage.getItem(AKEY) || "{}") };
  } catch {
    return { ...DEF };
  }
};
export function setAudioSettings(patch) {
  const next = { ...audioSettings(), ...patch };
  localStorage.setItem(AKEY, JSON.stringify(next));
  if (master && ctx) master.gain.setTargetAtTime(uiGain(next), ctx.currentTime, 0.05);
  dispatchEvent(new CustomEvent("ets-audio-changed", { detail: next }));
  return next;
}
// 0..1 → hệ số khuếch đại; bộ nén phía sau giữ cho âm to mà không rè
const uiGain = (s = audioSettings()) => s.uiVol * 1.45;

// Chặn đỉnh mềm (dùng cho âm nền ở ambient.js): tuyến tính dưới 0.7, chỉ uốn cong phần đỉnh.
export function softClip(a) {
  const n = 2048, curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1, ax = Math.abs(x);
    curve[i] = Math.sign(x) * (ax < 0.7 ? ax : 0.7 + 0.3 * Math.tanh((ax - 0.7) / 0.3));
  }
  const ws = a.createWaveShaper();
  ws.curve = curve;
  ws.oversample = "4x";
  return ws;
}

// Vang nhẹ tổng hợp (không cần tệp): nhiễu đã làm mềm, tắt dần — giúp âm tròn và "chill" hơn.
export function makeReverb(a, seconds = 2.2) {
  const len = Math.floor(a.sampleRate * seconds), buf = a.createBuffer(2, len, a.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      lp = lp * 0.72 + (Math.random() * 2 - 1) * 0.28; // lọc thông thấp: đuôi vang ấm, không xì
      d[i] = lp * Math.pow(1 - i / len, 3);
    }
  }
  const cv = a.createConvolver();
  cv.buffer = buf;
  return cv;
}

// Dùng chung AudioContext với âm nền (ambient.js).
export const audioContext = () => audio();

export const soundOn = () => localStorage.getItem(KEY) !== "off";
export function setSound(on) {
  localStorage.setItem(KEY, on ? "on" : "off");
  dispatchEvent(new CustomEvent("ets-sound-changed"));
  if (on) play("toggle");
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 10;
    comp.ratio.value = 4;
    comp.attack.value = 0.003;
    comp.release.value = 0.2;
    // master → lọc cao (bỏ phần chói) → bộ nén; song song một nhánh vang nhẹ
    const soften = ctx.createBiquadFilter();
    soften.type = "lowpass";
    soften.frequency.value = 4200;
    soften.Q.value = 0.5;
    master = ctx.createGain();
    master.gain.value = uiGain();
    master.connect(soften).connect(comp).connect(ctx.destination);
    const wet = ctx.createGain();
    wet.gain.value = 0.2;
    soften.connect(wet).connect(makeReverb(ctx)).connect(comp);
    fxBus = ctx.createGain();
    fxBus.gain.value = 1.25;
    fxBus.connect(master);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

// Một nốt: sóng, tần số (có thể trượt), thời lượng, âm lượng, độ trễ.
function tone({ type = "sine", f = 880, to, dur = 0.08, vol = 0.12, at = 0, attack = 0.004 }) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out || master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// Tiếng "xoẹt" nhẹ bằng nhiễu lọc thông dải (chuyển trang, lật thẻ).
function swish({ dur = 0.16, vol = 0.06, from = 700, to = 2400, at = 0 }) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const len = Math.ceil(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const bp = a.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(from, t);
  bp.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(out || master);
  src.start(t);
}

// Nhiễu trắng dùng chung (2 giây), phát từ vị trí ngẫu nhiên cho mỗi lần dùng.
let noiseBuf = null;
function noise({ dur = 0.2, vol = 0.05, type = "bandpass", from = 800, to, q = 1, at = 0, attack = 0.01 }) {
  const a = audio();
  if (!a) return;
  if (!noiseBuf) {
    const len = a.sampleRate * 2;
    noiseBuf = a.createBuffer(1, len, a.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = a.currentTime + at;
  const src = a.createBufferSource();
  src.buffer = noiseBuf;
  const fl = a.createBiquadFilter();
  fl.type = type;
  fl.Q.value = q;
  fl.frequency.setValueAtTime(from, t);
  if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(fl).connect(g).connect(out || master);
  src.start(t, Math.random() * 1.5);
  src.stop(t + dur + 0.05);
}

/* ---------- Âm Ngũ hành ----------
   tap-<hành>:   phản hồi khi bấm (thay "tap" chung), rất ngắn và nhỏ.
   sweep-<hành>: đi kèm hiệu ứng chuyển cảnh khi đổi hành (~1 giây). */
const R = (a, b) => a + Math.random() * (b - a);
// Mọi âm dưới đây cố ý: cao độ thấp–trung, âm bật mềm (≥5ms), nhiễu luôn lọc dưới ~2.5kHz.
const soft = (o) => tone({ type: "sine", attack: 0.008, ...o });
const pluck = (f, vol, at = 0, dur = 0.22) => { // gõ gỗ/marimba: cơ bản + bội 4 rất khẽ
  soft({ f, dur, vol, at, attack: 0.005 });
  soft({ f: f * 4, dur: dur * 0.25, vol: vol * 0.12, at, attack: 0.004 });
};
const bell = (f, dur, vol, at = 0) => { // chuông mềm: bội lệch rất khẽ
  soft({ f, dur, vol, at, attack: 0.006 });
  soft({ f: f * 2.76, dur: dur * 0.35, vol: vol * 0.15, at, attack: 0.006 });
};
const drop = (f, vol, at = 0) => soft({ f, to: f * 1.6, dur: 0.09, vol, at, attack: 0.006 });
const ember = (n, span, vol, at = 0) => { // lách tách đã làm ấm: lọc dải trung, không chói
  for (let i = 0; i < n; i++) noise({ type: "bandpass", from: R(900, 2200), q: 1.4, dur: R(0.02, 0.045), vol: vol * R(0.5, 1), at: at + Math.random() * span, attack: 0.004 });
};
const ELEMENT_SOUNDS = {
  // Hỏa: "phụp" ấm + một tiếng tách nhỏ đã lọc
  "tap-hoa": () => { soft({ f: 360, to: 260, dur: 0.08, vol: 0.08 }); ember(1, 0.02, 0.03); },
  // Thủy: giọt nước tròn, trầm
  "tap-thuy": () => drop(R(470, 540), 0.08),
  // Mộc: gõ marimba gỗ
  "tap-moc": () => pluck(523, 0.08),
  // Kim: chuông nhỏ mềm (E5)
  "tap-kim": () => bell(659, 0.32, 0.06),
  // Thổ: tiếng "tộc" trầm của đất
  "tap-tho": () => soft({ f: 220, to: 160, dur: 0.09, vol: 0.1 }),

  // Hỏa: hơi ấm bùng nhẹ + vài tiếng củi nổ ấm + hợp âm trầm
  "sweep-hoa": () => {
    noise({ type: "lowpass", from: 220, to: 900, q: 0.6, dur: 1, vol: 0.06, attack: 0.35 });
    ember(5, 0.8, 0.035, 0.1);
    soft({ f: 220, dur: 1.1, vol: 0.035, attack: 0.25 });
    soft({ f: 330, dur: 1.1, vol: 0.025, attack: 0.3 });
  },
  // Thủy: sóng mềm dâng rồi rút + ba giọt nước ngũ cung
  "sweep-thuy": () => {
    noise({ type: "lowpass", from: 220, to: 900, q: 0.5, dur: 0.6, vol: 0.06, attack: 0.25 });
    noise({ type: "lowpass", from: 900, to: 260, q: 0.5, dur: 0.7, vol: 0.04, at: 0.45, attack: 0.1 });
    [[523, 0.3], [659, 0.5], [784, 0.7]].forEach(([f, t]) => drop(f, 0.05, t));
  },
  // Mộc: gió nhẹ qua lá + arpeggio marimba G4–C5–E5
  "sweep-moc": () => {
    noise({ type: "bandpass", from: 500, to: 800, q: 0.6, dur: 1.1, vol: 0.035, attack: 0.4 });
    [[392, 0.12], [523, 0.28], [659, 0.44]].forEach(([f, t]) => pluck(f, 0.065, t, 0.35));
  },
  // Kim: chuông ngũ cung đi lên C5–E5–G5–C6, âm bật mềm
  "sweep-kim": () => [523, 659, 784, 1047].forEach((f, i) => bell(f, 0.9, 0.045, i * 0.11)),
  // Thổ: đất rung trầm ấm + vài viên sỏi lăn nhẹ
  "sweep-tho": () => {
    noise({ type: "lowpass", from: 120, to: 260, q: 0.6, dur: 1, vol: 0.09, attack: 0.35 });
    soft({ f: 98, to: 82, dur: 1, vol: 0.06, attack: 0.2 });
    for (let i = 0; i < 4; i++) soft({ f: R(380, 520), to: R(300, 380), dur: 0.05, vol: 0.025, at: 0.35 + Math.random() * 0.45 });
  },
};

const SOUNDS = {
  ...ELEMENT_SOUNDS,
  tap: () => tone({ type: "sine", f: 740, to: 600, dur: 0.06, vol: 0.07, attack: 0.006 }),
  select: () => tone({ type: "sine", f: 980, to: 1320, dur: 0.07, vol: 0.09 }),
  toggle: () => {
    tone({ type: "sine", f: 740, dur: 0.06, vol: 0.08 });
    tone({ type: "sine", f: 1110, dur: 0.08, vol: 0.08, at: 0.05 });
  },
  nav: () => swish({ dur: 0.14, vol: 0.045, from: 900, to: 2600 }),
  flip: () => swish({ dur: 0.2, vol: 0.06, from: 500, to: 1800 }),
  open: () => tone({ type: "sine", f: 520, to: 880, dur: 0.12, vol: 0.08 }),
  close: () => tone({ type: "sine", f: 880, to: 520, dur: 0.1, vol: 0.06 }),
  correct: () => {
    tone({ type: "sine", f: 1047, dur: 0.12, vol: 0.11 });
    tone({ type: "sine", f: 1568, dur: 0.2, vol: 0.1, at: 0.08 });
  },
  wrong: () => {
    tone({ type: "triangle", f: 220, to: 160, dur: 0.18, vol: 0.13 });
    tone({ type: "sine", f: 180, to: 140, dur: 0.16, vol: 0.06, at: 0.06 });
  },
  flag: () => tone({ type: "square", f: 660, to: 990, dur: 0.06, vol: 0.035 }),
  tick: () => tone({ type: "sine", f: 2000, dur: 0.03, vol: 0.04 }),
  warn: () => {
    tone({ type: "triangle", f: 880, dur: 0.1, vol: 0.09 });
    tone({ type: "triangle", f: 880, dur: 0.1, vol: 0.09, at: 0.16 });
  },
  success: () => [523, 659, 784, 1047].forEach((f, i) => tone({ type: "sine", f, dur: 0.22, vol: 0.09, at: i * 0.09 })),
  // Hoàn thành bài (ôn tập, thi, quiz…): marimba đi lên → hợp âm ấm ngân → lấp lánh nhẹ.
  // Xuất sắc (≥80%): C5–E5–G5–C6 → Cmaj7 ngân 1.8s + ba tiếng chuông cao rơi nhẹ.
  "complete-great": () => {
    [523, 659, 784, 1047].forEach((f, i) => pluck(f, 0.09, i * 0.09, 0.35));
    [262, 330, 392, 494].forEach((f) => soft({ f, dur: 1.8, vol: 0.04, at: 0.36, attack: 0.08 }));
    [1319, 1568, 2093].forEach((f, i) => bell(f, 0.9, 0.028, 0.52 + i * 0.12));
  },
  // Tốt (50–79%): G4–C5–E5–G5 → hợp âm Đô trưởng ngân.
  complete: () => {
    [392, 523, 659, 784].forEach((f, i) => pluck(f, 0.085, i * 0.1, 0.32));
    [262, 330, 392].forEach((f) => soft({ f, dur: 1.3, vol: 0.04, at: 0.38, attack: 0.08 }));
    bell(1047, 0.8, 0.03, 0.46);
  },
  // Động viên (<50%): ba nốt đi lên + kết "amen" IV → I ấm áp, không buồn.
  "complete-soft": () => {
    [523, 587, 659].forEach((f, i) => pluck(f, 0.07, i * 0.14, 0.3));
    [349, 440, 523].forEach((f) => soft({ f, dur: 0.7, vol: 0.032, at: 0.34, attack: 0.07 }));
    [262, 330, 392].forEach((f) => soft({ f, dur: 1.3, vol: 0.036, at: 0.86, attack: 0.1 }));
  },
  delete: () => swish({ dur: 0.18, vol: 0.05, from: 2400, to: 500 }),
};

export function play(name) {
  if (!soundOn()) return;
  const now = performance.now();
  // chặn chồng âm khi một thao tác bắn nhiều sự kiện cùng lúc
  if (name.startsWith("tap") && now - last < 40) return;
  last = now;
  try {
    if (name in ELEMENT_SOUNDS && audio()) out = fxBus;
    SOUNDS[name]?.();
  } catch {
    /* thiết bị không hỗ trợ âm thanh: bỏ qua */
  } finally {
    out = null;
  }
}

// Hoàn thành một bài: chọn âm theo tỉ lệ đúng (0–1); không có điểm thì coi như hoàn thành tốt.
export function celebrate(ratio = 0.8) {
  play(ratio >= 0.8 ? "complete-great" : ratio >= 0.5 ? "complete" : "complete-soft");
}

// Âm phản hồi chung cho mọi thao tác: chạm nút/liên kết, chọn, chuyển trang.
let installed = false;
export function installSounds() {
  if (installed) return;
  installed = true;
  addEventListener("ets-sound", (e) => play(e.detail));
  // trang cũ (legacy-router.js) báo hoàn thành bài: detail = tỉ lệ đúng
  addEventListener("ets-complete", (e) => celebrate(+e.detail));
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0) return;
      const el = e.target.closest("button,a[href],[role=button],[role=tab],summary,label,select,.opt");
      if (!el || el.disabled || el.closest("[data-silent]")) return;
      if (el.matches("input[type=checkbox],input[type=radio]") || el.querySelector?.("input[type=checkbox],input[type=radio]")) return play("select");
      play(el.dataset.sound || elementTap());
    },
    true,
  );
  document.addEventListener(
    "change",
    (e) => {
      if (e.target.matches("input[type=checkbox],input[type=radio]")) play("toggle");
    },
    true,
  );
  // Đổi hành → âm chuyển cảnh của hành mới; cùng hành → tiếng chuyển trang thường.
  // Chờ một nhịp để element.js cập nhật html[data-el] trước.
  let lastEl = document.documentElement.dataset.el;
  addEventListener("hashchange", () =>
    setTimeout(() => {
      const el = document.documentElement.dataset.el;
      const changed = el && lastEl && el !== lastEl;
      lastEl = el;
      play(changed && audioSettings().fx && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "sweep-" + el : "nav");
    }, 0),
  );
}

const elementTap = () => {
  if (!audioSettings().fx) return "tap";
  const n = "tap-" + (document.documentElement.dataset.el || "");
  return SOUNDS[n] ? n : "tap";
};
