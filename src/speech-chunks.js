// Tách một câu thoại / đoạn văn thành từng câu để đọc lần lượt (giọng đọc) và diễn từng bước (sân khấu).
// Không cắt sau chữ viết tắt: Mr. / Ms. / Dr. / St. / a.m. / P.M. / chữ cái đầu tên (J. Smith)...
const ABBR = /(?:\b(?:Mr|Ms|Mrs|Dr|St|Jr|Sr|Inc|Co|Ltd|No|vs|etc|approx|dept|Ave|Rd)\.|\b[A-Za-z]\.)["”’)]?$/;

export function chunksOf(text) {
  const parts = String(text || "")
    .split(/\n+|(?<=[.!?]["”’)]?)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const out = [];
  let buf = "";
  parts.forEach((p, i) => {
    buf = buf ? `${buf} ${p}` : p;
    if (i < parts.length - 1 && ABBR.test(buf) && !/etc\.$/.test(buf)) return;
    out.push(buf);
    buf = "";
  });
  if (buf) out.push(buf);
  return out.length ? out : [String(text || "")];
}
