// Turns provider timestamps into cues. Uncertain words are flagged, never
// invented, and hand-corrected lines survive a new alignment.
import { isLabel, separate } from "./autotime.js";
const clean = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const seconds = (v) =>
  v == null || v === "" ? NaN : Number(String(v).replace(/s$/, ""));
const median = (list) => {
  const s = [...list].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : 0;
};
export const sung = (cues) =>
  cues.map((q) => q.text.trim()).filter((s) => clean(s) && !isLabel(s));

// Loudness of the recording, so words placed over silence can be questioned.
export function loudness(buffer) {
  const x = buffer.getChannelData(0),
    rate = buffer.sampleRate,
    size = Math.round(rate / 20),
    levels = [];
  for (let i = 0; i < x.length; i += size) {
    let e = 0,
      n = 0;
    for (let j = i; j < Math.min(x.length, i + size); j += 4, n++)
      e += x[j] ** 2;
    levels.push(Math.sqrt(e / Math.max(1, n)));
  }
  const loud = [...levels].sort((a, b) => a - b)[
    Math.floor(levels.length * 0.9)
  ];
  const floor = Math.max(0.0015, loud * 0.02);
  return (start, end) => {
    const a = Math.floor(start * 20),
      b = Math.max(a + 1, Math.ceil(end * 20));
    return levels.slice(a, b).every((v) => v < floor);
  };
}

// Times arrive slightly out of order now and then. Nudge, flag, carry on.
function tidy(words, duration, silent) {
  let last = 0;
  const pace = median(
    words.map((w) => (w.end - w.start) / Math.max(1, clean(w.text).length)),
  );
  const losses = words.map((w) => w.loss).filter(Number.isFinite),
    usual = median(losses),
    spread = median(losses.map((v) => Math.abs(v - usual)));
  for (const w of words) {
    const letters = Math.max(1, clean(w.text).length);
    if (!Number.isFinite(w.start)) {
      w.start = last;
      w.review = true;
    }
    if (w.start < last - 0.001 || w.start > duration) w.review = true;
    w.start = Math.min(Math.max(w.start, last), Math.max(0, duration - 0.02));
    if (!(w.end > w.start)) {
      w.end = w.start + 0.12;
      w.review = true;
    }
    w.end = Math.min(w.end, duration);
    const span = w.end - w.start;
    // Held notes are real. A word filling an instrumental break is not.
    if (span > 9) {
      w.end = w.start + 9;
      delete w.letters;
      w.review = true;
    } else if (span > 4.5) w.review = true;
    if (letters > 3 && span / letters < Math.min(0.018, pace * 0.25))
      w.review = true;
    if (
      losses.length > 8 &&
      Number.isFinite(w.loss) &&
      w.loss > usual + Math.max(6 * spread, usual * 1.5, 0.05)
    )
      w.review = true;
    if (silent?.(w.start, w.end)) w.review = true;
    last = w.start + 0.01;
  }
  words.forEach((w, i) => {
    const next = words[i + 1];
    if (next && w.end > next.start)
      w.end = Math.max(w.start + 0.01, next.start);
  });
  return words;
}
const phases = (at, start, end) =>
  at.map((t) =>
    Math.min(1, Math.max(0, (t - start) / Math.max(0.001, end - start))),
  );

// The supplied text is the script. Only its clock comes from the provider.
function onto(lines, data) {
  const target = lines.map(clean).join("");
  let marks = null;
  const chars = (data.characters ?? []).map((c) =>
    Array.isArray(c)
      ? { s: clean(String(c[0] ?? "")), start: +c[1], end: +c[2] }
      : { s: clean(String(c.text ?? "")), start: +c.start, end: +c.end },
  );
  const byLetter = [];
  for (const c of chars)
    for (let i = 0; i < c.s.length; i++) byLetter.push({ ...c, s: c.s[i] });
  if (byLetter.map((c) => c.s).join("") === target) marks = byLetter;
  const spelled = data.words.map((w) => ({
    ...w,
    s: clean(String(w.text ?? w.word ?? "")),
  }));
  if (spelled.map((w) => w.s).join("") !== target)
    throw Error(
      "The returned words differ from your lyrics. Your cues were kept.",
    );
  // Letter positions, with each word's own confidence alongside.
  const owners = spelled.flatMap((w) => Array(w.s.length).fill(w));
  marks ??= spelled.flatMap((w) => {
    const a = seconds(w.start),
      step = (seconds(w.end) - a) / Math.max(1, w.s.length);
    return Array.from(w.s, (s, i) => ({
      s,
      start: a + i * step,
      end: a + (i + 1) * step,
    }));
  });
  const exact = marks === byLetter;
  let at = 0;
  return lines.map((line) =>
    line.split(/\s+/).map((text) => {
      const n = clean(text).length;
      if (!n) return { text, bare: true };
      const own = marks.slice(at, at + n),
        from = owners.slice(at, at + n);
      at += n;
      const w = {
        text,
        start: own[0].start,
        end: own[n - 1].end,
        loss: Math.max(...from.map((o) => Number(o.loss))),
      };
      // An opening letter stranded across a break belongs with its word.
      const jump = own.findIndex(
        (c, i) => i && c.start - own[i - 1].start > 1.6,
      );
      if (exact && jump > 0 && jump <= Math.ceil(n / 3)) {
        w.start = own[jump].start - Math.min(0.12, jump * 0.05);
        w.review = true;
      }
      if (exact)
        w.letters = phases(
          own.map((c) => c.start),
          w.start,
          w.end,
        );
      return w;
    }),
  );
}

const weak =
  /^(?:a|an|the|my|your|and|or|but|to|of|in|on|at|for|with|i|i'm|is|was)$/i;
// Best line breaks over the whole song, by pause, punctuation and length.
export function phrases(words) {
  const n = words.length,
    best = new Float64Array(n + 1).fill(Infinity),
    from = new Int32Array(n + 1);
  best[0] = 0;
  for (let j = 1; j <= n; j++) {
    let chars = 0,
      inner = 0;
    for (let i = j - 1; i >= 0 && j - i <= 11; i--) {
      chars += words[i].text.length + 1;
      if (i < j - 1) {
        const gap = words[i + 1].start - words[i].end;
        if (gap > 0.55) inner += (gap - 0.35) * 3.4;
        if (/[.!?…]["')]?$/.test(words[i].text)) inner += 1.8;
        else if (/[,;:]$/.test(words[i].text)) inner += 0.35;
      }
      if (chars > 46 && j - i > 1) break;
      let cost = ((chars - 24) / 13) ** 2 + inner + 0.5;
      if (j - i === 1) cost += 0.5;
      const tail = words[j - 1],
        next = words[j];
      if (next) {
        const gap = next.start - tail.end;
        cost -= Math.min(1.4, Math.max(0, gap)) * 2.6;
        if (/[.!?…]["')]?$/.test(tail.text)) cost -= 1.5;
        else if (/[,;:]$/.test(tail.text)) cost -= 0.9;
        else if (weak.test(tail.text)) cost += 1.3;
        if (/^[A-Z]/.test(next.text) && !/^I\b/.test(next.text)) cost -= 0.6;
      }
      if (best[i] + cost < best[j]) {
        best[j] = best[i] + cost;
        from[j] = i;
      }
    }
  }
  const out = [];
  for (let j = n; j > 0; j = from[j]) out.unshift(words.slice(from[j], j));
  return out;
}
function heard(data) {
  const words = [];
  let open = false;
  for (const entry of data.words) {
    const raw = String(entry.text ?? entry.word ?? "").trim();
    // Stage directions such as [Music] or (applause) are not lyrics.
    if (
      open ||
      /^[[♪♫]/.test(raw) ||
      /^\((?:music|applause|laughter|instrumental|inaudible)/i.test(raw)
    ) {
      open = /^[[(]/.test(raw) || open ? !/[\])]\W*$/.test(raw) : false;
      continue;
    }
    if (!clean(raw)) continue;
    const start = seconds(entry.start_offset ?? entry.start),
      end = seconds(entry.end_offset ?? entry.end);
    const tokens = raw.split(/\s+/).filter(clean);
    tokens.forEach((text, i) =>
      words.push({
        text,
        start: start + ((end - start) * i) / tokens.length,
        end: start + ((end - start) * (i + 1)) / tokens.length,
        review: tokens.length > 1,
      }),
    );
  }
  // Transcribers sometimes loop on instrumentals. Long runs need a listen.
  for (let i = 0; i < words.length;) {
    let j = i;
    while (j < words.length && clean(words[j].text) === clean(words[i].text))
      j++;
    if (j - i > 7) for (let k = i; k < j; k++) words[k].review = true;
    i = j;
  }
  return words;
}

export function fit(data, { duration, cues = [], silent, keep = true }) {
  if (!Array.isArray(data?.words) || !data.words.length)
    throw Error("No timed vocals were returned.");
  const lines = sung(cues);
  let groups;
  if (lines.length) {
    groups = onto(lines, data);
    tidy(
      groups.flat().filter((w) => !w.bare),
      duration,
      silent,
    );
    // Marks without letters, like a dash, sit where the next word begins.
    const flat = groups.flat();
    for (let i = flat.length - 1; i >= 0; i--)
      if (flat[i].bare)
        flat[i].start = flat[i].end =
          flat[i + 1]?.start ?? flat[i - 1]?.end ?? 0;
  } else {
    const words = heard(data);
    if (!words.length) throw Error("No sung words were detected.");
    groups = phrases(tidy(words, duration, silent));
  }
  const out = groups.map((g) => ({
    t: g[0].start,
    text: g.map((w) => w.text).join(" "),
    review: g.some((w) => w.review),
    words: g.map(({ start, end, letters, review }) => ({
      ...(review ? { review: true } : {}),
      start,
      end,
      ...(letters ? { letters } : {}),
    })),
  }));
  if (lines.length) {
    const old = cues.filter((q) => clean(q.text) && !isLabel(q.text));
    out.forEach((q, i) => {
      const before = old[i];
      q.text = lines[i];
      for (const key of [
        "syntax",
        "accents",
        "punch",
        "code",
        "motion",
        "impact",
        "effect",
        "trick",
        "delay",
        "felt",
      ])
        if (before[key]) q[key] = before[key];
      if (!keep || !before.fixed) return;
      const d = before.t - q.t;
      q.words = before.words
        ? structuredClone(before.words)
        : q.words.map((w) => ({ ...w, start: w.start + d, end: w.end + d }));
      q.t = before.t;
      if (before.stop != null) q.stop = before.stop;
      q.fixed = true;
      q.review = false;
    });
  }
  separate(out, duration);
  // Neighbors give way so a kept line never overlaps the next one.
  out.forEach((q, i) => {
    const end = out[i + 1]?.t ?? duration;
    q.words.forEach((w, j) => {
      const floor = j ? q.words[j - 1].start + 0.01 : q.t;
      w.start = Math.min(Math.max(w.start, floor), Math.max(floor, end - 0.01));
      w.end = Math.min(
        Math.max(w.end, w.start + 0.01),
        Math.max(end, w.start + 0.01),
      );
    });
    if (q.words.length) q.words[0].start = q.t;
  });
  return out;
}
