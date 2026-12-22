"""Extract the "어휘" (vocabulary) boxes of the transcript book.

The en-US OCR cannot read Korean, so the pink 어휘 label is found in the scan itself
(pink blob left of a row, matched against the 어휘 / 해설 label shapes taken from page 10),
and only the English terms of each box are kept.  Output: <work>/vocab_raw.json
  {"<test>": {"<item q>": ["term", ...]}}   (item q = question no. for Part 1-2, first no. of the group for Part 3-4)
"""
import contextlib, io, json, os, re, sys

import numpy as np
import fitz

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
with contextlib.redirect_stdout(io.StringIO()):
    import parse as P  # re-runs the parser (deterministic); gives rows, DICT, helpers

_mask = {}
def pinkmask(col):
    if col not in _mask:
        pm = fitz.Pixmap(os.path.join(P.COLS, col + ".png"))
        a = np.frombuffer(pm.samples, dtype=np.uint8).reshape(pm.height, pm.width, pm.n)[:, :, :3].astype(int)
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        _mask.clear(); _mask[col] = (r > 170) & (r - g > 70) & (b > 70) & (r - b > 20)
    return _mask[col]

def blob(col, y0, y1, x0=120, x1=None):
    """Leftmost pink cluster in a row band -> (mask, left, right)."""
    m = pinkmask(col)[max(0, y0 - 6):y1 + 6, x0:x1]
    xs = np.nonzero(m.sum(0) > 0)[0]
    if len(xs) == 0:
        return None
    start = end = xs[0]
    for x in xs[1:]:
        if x - end > 8:
            break
        end = x
    sub = m[:, start:end + 1]
    ys = np.nonzero(sub.sum(1) > 0)[0]
    return sub[ys[0]:ys[-1] + 1], x0 + start, x0 + end

def sig(sub):
    h, w = sub.shape
    yi = (np.arange(16) * h / 16).astype(int)
    xi = (np.arange(32) * w / 32).astype(int)
    return sub[np.ix_(yi, xi)].astype(float)

def corr(a, b):
    a = a - a.mean(); b = b - b.mean()
    return float((a * b).sum() / (np.sqrt((a * a).sum() * (b * b).sum()) + 1e-9))

T_VOCAB = sig(blob("p010L", 772, 793)[0])    # 어휘 next to "conference call"
T_EXPL = sig(blob("p010L", 818, 840)[0])     # 해설

def label(r):
    """'V' for an 어휘 label, 'E' for another pink label, None if no label; plus the label's right edge."""
    x0, y0, x1, y1 = r["b"]
    bl = blob(r["col"], y0, y1, 120, min(x0 + 70, x1))
    if not bl:
        return None, 0
    s, a, b = bl
    h, w = s.shape
    if not (24 <= w <= 44 and 12 <= h <= 26):
        return None, 0
    c1, c2 = corr(sig(s), T_VOCAB), corr(sig(s), T_EXPL)
    return ("V" if c1 > 0.4 and c1 > c2 + 0.05 else "E"), b

STOP = set("a an the of to in on at for and or by with is be i it".split())
SHORT = set("a an up in on of to at by as be do go so no it or if me us we my am is out off for one's".split())
WORD = re.compile(r"^[a-z~(][a-z'’\-~/().]*[a-z~)]?[,.;:]?$")

def english(tok):
    if not WORD.match(tok):
        return False
    base = tok.strip(",.;:").strip("()").replace("’", "'")
    if base == "~":
        return True
    if len(base) <= 2 and base not in SHORT:
        return False
    core = re.sub(r"'s$", "", base)
    parts = [p for p in re.split(r"[-/]", core) if p]
    if not parts:
        return False
    for p in parts:
        p = p.strip("()~'")
        if not p:
            continue
        ok = p in P.DICT or p.rstrip("s") in P.DICT or re.sub(r"(ed|ing|es|ly)$", "", p) in P.DICT
        # unknown words are kept only if they look like English; build.py drops those not found in the item's text
        if not ok and not (len(p) >= 5 and re.search(r"[aeiou]", p) and not re.search(r"[^aeiouy]{4}|yc|cy[a-z]*cy", p) and re.fullmatch(r"[a-z]+", p)):
            return False
    return True

def terms_of(words, skip_until):
    out, cur, last = [], [], None
    for w in words:
        tok, x, y, ww, hh = w[0], w[1], w[2], w[3], w[4]
        if x + ww <= skip_until + 4:
            continue
        if english(tok) and not (cur and x - last > 30):
            cur.append(tok); last = x + ww
            if re.search(r"[,;:]$", tok):  # a comma closes the term (Korean meaning follows)
                out.append(cur); cur = []
            continue
        if cur:
            out.append(cur); cur = []
        if english(tok):
            cur = [tok]; last = x + ww
    if cur:
        out.append(cur)
    res = []
    for t in out:
        s = " ".join(t).strip(" ,.;:").replace("’", "'")
        s = re.sub(r"\s*~\s*$", "", s).strip()
        if not s or s in STOP or len(s) < 2 or not re.search(r"[a-z]{2}", s):
            continue
        res.append(s)
    return res

GH = re.compile(r"^\s*(\d{2,3})\s*[^\w\s]{1,2}\s*(\d{2,3})?")

def superscript(r):
    """Transcripts of Part 3-4 carry small superscript question numbers at line starts."""
    hs = sorted(w[4] for w in r["w"][1:] if re.search(r"[a-z]", w[0]))
    return bool(r["w"] and hs and r["w"][0][4] < 0.9 * hs[len(hs) // 2])
gstart = lambda q: 32 + 3 * ((q - 32) // 3)

result, report = {}, []
for T in P.tests:
    rows = T["rows"]
    margin = {}
    for r in rows:
        margin[r["col"]] = min(margin.get(r["col"], 9999), r["b"][0])
    p1 = next((j for j, r in enumerate(rows) if re.search(r"PART\s*1", r["t"])), None)
    if p1 is None:
        p1 = next(j for j, r in enumerate(rows) if r["col"] == T["start"] and r["b"][1] > 1050)
    hi, owner = 0, None  # highest number seen; (kind, n)
    out = result.setdefault(str(T["test"]), {})
    i = p1 + 1
    while i < len(rows):
        r = rows[i]
        m = GH.match(r["t"])
        n = P.numtok(P.first_tok(r["t"]))
        if m and m.group(2) and int(m.group(2)) != int(m.group(1)) + 2:
            m = None
        if m and int(m.group(1)) >= 32 and (int(m.group(1)) - 32) % 3 == 0 and hi < int(m.group(1)) <= hi + 4 and r["b"][0] < margin[r["col"]] + 70:
            hi = int(m.group(1)); owner = ("group", hi)
        elif n and hi < n <= hi + 4 and n <= 100 and r["b"][0] < margin[r["col"]] + 70 and not superscript(r):
            hi = n
            owner = ("item", n) if n <= 31 else ("question", n)
        kind, right = label(r)
        if kind != "V" or owner is None:
            i += 1; continue
        if owner[0] == "item":
            q = owner[1]
        elif owner[0] == "group":
            q = owner[1]
        else:  # explanation of a question: same group
            q = gstart(owner[1])
        terms = terms_of(r["w"], right)
        j = i + 1
        while j < len(rows):
            nr, pr = rows[j], rows[j - 1]
            if nr["col"] != pr["col"] or nr["b"][1] - pr["b"][3] > 20 or P.LETTER.match(nr["t"]):
                break
            k, _ = label(nr)
            if k:
                break
            if P.numtok(P.first_tok(nr["t"])) and nr["b"][0] < margin[nr["col"]] + 70:
                break
            terms += terms_of(nr["w"], 0)
            j += 1
        lst = out.setdefault(str(q), [])
        for t in terms:
            if t not in lst:
                lst.append(t)
        i = j

json.dump(result, open(os.path.join(P.S, "vocab_raw.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for t, d in result.items():
    print(f"T{t}: {len(d)} items, {sum(len(v) for v in d.values())} terms")
