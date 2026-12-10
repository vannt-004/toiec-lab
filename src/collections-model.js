export const wordIdentity = (value) =>
  String(value || "")
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ");
export function sharedWordIndex(sources) {
  const index = new Map();
  for (const source of sources) {
    const seen = new Set();
    for (const test of source.data?.tests || [])
      for (const word of test.vocab || []) {
        const key = wordIdentity(word.w);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        if (!index.has(key)) index.set(key, []);
        index
          .get(key)
          .push({
            id: source.id,
            label: source.label,
            short: source.short || source.label,
          });
      }
  }
  return new Map([...index].filter(([, sources]) => sources.length > 1));
}
export function sourceCounts(data) {
  const tests = data?.tests || [];
  return {
    tests: tests.map((t) => t.test),
    vocabulary: new Set(
      tests.flatMap((t) => (t.vocab || []).map((v) => wordIdentity(v.w))),
    ).size,
    questions: tests.reduce(
      (n, t) =>
        n +
        (t.part5 || []).length +
        (t.part6 || []).flatMap((g) => g.qs || []).length +
        (t.part7 || []).flatMap((g) => g.qs || []).length,
      0,
    ),
  };
}
