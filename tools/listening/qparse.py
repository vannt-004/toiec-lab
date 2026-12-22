"""Parse question-book OCR: question/option text for Q32-100, Part 1 photo and graphic crops."""
import json, os, re, sys
import fitz

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
S = os.environ.get("LISTENING_WORK") or os.path.join(ROOT, "tools", "listening", ".work")
QOCR = os.path.join(S, "qocr")
PDF = os.path.join(ROOT, "src", "LISTENING", "LISTENING ETS 2026.pdf")
IMG = os.path.join(ROOT, "src", "LISTENING", "img")
os.makedirs(IMG, exist_ok=True)

def load(name):
    raw = open(os.path.join(QOCR, name + ".json"), encoding="utf-8-sig").read()
    j = json.loads(raw) if raw.strip() else []
    if isinstance(j, dict):
        j = [j]
    j.sort(key=lambda l: (l["b"][1] + l["b"][3]) / 2)
    rows = []
    for l in j:
        cy = (l["b"][1] + l["b"][3]) / 2
        if rows and abs(rows[-1]["cy"] - cy) < 10:
            rows[-1]["parts"].append(l)
        else:
            rows.append({"cy": cy, "parts": [l]})
    out = []
    for r in rows:
        ps = sorted(r["parts"], key=lambda l: l["b"][0])
        b = [min(p["b"][0] for p in ps), min(p["b"][1] for p in ps), max(p["b"][2] for p in ps), max(p["b"][3] for p in ps)]
        out.append({"col": name, "t": " ".join(p["t"] for p in ps), "b": b})
    return out

names = sorted(f[:-5] for f in os.listdir(QOCR) if f.endswith(".json"))
NUM = re.compile(r"^\s*(\d{1,3})\s*[.,]\s*(.*)$")
LET = re.compile(r"^\(?\s*([ABCD])\s*[\)\]}]\s*(.*)$")

doc = fitz.open(PDF)
test, last = 0, 0
qs = {}   # (test,q) -> dict
order = []
p1pages = {}
for n in names:
    rows = [r for r in load(n) if r["b"][1] < 2040]
    if not rows:
        continue
    for r in rows:
        if re.match(r"^PART\s*1\b", r["t"]) and n.endswith("L"):
            test += 1; last = 6; p1pages[test] = int(n[1:4]) - 1
            continue
        if not test:
            continue
        m = NUM.match(r["t"])
        if m:
            v = int(m.group(1))
            if last < v <= last + 3 and v >= 7:
                last = v
                cur = {"test": test, "q": v, "col": n, "y": r["b"][1], "x": r["b"][0], "qt": [m.group(2)] if m.group(2) else [], "opts": {}, "rows": []}
                qs[(test, v)] = cur
                order.append(cur)
                continue
        if not order or order[-1]["test"] != test:
            continue
        c = order[-1]
        c["rows"].append(r)
        lm = LET.match(r["t"])
        if lm:
            c["opts"][lm.group(1)] = lm.group(2)
            c["_last"] = lm.group(1)
        elif c.get("_last") and len(c["opts"]) < 4 and r["col"] == c["col"] and r["b"][0] > c["x"] + 40 and r["b"][1] - c["rows"][-2]["b"][3] < 30 if len(c["rows"]) > 1 else False:
            c["opts"][c["_last"]] += " " + r["t"]
        elif not c["opts"] and c["q"] >= 32 and r["col"] == c["col"]:
            c["qt"].append(r["t"])
print("tests", test, "questions", len(qs))
missing = [(t, q) for t in range(1, 11) for q in range(7, 101) if (t, q) not in qs]
print("missing", missing)

def crop(page_idx, side, y0, y1, out, full=False, dpi=150):
    p = doc[page_idx]
    r = p.rect
    k = 72 / 200
    if full:
        x0, x1 = 0, r.width
    else:
        x0 = 0 if side == "L" else r.width / 2 - 4
        x1 = r.width / 2 + 4 if side == "L" else r.width
    if side == "R" and not full:
        x1 = r.width - 42  # bỏ nhãn "TEST n" ở mép phải trang
    clip = fitz.Rect(x0, max(0, y0 * k), x1, min(r.height, y1 * k))
    # thu sát vùng có nội dung
    import numpy as np
    pm = p.get_pixmap(dpi=72, clip=clip)
    a = np.frombuffer(pm.samples, dtype=np.uint8).reshape(pm.height, pm.width, pm.n)[:, :, :3].mean(axis=2)
    dark = a < 170
    def main_span(prof, gap):
        idx = np.where(prof > 0)[0]
        if not len(idx): return None
        groups, start, prev = [], idx[0], idx[0]
        for v in idx[1:]:
            if v - prev > gap:
                groups.append((start, prev)); start = v
            prev = v
        groups.append((start, prev))
        return max(groups, key=lambda g: prof[g[0]:g[1] + 1].sum())
    cs = main_span((dark.sum(axis=0) > 1).astype(int) * dark.sum(axis=0), 14)
    if cs:
        dark[:, :cs[0]] = False; dark[:, cs[1] + 1:] = False
    rs = main_span(dark.sum(axis=1), 22)
    if rs:
        dark[:rs[0]] = False; dark[rs[1] + 1:] = False
    ys, xs = np.where(dark)
    if len(xs) > 20:
        pad = 6
        clip = fitz.Rect(clip.x0 + max(0, xs.min() - pad), clip.y0 + max(0, ys.min() - pad), clip.x0 + min(pm.width, xs.max() + pad), clip.y0 + min(pm.height, ys.max() + pad))
    p.get_pixmap(dpi=dpi, clip=clip).save(out, jpg_quality=80)

# Part 1 photos: two per page on the three pages after the PART 1 directions page
import numpy as np
photos = {}
for t, pg in p1pages.items():
    for k in range(6):
        page = doc[pg + 1 + k // 2]
        r = page.rect
        top = k % 2 == 0
        clip = fitz.Rect(0, r.height * (0.03 if top else 0.47), r.width, r.height * (0.5 if top else 0.9))
        pm = page.get_pixmap(dpi=60, clip=clip)
        a = np.frombuffer(pm.samples, dtype=np.uint8).reshape(pm.height, pm.width, pm.n)[:, :, :3].mean(axis=2)
        dark = a < 200
        def longest(mask):
            best, cur, start = (0, 0), 0, 0
            for idx, v in enumerate(list(mask) + [False]):
                if v:
                    if cur == 0: start = idx
                    cur += 1
                else:
                    if cur > best[1] - best[0]: best = (start, start + cur)
                    cur = 0
            return np.arange(best[0], best[1])
        rows_ = longest(dark.sum(axis=1) > pm.width * 0.25)
        sub = dark[rows_[0]:rows_[-1] + 1] if len(rows_) else dark
        cols_ = longest(sub.sum(axis=0) > sub.shape[0] * 0.3)
        if len(rows_) and len(cols_):
            sc = 72 / 60
            clip = fitz.Rect(clip.x0 + cols_[0] * sc, clip.y0 + rows_[0] * sc, clip.x0 + (cols_[-1] + 1) * sc, clip.y0 + (rows_[-1] + 1) * sc)
        fn = f"T{t:02d}-P1-{k+1}.jpg"
        page.get_pixmap(dpi=130, clip=clip).save(os.path.join(IMG, fn), jpg_quality=78)
        photos[f"{t}:{k+1}"] = fn

# Graphics: groups with "Look at the graphic" -> column area above the group's first question
graphics = {}
for t in range(1, 11):
    for g in range(32, 99, 3):
        items = [qs.get((t, q)) for q in (g, g + 1, g + 2)]
        if not any(c and re.search(r"graphic", " ".join(c["qt"]), re.I) for c in items):
            continue
        first = items[0]
        if not first:
            continue
        prev = qs.get((t, g - 1))
        # end of previous content in same column
        if prev and prev["col"] == first["col"] and prev["rows"]:
            top = max(r["b"][3] for r in prev["rows"] if r["b"][1] < first["y"]) + 10
        else:
            top = 100
        page = int(first["col"][1:4]) - 1
        side = first["col"][4]
        if first["y"] - top < 160:
            # graphic is probably at the bottom of the previous column
            pc = prev["col"] if prev else None
            if pc and pc != first["col"]:
                page = int(pc[1:4]) - 1; side = pc[4]
                top = max(r["b"][3] for r in prev["rows"] if r["col"] == pc) + 10
                bottom = 2000
            else:
                bottom = first["y"] - 10
        else:
            bottom = first["y"] - 10
        fn = f"T{t:02d}-G{g}.jpg"
        crop(page, side, top, bottom, os.path.join(IMG, fn))
        graphics[f"{t}:{g}"] = fn

out = {}
for (t, q), c in qs.items():
    out[f"{t}:{q}"] = {"question": re.sub(r"\s+", " ", " ".join(c["qt"])).strip(), "options": {k: re.sub(r"\s+", " ", v).strip() for k, v in c["opts"].items()}}
json.dump({"qs": out, "photos": photos, "graphics": graphics}, open(os.path.join(S, "qparsed.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("photos", len(photos), "graphics", len(graphics), sorted(graphics))
