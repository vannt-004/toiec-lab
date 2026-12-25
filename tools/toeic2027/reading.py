"""Tách Reading (Part 5–7) từ sách đề + sách giải bộ TOEIC 2027.

Văn bản tiếng Anh lấy từ sách đề (đúng đoạn, đúng dòng như đề in); bản dịch, đáp án, giải thích, từ vựng lấy từ sách giải.
Hai sách được so khớp từng ký tự (bỏ khoảng trắng) nên lệch chỗ nào sẽ báo chỗ đó."""
import re

from pdfkit import *

GROUP = re.compile(r"^Questions (\d+)[-–](\d+) refer to the following (.+?)\.?$")
OPT = re.compile(r"^\(([A-D])\)")
WARN = []


def warn(*a):
    WARN.append(" ".join(str(x) for x in a))


# ---------------------------------------------------------------- văn bản trong khung
def visual(lines):
    """Ghép các mẩu cùng một hàng chữ (ô trống Part 5/6 tách mẩu riêng)."""
    out = []
    for l in sorted(lines, key=lambda l: (round(l.base), l.x0)):
        for o in out:
            if abs(o[0].base - l.base) < 3.5:
                o.append(l)
                break
        else:
            out.append([l])
    res = []
    for o in out:
        o.sort(key=lambda l: l.x0)
        sp = []
        for l in o:
            if sp:
                sp.append(dict(l.spans[0], t=" ", z=9.0, b=False))
            sp += l.spans
        res.append(Line(sp))
    return res


def by_cell(frag):
    """Các khối của một mảnh khung: ('p', [line…]) hoặc ('row', [(trái, [line…])…]) theo thứ tự đọc."""
    page, box, lines = frag
    thin = [r for r in page.boxes(C_DOC, kind="fill") if (r[2] - r[0] < 1.6 or r[3] - r[1] < 1.6) and r[0] >= box[0] and r[2] <= box[2] and r[1] >= box[1] - 1 and r[3] <= box[3] + 1]
    # boxes() gộp nét trùng; lấy lại đủ nét
    thin = [(x0, y0, x1, y1) for k, c, x0, y0, x1, y1 in page.rects if k == "fill" and near(c, C_DOC) and (x1 - x0 < 1.6 or y1 - y0 < 1.6) and y0 >= box[1] - 1 and y1 <= box[3] + 1]
    cells, free = {}, []
    for l in lines:
        c = grid_cell(l, thin, box) if thin else None
        if c:
            cells.setdefault(c[0], {}).setdefault(c[1], []).append(l)
        else:
            free.append(l)
    items = [(min(l.y0 for ls in row.values() for l in ls), "row", sorted((x, visual(ls)) for x, ls in row.items())) for row in cells.values()]
    tops = sorted(i[0] for i in items)
    run = []
    for l in visual(free):
        if run and any(run[-1].y0 < t < l.y0 for t in tops):
            items.append((run[0].y0, "p", run))
            run = []
        run.append(l)
    if run:
        items.append((run[0].y0, "p", run))
    return [(k, v) for _, k, v in sorted(items, key=lambda i: i[0])]


def blanked(l):
    """Chữ của dòng sách đề, ô trống → ______ (Part 5) hoặc [131] (Part 6)."""
    s = ""
    for sp in l.spans:
        if abs(sp["z"] - 8.4) < 0.1 and sp["b"]:
            s += f" [{sp['t'].strip()}] " if sp["t"].strip() else " ______ "
        else:
            s += sp["t"]
    return s


def hard_break(a, b, right):
    """b có mở dòng mới (không phải a bị xuống hàng) không?"""
    if b.base - a.base > 17.2 or a.size() - b.size() > 1 or b.size() - a.size() > 1:
        return True
    if abs(a.x0 - b.x0) > 40 and a.size() < 11:
        return True
    word = b.text.strip().split(" ")[0]
    w = (b.x1 - b.x0) * len(word) / max(1, len(b.text.strip()))
    limit = right
    if a.size() > 11:
        return a.x1 - a.x0 + w + 8 < limit - 56
    return a.x1 + w + 5 < limit


def exam_lines(frags):
    """Khung sách đề → [[đoạn, …]] : mỗi dòng là danh sách ô (1 ô nếu là văn xuôi)."""
    out = []
    for frag in frags:
        box = frag[1]
        for kind, v in by_cell(frag):
            if kind == "row":
                out.append(("row", [(x, join_lines([blanked(l) for l in ls])) for x, ls in v]))
                continue
            cur = []
            for i, l in enumerate(v):
                if cur and hard_break(v[i - 1], l, box[2] - 17):
                    out.append(("p", [(0, join_lines([blanked(c) for c in cur]))], v[i - 1].bold()))
                    cur = []
                cur.append(l)
            if cur:
                out.append(("p", [(0, join_lines([blanked(c) for c in cur]))], cur[-1].bold()))
    return out


def is_vi(l):
    return l.colors() and l.colors() <= {VI}


def answer_text(l, st):
    """Dòng tiếng Anh sách giải; đáp án tô xanh → [131] / ______ ; bỏ số câu dẫn chứng (chữ trắng)."""
    s = ""
    for sp in l.spans:
        t = sp["t"]
        if sp["c"] == "ffffff":
            continue
        if sp["c"] == GREEN:
            if sp["z"] < 7.2:
                s += f" [{t.strip()}] "
            continue
        s += t
    return s


def key_units(frags):
    """Khung sách giải → [(tiếng Anh, tiếng Việt, [độ dài khóa tại các chỗ có thể là dòng mới])] theo từng câu."""
    units = []
    for frag in frags:
        blocks = []
        for kind, v in by_cell(frag):
            blocks += [ls for _, ls in v] if kind == "row" else [v]
        for ls in blocks:
            en, vi, cut, last = [], [], [], None
            for l in ls:
                if is_vi(l):
                    vi.append(l.text)
                else:
                    if vi:
                        units.append((join_lines(en), join_lines(vi), cut))
                        en, vi, cut = [], [], []
                    elif en and hard_break(last, l, frag[1][2] - 17):
                        cut.append(len(key("".join(en))))
                    en.append(answer_text(l, None))
                    last = l
            if en or vi:
                units.append((join_lines(en), join_lines(vi), cut))
    return units


def align(where, lines, units):
    """Gán bản dịch theo câu vào từng dòng của đề bằng vị trí ký tự."""
    a = "".join(key(t) for ln in lines for _, t in ln[1])
    b = "".join(key(u[0]) for u in units)
    # dòng không có bản dịch (tên người, địa chỉ…) đứng trước dòng có dịch: tách ở chỗ cả hai sách cùng xuống dòng
    ends, n = set(), 0
    for ln in lines:
        n += len(key("".join(t for _, t in ln[1])))
        ends.add(n)
    split, pos = [], 0
    for e, v, cut in units:
        k, at = key(e), 0
        for c in cut:
            if pos + c in ends:
                split.append((k[at:c], ""))
                at = c
        split.append((k[at:], v))
        pos += len(k)
    units = split
    if a != b:
        i = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
        warn(where, "hai sách lệch ở", i, "ĐỀ:", a[max(0, i - 25):i + 35], "| GIẢI:", b[max(0, i - 25):i + 35])
    segs, pos = [], 0
    for li, ln in enumerate(lines):
        for si, (_, t) in enumerate(ln[1]):
            segs.append([pos, pos + len(key(t)), li, si, []])
            pos += len(key(t))
    pos, joins = 0, []
    for e, v in units:
        n = len(key(e))
        hit = [s for s in segs if s[0] < pos + max(n, 1) and s[1] > pos]
        if hit:
            hit[0][4].append(v or None)
            if len(hit) > 1:
                joins.append((hit[0], hit[-1], v))
        elif v and segs:
            segs[-1][4].append(v)
        pos += n
    # một câu dịch phủ nhiều dòng của đề → gộp các dòng đó lại
    merged = {}
    for h0, h1, v in joins:
        if lines[h0[2]][0] == "p" and lines[h1[2]][0] == "p":
            for i in range(h0[2] + 1, h1[2] + 1):
                merged[i] = True
    en, vi = [], []
    for li, ln in enumerate(lines):
        e = " | ".join(t or "–" for _, t in ln[1])
        v = " | ".join(" ".join(x for x in s[4] if x) or t or "–" for (_, t), s in zip(ln[1], [s for s in segs if s[2] == li]))
        if merged.get(li) and en:
            en[-1] = join_lines([en[-1], e])
            mine = " ".join(x for s in segs if s[2] == li for x in s[4] if x)
            if mine:
                vi[-1] = join_lines([vi[-1], mine])
        else:
            en.append(e)
            vi.append(tidy(v))
    return en, vi


# ---------------------------------------------------------------- khung → nhóm câu
def groups(pages, part_from):
    """Đi qua các trang: nhóm 'Questions a-b' → các văn bản (mỗi văn bản là danh sách mảnh khung)."""
    out, cur, prev = [], None, None
    for pi, p in enumerate(pages):
        heads = [(l.y0, GROUP.match(l.text.strip())) for l in p.lines if GROUP.match(l.text.strip())]
        # đề bài quá dài xuống hàng
        for l in p.lines:
            t = l.text.strip()
            if t.startswith("Questions ") and "refer to the following" in t and not GROUP.match(t):
                warn("đề mục lạ", t)
        ev = [(y, "head", m) for y, m in heads] + [(b[1], "doc", b) for b in p.boxes(C_DOC, minw=500, minh=12, kind="color")]
        for y, k, v in sorted(ev, key=lambda e: e[0]):
            if k == "head":
                cur = dict(a=int(v[1]), b=int(v[2]), what=v[3], docs=[], page=pi)
                out.append(cur)
                prev = None
            elif cur:
                lines = [l for l in p.lines if inside(l, v)]
                frag = (p, v, lines)
                if prev and prev[0] == pi - 1 and prev[1][3] > 790 and v[1] < 60:
                    cur["docs"][-1].append(frag)
                else:
                    cur["docs"].append([frag])
                prev = (pi, v)
    return out


# ---------------------------------------------------------------- câu hỏi sách đề
def exam_questions(pages):
    """Sách đề: {số câu: (câu hỏi, [4 phương án])}. Hai cột, ngoài khung văn bản."""
    qs = {}
    for p in pages:
        docs = p.boxes(C_DOC, minw=500, minh=12, kind="color")
        ls = [l for l in p.lines if not any(inside(l, d) for d in docs) and not GROUP.match(l.text.strip()) and not re.search(r"GO ON TO THE NEXT|This is the end of the", l.text)]
        for x0, x1 in ((30, 298), (298, 600)):
            col = visual([l for l in ls if x0 <= l.x0 < x1])
            cur = None
            for l in col:
                t = blanked(l).strip()
                m = re.match(r"^(\d{3})(?=\s|$)", t) if near(l.spans[0]["c"], INK) and abs(l.spans[0]["z"] - 8.2) < 0.15 else None
                if m:
                    cur = qs[int(m[1])] = dict(q=[], opts={})
                    k = None
                    t = t[3:].strip()
                if cur is None or not t:
                    continue
                o = OPT.match(t)
                if o:
                    k = o[1]
                    cur["opts"][k] = [t[3:].strip()]
                elif k:
                    cur["opts"][k].append(t)
                else:
                    cur["q"].append(t)
    return {n: (join_lines(v["q"]), [join_lines(v["opts"].get(c, [])) for c in "ABCD"]) for n, v in qs.items() if v["opts"]}


# ---------------------------------------------------------------- thẻ câu hỏi sách giải
def cards(p):
    big = [b for b in p.boxes(C_CARD, minw=500, minh=24)]
    return big


def split_spans(l):
    en = "".join(s["t"] for s in l.spans if not (s["c"] in (VI, GREEN) and s["z"] < 9.4))
    vi = "".join(s["t"] for s in l.spans if s["c"] in (VI, GREEN) and s["z"] < 9.4)
    return en, vi


def paras(lines, bullets, tips=()):
    """Phần giải thích: mỗi gạch đầu dòng / mục đậm / khoảng cách lớn là một đoạn."""
    out, prev = [], None
    for l in visual(lines):
        t = "".join(s["t"] for s in l.spans if s["c"] != "ffffff").strip()
        if not t:
            continue
        head = l.colors() - {"ffffff"} == {BLUE}
        new = prev is None or head or prev[1] or l.base - prev[0].base > 15 or any(b[1] - 2 <= l.yc <= b[3] + 5 and b[1] > l.y0 - 2 for b in bullets)
        if new:
            out.append([t])
        else:
            out[-1].append(t)
        prev = (l, head or (l.bold() and len(t) < 14 and not t.endswith(":")))
    return [join_lines(x) for x in out]


def card_question(p, box, part):
    """Một thẻ: số câu, câu hỏi (Anh/Việt), phương án (Anh/Việt), đáp án, giải thích."""
    ls = [l for l in p.lines if inside(l, box)]
    panel = [b for b in p.boxes(C_PANEL, minw=200, minh=10) if b[1] >= box[1] - 2 and b[3] <= box[3] + 2 and (b[2] - b[0] < 505 or b[1] > box[1] + 20)]
    bullets = [b for b in p.boxes(BLUE, kind="fill") if b[2] - b[0] < 7 and b[3] - b[1] < 7]
    ex = [l for l in ls if any(inside(l, b) for b in panel)]
    left = [l for l in ls if l not in ex]
    n, rest = None, []
    for l in left:
        if re.fullmatch(r"\d{1,3}", l.text.strip()) and abs(l.size() - 8.2) < 0.2:
            n = int(l.text)
        else:
            rest.append(l)
    starts = [(l.y0, l.x0, OPT.match(l.text.strip())[1], l) for l in rest if OPT.match(l.text.strip()) and abs(l.size() - 9.6) < 0.4]
    q_en, q_vi, stem = [], [], []
    opts = {k: ([], []) for _, _, k, _ in starts}
    ans = None
    cols = sorted({round(s[1] / 60) for s in starts})
    for l in sorted(rest, key=lambda l: (l.y0, l.x0)):
        own = [s for s in starts if s[0] <= l.y0 + 2 and s[1] - 3 <= l.x0 and not any(o[1] > s[1] + 60 and l.x0 >= o[1] - 3 for o in starts)]
        if own:
            s = max(own, key=lambda s: s[0])
            en, vi = split_spans(l)
            if l is s[3]:
                en = OPT.sub("", en.strip())
                if GREEN in l.colors():
                    ans = s[2]
            opts[s[2]][0].append(en)
            opts[s[2]][1].append(vi)
        elif is_vi(l):
            q_vi.append(l.text)
        else:
            q_en.append(l)
    return dict(n=n, q=q_en, qvi=join_lines(q_vi), en={k: join_lines(v[0]) for k, v in opts.items()}, vi={k: join_lines(v[1]) for k, v in opts.items()},
                ans=ans, exp=paras(ex, bullets), y=box[1])


def fill_stem(lines):
    """Câu Part 5 sách giải: phần tô xanh (đáp án) → ______."""
    s = ""
    for l in lines:
        s += " "
        for sp in l.spans:
            if sp["c"] == GREEN:
                if not s.rstrip().endswith("______"):
                    s += " ______ "
            else:
                s += sp["t"]
    return tidy(s)


# ---------------------------------------------------------------- bảng từ vựng
COLS = [40, 122, 240, 327, 403, 478, 560]
POS = re.compile(r"^(.+?) · ([ABC][12])$")


def pairs(lines):
    """Cột cụm từ / đồng nghĩa / họ từ: chữ đậm = tiếng Anh, chữ thường = tiếng Việt."""
    out = []
    for l in lines:
        t = l.text.strip()
        if l.bold():
            if out and not out[-1][1]:
                out[-1][0].append(t)
            else:
                out.append([[t], []])
        elif out:
            out[-1][1].append(t)
    return [(join_lines(a), join_lines(b)) for a, b in out]


def vocab_rows(p, taken):
    """Các hàng từ vựng trên một trang (đã bỏ phần thuộc khung khác)."""
    tips = [b for b in p.boxes(C_TIP, minw=505)]
    heads = [l for l in p.lines if l.text.strip().startswith("Từ vựng") and l.colors() == {BLUE} and abs(l.size() - 8) < 0.2 and l.x0 < 60]
    rows = []
    for hi, h in enumerate(heads):
        stop = min([b[1] for b in taken if b[1] > h.y0] + [x.y0 - 3 for x in heads if x.y0 > h.y0] + [l.y0 - 2 for l in p.lines if GROUP.match(l.text.strip()) and l.y0 > h.y0] + [1e9])
        body = [l for l in p.lines if h.y1 + 1 < l.y0 < stop]
        tl = [l for l in body if any(inside(l, t) for t in tips)]
        body = [l for l in body if l not in tl]
        first = sorted([l for l in body if l.x0 < COLS[1]], key=lambda l: l.y0)
        starts = []
        for i, l in enumerate(first):
            if l.bold() and near(l.spans[0]["c"], INK) and (i == 0 or not first[i - 1].bold() or l.base - first[i - 1].base > 20):
                starts.append(l.y0)
        if first and not starts or (body and starts and min(l.y0 for l in body) < starts[0] - 6):
            warn("bảng từ: hàng không có mục từ", h.text, [l.text for l in body[:3]])
        for i, y in enumerate(starts):
            y2 = starts[i + 1] if i + 1 < len(starts) else 1e9
            cur = [l for l in body if y - 5 <= l.y0 < y2 - 5]
            c = [sorted([l for l in cur if COLS[k] <= l.x0 < COLS[k + 1]], key=lambda l: l.y0) for k in range(6)]
            w = join_lines([l.text for l in c[0] if l.bold()])
            meta = [l.text.strip() for l in c[0] if not l.bold()]
            pm = next((POS.match(m) for m in meta if POS.match(m)), None)
            ipa = " ".join(m for m in meta if not POS.match(m))
            us = re.search(r"US\s*(/[^/]+/)", ipa) or re.search(r"(/[^/]+/)", ipa)
            row = dict(w=w, pos=pm[1] if pm else "", lvl=pm[2] if pm else "", ipa=us[1] if us else "", y=y)
            row["vi"] = join_lines([l.text for l in c[1] if l.bold() and l.size() > 8.3])
            rest = [l for l in c[1] if not (l.bold() and l.size() > 8.3)]
            row["ex"] = join_lines([l.text for l in rest if not l.colors() <= {SLATE}])
            row["exVi"] = join_lines([l.text for l in rest if l.colors() <= {SLATE}])
            row["col"], row["syn"], row["ant"], row["fam"] = (pairs(x) for x in c[2:])
            tip = [t for t in tips if t[1] > y - 5 and t[1] < y2 + 1]
            row["tip"] = join_lines([l.text for l in sorted(tl, key=lambda l: l.y0) if tip and inside(l, tip[0])]).replace("Mẹo TOEIC:", "").strip()
            if not (row["w"] and row["pos"] and row["vi"]):
                warn("từ thiếu phần:", h.text, {k: row[k] for k in ("w", "pos", "ipa", "vi")})
            rows.append(row)
    return rows


# ---------------------------------------------------------------- cả một đề
def read_test(t):
    ex = load(f"TOEIC 2027 - Test {t:02d} - Reading - De thi.pdf")
    an = load(f"TOEIC 2027 - Test {t:02d} - Reading - Dap an.pdf")
    qs = exam_questions(ex)
    # bảng đáp án trang 2: số – chữ xen kẽ
    toks = [x for l in an[1].lines for x in l.text.split()]
    table = {int(a): b for a, b in zip(toks, toks[1:]) if re.fullmatch(r"\d{3}", a) and re.fullmatch("[A-D]", b)}
    res = dict(test=t, qs={}, groups=[], vocab=[], table=table)
    last = None
    order = []
    for pi, p in enumerate(an[2:], 3):
        cs = cards(p)
        docs = p.boxes(C_DOC, minw=500, minh=12, kind="color")
        ev = []
        for b in cs:
            ev.append((b[1], "card", card_question(p, b, 0)))
        for r in vocab_rows(p, cs + docs):
            ev.append((r["y"], "voc", r))
        for y, k, v in sorted(ev, key=lambda e: e[0]):
            if k == "card":
                if v["n"] is None:
                    if last is None:
                        warn(f"T{t} trang {pi}: thẻ không có số câu")
                        continue
                    o = res["qs"][last]
                    o["exp"] += v["exp"]
                    for kk in v["en"]:
                        o["en"][kk], o["vi"][kk] = v["en"][kk], v["vi"][kk]
                    o["ans"] = o["ans"] or v["ans"]
                else:
                    last = v["n"]
                    if last in res["qs"]:
                        warn(f"T{t} câu {last} trùng thẻ")
                    res["qs"][last] = v
            else:
                v["q"] = last
                res["vocab"].append(v)
    # đối chiếu câu hỏi
    for n in range(101, 201):
        a = res["qs"].get(n)
        e = qs.get(n)
        if not a or not e:
            warn(f"T{t} câu {n}: thiếu", "giải" if not a else "đề")
            continue
        if a["ans"] != table.get(n):
            warn(f"T{t} câu {n}: đáp án thẻ {a['ans']} ≠ bảng {table.get(n)}")
        for i, k in enumerate("ABCD"):
            if key(e[1][i]) != key(a["en"].get(k, "")):
                warn(f"T{t} câu {n}{k}: đề “{e[1][i]}” ≠ giải “{a['en'].get(k)}”")
            if not a["vi"].get(k) and not re.fullmatch(r"\[\d\]", e[1][i]):
                warn(f"T{t} câu {n}{k}: thiếu dịch “{e[1][i]}”")
        if n < 131 or n > 146:
            st = fill_stem(a["q"]) if n < 131 else join_lines([l.text for l in a["q"]])
            if key(st) != key(e[0]):
                warn(f"T{t} câu {n}: câu hỏi lệch “{e[0]}” ≠ “{st}”")
            if n < 131 and e[0].count("______") != 1:
                warn(f"T{t} câu {n}: số ô trống {e[0]}")
            if not a["qvi"]:
                warn(f"T{t} câu {n}: thiếu dịch câu hỏi")
        if not a["exp"]:
            warn(f"T{t} câu {n}: thiếu giải thích")
        a["stem"], a["opts"] = e
    # văn bản Part 6–7
    ge, ga = groups(ex, 6), groups(an, 6)
    if [(g["a"], g["b"]) for g in ge] != [(g["a"], g["b"]) for g in ga]:
        warn(f"T{t}: nhóm câu lệch", [(g["a"], g["b"]) for g in ge], [(g["a"], g["b"]) for g in ga])
    amap = {g["a"]: g for g in ga}
    for g in ge:
        h = amap.get(g["a"])
        if not h or len(h["docs"]) != len(g["docs"]):
            warn(f"T{t} {g['a']}: số văn bản lệch", len(g["docs"]), h and len(h["docs"]))
            continue
        docs = []
        for i, (d, k) in enumerate(zip(g["docs"], h["docs"])):
            lines = exam_lines(d)
            en, vi = align(f"T{t} {g['a']}-{g['b']} văn bản {i + 1}", lines, key_units(k))
            docs.append(dict(en=en, vi=vi, kinds=[l[0] for l in lines], heads=[l[0] == "p" and l[2] for l in lines]))
        res["groups"].append(dict(a=g["a"], b=g["b"], what=g["what"], docs=docs))
    return res


def run_one(t):
    WARN.clear()
    r = read_test(t)
    for q in r["qs"].values():
        q.pop("q", None)
    return r, list(WARN)


if __name__ == "__main__":
    import json
    import sys

    from multiprocessing import Pool

    tests = [int(x) for x in sys.argv[2:]] or range(1, 11)
    with Pool(5) as pool:
        got = pool.map(run_one, tests)
    allr = [g[0] for g in got]
    WARN += [w for g in got for w in g[1]]
    json.dump(allr, open(sys.argv[1], "w", encoding="utf8"), ensure_ascii=False, indent=1, default=lambda o: o.text if isinstance(o, Line) else str(o))
    for r in allr:
        print(r["test"], "câu", len(r["qs"]), "nhóm", len(r["groups"]), "từ", len(r["vocab"]))
    print(len(WARN), "cảnh báo")
    print("\n".join(w[:330] for w in WARN[:70]))
