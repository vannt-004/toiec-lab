// Minh hoạ Ngũ hành kiểu giấy cắt nhiều lớp (paper-cut).
// Mỗi hành giữ motif riêng: Kim cụm pha lê · Mộc cành lá · Thủy giọt nước · Hỏa ngọn lửa · Thổ núi & mặt trời.
// Mỗi cảnh tách 3 lớp (back · mid · front), xuất thành ảnh SVG (data URI):
//  - ảnh vẽ một lần, bóng đổ/vân giấy dùng filter bên trong ảnh (không bị pastel.css chặn);
//  - chuyển động chỉ là transform trên từng lớp <img> (GPU), không vẽ lại từng khung → nhẹ máy.
const W = 480, H = 320;

// số giả ngẫu nhiên ổn định theo hạt giống
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const f1 = (n) => Math.round(n * 10) / 10;

// Catmull-Rom → Bézier: đường cong mềm qua các điểm
function smooth(pts) {
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d;
}
// dải đồi mềm: đỉnh quanh y, biên độ amp
function ridge(r, y, amp, step = 30, w = W) {
  const ph = [r() * 6.3, r() * 6.3, r() * 6.3], fr = [0.006 + r() * 0.004, 0.015 + r() * 0.01, 0.034 + r() * 0.02];
  const pts = [];
  for (let x = -step; x <= w + step; x += step)
    pts.push([x, y + amp * (0.62 * Math.sin(x * fr[0] + ph[0]) + 0.28 * Math.sin(x * fr[1] + ph[1]) + 0.1 * Math.sin(x * fr[2] + ph[2]))]);
  return `${smooth(pts)}L${w + step} ${H + 10}L${-step} ${H + 10}Z`;
}
const lg = (id, stops, x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map((c, i) => `<stop offset="${f1(i / (stops.length - 1))}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const rg = (id, stops, cx = 0.5, cy = 0.5, r = 0.5) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;

// bóng giấy: lớp trên đổ bóng mềm xuống lớp dưới
const SHADOW = (c) =>
  `<filter id="sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3.2" flood-color="${c}" flood-opacity=".28"/></filter>` +
  `<filter id="sh2" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="${c}" flood-opacity=".3"/></filter>`;
// vân giấy rất nhẹ
const GRAIN = `<filter id="gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .07 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;

const svg = (defs, body, w = W, h = H) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${body}</svg>`;
const grainOver = (d, fill) => `<path d="${d}" fill="${fill}" filter="url(#gr)"/>`;

// dãy núi: sườn gồ ghề, góc bo mềm, nếp gấp cong chia sườn sáng/tối, tuyết trên đỉnh cao
function rounded(pts, rad) {
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i], [px, py] = pts[i - 1], [nx, ny] = pts[i + 1];
    const l1 = Math.hypot(x - px, y - py), l2 = Math.hypot(nx - x, ny - y), k1 = Math.min(rad, l1 / 2) / l1, k2 = Math.min(rad, l2 / 2) / l2;
    d += `L${f1(x - (x - px) * k1)} ${f1(y - (y - py) * k1)}Q${f1(x)} ${f1(y)} ${f1(x + (nx - x) * k2)} ${f1(y + (ny - y) * k2)}`;
  }
  const l = pts[pts.length - 1];
  return d + `L${f1(l[0])} ${f1(l[1])}`;
}
function range(anchors, base, lit, shade, seed, snow, snowColor = "#fffaf0") {
  const q = rng(seed), pts = [];
  anchors.forEach(([x, y], i) => {
    pts.push([x, y]);
    const n = anchors[i + 1];
    if (n) for (const t of [0.34, 0.67]) pts.push([x + (n[0] - x) * t + (q() - 0.5) * 8, y + (n[1] - y) * t + (q() - 0.5) * 12]);
  });
  let body = rounded(pts, 9) + `L${pts[pts.length - 1][0]} ${base}L${pts[0][0]} ${base}Z`, sh = "", cap = "";
  const top = Math.min(...anchors.map((p) => p[1]));
  for (let i = 1; i < anchors.length - 1; i++) {
    const [px, py] = anchors[i], [vx, vy] = anchors[i + 1];
    if (py >= anchors[i - 1][1] || py >= vy) continue; // chỉ xét đỉnh
    const j = i * 3, slope = pts.slice(j, j + 4);
    const crease = [[px, py], [px + (vx - px) * 0.12 + (q() - 0.5) * 6, py + (base - py) * 0.4], [px + (vx - px) * 0.28, base]];
    sh += rounded(slope, 6) + `L${vx} ${base}L${f1(crease[2][0])} ${base}` + smooth(crease.reverse()).replace(/^M[^C]+/, "") + "Z";
    if (snow && py < top + 20) {
      const at = (p, dy) => { const t = Math.min(1, dy / (p[1] - py)); return [px + (p[0] - px) * t, py + dy]; };
      const L = at(pts[j - 1], 26), R = at(pts[j + 1], 20);
      cap += `<path d="M${px} ${py + 1}L${f1(L[0])} ${f1(L[1])}l${f1((R[0] - L[0]) * 0.25)} -7 ${f1((R[0] - L[0]) * 0.2)} 9 ${f1((R[0] - L[0]) * 0.25)} -8L${f1(R[0])} ${f1(R[1])}Z" fill="${snowColor}"/>`;
    }
  }
  return `<g filter="url(#sh)"><path d="${body}" fill="${lit}"/><path d="${sh}" fill="${shade}"/>${cap}</g>`;
}

/* ======================= từng hành ======================= */
function hoa(sky) {
  const r = rng(31);
  const hills = ["#f7c9b7", "#ee9f88", "#d9725f", "#b54a47"];
  const back = svg(
    SHADOW("#7a1f2a") + GRAIN + lg("s", ["#fff4ea", "#fde0d2", "#f9c6b6"]) + rg("sun", [[0, "#fff3c4"], [0.55, "#ffd9a0", 0.85], [1, "#ffb38a", 0]]),
    (sky ? `<rect width="${W}" height="${H}" fill="url(#s)"/>` : "") +
      `<circle cx="300" cy="150" r="120" fill="url(#sun)"/><circle cx="300" cy="150" r="44" fill="#ffe7b0"/>` +
      hills.slice(0, 2).map((c, i) => `<path d="${ridge(r, 200 + i * 26, 22 - i * 4)}" fill="${c}" filter="url(#sh)"/>`).join(""),
  );
  // ngọn lửa giấy: lưỡi lửa bầu tròn, đầu cong; các lớp lồng nhau nhỏ dần và nhích lên (đỏ thẫm → kem)
  const tongue = (cx, base, w, h, lean) =>
    `M${cx} ${base}C${cx - w} ${base - h * 0.04} ${cx - w * 1.02} ${base - h * 0.5} ${cx - w * 0.3} ${base - h * 0.74}` +
    `C${cx - w * 0.04 + lean * 0.3} ${base - h * 0.84} ${cx + lean * 0.7} ${base - h * 0.9} ${cx + lean} ${base - h}` +
    `C${cx + w * 0.3 + lean * 0.4} ${base - h * 0.8} ${cx + w * 0.92} ${base - h * 0.62} ${cx + w * 0.96} ${base - h * 0.32}` +
    `C${cx + w} ${base - h * 0.08} ${cx + w * 0.5} ${base} ${cx} ${base}Z`;
  const fire = (cx, base, s, lean) =>
    [["#d12a3f", 1, 0], ["#f05a2c", 0.78, 14], ["#fb9431", 0.58, 26], ["#ffcd57", 0.4, 36], ["#fff3c8", 0.22, 44]]
      .map(([c, k, up]) => `<path d="${tongue(cx + lean * (1 - k) * 0.3, base - up * s, 58 * s * k + 4, 190 * s * k + 14, lean * k)}" fill="${c}" filter="url(#sh)"/>`)
      .join("");
  const coals =
    `<ellipse cx="276" cy="270" rx="150" ry="16" fill="url(#coal)"/>` +
    `<path d="M150 272q60-14 126-12t126 12q-60 10-126 10t-126-10Z" fill="#7a1d2a" filter="url(#sh)"/>`;
  const mid = svg(
    SHADOW("#6e1424") + rg("coal", [[0, "#ffb347", 0.9], [0.6, "#f0552b", 0.5], [1, "#c81e3a", 0]]),
    coals + fire(196, 268, 0.6, -22) + fire(358, 268, 0.54, 20) + fire(240, 270, 0.42, -30) + fire(312, 270, 0.38, 26) + fire(276, 272, 1, -10),
  );
  const front = svg(
    SHADOW("#5a1420") + GRAIN,
    hills.slice(2).map((c, i) => `<path d="${ridge(r, 262 + i * 22, 12)}" fill="${c}" filter="url(#sh2)"/>`).join("") +
      grainOver(ridge(rng(2), 284, 10), "#8f2f3a") +
      [...Array(9)].map(() => `<circle cx="${f1(140 + r() * 260)}" cy="${f1(40 + r() * 150)}" r="${f1(1.6 + r() * 2.6)}" fill="${r() > 0.5 ? "#ffcf5a" : "#ff8a4a"}"/>`).join(""),
  );
  return { back, mid, front };
}

function thuy(sky) {
  const r = rng(17);
  const waves = ["#cfe5f7", "#a7d0f1", "#78b4e8", "#4a93db", "#2c74c4"];
  const back = svg(
    SHADOW("#123d6e") + GRAIN + lg("s", ["#f3f9ff", "#e0eefb", "#cfe4f7"]) + rg("moon", [[0, "#ffffff"], [0.6, "#eef6ff", 0.8], [1, "#dbeafa", 0]]),
    (sky ? `<rect width="${W}" height="${H}" fill="url(#s)"/>` : "") +
      `<circle cx="330" cy="96" r="96" fill="url(#moon)"/><circle cx="330" cy="96" r="34" fill="#fff"/>` +
      waves.slice(0, 2).map((c, i) => `<path d="${ridge(r, 196 + i * 24, 10)}" fill="${c}" filter="url(#sh)"/>`).join(""),
  );
  // giọt nước giấy: thân + mặt trong + vệt sáng, gợn sóng dưới chân
  const drop = (cx, by, s) => {
    const p = (k) => `M${cx} ${by - 150 * s * k}C${cx - 6 * s} ${by - 120 * s * k} ${cx - 74 * s * k} ${by - 64 * s * k} ${cx - 74 * s * k} ${by - 20 * s * k}A${74 * s * k} ${74 * s * k} 0 0 0 ${cx + 74 * s * k} ${by - 20 * s * k}C${cx + 74 * s * k} ${by - 64 * s * k} ${cx + 6 * s} ${by - 120 * s * k} ${cx} ${by - 150 * s * k}Z`;
    return (
      `<path d="${p(1)}" fill="url(#d1)" filter="url(#sh2)"/>` +
      `<path d="${p(0.78)}" transform="translate(${f1(10 * s)} ${f1(-4 * s)})" fill="url(#d2)" filter="url(#sh)"/>` +
      `<path d="M${cx - 44 * s} ${by - 34 * s}a${46 * s} ${46 * s} 0 0 0 ${30 * s} ${44 * s}" fill="none" stroke="#fff" stroke-width="${f1(9 * s)}" stroke-linecap="round" opacity=".9"/>` +
      `<ellipse cx="${cx - 34 * s}" cy="${by - 84 * s}" rx="${f1(7 * s)}" ry="${f1(14 * s)}" fill="#fff" opacity=".85" transform="rotate(28 ${cx - 34 * s} ${by - 84 * s})"/>`
    );
  };
  const mid = svg(
    SHADOW("#0f3a6a") + lg("d1", ["#e8f4ff", "#8ec4f2", "#3f8bd8"], 0.3, 1) + lg("d2", ["#f6fbff", "#b5daf8", "#6aaee9"], 0.4, 1),
    `<g fill="none" stroke="#ffffff" stroke-width="2.2" opacity=".85"><ellipse cx="240" cy="248" rx="120" ry="16"/><ellipse cx="240" cy="248" rx="80" ry="10" opacity=".7"/></g>` +
      drop(240, 236, 1) + drop(136, 150, 0.34) + drop(356, 128, 0.26),
  );
  // sóng trước: viền bọt trắng cong
  const front = svg(
    SHADOW("#0b335f") + GRAIN,
    waves.slice(2).map((c, i) => {
      const d = ridge(r, 254 + i * 20, 9, 24);
      return `<path d="${d}" fill="${c}" filter="url(#sh2)"/><path d="${d.split("L" + (W + 24))[0]}" fill="none" stroke="#e9f6ff" stroke-width="2" opacity=".8" transform="translate(0 3)"/>`;
    }).join("") + grainOver(ridge(rng(5), 298, 6), "#1f5ea8"),
  );
  return { back, mid, front };
}

function moc(sky) {
  const r = rng(11);
  const hills = ["#d9efdc", "#b6dfbf", "#8ccb9e", "#5fae7a", "#3b8c5c"];
  const back = svg(
    SHADOW("#1d5235") + GRAIN + lg("s", ["#f5fbf4", "#e5f4e6", "#d3ecd8"]) + rg("sun", [[0, "#fffbe3"], [0.6, "#f6f3c9", 0.7], [1, "#e9f2d0", 0]]),
    (sky ? `<rect width="${W}" height="${H}" fill="url(#s)"/>` : "") +
      `<circle cx="150" cy="96" r="90" fill="url(#sun)"/><circle cx="150" cy="96" r="30" fill="#fffbe6"/>` +
      hills.slice(0, 3).map((c, i) => `<path d="${ridge(r, 196 + i * 24, 18 - i * 3)}" fill="${c}" filter="url(#sh)"/>`).join("") +
      // rừng thông xa trên đồi thứ ba
      [...Array(14)].map((_, i) => {
        const x = 10 + i * 34 + r() * 14, y = 236 + Math.sin(i * 0.9) * 8, s = 0.6 + r() * 0.5;
        return `<path d="M${f1(x)} ${f1(y - 44 * s)}l${f1(12 * s)} ${f1(22 * s)}h${f1(-6 * s)}l${f1(10 * s)} ${f1(20 * s)}h${f1(-32 * s)}l${f1(10 * s)} ${f1(-20 * s)}h${f1(-6 * s)}Z" fill="#4f9a6b" filter="url(#sh)"/>`;
      }).join(""),
  );
  // cành lá: thân cong + lá hai sắc (nửa sáng, nửa tối như nếp gấp giấy)
  const leaf = (x, y, a, s, c1, c2) => {
    const L = 46 * s, Wd = 17 * s;
    return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})" filter="url(#sh)"><path d="M0 0C${f1(L * 0.3)} ${f1(-Wd)} ${f1(L * 0.75)} ${f1(-Wd)} ${f1(L)} 0Z" fill="${c1}"/><path d="M0 0C${f1(L * 0.3)} ${f1(Wd)} ${f1(L * 0.75)} ${f1(Wd)} ${f1(L)} 0Z" fill="${c2}"/></g>`;
  };
  const tones = [["#8fdca4", "#5fbf80"], ["#6ccb8a", "#3fa566"], ["#b4e8bf", "#82d098"], ["#4fb374", "#2f8a54"]];
  const branchPts = [[500, 30], [420, 58], [350, 92], [276, 116], [206, 148], [150, 190], [118, 236]];
  const along = (k) => {
    const i = Math.min(branchPts.length - 2, Math.floor(k * (branchPts.length - 1))), t = k * (branchPts.length - 1) - i;
    const [a, b] = [branchPts[i], branchPts[i + 1]];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI];
  };
  let leaves = "";
  for (let i = 0; i < 22; i++) {
    const k = 0.06 + (i / 22) * 0.92, [x, y, ang] = along(k), side = i % 2 ? 1 : -1;
    const [c1, c2] = tones[i % 4];
    leaves += leaf(x, y, ang + side * (48 + r() * 22) + 180, 0.8 + r() * 0.5 * (1 - k * 0.4), c1, c2);
  }
  const twig = smooth(branchPts);
  const mid = svg(
    SHADOW("#1b4a2f"),
    `<path d="${twig}" fill="none" stroke="#7d5a3f" stroke-width="9" stroke-linecap="round" filter="url(#sh)"/>` +
      `<path d="${twig}" fill="none" stroke="#a37b58" stroke-width="3" stroke-linecap="round" transform="translate(0 -2)"/>` +
      `<path d="M276 116Q290 150 284 182M350 92Q372 118 372 148" fill="none" stroke="#7d5a3f" stroke-width="4.5" stroke-linecap="round" filter="url(#sh)"/>` +
      leaves + leaf(284, 182, 100, 0.9, "#8fdca4", "#5fbf80") + leaf(372, 148, 80, 0.85, "#6ccb8a", "#3fa566"),
  );
  const front = svg(
    SHADOW("#173f28") + GRAIN,
    hills.slice(3).map((c, i) => `<path d="${ridge(r, 266 + i * 20, 12)}" fill="${c}" filter="url(#sh2)"/>`).join("") +
      grainOver(ridge(rng(9), 292, 8), "#2e7a4e") +
      // vài lá đang rơi
      leaf(200, 220, 30, 0.42, "#b4e8bf", "#82d098") + leaf(330, 196, -60, 0.36, "#8fdca4", "#5fbf80") + leaf(408, 236, 150, 0.4, "#6ccb8a", "#3fa566"),
  );
  return { back, mid, front };
}

function kim(sky) {
  const r = rng(23);
  const rock = ["#e3e8ef", "#c8d0db", "#a9b5c4", "#8794a8", "#67748a"];
  const back = svg(
    SHADOW("#27324a") + GRAIN + lg("s", ["#f6f8fb", "#e8edf3", "#dbe2eb"]) + rg("halo", [[0, "#fffaf0"], [0.5, "#f5ecd2", 0.75], [1, "#e9e2cf", 0]]),
    (sky ? `<rect width="${W}" height="${H}" fill="url(#s)"/>` : "") +
      `<circle cx="244" cy="128" r="124" fill="url(#halo)"/>` +
      `<circle cx="244" cy="128" r="96" fill="none" stroke="#d9c58e" stroke-width="1.4" stroke-dasharray="2 7" stroke-linecap="round"/>` +
      `<circle cx="244" cy="128" r="76" fill="none" stroke="#e7dcc0" stroke-width="5"/>` +
      rock.slice(0, 2).map((c, i) => `<path d="${ridge(r, 214 + i * 22, 14)}" fill="${c}" filter="url(#sh)"/>`).join(""),
  );
  // pha lê nhiều mặt: mặt sáng, mặt giữa, mặt tối + viền ánh vàng
  const crystal = (x, y, s, a) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" filter="url(#sh2)">
      <polygon points="-34,-150 0,-206 -8,-150 -12,0 -26,0" fill="#eef2f7"/>
      <polygon points="0,-206 10,-150 8,0 -12,0 -8,-150" fill="#ffffff"/>
      <polygon points="0,-206 34,-150 26,0 8,0 10,-150" fill="#b9c5d6"/>
      <polygon points="-34,-150 -8,-150 10,-150 34,-150 0,-206" fill="#fdfbf4" opacity=".9"/>
      <path d="M-34-150-26 0H26L34-150 0-206Z" fill="none" stroke="#d8bf7a" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M-4-196 2-160 0-20" stroke="#fff" stroke-width="2.5" opacity=".8"/>
    </g>`;
  const mid = svg(SHADOW("#222b40"), crystal(186, 262, 0.6, -18) + crystal(312, 262, 0.52, 20) + crystal(140, 270, 0.34, -32) + crystal(352, 272, 0.3, 30) + crystal(248, 254, 1, 0));
  const star = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-12C1.4-3 3-1.4 12 0 3 1.4 1.4 3 0 12-1.4 3-3 1.4-12 0-3-1.4-1.4-3 0-12Z" fill="${c}"/>`;
  const front = svg(
    SHADOW("#1d2536") + GRAIN,
    rock.slice(2).map((c, i) => `<path d="${ridge(r, 262 + i * 18, 10)}" fill="${c}" filter="url(#sh2)"/>`).join("") +
      grainOver(ridge(rng(3), 290, 7), "#5f6b80") +
      star(330, 66, 1.3, "#e2c66e") + star(152, 104, 0.9, "#ffffff") + star(370, 170, 0.7, "#e9d394") + star(118, 186, 0.6, "#ffffff") + star(282, 40, 0.55, "#e2c66e"),
  );
  return { back, mid, front };
}

function tho(sky) {
  const r = rng(5);
  const back = svg(
    SHADOW("#6b3f12") + GRAIN + lg("s", ["#fffaf0", "#fbeed3", "#f5dfb6"]) + rg("sun", [[0, "#fff1c2"], [0.55, "#ffd98a", 0.8], [1, "#f7c873", 0]]),
    (sky ? `<rect width="${W}" height="${H}" fill="url(#s)"/>` : "") +
      `<circle cx="372" cy="78" r="96" fill="url(#sun)"/><circle cx="372" cy="78" r="34" fill="#ffe08f"/>` +
      `<circle cx="372" cy="78" r="50" fill="none" stroke="#ffd47a" stroke-width="2" opacity=".7"/>`,
  );
  const mist = (y, h) => `<rect x="0" y="${y}" width="${W}" height="${h}" fill="url(#mist)"/>`;
  const mid = svg(
    SHADOW("#5c3510") + lg("mist", ["#fff8ea00", "#fff8eacc", "#fff8ea00"]),
    range([[-10, 214], [40, 168], [92, 190], [150, 132], [204, 176], [262, 94], [322, 150], [380, 118], [440, 168], [490, 150]], 240, "#f4e4c4", "#e6cc9d", 41, true) +
      mist(186, 60) +
      range([[-10, 236], [58, 196], [116, 222], [184, 168], [246, 214], [318, 180], [388, 224], [448, 192], [490, 214]], 262, "#e8c68f", "#d3a766", 7, false),
  );
  // đồi ruộng bậc thang: mỗi bậc là một lớp giấy lùi xuống, đổ bóng nhẹ
  const dome = (cx, top, w, base) =>
    smooth([[cx - w * 0.6, base], [cx - w * 0.36, top + (base - top) * 0.3], [cx - w * 0.12, top + 2], [cx + w * 0.14, top], [cx + w * 0.4, top + (base - top) * 0.34], [cx + w * 0.62, base]]) + `L${cx + w * 0.62} ${H + 10}L${cx - w * 0.6} ${H + 10}Z`;
  const terraced = (id, cx, top, w, base, tones) => {
    const d0 = dome(cx, top, w, base);
    let steps = "";
    for (let k = 1; k < 9; k++) steps += `<path d="${d0}" transform="translate(0 ${k * 11})" fill="${tones[k % 2]}" filter="url(#sh)"/>`;
    return `<clipPath id="${id}"><path d="${d0}"/></clipPath><g filter="url(#sh2)"><path d="${d0}" fill="${tones[0]}"/></g><g clip-path="url(#${id})">${steps}</g>`;
  };
  const front = svg(
    SHADOW("#4a2a0c") + GRAIN,
    terraced("t1", 392, 238, 290, 304, ["#d3a453", "#c8954a"]) +
      terraced("t2", 96, 226, 330, 304, ["#cf9c4b", "#c18a3f"]) +
      `<path d="${ridge(r, 292, 6, 24)}" fill="#a8722f" filter="url(#sh2)"/>` +
      grainOver(ridge(rng(8), 304, 5), "#8a5a26") +
      [...Array(8)].map(() => `<circle cx="${f1(120 + r() * 280)}" cy="${f1(70 + r() * 110)}" r="${f1(1.4 + r() * 2)}" fill="#e9b85e" opacity=".8"/>`).join(""),
  );
  return { back, mid, front };
}

/* ======= Toàn cảnh trang chủ: núi (Thổ) · rừng (Mộc) · hồ (Thủy) · nắng (Hỏa) · trời bạc (Kim) ======= */
const PW = 720, PH = 300;
const pine = (x, y, s, c1, c2) =>
  `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s)})" filter="url(#sh)"><path d="M0-62Q-6-46-15-36H-8Q-14-24-22-15H-12Q-18-4-26 4H26Q18-4 12-15H22Q14-24 8-36H15Q6-46 0-62Z" fill="${c1}"/><path d="M0-62Q6-46 15-36H8Q14-24 22-15H12Q18-4 26 4H0Z" fill="${c2}"/></g>`;
const cloud = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})" filter="url(#sh)" fill="#fffdf6"><path d="M-46 10Q-48-6-30-8-26-26-6-24 4-38 22-30 38-34 42-18 58-16 56 10Z"/></g>`;
function panorama() {
  const r = rng(77);
  const back = svg(
    SHADOW("#41604f") + lg("s", ["#f9f4e3", "#eef0dc", "#d5e9df"], 1, 0.4) + rg("sun", [[0, "#fff6d6"], [0.5, "#fde9b4", 0.7], [1, "#f6e3b0", 0]]),
    `<rect width="${PW}" height="${PH}" fill="url(#s)"/>` +
      `<circle cx="646" cy="62" r="92" fill="url(#sun)"/><circle cx="646" cy="62" r="24" fill="#fff1c4"/>` +
      cloud(250, 74, 0.9) + cloud(700, 128, 0.7) + cloud(380, 40, 0.55) +
      range([[150, 230], [214, 168], [262, 190], [330, 118], [392, 166], [452, 96], [516, 150], [574, 112], [640, 168], [700, 126], [740, 170]], 250, "#e9e6d2", "#d6d7c0", 61, true, "#fbfaf2"),
    PW, PH,
  );
  let pines = "";
  for (let i = 0; i < 16; i++) {
    const x = 180 + i * 34 + r() * 16, y = 222 + Math.sin(i * 0.7) * 6;
    pines += pine(x, y, 0.42 + r() * 0.28, "#6aa587", "#558f73");
  }
  const lake = `<path d="M0 238Q180 226 360 232T720 228V310H0Z" fill="url(#lk)" filter="url(#sh)"/>`;
  const foam = [...Array(9)].map(() => {
    const x = 150 + r() * 520, y = 246 + r() * 40, w = 18 + r() * 40;
    return `<path d="M${f1(x)} ${f1(y)}h${f1(w)}" stroke="#f4fbf8" stroke-width="2" stroke-linecap="round" opacity=".75"/>`;
  }).join("");
  const boat = `<g transform="translate(404 258)" filter="url(#sh)"><path d="M-22-2Q0 4 22-3L13 6H-12Z" fill="#3c6656"/><path d="M1-4V-28L-13-4Z" fill="#f6e7b8"/><path d="M3-4V-22L13-4Z" fill="#ead7a0"/></g>`;
  const mid = svg(
    SHADOW("#2c5444") + lg("lk", ["#d4ebe6", "#a9d2d4", "#86bcc8"]),
    `<path d="${ridge(r, 214, 14, 30, PW)}" fill="#b9d5bd" filter="url(#sh)"/>` + pines +
      `<path d="${ridge(r, 230, 8, 30, PW)}" fill="#93c0a1" filter="url(#sh)"/>` + lake + foam + boat,
    PW, PH,
  );
  // tiền cảnh: vách đá phủ thông bên phải, bờ cỏ bên trái
  let grove = "";
  [[650, 196, 1.05], [690, 176, 1.35], [612, 226, 0.78], [716, 204, 1.1], [578, 248, 0.6]].forEach(([x, y, k]) => (grove += pine(x, y, k, "#3f7d63", "#2f6650")));
  const front = svg(
    SHADOW("#1f4536") + GRAIN,
    `<path d="M520 310Q548 282 590 270T640 236Q666 204 700 196T730 170V310Z" fill="#4f8d70" filter="url(#sh2)"/>` +
      `<path d="M560 310Q600 290 640 280T730 248V310Z" fill="#3a7259" filter="url(#sh2)"/>` + grove +
      `<path d="M-10 310V262Q60 252 120 262T240 276Q200 300 160 310Z" fill="#6fa486" filter="url(#sh2)"/>` +
      grainOver(`M-10 310Q300 288 730 300V310Z`, "#4b8068"),
    PW, PH,
  );
  return { back, mid, front };
}

const SCENES = { hoa, thuy, moc, kim, tho };
const cache = new Map();
const uri = (s) => `data:image/svg+xml,${encodeURIComponent(s)}`;

// { back, mid, front } dạng data URI. sky=false: nền trong suốt (dùng ở góc trang).
export function paperLayers(el, { sky = true } = {}) {
  const k = el + (sky ? ":sky" : "");
  if (!cache.has(k)) {
    const s = (SCENES[el] || kim)(sky);
    cache.set(k, { back: uri(s.back), mid: uri(s.mid), front: uri(s.front) });
  }
  return cache.get(k);
}

// toàn cảnh trang chủ (720×300)
let panoCache;
export function paperPanorama() {
  if (!panoCache) {
    const s = panorama();
    panoCache = { back: uri(s.back), mid: uri(s.mid), front: uri(s.front) };
  }
  return panoCache;
}

// HTML cho DOM thuần (element-art.js)
export function paperMarkup(el, opts) {
  const l = paperLayers(el, opts);
  return `<div class="pp" data-pp="${el}"><img class="pp-back" alt="" src="${l.back}"><img class="pp-mid" alt="" src="${l.mid}"><img class="pp-front" alt="" src="${l.front}"></div>`;
}
