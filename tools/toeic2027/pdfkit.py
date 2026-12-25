"""Đọc PDF bộ TOEIC 2027 thành dòng chữ + hình vẽ (khung, ô bảng, nền) để hai bộ tách dùng chung."""
import glob
import os
import re
import unicodedata

import pymupdf

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "src", "TOEIC 2027")

INK, VI, VI_LISTEN, GREEN, BLUE, GREY, SLATE = "0f172a", "1e3a8a", "1e5a8a", "14532d", "1d4ed8", "475569", "334155"
C_DOC, C_CARD, C_PANEL, C_TIP, C_OK = "94a3b8", "cbd5e1", "f8fafc", "fef6d8", "dcfce7"


def nfc(s):
    return unicodedata.normalize("NFC", s).replace("\u00a0", " ").replace("\u200b", "").replace("\u00ad", "")


def find(name):
    hits = [f for f in glob.glob(os.path.join(SRC, "**", "*.pdf"), recursive=True) if nfc(os.path.basename(f)) == name]
    if len(hits) != 1:
        raise SystemExit(f"Cần đúng 1 file {name}, tìm thấy {len(hits)}")
    return hits[0]


class Line:
    __slots__ = ("x0", "y0", "x1", "y1", "base", "spans")

    def __init__(self, spans):
        self.spans = spans
        vis = [s for s in spans if s["t"].strip()] or spans
        self.x0 = min(s["x0"] for s in vis)
        self.x1 = max(s["x1"] for s in vis)
        self.y0 = min(s["y0"] for s in vis)
        self.y1 = max(s["y1"] for s in vis)
        self.base = max(s["base"] for s in vis)

    @property
    def text(self):
        return "".join(s["t"] for s in self.spans)

    @property
    def yc(self):
        return (self.y0 + self.y1) / 2

    def colors(self):
        return {s["c"] for s in self.spans if s["t"].strip()}

    def size(self):
        return max((s["z"] for s in self.spans if s["t"].strip()), default=0)

    def bold(self):
        return all(s["b"] for s in self.spans if s["t"].strip())


class Page:
    def __init__(self, page):
        self.lines = []
        for b in page.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                sp = [
                    dict(t=nfc(s["text"]), z=s["size"], c="%06x" % s["color"], b="Bold" in s["font"] or "SemiB" in s["font"],
                         ipa="Helvetica" in s["font"], x0=s["bbox"][0], y0=s["bbox"][1], x1=s["bbox"][2], y1=s["bbox"][3], base=s["origin"][1])
                    for s in l["spans"] if s["text"]
                ]
                if not sp:
                    continue
                ln = Line(sp)
                if ln.y1 < 35 or ln.y0 > 805:  # đầu / chân trang
                    continue
                if not ln.text.strip() and sp[0]["z"] != 8.4 and abs(sp[0]["z"] - 8.4) > 0.1:
                    continue
                self.lines.append(ln)
        self.rects = []
        for g in page.get_drawings():
            r = g["rect"]
            for kind in ("fill", "color"):
                c = g.get(kind)
                if c:
                    self.rects.append((kind, "%02x%02x%02x" % tuple(round(v * 255) for v in c), r.x0, r.y0, r.x1, r.y1))

    def boxes(self, color, minw=0, minh=0, kind=None, maxw=1e9):
        seen = []
        for k, c, x0, y0, x1, y1 in self.rects:
            if near(c, color) and x1 - x0 >= minw and y1 - y0 >= minh and x1 - x0 <= maxw and (not kind or k == kind):
                b = (x0, y0, x1, y1)
                if not any(all(abs(p - q) < 1.5 for p, q in zip(b, o)) for o in seen):
                    seen.append(b)
        return sorted(seen, key=lambda b: (b[1], b[0]))


def near(a, b):
    return all(abs(int(a[i:i + 2], 16) - int(b[i:i + 2], 16)) <= 2 for i in (0, 2, 4))


def inside(l, b, pad=1.5):
    return b[1] - pad <= l.yc <= b[3] + pad and b[0] - pad <= (l.x0 + l.x1) / 2 <= b[2] + pad


def load(name):
    d = pymupdf.open(find(name))
    return [Page(p) for p in d]


def tidy(s):
    """Gộp khoảng trắng; bỏ khoảng trắng thừa do nền tô màu chèn vào trước dấu câu."""
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r" ([,;:!?%)\]”’])", r"\1", s)
    s = re.sub(r" \.(?=$|[\s\"”’)?!,])", ".", s)
    s = re.sub(r"([(\[“]) ", r"\1", s)
    return s


def key(s):
    """Khóa so khớp hai sách: bỏ khoảng trắng, đồng nhất dấu nháy / gạch."""
    s = nfc(s).replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    s = re.sub(r"[‐‑‒–—−]", "-", s)
    return re.sub(r"\s+", "", s)


def join_lines(texts):
    """Nối các dòng bị xuống hàng; từ có gạch nối cuối dòng thì không chèn khoảng trắng."""
    out = ""
    for t in texts:
        t = t.strip()
        if not t:
            continue
        if not out:
            out = t
        elif re.search(r"[^\s\[\]][-–—/]$", out):
            out += t
        else:
            out += " " + t
    return tidy(out)


def grid_cell(l, rects, box):
    """Ô bảng chứa dòng chữ: (trên, trái) theo các nét kẻ mảnh; None nếu nằm ngoài bảng."""
    xc, yc = (l.x0 + l.x1) / 2, l.yc
    left = right = top = bottom = None
    for x0, y0, x1, y1 in rects:
        w, h = x1 - x0, y1 - y0
        if w < 1.6 and y0 - 1 <= yc <= y1 + 1:
            if x1 <= l.x0 + 1.5:
                left = x0 if left is None else max(left, x0)
            elif x0 >= l.x1 - 3.5:
                right = x0 if right is None else min(right, x0)
        elif h < 1.6 and x0 - 1 <= xc <= x1 + 1:
            if y1 <= l.y0 + 4:
                top = y0 if top is None else max(top, y0)
            elif y0 >= l.y1 - 4:
                bottom = y0 if bottom is None else min(bottom, y0)
    if None in (left, right, top, bottom):
        return None
    return (round(top), round(left))
