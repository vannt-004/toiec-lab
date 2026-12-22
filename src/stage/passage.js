import Two from "two.js";
import { ease, circle, rrect, rect, path, solid, group, text, fit, darken, k01, outCubic } from "./theme.js";
import { planLine, buildAction } from "./actions.js";
import { backdrop, person, chip, progress } from "./dialogue.js";

// Cảnh đoạn văn kiểu "video giải thích", cùng phong cách phẳng với cảnh hội thoại:
// một người dẫn đứng sau bục bên trái, bên phải là bảng trình chiếu (thanh tiêu đề = loại văn bản).
// Mỗi CÂU của đoạn là một bước: lúc giọng bắt đầu đọc câu đó (state.part / partSince) thì dò từ khóa
// → diễn 1–2 hoạt cảnh trên bảng, người dẫn chỉ tay vào bảng. Câu không có hình thì giữ hoạt cảnh của
// câu trước trong cùng đoạn; đầu đoạn mà chưa có hình thì bảng hiện các dòng chữ "được viết" dần.

export function passageLayout(px) {
  const compact = px < 500;
  const L = compact
    ? { W: 420, H: 300, oy: 14, k: 1.7, hx: 64, bx: 262, bw: 280, bh: 184, one: 1.05, two: 0.84, pair: 70 }
    : { W: 640, H: 280, oy: 0, k: 2.3, hx: 112, bx: 400, bw: 388, bh: 178, one: 1.3, two: 1.08, pair: 90 };
  return { ...L, compact, s: px / L.W, floor: 236 + L.oy };
}

// ===================== 1. Khối / hình =====================

// Bục đứng: thân hình thang + mặt bục.
function lectern(x, top, floor, u, p) {
  const body = solid(
    path([[x - 30 * u, top], [x + 30 * u, top], [x + 24 * u, floor + 6], [x - 24 * u, floor + 6]], true),
    p.c3,
  );
  const plate = solid(rrect(x, top, 74 * u, 9 * u, 4 * u), darken(p.c3, 8));
  const band = solid(rrect(x, top + 22 * u, 34 * u, 5 * u, 2.5 * u), "#fff", 0.55);
  return group(body, band, plate);
}

// Bảng trình chiếu: khung trắng, màn trong tô màu nền bài (để các hình trắng của hoạt cảnh vẫn nổi), thanh tiêu đề (loại văn bản + 3 chấm), chân giá vẽ xuống sàn.
function board(L, p, label) {
  const { bx, bw, bh, floor, oy } = L;
  const top = 46 + oy,
    cy = top + bh / 2;
  const legs = [-1, 1].map((d) => solid(rrect(bx + d * bw * 0.3, (top + bh + floor + 6) / 2, 7, floor + 6 - top - bh + 8, 3), p.c3));
  const frame = solid(rrect(bx, cy, bw, bh, 16), "#fff");
  const head = solid(rrect(bx, top + 15, bw, 30, 16), p.c1);
  const headFix = solid(rect(bx, top + 24, bw, 12), p.c1);
  const x0 = bx - bw / 2;
  const name = text(fit(label || "", 12.5, bw - 90, 700), x0 + 16, top + 16, { size: 12.5, weight: 700, fill: p.ink, alignment: "left" });
  const dots = [p.warm, p.cool, p.c2].map((c, i) => solid(circle(bx + bw / 2 - 18 - i * 13, top + 15, 4), c));
  const screen = solid(rrect(bx, top + 30 + (bh - 38) / 2, bw - 16, bh - 38, 10), p.bg);
  // dòng chữ "được viết" dần theo tiến độ đọc đoạn (hiện khi bảng chưa có hoạt cảnh)
  const rows = 5,
    full = bw - 80,
    lines = group();
  const tracks = Array.from({ length: rows }, (_, r) => {
    const y = top + 52 + r * ((bh - 70) / (rows - 1));
    const w = r === rows - 1 ? full * 0.55 : full;
    const tr = solid(rrect(x0 + 40 + w / 2, y, w, 8, 4), "#fff", 0.9);
    const ln = solid(rrect(x0 + 40, y, 1, 8, 4), p.c2);
    lines.add(tr, ln);
    return { w, ln };
  });
  const g = group(...legs, frame, head, headFix, name, ...dots, screen, lines);
  return {
    g,
    lines,
    cy: top + 30 + (bh - 30) / 2, // tâm vùng nội dung (dưới thanh tiêu đề)
    write(frac) {
      const total = frac * rows;
      tracks.forEach((tk, r) => {
        const w = Math.max(1, tk.w * Math.max(0, Math.min(1, total - r)));
        tk.ln.visible = w > 8;
        tk.ln.width = w;
        tk.ln.translation.x = x0 + 40 + w / 2;
      });
    },
  };
}

// ===================== 2. Timeline theo câu + 3. cập nhật mỗi khung hình =====================

export function buildPassage(two, L, st, n, look, label, reduce) {
  const { W, H, oy, k, hx, bx, s: px } = L;
  const { p } = look;
  const cx = W / 2,
    tableY = 204 + oy,
    hy = tableY - 42 * k;
  const host = person(hx, hy, k, p.c2, p.ink, false);
  const bg = backdrop(L, look);
  const desk = lectern(hx, tableY - 4, L.floor, k / 2.3, p);
  const bd = board(L, p, label);
  const stageLayer = new Two.Group();
  const freeLayer = new Two.Group();
  const world = group(bd.g, host.g, desk, freeLayer, stageLayer);
  const tag = chip(L, p);
  const bar = progress(n, H - 25 / px, 16 + 92 / px, W - 16, p);
  two.add(bg, world, tag.g, bar.g);

  let key = null,
    line = -1,
    boxed = [], // hoạt cảnh trên bảng (giữ qua các câu không có hình trong cùng đoạn)
    gest = [], // cử chỉ / hoạt cảnh tự do của câu hiện tại
    shownAt = -9, // lúc bảng đổi hoạt cảnh → người dẫn chỉ tay vào bảng
    tagAt = 0,
    leaving = [],
    blinkAt = 0,
    zoom = 1;

  const drop = (list) => list.forEach((a) => a.g && leaving.push(a.g));

  const enter = (s, t) => {
    // mốc = lúc giọng bắt đầu đọc câu này (không phải khung hình đầu tiên) → hình khớp tiếng
    const late = s.partSince ? (performance.now() - s.partSince) / 1000 : 0;
    const t0 = t - (late > 0 && late < 5 ? late : 0);
    const newPara = s.line !== line;
    line = s.line;
    drop(gest);
    gest = [];
    if (s.line < 0) {
      drop(boxed);
      boxed = [];
      tag.set("");
      return;
    }
    const ctx = { text: s.sentence || "", sp: host, other: host, dir: 1, tableY };
    const plan = planLine(ctx.text, { solo: true });
    const made = plan.map((step) => ({ ...buildAction(step, p, ctx), word: step.word, t0 }));
    const box = made.filter((a) => !a.free && a.g);
    gest = made.filter((a) => !box.includes(a));
    gest.filter((a) => a.g).forEach((a) => freeLayer.add(a.g));
    if (box.length) {
      drop(boxed);
      boxed = box;
      shownAt = t0;
      box.forEach((a, i) => {
        const pair = box.length > 1;
        const wrap = group(a.g);
        wrap.translation.set(bx + (pair ? (i ? 1 : -1) * L.pair : 0), bd.cy);
        wrap.scale = pair ? L.two : L.one;
        a.g = wrap;
        stageLayer.add(wrap);
      });
      tag.set(box.map((a) => a.word).filter(Boolean).join(" · "));
      tagAt = t0;
    } else if (newPara) {
      // đầu đoạn mà câu không có hình: bảng trở về các dòng chữ
      drop(boxed);
      boxed = [];
      tag.set((s.word || "").split(" · ")[0]);
      tagAt = t0;
    }
  };

  const step = (t) => {
    const s = st.current;
    const k2 = `${s.line}:${s.part ?? 0}`;
    if (k2 !== key) (key = k2), enter(s, t);
    const τ = (a) => (reduce ? 99 : t - a.t0);

    [...boxed, ...gest].forEach((a) => a.update(τ(a)));
    leaving = leaving.filter((g) => {
      g.opacity -= 0.08;
      g.translation.y -= 1.2;
      if (g.opacity > 0) return true;
      g.parent?.remove(g);
      return false;
    });

    // bảng: dòng chữ chạy theo tiến độ đọc cả đoạn; ẩn đi khi bảng đang có hoạt cảnh
    const frac = s.talking ? Math.min(1, (performance.now() - s.since) / s.dur) : s.line >= 0 ? 1 : 0;
    bd.write(s.line >= 0 ? frac : 0.35);
    bd.lines.opacity = ease(bd.lines.opacity, boxed.length ? 0 : 1, 0.15);

    // người dẫn: thở, chớp mắt, nói; vừa đổi hình thì chỉ tay vào bảng; cử chỉ của câu (gật, giơ tay…)
    const poses = new Set([...gest, ...boxed].map((a) => a.pose?.(τ(a))).filter(Boolean));
    const since = reduce ? 99 : t - shownAt;
    if (since < 1.4) poses.add("reach");
    if (t > blinkAt + 3.4) blinkAt = t + Math.random();
    const x = host,
      talking = s.line >= 0 && s.talking;
    x.torso.scale.y = 1 + Math.sin(t * 1.8) * 0.015;
    const nod = poses.has("nod") ? Math.pow(Math.abs(Math.sin(t * 5)), 2) * 0.16 : 0;
    x.head.rotation = ease(x.head.rotation, nod + (poses.has("tilt") ? -0.13 : 0) + (since < 1.4 ? 0.06 : 0), 0.3);
    x.head.translation.y = talking && !nod ? -Math.abs(Math.sin(t * 8)) * 1.2 : nod * 6;
    x.mouth.scale.y = talking ? 0.6 + Math.abs(Math.sin(t * 15 + Math.sin(t * 4))) * 1.8 : 0.8;
    x.eye.scale.y = t > blinkAt && t < blinkAt + 0.13 ? 0.15 : 1;
    const reach = poses.has("reach") || poses.has("both");
    const want = reach
      ? -0.12
      : poses.has("wave")
        ? -1.15 + Math.sin(t * 9) * 0.35
        : poses.has("raise")
          ? -1.0 + Math.sin(t * 4) * 0.08
          : talking
            ? 0.95 + Math.sin(t * 3.2) * 0.25
            : 1.3;
    x.arm.rotation = ease(x.arm.rotation, want, 0.15);
    x.arm.scale.x = ease(x.arm.scale.x, reach ? 1.55 : 1, 0.15);
    x.glow.opacity = ease(x.glow.opacity, s.line >= 0 ? (talking ? 0.55 + Math.sin(t * 4) * 0.1 : 0.45) : 0, 0.1);

    // camera: phóng nhẹ về phía bảng khi đang diễn; nền chạy chậm hơn (parallax)
    zoom = ease(zoom, s.line >= 0 ? 1.04 : 1, 0.05);
    const fx = cx + (bx - cx) * 0.5,
      fy = 130 + oy;
    world.scale = zoom;
    world.translation.set(fx * (1 - zoom), fy * (1 - zoom));
    const zb = 1 + (zoom - 1) * 0.4;
    bg.scale = zb;
    bg.translation.set(fx * (1 - zb), fy * (1 - zb));
    bg.tick(reduce ? 0 : t);

    // nhãn từ khóa trượt xuống mỗi khi đổi
    const e = reduce ? 1 : outCubic(k01(t - tagAt, 0.1, 0.5));
    tag.g.opacity = tag.has() ? e : 0;
    tag.g.translation.set(bx, 24 + oy - (1 - e) * 14);

    bar.update(s.line ?? -1, frac);
  };
  step.hit = bar.hit;
  return step;
}
