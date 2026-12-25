"""Đóng gói bộ ETS 2027 cho ứng dụng từ các PDF trong src/TOEIC 2027.

    py -X utf8 tools/toeic2027/build.py            trích xuất lại từ PDF rồi ghi mọi file
    py -X utf8 tools/toeic2027/build.py r.json l.json   dùng kết quả trích xuất có sẵn (không ghi ảnh)

Ghi ra:
    ets-2027-data.js               đề đọc + từ vựng (window.ETS_COLLECTIONS["ets-2027"])
    src/reading/vi-2027/TXX.json   bản dịch đề đọc
    src/listen/data-2027.json      đề nghe
    src/listen/vi-2027/TXX.json    bản dịch + giải thích đề nghe
    src/LISTENING/img-2027/*.jpg   tranh Part 1 và hình đi kèm Part 3–4

Kho học chỉ gồm các từ được chọn tay trong vocab-keep.txt (đáng học và hay dùng).
Từ đã có trong kho ETS 2026 (kể cả chỉ khác số nhiều, -ed/-ing, gạch nối) không vào kho học của bộ này;
chúng nằm ở `known` để tra từ và ở mục từ vựng của từng bài nghe với cờ `dup`; từ mới nhưng không được chọn có cờ `skip`.
"""
import json, os, re, sys
from collections import Counter
from multiprocessing import Pool

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
at = lambda *p: os.path.join(ROOT, *p)
L4 = "ABCD"
NOTES = []


def write(path, obj, pre="", post="", **kw):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf8", newline="\n") as f:
        f.write(pre + json.dumps(obj, ensure_ascii=False, **kw) + post + "\n")


# ---------------------------------------------------------------- văn bản
CHAT = re.compile(r"^(.{2,60}?) \[(\d{1,2}:\d{2}[^\]]*)\]$")
SENT = re.compile(r"(?<=[.!?])(?<!\bMr\.)(?<!\bMs\.)(?<!\bMrs\.)(?<!\bDr\.)(?<!\bSt\.)\s+(?=[A-ZÀ-Ỹ0-9\[(\"'“-])")
JS_SENT = re.compile(r"(?<=[.!?])\s+(?=[A-ZÀ-Ỹ0-9\[(\"'“-])")  # giống splitSentences trong translate-core.js


def doc_lines(d):
    """[(en, vi)] theo dòng, đã ghép lượt chat và chừa dòng trống sau phần đầu e-mail."""
    out, i, n = [], 0, len(d["en"])
    head = False
    while i < n:
        en, vi, kind = d["en"][i], d["vi"][i] or d["en"][i], d["kinds"][i]
        a, b = CHAT.match(en), CHAT.match(vi)
        if a and b:
            te, tv = [], []
            i += 1
            while i < n and not CHAT.match(d["en"][i]):
                te.append(d["en"][i]); tv.append(d["vi"][i] or d["en"][i])
                i += 1
            out.append((f"{a[1]} ({a[2]}): {' '.join(te)}", f"{b[1]} ({b[2]}): {' '.join(tv)}"))
            continue
        row = kind == "row" and re.match(r"^(To|From|Date|Subject|Cc|Sent|Attachments?|Re)\s*:", en)
        if head and not row:
            out.append(("", ""))
        head = bool(row)
        out.append((en, vi))
        i += 1
    fix = lambda s: re.sub(r"\s*[–—-]\s*\[([1-4])\]\s*[–—-]\s*", r" [\1] ", s).replace("  ", " ").strip()
    out = [(fix(e), fix(v)) for e, v in out]
    out = [(re.sub(r"(\[[1-4]\]) \.", r"\1", e), re.sub(r"(\[[1-4]\]) \.", r"\1", v)) for e, v in out]
    # sách dịch đôi khi bỏ sót vị trí chèn câu ở đầu đoạn
    lead = lambda e, v: (m := re.match(r"\[[1-4]\] ", e)) and m[0] not in v
    return [(e, re.match(r"\[[1-4]\] ", e)[0] + v if lead(e, v) else v) for e, v in out]


TITLE_VI = {
    "e-mail": "E-mail", "article": "Bài báo", "notice": "Thông báo", "web page": "Trang web", "advertisement": "Quảng cáo",
    "information": "Thông tin", "online chat discussion": "Trao đổi trực tuyến", "online chat": "Trao đổi trực tuyến",
    "text-message chain": "Chuỗi tin nhắn", "text message": "Tin nhắn", "letter": "Thư", "press release": "Thông cáo báo chí",
    "flyer": "Tờ rơi", "review": "Bài đánh giá", "schedule": "Lịch trình", "job advertisement": "Quảng cáo tuyển dụng", "sign": "Biển báo",
    "memo": "Thông báo nội bộ", "invoice": "Hoá đơn", "policy": "Chính sách", "receipt": "Biên nhận", "brochure": "Tờ giới thiệu",
    "form": "Biểu mẫu", "document": "Tài liệu", "job posting": "Tin tuyển dụng", "job listing": "Tin tuyển dụng",
    "excerpt from a newsletter": "Trích bản tin", "tag": "Thẻ nhãn", "blog post": "Bài blog", "table": "Bảng", "report": "Báo cáo",
    "announcement": "Thông báo", "list": "Danh sách", "packing slip": "Phiếu đóng gói", "customer review": "Đánh giá của khách hàng",
    "online review": "Đánh giá trực tuyến", "survey": "Khảo sát", "certificate": "Phiếu chứng nhận", "feedback form": "Phiếu góp ý",
    "travel brochure excerpt": "Trích tờ giới thiệu du lịch", "information card": "Thẻ thông tin", "biography": "Tiểu sử",
    "invitation": "Thư mời", "shipping insert": "Phiếu kèm hàng gửi", "product information": "Thông tin sản phẩm", "chart": "Biểu đồ",
    "product review": "Đánh giá sản phẩm", "postcard": "Bưu thiếp",
}


def titles(what, n, where):
    out = []
    for w in re.split(r",\s*(?:and\s+)?|\s+and\s+", what.strip()):
        w = re.sub(r"^(?:an?|two|three)\s+", "", w.strip())
        k = w.lower()
        if k not in TITLE_VI and k.endswith("s") and k[:-1] in TITLE_VI:
            out.append([w[:-1], 2])
        else:
            out.append([w, 1])
    plural = [x for x in out if x[1] > 1]
    if len(plural) == 1:
        plural[0][1] = n - (len(out) - 1)
    flat = [w for w, c in out for _ in range(c)]
    if len(flat) != n or any(w.lower() not in TITLE_VI for w in flat):
        NOTES.append(f"{where}: loại văn bản “{what}” không khớp {n} văn bản")
        flat = (flat + ["document"] * n)[:n]
    seen, res = Counter(), []
    for w in flat:
        seen[w] += 1
        num = f" {seen[w]}" if flat.count(w) > 1 else ""
        res.append((w[0].upper() + w[1:] + num, TITLE_VI.get(w.lower(), w) + num))
    return res


# ---------------------------------------------------------------- giải thích
HEADS = ("Xác định dạng câu hỏi", "Chọn đáp án")
LISTS = ("Loại trừ", "Loại", "Paraphrase", "Phân tích câu để biết chỗ trống cần gì")


def explain(paras):
    out, pend, bullet = [], "", False
    for p in (x.strip() for x in paras):
        if p in HEADS or p.startswith("Phân tích câu") and len(p) < 60:
            pend, bullet = p + ": ", False
        elif p in LISTS:
            out.append(p + ":")
            bullet, pend = True, ""
        elif pend:
            out.append(pend + p)
            pend = ""
        else:
            if re.match(r"^(Dẫn chứng|Suy luận|Lưu ý|Cụm đáng học|Cấu trúc cần nhớ|Mẹo|Dịch nghĩa|Đáp án\b(?! \())", p):
                bullet = False
            out.append(("– " if bullet else "") + p)
    return "\n".join(out)


curly = lambda s: re.sub(r'"([^"]*)"', r"“\1”", s)

# ---------------------------------------------------------------- phân loại câu hỏi
PREP = set("""about above across after against along among around as at before behind below beneath beside besides between beyond by despite
down during except for from in inside into like near of off on onto out outside over past per regarding since through throughout to toward
towards under underneath unlike until up upon via with within without concerning following including""".split())
CONJ = set("and but or nor so yet because although though while whereas if unless once whether when whenever wherever until since than after before".split())
PRON = set("""i me my mine myself you your yours yourself yourselves he him his himself she her hers herself it its itself we us our ours ourselves
they them their theirs themselves""".split())
QUANT = set("""all any both each either every few fewer less little many more most much neither none other others another several some such this
these those one enough""".split())
RELAT = set("who whom whose which that what where when whoever whatever whichever".split())


def one_root(opts):
    o = [re.sub(r"[^a-z]", "", x.lower().split()[-1]) for x in opts]
    k = min(len(x) for x in o)
    pre = os.path.commonprefix(o)
    return len(pre) >= 3 and len(pre) >= k * 0.55


def grammar_topic(opts, ans, exp):
    """Chủ điểm của câu điền từ, dựa vào bước “Xác định dạng câu hỏi” của sách và bốn phương án."""
    o = [x.lower() for x in opts]
    a = o[L4.index(ans)]
    t = " ".join(p for p in exp if not re.match(r"(Cụm đáng học|Cấu trúc cần nhớ|Lưu ý|Mẹo)", p))
    m = re.search(r"nên (?:đây )?là câu ([^,.;]+)", t)
    kind = m[1] if m else ""
    if re.search(r"rút gọn|phân từ", kind) or "rút gọn" in t and one_root(o):
        return "participle"
    if "quan hệ" in kind or a in RELAT and sum(x in RELAT for x in o) >= 2 and "liên từ" not in kind:
        return "relative"
    if "so sánh" in kind or one_root(o) is False and any(x.startswith(("more ", "most ")) for x in o):
        return "comparison"
    if sum(x in PRON for x in o) >= 3 or kind.startswith("đại từ"):
        return "pronoun"
    if sum(x in QUANT for x in o) >= 3 or "lượng từ" in kind or "hạn định" in kind:
        return "quantifier"
    if re.search(r"chia động từ|dạng động từ|bị động|hoà hợp|thì\b", kind):
        return "verb-form"
    if "đuôi" in kind:
        return "participle"
    if "từ loại" in kind:
        return "word-form"
    if one_root(o):
        return "verb-form" if any(" " in x for x in o) else "word-form"
    if a in PREP and (a not in CONJ or "giới từ" in t and "liên từ" not in t) or all(x in PREP or " " in x and x.split()[-1] in PREP for x in o):
        return "preposition"
    if a in CONJ or "liên từ" in kind:
        return "conjunction" if a not in PREP or a in CONJ else "preposition"
    if "giới từ" in kind:
        return "preposition"
    if sum(x.endswith("ly") for x in o) >= 3:
        return "adverb"
    return "vocab"


def p7_type(q):
    s = q.lower()
    if "closest in meaning" in s:
        return "vocab"
    if "in which of the positions" in s:
        return "insert"
    if " NOT " in q or "EXCEPT" in q:
        return "NOT"
    if re.search(r"most likely mean when|does .{3,60} mean when|imply when|suggest when|why does .{3,60} (?:write|say),", s):
        return "intent"
    if re.search(r"purpose|why (?:was|were|did|does|is|has) .*(?:written|write|sent|send|e-mail|letter|notice|memo)", s):
        return "purpose"
    if re.search(r"mainly|main (?:topic|idea|point)|primarily (?:about|discuss)|what is the article about|what does the .* (?:discuss|describe)", s):
        return "main-idea"
    if re.search(r"suggest|impl(?:y|ied)|infer|most likely|probably|conclude", s):
        return "inference"
    return "detail"


# ---------------------------------------------------------------- Part 6: gióng câu Anh – Việt
def fold(s):
    return re.sub(r"\s+", " ", s).strip().lower()


def place_markers(en, vi, qs, where):
    """Đặt [131]… vào bản dịch và lấy bản dịch của câu chứa chỗ trống. Trả về (vi, {n: câu dịch})."""
    nums = [int(n) for n in re.findall(r"\[(1\d\d)\]", en)]
    if not nums:
        return vi, {}
    full = lambda s: re.sub(r"\[(1\d\d)\]", lambda m: qs[int(m[1])]["en"][qs[int(m[1])]["ans"]], s)
    ev, vv = SENT.split(full(en)), SENT.split(vi)
    ref = {}
    if len(ev) == len(vv):
        for n in nums:
            q = qs[n]
            if sentence_like(q):
                continue
            s = next(x for x in JS_SENT.split(en) if f"[{n}]" in x)
            hit = [i for i, e in enumerate(ev) if e in full(s) or full(s) in e]
            # đoạn liên tiếp phủ đúng câu tiếng Anh
            for i in hit:
                j = i
                while j + 1 < len(ev) and len(" ".join(ev[i:j + 1])) < len(full(s)):
                    j += 1
                if " ".join(ev[i:j + 1]) == full(s):
                    ref[n] = " ".join(vv[i:j + 1])
                    break
    for n in nums:
        q = qs[n]
        gloss = q["vi"][q["ans"]] or ""
        if sentence_like(q):
            ref[n] = gloss  # thay bằng câu được chèn (xem p6_reference)
            i = vi.find(gloss)
            if i < 0 and len(ev) == len(vv):
                a = q["en"][q["ans"]]
                k = next((k for k, e in enumerate(ev) if e == a or a.startswith(e)), None)
                i = vi.find(vv[k]) if k is not None else -1
        else:
            i = -1
            sent = ref.get(n)
            lo = vi.find(sent) if sent else -1
            if lo >= 0:
                for g in sorted((x.strip() for x in re.split(r"[,;/(){}…“”]", gloss)), key=len, reverse=True):
                    if len(g) < 2:
                        continue
                    ws = g.split()
                    # cả cụm, rồi rút dần từ cuối (tối thiểu hai tiếng)
                    tries = [g] + [" ".join(ws[:k]) for k in range(len(ws) - 1, 1, -1)]
                    m = next((m for x in tries if (m := re.search(r"(?<!\w)" + re.escape(x) + r"(?!\w)", sent, re.I))), None)
                    if m:
                        i = lo + m.start()
                        break
        if i >= 0:
            vi = vi[:i] + f"[{n}] " + vi[i:]
        else:
            STATS["p6 thiếu ô trong bản dịch"] += 1
    return vi, ref


sentence_like = lambda q: all(re.search(r"[.!?]$", x.strip()) and len(x) > 14 or len(x.split()) > 5 for x in q["en"].values())
STATS = Counter()


def p6_reference(lines_en, lines_vi, qs):
    """Câu dịch chuẩn cho trang Luyện dịch, khớp với cách translate-core.js cắt câu tiếng Anh."""
    out = {}
    for en, vi in zip(lines_en, lines_vi):
        for n in map(int, re.findall(r"\[(1\d\d)\]", en)):
            q = qs[n]
            if not sentence_like(q):
                continue
            s = next(x for x in JS_SENT.split(en) if f"[{n}]" in x)
            rest = s.split(f"[{n}]", 1)[1].strip()
            if not rest:
                out[n] = q["vi"][q["ans"]]
                continue
            others = [int(m) for m in re.findall(r"\[(1\d\d)\]", rest)]
            full = lambda t: re.sub(r"\[(1\d\d)\]", lambda m: qs[int(m[1])]["en"][qs[int(m[1])]["ans"]], t)
            ev, vv = SENT.split(full(en)), SENT.split(re.sub(r"\[1\d\d\] ", "", vi))
            if len(ev) != len(vv):
                continue
            want = full(s)
            for i in range(len(ev)):
                for j in range(i, len(ev)):
                    if " ".join(ev[i:j + 1]) == want:
                        out[n] = " ".join(vv[i:j + 1])
    return out


# ---------------------------------------------------------------- từ vựng
POS = {"phr.v": "phr v", "phrasal v": "phr v", "v.phr": "phr", "n.phr": "phr", "adv.phr": "phr", "phrase": "phr"}


def forms(tok):
    """Các dạng rút gọn khả dĩ của một từ (số nhiều, -ed, -ing)."""
    r = {tok}
    if len(tok) < 4:
        return r
    if tok.endswith("ies"):
        r.add(tok[:-3] + "y")
    if tok.endswith("s") and not re.search(r"(ss|us|is)$", tok):
        r.add(tok[:-1])
        if tok.endswith("es"):
            r.add(tok[:-2])
    if tok.endswith("ied"):
        r.add(tok[:-3] + "y")
    for suf in ("ed", "ing"):
        if tok.endswith(suf) and len(tok) - len(suf) >= 3:
            b = tok[: -len(suf)]
            r |= {b, b + "e"}
            if len(b) > 3 and b[-1] == b[-2]:
                r.add(b[:-1])
    return r


FILL = {"a", "an", "the", "be", "sb", "sth", "someone", "something", "one's", "to"}


def base(w):
    w = re.sub(r"\(.*?\)|[’']s\b", " ", w.lower().replace("’", "'"))
    t = [x for x in re.split(r"[^a-z0-9]+", w.replace("-", " ")) if x]
    while len(t) > 1 and t[0] in FILL:
        t = t[1:]
    while len(t) > 1 and (t[-1] in FILL):
        t = t[:-1]
    return t


def keys(w):
    """Khoá so trùng: ghép mọi tổ hợp dạng gốc, bỏ khoảng trắng (health care = healthcare)."""
    out = {""}
    for t in base(w):
        out = {a + b for a in out for b in forms(t)}
        if len(out) > 64:
            break
    return out


def known_2026():
    src = open(at("ets-2026-data.js"), encoding="utf8").read()
    data = json.loads(re.search(r"\{.*\}", src, re.S)[0])
    words = [v["w"] for t in data["tests"] for v in t["vocab"] if v.get("w")]
    words += [v["w"] for l in json.load(open(at("src", "listen", "vocab.json"), encoding="utf8")).values() for v in l]
    exact = {" ".join(w.lower().split()) for w in words}
    # "accommodate / accommodation" → từng vế
    parts = {p.strip() for w in exact for p in re.split(r"\s*/\s*", w)} | exact
    # từ còn nằm trong kho học ETS 2026 (đã lọc tay): chỉ những từ này mới mang nhãn “Đã có ở ETS 2026”
    kept = open(at("src", "vocab-keep-2026.js"), encoding="utf8").read().split("`")[1]
    kept = {w.strip() for w in re.split(r"[;\n]", kept) if w.strip()}
    return parts, set().union(*(keys(w) for w in parts)), set().union(*(keys(w) for w in kept))


def keep_list():
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "vocab-keep.txt"), encoding="utf8") as f:
        return {w.strip() for l in f if not l.startswith("#") for w in l.split(";") if w.strip()}


pairs = lambda l: "; ".join(f"{a} ({b})" if b else a for a, b in l)


def fam_text(l):
    out = []
    for w, g in l:
        m = re.match(r"^\(([^)]+)\)\s*(.*)$", g or "")
        out.append(f"{w} ({m[1]}: {m[2]})" if m and m[2] else f"{w} ({m[1]})" if m else f"{w} ({g})" if g else w)
    return "; ".join(out)


def word(v, src, part, full=True):
    r = {"w": v["w"].strip(), "pos": POS.get(v["pos"], v["pos"]), "ipa": v["ipa"], "vi": v["vi"], "ex": v["ex"], "exVi": v["exVi"]}
    if full:
        r.update(cefr=v["lvl"], fam=fam_text(v["fam"]), syn=pairs(v["syn"]), ant=pairs(v["ant"]), col=v["col"], tip=v["tip"])
    r.update(src=src, sourceParts=[part])
    if v["ex"] and full:
        r["examples"] = [{"ex": v["ex"], "vi": v["exVi"], "src": src}]
    return {k: x for k, x in r.items() if x not in ("", [], None)}


# ---------------------------------------------------------------- phần đọc
def split_phrase(s):
    """“submit a report by 4 (nộp báo cáo…)” → (en, vi)"""
    m = re.match(r"^(.*?)\s*\((.*)\)\.?$", s.strip())
    return (m[1].strip(), m[2].strip()) if m else (s.strip().rstrip("."), "")


def reading(r, seen):
    t = r["test"]
    qs = {int(n): q for n, q in r["qs"].items()}
    opts = lambda q: [q["en"][c] for c in L4]
    ovi = lambda q: [q["vi"].get(c) or q["en"][c] for c in L4]
    out = {"test": t, "part5": [], "part6": [], "part7": [], "vocab": [], "known": [], "phrases": [], "patterns": [], "structures": [], "p7vocab": []}
    vi = {"p5": {}, "p6": {}, "p7": {}}
    ref = {}
    for n in range(101, 131):
        q = qs[n]
        out["part5"].append({"n": n, "q": q["stem"], "opts": opts(q), "ans": q["ans"], "topic": grammar_topic(opts(q), q["ans"], q["exp"]), "exp": explain(q["exp"])})
        vi["p5"][str(n)] = {"q": q["qvi"], "opts": ovi(q)}
        ref[f"{t}-{n}"] = q["qvi"]
        filled = re.sub(r"_{3,}", q["en"][q["ans"]], q["stem"])
        why = next((e.split(":", 1)[1].strip() for e in q["exp"] if e.startswith("Xét ")), "") or next((e.split(":", 1)[1].strip() for e in q["exp"] if e.startswith("Lưu ý")), "")
        for e in q["exp"]:
            if e.startswith("Cụm đáng học:"):
                for x in re.split(r"(?<=\))\s*[,;]\s*(?:và\s+)?(?=[A-Za-z])", e.split(":", 1)[1]):
                    en, v = split_phrase(x)
                    if v and fold(en) not in seen:
                        seen.add(fold(en))
                        out["phrases"].append({"en": en, "vi": v, "ex": filled})
            elif e.startswith("Cấu trúc cần nhớ:"):
                s = e.split(":", 1)[1].strip()
                out["structures"].append({"q": f"Q{n}", "en": s[0].upper() + s[1:], "vi": why[:1].upper() + why[1:], "ex": filled})
    for g in r["groups"]:
        rng = f"{g['a']}-{g['b']}"
        docs = g["docs"]
        if g["a"] < 176 and len(docs) > 1:  # một văn bản in thành nhiều khung
            docs = [{k: sum((d[k] for d in docs), []) for k in ("en", "vi", "kinds", "heads")}]
        nq = range(g["a"], g["b"] + 1)
        ttl = titles(g["what"], len(docs), f"T{t} {rng}")
        if g["a"] < 147:
            ls = doc_lines(docs[0])
            env, viv = [], []
            for e, v in ls:
                v2, rf = place_markers(e, v, qs, f"T{t} {rng}")
                env.append(e); viv.append(v2)
                ref.update({f"{t}-{n}": s for n, s in rf.items() if not sentence_like(qs[n])})
            ref.update({f"{t}-{n}": s for n, s in p6_reference(env, viv, qs).items()})
            out["part6"].append({"range": rng, "title": ttl[0][0], "text": "\n".join(env), "qs": [
                {"n": n, "opts": opts(qs[n]), "ans": qs[n]["ans"], "type": "sentence-insert" if sentence_like(qs[n]) else grammar_topic(opts(qs[n]), qs[n]["ans"], qs[n]["exp"]), "exp": explain(qs[n]["exp"])} for n in nq]})
            vi["p6"][rng] = {"title": ttl[0][1], "text": "\n".join(viv), "qs": {str(n): {"opts": ovi(qs[n])} for n in nq}}
            continue
        ds, dv = [], []
        for d, (te, tv) in zip(docs, ttl):
            ls = doc_lines(d)
            ds.append({"title": te, "text": "\n".join(e for e, _ in ls)})
            dv.append({"title": tv, "text": "\n".join(v for _, v in ls)})
        kind = {1: ttl[0][0], 2: "Double passage", 3: "Triple passage"}[len(docs)]
        p = {"range": rng, "kind": kind, "docs": ds, "qs": []}
        for n in nq:
            q = qs[n]
            ty = p7_type(q["stem"])
            p["qs"].append({"n": n, "q": q["stem"], "opts": opts(q), "ans": q["ans"], "type": ty, "exp": explain(q["exp"])})
            if ty == "vocab":
                m = re.search(r"[“\"]([^”\"]+)[”\"]", q["stem"])
                sent = next((e.split(":", 1)[1].strip() for e in q["exp"] if e.startswith("Dẫn chứng")), "")
                if m:
                    out["p7vocab"].append({"n": n, "w": m[1].rstrip(",."), "syn": f"{q['en'][q['ans']]} ({q['vi'].get(q['ans']) or ''})", "note": sent})
                else:
                    NOTES.append(f"T{t} câu {n}: không thấy từ cần tìm nghĩa trong “{q['stem']}”")
        out["part7"].append(p)
        vi["p7"][rng] = {"docs": dv, "qs": {str(n): {"q": qs[n]["qvi"], "opts": ovi(qs[n])} for n in nq}}
    return out, vi, ref


# ---------------------------------------------------------------- phần nghe
item_id = lambda t, a, b=None: f"T{t:02d}-{a:02d}" + (f"-{b}" if b else "")


def listening(l):
    t = l["test"]
    qs = {int(n): q for n, q in l["qs"].items()}
    img = {int(k): v for k, v in l["images"].items()}
    items, vi = [], {}
    letters = lambda n: "ABC" if 7 <= n <= 31 else L4
    o_en = lambda n: {c: qs[n]["en"][c] for c in letters(n)}
    o_vi = lambda n: {c: qs[n]["vi"].get(c) or qs[n]["en"][c] for c in letters(n)}
    for n in range(1, 32):
        i = item_id(t, n)
        x = {"id": i, "part": 1 if n < 7 else 2, "q": n, "audio": i + ".mp3", "speakers": []}
        if n > 6:
            x["question"] = qs[n]["stem"]
        x.update(options=o_en(n), answer=qs[n]["ans"])
        if n < 7:
            x["image"] = img[n]
        items.append(x)
        w = {"options": o_vi(n), "why": curly(explain(qs[n]["exp"])) or None}
        if n > 6:
            w = {"question": qs[n]["qvi"], **w}
        vi[i] = {"qs": {str(n): w}}
    for g in l["groups"]:
        a, b = g["a"], g["b"]
        i = item_id(t, a, b)
        turns, tv = [], []
        for en, v in g["rows"]:
            m = re.match(r"^([MW]\d?):\s*(.*)$", en, re.S)
            turns.append({"s": m[1], "t": m[2]} if m else {"s": "", "t": en})
            tv.append(re.sub(r"^[MW]\d?:\s*", "", v) if m else v)
        if a > 70:  # bài nói: gộp câu quá ngắn (“Hello.”) với câu sau
            k = 0
            while k < len(turns) - 1:
                if len(turns[k]["t"].split()) < 5:
                    turns[k + 1]["t"] = turns[k]["t"] + " " + turns[k + 1]["t"]
                    tv[k + 1] = tv[k] + " " + tv[k + 1]
                    del turns[k], tv[k]
                else:
                    k += 1
        spk = list(dict.fromkeys(x["s"] for x in turns if x["s"]))
        x = {"id": i, "part": 3 if a < 71 else 4, "q": a, "group": f"{a}-{b}", "audio": i + ".mp3", "speakers": spk, "turns": turns,
             "questions": [{"q": n, "question": qs[n]["stem"], "options": o_en(n), "answer": qs[n]["ans"]} for n in range(a, b + 1)]}
        if a in img:
            x["graphic"] = img[a]
        items.append(x)
        w = {}
        for n in range(a, b + 1):
            q = qs[n]
            why = curly(explain(q["exp"])).replace("Script:", "Dẫn chứng:")
            w[str(n)] = {"question": q["qvi"], "options": o_vi(n), "why": f"Chọn ({q['ans']}) “{q['en'][q['ans']]}”.\n{why}"}
        vi[i] = {"turns": tv, "qs": w}
    return {"test": t, "items": items}, vi


def run(args):
    kind, a = args
    if kind == "r":
        import reading as m
    else:
        import listening as m
    return m.run_one(a)[0]


def main():
    imgs = at("src", "LISTENING", "img-2027")
    if len(sys.argv) == 3:
        R, L = (json.load(open(p, encoding="utf8")) for p in sys.argv[1:])
    else:
        os.makedirs(imgs, exist_ok=True)
        with Pool(5) as pool:
            res = pool.map(run, [("r", t) for t in range(1, 11)] + [("l", (t, imgs)) for t in range(1, 11)], chunksize=1)
        R, L = res[:10], res[10:]
    exact, near, kept26 = known_2026()
    chosen = keep_list()
    skipped = set()
    seen, tests, refs = set(), [], {}
    new_words, near_hit = set(), set()
    for r in R:
        o, vi, ref = reading(r, seen)
        for v in r["vocab"]:
            part = 5 if v["q"] < 131 else 6 if v["q"] < 147 else 7
            k = " ".join(v["w"].lower().split())
            dup = k in exact or bool(keys(k) & near)
            if dup and k not in exact:
                near_hit.add(k)
            ok = not dup and k in chosen
            w = word(v, f"P{part} Q{v['q']}", part, ok)
            if not dup and not ok:
                w["skip"] = 1
                skipped.add(k)
            elif dup and not keys(k) & kept26:
                w["skip"] = 1
            (o["vocab"] if ok else o["known"]).append(w)
            if ok:
                new_words.add(k)
        tests.append(o)
        refs.update(ref)
        write(at("src", "reading", "vi-2027", f"T{r['test']:02d}.json"), vi, indent=1)
    # `known` chỉ để tra từ → mỗi từ một mục cho cả bộ
    seen_known = set()
    for o in tests:
        keep = []
        for v in o["known"]:
            if v["w"].lower() not in seen_known:
                seen_known.add(v["w"].lower())
                keep.append(v)
        o["known"] = keep
    data, lv = [], {}
    for l in L:
        d, vi = listening(l)
        data.append(d)
        write(at("src", "listen", "vi-2027", f"T{l['test']:02d}.json"), vi, indent=1)
        by_q = {}
        for x in d["items"]:
            for n in range(x["q"], x["q"] + (3 if x["part"] > 2 else 1)):
                by_q[n] = x["id"]
        for v in l["vocab"]:
            k = " ".join(v["w"].lower().split())
            dup = k in exact or bool(keys(k) & near)
            if dup and k not in exact:
                near_hit.add(k)
            i = by_q[v["q"]]
            ok = not dup and k in chosen
            w = word(v, "", 1, ok)
            for f in ("src", "sourceParts", "examples"):
                w.pop(f, None)
            if dup:
                w["dup" if keys(k) & kept26 else "skip"] = 1
            elif not ok:
                w["skip"] = 1
                skipped.add(k)
            else:
                new_words.add(k)
            if not any(x["w"].lower() == k and x["pos"] == w["pos"] for x in lv.setdefault(i, [])):
                lv[i].append(w)
    write(at("src", "listen", "data-2027.json"), data, separators=(",", ":"))
    src = {
        "label": "ETS 2027", "short": "ETS 2027", "description": "10 Test · Listening & Reading",
        "vocabCount": len(new_words), "data": {"tests": tests}, "trVi": refs, "listenVocab": lv,
    }
    write(at("ets-2027-data.js"), src, "// Sinh bởi tools/toeic2027/build.py — đừng sửa tay.\n(window.ETS_COLLECTIONS||={})[\"ets-2027\"]=", ";", separators=(",", ":"))
    p6 = [q for o in tests for p in o["part6"] for q in p["qs"]]
    if chosen - new_words:
        NOTES.append(f"vocab-keep.txt có từ không thấy trong sách: {sorted(chosen - new_words)}")
    print("từ trong kho học", len(new_words), "· mới nhưng không chọn", len(skipped), "· loại vì gần trùng", len(near_hit), "· bản dịch Part 6 cho luyện dịch", sum(1 for k in refs if int(k.split("-")[1]) > 130), "/", len(p6), dict(STATS))
    print("Part 5:", dict(Counter(q["topic"] for o in tests for q in o["part5"])))
    print("Part 6:", dict(Counter(q["type"] for q in p6)))
    print("Part 7:", dict(Counter(q["type"] for o in tests for p in o["part7"] for q in p["qs"])))
    print("cụm từ", sum(len(o["phrases"]) for o in tests), "cấu trúc", sum(len(o["structures"]) for o in tests), "đồng nghĩa P7", sum(len(o["p7vocab"]) for o in tests))
    if "-v" in os.environ.get("BUILD", ""):
        print(sorted(near_hit))
    print("\n".join(NOTES))


if __name__ == "__main__":
    main()
