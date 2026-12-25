"""Tách Listening (Part 1–4) bộ TOEIC 2027: lời thoại, câu hỏi, bản dịch, giải thích, từ vựng (sách giải), ảnh (sách đề)."""
import os
import re

import pymupdf

from pdfkit import *
from reading import GROUP, OPT, WARN, card_question, cards, exam_questions, visual, vocab_rows, warn

TURN = re.compile(r"^(M\d?|W\d?):\s*")


def rows_of(frags):
    """Khung lời thoại hai cột (Anh | Việt), các lượt cách nhau bởi vạch ngang."""
    out = []
    for p, box, lines in frags:
        seps = sorted(y0 for k, c, x0, y0, x1, y1 in p.rects if k == "fill" and near(c, "e2e8f0") and x1 - x0 > 400 and y1 - y0 < 1.6 and box[1] < y0 < box[3])
        bands = [box[1]] + seps + [box[3]]
        for a, b in zip(bands, bands[1:]):
            ls = [l for l in lines if a <= l.yc < b]
            en = join_lines(["".join(s["t"] for s in l.spans if s["c"] != "ffffff") for l in visual([l for l in ls if VI_LISTEN not in l.colors()])])
            vi = join_lines([l.text for l in visual([l for l in ls if VI_LISTEN in l.colors()])])
            if en or vi:
                out.append((en, vi))
    return out


def listen_test(t, img_dir=None):
    ex_name = f"TOEIC 2027 - Test {t:02d} - Listening - De thi.pdf"
    ex = load(ex_name)
    an = load(f"TOEIC 2027 - Test {t:02d} - Listening - Dap an.pdf")
    eq = exam_questions_l(ex)
    toks = [x for l in an[1].lines for x in l.text.split()]
    table = {int(a): b for a, b in zip(toks, toks[1:]) if re.fullmatch(r"\d{1,3}", a) and re.fullmatch("[A-D]", b)}
    res = dict(test=t, qs={}, groups=[], vocab=[], table=table)
    cur, last, prev = None, None, None
    for pi, p in enumerate(an[2:], 3):
        cs = cards(p)
        docs = p.boxes(C_DOC, minw=500, minh=12, kind="color")
        ev = [(l.y0, "head", GROUP.match(l.text.strip())) for l in p.lines if GROUP.match(l.text.strip())]
        ev += [(b[1], "doc", b) for b in docs]
        ev += [(b[1], "card", b) for b in cs]
        ev += [(r["y"], "voc", r) for r in vocab_rows(p, cs + docs)]
        for y, k, v in sorted(ev, key=lambda e: e[0]):
            if k == "head":
                cur = dict(a=int(v[1]), b=int(v[2]), what=v[3], rows=[])
                res["groups"].append(cur)
            elif k == "doc":
                cur["rows"] += rows_of([(p, v, [l for l in p.lines if inside(l, v)])])
            elif k == "card":
                q = card_question(p, v, 0)
                if q["n"] is None:
                    if q["en"] or q["exp"]:
                        o = res["qs"][last]
                        o["exp"] += q["exp"]
                        o["en"].update(q["en"]); o["vi"].update(q["vi"])
                        o["ans"] = o["ans"] or q["ans"]
                    continue
                last = q["n"]
                res["qs"][last] = q
                q["stem"] = join_lines([l.text for l in q.pop("q")])
            else:
                v["q"] = last
                res["vocab"].append(v)
    for n in range(1, 101):
        q = res["qs"].get(n)
        if not q:
            warn(f"L{t} câu {n}: thiếu")
            continue
        want = "ABC" if 7 <= n <= 31 else "ABCD"
        if "".join(sorted(q["en"])) != want or not all(q["en"].values()):
            warn(f"L{t} câu {n}: phương án", q["en"])
        for kk in want:
            if not q["vi"].get(kk):
                warn(f"L{t} câu {n}{kk}: thiếu dịch “{q['en'].get(kk)}”")
        if q["ans"] != table.get(n):
            warn(f"L{t} câu {n}: đáp án {q['ans']} ≠ bảng {table.get(n)}")
        if n > 6 and not (q["stem"] and q["qvi"]):
            warn(f"L{t} câu {n}: thiếu câu hỏi", q["stem"], q["qvi"])
        if n > 31:
            if not q["exp"]:
                warn(f"L{t} câu {n}: thiếu giải thích")
            e = eq.get(n)
            if not e:
                warn(f"L{t} câu {n}: không có trong sách đề")
            elif key(e[0]) != key(q["stem"]) or [key(x) for x in e[1]] != [key(q["en"][c]) for c in "ABCD"]:
                warn(f"L{t} câu {n}: hai sách lệch", e, q["stem"], q["en"])
    if [(g["a"], g["b"]) for g in res["groups"]] != [(a, a + 2) for a in range(32, 101, 3)]:
        warn(f"L{t}: nhóm", [(g["a"], g["b"]) for g in res["groups"]])
    for g in res["groups"]:
        for en, vi in g["rows"]:
            if not en or not vi:
                warn(f"L{t} {g['a']}: lượt thiếu", en, "|", vi)
            if g["a"] < 71 and (not TURN.match(en) or not TURN.match(vi) or TURN.match(en)[1] != TURN.match(vi)[1]):
                warn(f"L{t} {g['a']}: người nói", en[:40], "|", vi[:40])
    res["images"] = images(ex_name, t, img_dir, res["qs"])
    return res


def exam_questions_l(pages):
    """Sách đề nghe đánh số '32.'; quy về dạng của exam_questions."""
    for p in pages:
        for l in p.lines:
            m = re.fullmatch(r"(\d{2,3})\.", l.text.strip())
            if m:
                l.spans = [dict(l.spans[0], t=m[1].zfill(3), z=8.2, c=INK)]
            elif l.text.startswith("100. "):  # câu 100: số và câu hỏi nằm chung một dòng
                l.spans = [dict(l.spans[0], t="100", z=8.2, c=INK), dict(l.spans[0], t=l.text[4:])]
    return exam_questions(pages)


def images(name, t, out, qs):
    """Ảnh Part 1 (T01-P1-1.jpg) và hình 'Look at the graphic' (T01-G62.jpg) theo vị trí trên trang."""
    d = pymupdf.open(find(name))
    found = {}
    for p in d:
        nums = []
        for w in p.get_text("words"):
            m = re.fullmatch(r"(\d{1,3})\.", w[4])
            if m:
                nums.append((int(m[1]), w[0], w[1]))
        for im in p.get_image_info(xrefs=True):
            x0, y0, x1, y1 = im["bbox"]
            if x1 - x0 < 60 or p.number < 2:
                continue
            col = [n for n in nums if (n[1] < 300) == ((x0 + x1) / 2 < 300)] if p.number > 5 else nums
            if p.number <= 5:
                n = min(col, key=lambda n: abs(n[2] - y0))[0]
                fn = f"T{t:02d}-P1-{n}.jpg"
            else:
                n = min((n for n in col if n[2] > y1 - 4), key=lambda n: n[2])[0]
                fn = f"T{t:02d}-G{n}.jpg"
            found[n] = fn
            if out:
                pix = pymupdf.Pixmap(d, im["xref"])
                if pix.colorspace is None or pix.colorspace.n != 3 or pix.alpha:
                    pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
                while max(pix.width, pix.height) > 1100 and min(pix.width, pix.height) > 700:
                    pix.shrink(1)
                pix.save(os.path.join(out, fn), jpg_quality=84)
    want = [1, 2, 3, 4, 5, 6]
    gr = sorted((n - 32) // 3 * 3 + 32 for n, q in qs.items() if n > 31 and "graphic" in q["stem"].lower())
    if sorted(found) != want + gr:
        warn(f"L{t}: ảnh {sorted(found)} ≠ cần {want + gr}")
    return found


def run_one(a):
    WARN.clear()
    r = listen_test(*a)
    return r, list(WARN)


if __name__ == "__main__":
    import json
    import sys
    from multiprocessing import Pool

    img = sys.argv[2] if len(sys.argv) > 2 else None
    if img:
        os.makedirs(img, exist_ok=True)
    with Pool(5) as pool:
        got = pool.map(run_one, [(t, img) for t in range(1, 11)])
    json.dump([g[0] for g in got], open(sys.argv[1], "w", encoding="utf8"), ensure_ascii=False, indent=1)
    w = [x for g in got for x in g[1]]
    for g in got:
        print(g[0]["test"], "câu", len(g[0]["qs"]), "nhóm", len(g[0]["groups"]), "từ", len(g[0]["vocab"]), "ảnh", len(g[0]["images"]))
    print(len(w), "cảnh báo")
    print("\n".join(x[:300] for x in w[:60]))
