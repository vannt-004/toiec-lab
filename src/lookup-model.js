export const normalizeTerm = (value) =>
  String(value || "")
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
    .replace(/\s+/g, " ");
export function searchLibrary(query, words) {
  const term = normalizeTerm(query);
  if (!term) return { term, exact: [], related: [] };
  const exact = words.filter((w) => normalizeTerm(w.w) === term);
  const variants = new Set();
  if (term.endsWith("ies")) variants.add(term.slice(0, -3) + "y");
  if (term.endsWith("s") && !/(ss|us|is)$/.test(term)) {
    variants.add(term.slice(0, -1));
    if (term.endsWith("es")) variants.add(term.slice(0, -2));
  }
  const related = exact.length
    ? []
    : words
        .filter(
          (w) =>
            normalizeTerm(w.w).includes(term) ||
            variants.has(normalizeTerm(w.w)) ||
            normalizeTerm(w.vi).includes(term),
        )
        .slice(0, 8);
  return { term, exact, related };
}
export async function lookupTerm(query, words, { translate, signal } = {}) {
  const found = searchLibrary(query, words);
  if (found.exact.length)
    return { ...found, source: "library", word: found.exact[0] };
  if (!translate) return { ...found, source: "missing" };
  const translation = await translate(found.term, { signal });
  return { ...found, source: "translation", translation };
}
const cache = new Map();
export async function translateOnline(term, { signal, fetcher = fetch } = {}) {
  if (!term || new TextEncoder().encode(term).length > 480)
    throw Error("Nhập từ hoặc cụm từ ngắn (tối đa 480 byte).");
  if (cache.has(term)) return cache.get(term);
  const url = new URL("https://api.mymemory.translated.net/get");
  url.searchParams.set("q", term);
  url.searchParams.set("langpair", "en|vi");
  const response = await fetcher(url, { signal });
  if (!response.ok) throw Error("Dịch vụ dịch đang bận. Hãy thử lại sau.");
  const data = await response.json();
  if (Number(data.responseStatus) !== 200 || !data.responseData?.translatedText)
    throw Error(data.responseDetails || "Dịch vụ chưa trả về bản dịch.");
  const value = data.responseData.translatedText;
  if (/MYMEMORY WARNING|QUOTA|LIMIT EXCEEDED/i.test(value))
    throw Error("Dịch vụ đã đạt giới hạn miễn phí. Hãy thử lại sau.");
  cache.set(term, value);
  return value;
}
