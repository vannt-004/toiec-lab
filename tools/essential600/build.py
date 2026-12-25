"""Sinh essential-600-data.js (window.ETS_COLLECTIONS["essential-600"]) cho bộ 600 Essential Words.

    py -X utf8 tools/essential600/build.py

Nguồn (đều nằm trong thư mục này):
    reading.json      câu hỏi Part 5/6/7 của 50 bài và 10 bài ôn tập, kèm giải thích
    vocab.json        600 mục từ: định nghĩa, 2 câu ví dụ, họ từ trong sách
    vocab1–3.txt      cấp độ, nghĩa, bản dịch ví dụ 1, phiên âm (sửa ở đây)
    ex2-a/b.txt       cụm từ hay gặp + bản dịch ví dụ 2
Phiên âm còn thiếu lấy từ các bộ đã có. Bản dịch câu Part 5 lấy từ src/reading/vi-600.
Phần nghe: src/listen/data-600.json, src/listen/vi-600, src/LISTENING/{audio,img,words}-600.
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
read = lambda p: p.read_text(encoding="utf8")


def ipa_index():
    """Phiên âm có sẵn: ưu tiên ETS 2027 (soạn sau), rồi các bộ khác."""
    out = {}
    for f in ("ets-2027-data.js", "ets-2026-data.js", "collections-data.js"):
        for w, ipa in re.findall(r'"w":"([^"]+)","pos":"[^"]*","ipa":"(/[^"]+/)"', read(ROOT / f)):
            out.setdefault(w.lower(), ipa)
    return out


def notes():
    """{(bài, thứ tự): [từ, cấp độ, nghĩa, dịch ví dụ 1, phiên âm?]}"""
    out, lesson = {}, 0
    for k in "123":
        i = 0
        for line in read(HERE / f"vocab{k}.txt").splitlines():
            if not line or line.startswith("# "):
                continue
            if line[0] == "#":
                lesson, i = int(line[1:]), 0
                continue
            i += 1
            out[lesson, i] = line.split("|")
    return out


def second():
    out = {}
    for k in "ab":
        for line in read(HERE / f"ex2-{k}.txt").splitlines():
            if line.strip():
                key, col, vi = line.split("|")
                out[tuple(map(int, key.split(".")))] = (col.strip(), vi.strip())
    return out


def main():
    tests = json.loads(read(HERE / "reading.json"))
    ipa, note, ex2 = ipa_index(), notes(), second()
    by_test = {t["test"]: t for t in tests}
    for t in tests:
        t.update(vocab=[], known=[], phrases=[], patterns=[], structures=[], p7vocab=[])
        t.setdefault("part7", [])
    sounds, missing = {}, []
    for v in json.loads(read(HERE / "vocab.json")):
        key = (v["L"], v["i"])
        n = note[key]
        assert n[0] == v["w"], (key, n[0], v["w"])
        col, vi2 = ex2[key]
        m = re.match(r"^(.*?)\s*\((.*)\)\.?$", col)
        src = f"Bài {v['L']}"
        w = {
            "w": v["w"], "pos": v["pos"], "ipa": n[4] if len(n) > 4 else ipa.get(v["w"].lower(), ""), "vi": n[2],
            "ex": v["ex"], "exVi": n[3], "cefr": n[1], "fam": v["fam"], "en": v["en"],
            "col": [[m[1], m[2]]] if m else [[col, ""]], "src": src, "sourceParts": [5],
            "examples": [{"ex": v["ex"], "vi": n[3], "src": src}, {"ex": v["ex2"], "vi": vi2, "src": src}],
        }
        if not w["ipa"]:
            missing.append(v["w"])
        by_test[v["L"]]["vocab"].append({k: x for k, x in w.items() if x})
        # trang "Cụm từ": mỗi từ một cụm hay gặp, kèm câu ví dụ của từ đó
        if m:
            by_test[v["L"]]["phrases"].append({"en": m[1], "vi": m[2], "ex": v["ex"]})
        name = f"{v['L']:02d}-{v['i']:02d}"
        if (ROOT / f"src/LISTENING/words-600/{name}.mp3").exists():
            sounds.setdefault(v["w"].lower(), name)
    refs = {}
    for t in tests:
        f = ROOT / f"src/reading/vi-600/T{t['test']:02d}.json"
        if f.exists():
            for n, x in json.loads(read(f))["p5"].items():
                refs[f"{t['test']}-{n}"] = x["q"]
    words = {w["w"].lower() for t in tests for w in t["vocab"]}
    src = {
        "label": "600 Essential Words", "short": "600 từ TOEIC", "description": "50 bài theo chủ đề + 10 bài ôn tập",
        "unit": "Bài", "vocabCount": len(words), "data": {"tests": tests}, "trVi": refs, "listenVocab": {}, "wordAudio": sounds,
    }
    (ROOT / "essential-600-data.js").write_text(
        '// Sinh bởi tools/essential600/build.py — đừng sửa tay.\n(window.ETS_COLLECTIONS||={})["essential-600"]='
        + json.dumps(src, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf8", newline="\n")
    print(f"{len(tests)} bài, {len(words)} từ, {len(sounds)} từ có bản ghi âm, {len(refs)} câu Part 5 có bản dịch; thiếu phiên âm: {missing}")


main()
