// Gliss exports { words: [...] }. Also accept ElevenLabs and Gemini offsets.
function seconds(w, key) {
  const v = w[key + "_ms"] ?? w[key + "Ms"];
  if (v != null) return Number(v) / 1000;
  const raw =
    w[key] ??
    w[key + "_time"] ??
    w[key + "Time"] ??
    w[key + "_offset"] ??
    w.timestamp?.[key === "start" ? 0 : 1];
  if (raw == null || raw === "") return NaN;
  return Number(String(raw).replace(/s$/, ""));
}
const clean = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
export function importTiming(input, duration, lyrics = [], strict = false) {
  const data = typeof input === "string" ? JSON.parse(input) : input;
  const list = Array.isArray(data)
    ? data
    : (data?.words ?? data?.word_timestamps ?? data?.lines);
  if (!Array.isArray(list) || !list.length)
    throw Error("Expected JSON with a non-empty words array.");
  let groups = [],
    words = [],
    line = [];
  function finish() {
    if (line.length) groups.push(line);
    line = [];
  }
  for (const entry of list) {
    if (Array.isArray(entry.words)) finish();
    for (const w of entry.words ?? [entry]) {
      const raw = String(w.word ?? w.text ?? w.token ?? "");
      if (!raw.trim()) {
        if (raw.includes("\n")) finish();
        continue;
      }
      let start = seconds(w, "start"),
        end = seconds(w, "end");
      if (
        !Number.isFinite(start) ||
        start < 0 ||
        start >= duration ||
        start < (words.at(-1)?.start ?? 0)
      )
        throw Error(
          "Word " +
            (words.length + 1) +
            " has an invalid start. Check the recording and timestamps.",
        );
      if (Number.isNaN(end)) end = Math.min(start + 0.45, duration);
      if (end < start || end > duration + 0.5)
        throw Error("Invalid word end. Check the track length.");
      if (
        raw.startsWith("\n") ||
        (line.length &&
          (start - line.at(-1).end > 0.8 ||
            line.length >= 8 ||
            w.line_id !== line.at(-1).id))
      )
        finish();
      const tokens = raw.trim().split(/\s+/);
      for (const [i, text] of tokens.entries()) {
        const step = (end - start) / tokens.length;
        const item = {
          text,
          start: start + i * step,
          end: Math.min(duration, start + (i + 1) * step),
          id: w.line_id,
          review: tokens.length > 1 || end === start || w.confidence < 0.6,
        };
        words.push(item);
        line.push(item);
      }
      if (raw.endsWith("\n") || /[.!?]$/.test(raw.trim())) finish();
    }
    if (entry.words) finish();
  }
  finish();
  if (!words.length) throw Error("No timed words found.");
  const supplied = lyrics.map((x) => x.trim()).filter(Boolean);
  if (
    supplied.length &&
    clean(supplied.join("")) === clean(words.map((w) => w.text).join(""))
  ) {
    // Map contractions and split tokens by character range, keeping pasted spelling.
    let at = 0,
      idx = 0;
    const spans = words.map((w) => {
      const left = at;
      at += clean(w.text).length;
      return { ...w, left, right: at };
    });
    at = 0;
    groups = supplied.map((s) =>
      s.split(/\s+/).map((text) => {
        while (idx < spans.length - 1 && spans[idx].right <= at) idx++;
        const a = spans[idx],
          left = at;
        at += clean(text).length;
        while (idx < spans.length - 1 && spans[idx].right < at) idx++;
        const b = spans[idx];
        const pos = (w, n) =>
          w.start +
          ((w.end - w.start) * (n - w.left)) / Math.max(1, w.right - w.left);
        return {
          text,
          start: pos(a, left),
          end: pos(b, at),
          review: a.review || b.review || left !== a.left || at !== b.right,
        };
      }),
    );
  } else if (strict)
    throw Error("Returned words differ from your lyrics. Original cues kept.");
  return groups.map((g) => ({
    t: g[0].start,
    text: g.map((w) => w.text).join(" "),
    review: g.some((w) => w.review),
    words: g.map(({ start, end }) => ({ start, end })),
  }));
}
