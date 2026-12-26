// Listens to a song once and answers questions about any moment of it: how loud,
// where the kick lands, which part this is, how far along the journey has come.
// Everything returned is a pure function of time.
import { clamp, ease, mix } from "../glyphs.js";
import { actsOf } from "./triggers.js";

const rate = 100;
// Four loudness curves, one value every hundredth of a second.
function curves(sound) {
  const n = sound.numberOfChannels ?? 1,
    a = sound.getChannelData(0),
    b = n > 1 ? sound.getChannelData(1) : a,
    hop = Math.round(sound.sampleRate / rate),
    count = Math.floor(a.length / hop);
  const cut = (f) => 1 - Math.exp((-2 * Math.PI * f) / sound.sampleRate);
  const k1 = cut(120),
    k2 = cut(700),
    k3 = cut(5200);
  const all = new Float32Array(count),
    low = new Float32Array(count),
    mid = new Float32Array(count),
    high = new Float32Array(count);
  let l1 = 0,
    l2 = 0,
    m1 = 0,
    h1 = 0;
  for (let i = 0, j = 0; i < count; i++) {
    let e = 0,
      el = 0,
      em = 0,
      eh = 0;
    for (const end = j + hop; j < end; j++) {
      const x = (a[j] + b[j]) * 0.5;
      l1 += k1 * (x - l1);
      l2 += k1 * (l1 - l2);
      m1 += k2 * (x - m1);
      h1 += k3 * (x - h1);
      const m = h1 - m1,
        h = x - h1;
      e += x * x;
      el += l2 * l2;
      em += m * m;
      eh += h * h;
    }
    all[i] = Math.log10(e / hop + 1e-7);
    low[i] = Math.log10(el / hop + 1e-7);
    mid[i] = Math.log10(em / hop + 1e-7);
    high[i] = Math.log10(eh / hop + 1e-7);
  }
  return { all, low, mid, high, count };
}
const sorted = (x) => Float32Array.from(x).sort();
const at = (s, q) => s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0;
function smooth(x, half) {
  const out = new Float32Array(x.length);
  let sum = 0,
    n = 0;
  for (let i = -half; i < x.length; i++) {
    if (i + half < x.length) ((sum += x[i + half]), n++);
    if (i - half - 1 >= 0) ((sum -= x[i - half - 1]), n--);
    if (i >= 0) out[i] = sum / n;
  }
  return out;
}
// Moments where a band jumps, with how hard.
function onsets(x, gap, sense) {
  const flux = new Float32Array(x.length);
  for (let i = 3; i < x.length; i++)
    flux[i] = Math.max(0, x[i] - (x[i - 2] + x[i - 3]) / 2);
  const mean = smooth(flux, 60),
    top = Math.max(0.12, at(sorted(flux), 0.985)),
    floor = at(sorted(x), 0.3),
    out = [];
  for (let i = 4; i < x.length - 4; i++) {
    const v = flux[i];
    if (
      v < top * 0.3 ||
      v < mean[i] * sense ||
      v < flux[i - 1] ||
      v <= flux[i + 1] ||
      x[i + 1] < floor
    )
      continue;
    const last = out.at(-1);
    if (last && i - last[0] < gap) {
      if (v > last[1]) out[out.length - 1] = [i, v];
      continue;
    }
    out.push([i, v]);
  }
  return out.map(([i, v]) => [i / rate, clamp(0.35 + (0.65 * v) / top)]);
}
// How a list of hits rings out at a moment.
function ringing(list, t, decay) {
  let lo = 0,
    hi = list.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (list[m][0] <= t) lo = m + 1;
    else hi = m;
  }
  let out = 0;
  for (let i = lo - 1; i >= Math.max(0, lo - 3); i--) {
    const age = t - list[i][0];
    out = Math.max(
      out,
      list[i][1] * Math.min(1, age / 0.012 + 0.35) * Math.exp(-age * decay),
    );
  }
  return out;
}

const plain = (s) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .trim();
const isSung = (q) => /[\p{L}\p{N}]/u.test(q.text);
const lineEnd = (q, next, duration) =>
  Math.min(
    q.stop ?? Infinity,
    q.words?.at(-1)?.end ?? Infinity,
    next ?? duration,
  );

// ---- The parts of a song
function partsFromSound(c, bars, bar, cues, duration, repeated) {
  const n = bars.length - 1;
  const mean = (x, a, b) => {
    let s = 0;
    const i0 = Math.max(0, Math.floor(a * rate)),
      i1 = Math.max(i0 + 1, Math.min(x.length, Math.floor(b * rate)));
    for (let i = i0; i < i1; i++) s += 10 ** x[i];
    return Math.log10(s / (i1 - i0) + 1e-8);
  };
  const scale = (list) => {
    const s = sorted(list),
      hi = at(s, 0.93),
      lo = Math.min(at(s, 0.08), hi - 0.55);
    return list.map((v) => clamp((v - lo) / (hi - lo)));
  };
  const rows = Array.from({ length: n }, (_, i) => [bars[i], bars[i + 1]]);
  const loud = scale(rows.map(([a, b]) => mean(c.all, a, b))),
    low = scale(rows.map(([a, b]) => mean(c.low, a, b))),
    high = scale(rows.map(([a, b]) => mean(c.high, a, b)));
  const power = loud.map((v, i) => 0.5 * v + 0.33 * low[i] + 0.17 * high[i]);
  const span = Math.max(2, Math.min(4, Math.round(8 / bar)));
  const avg = (x, a, b) => {
    a = Math.max(0, a);
    b = Math.min(n, b);
    let s = 0;
    for (let i = a; i < b; i++) s += x[i];
    return s / Math.max(1, b - a);
  };
  // Where the bars after differ most from the bars before.
  const change = power.map((_, i) =>
    i < 1 || i > n - 1
      ? 0
      : Math.abs(avg(power, i, i + span) - avg(power, i - span, i)) +
        0.4 * Math.abs(avg(low, i, i + span) - avg(low, i - span, i)) +
        0.25 * Math.abs(avg(high, i, i + span) - avg(high, i - span, i)),
  );
  const cuts = [];
  const least = Math.max(2, Math.round(7 / bar));
  for (const [i, v] of change
    .map((v, i) => [i, v])
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])) {
    if (v < 0.17 || cuts.length > 18) break;
    if (i >= 2 && n - i >= 2 && cuts.every((k) => Math.abs(k - i) >= least))
      cuts.push(i);
  }
  cuts.sort((a, b) => a - b);
  const edges = [0, ...cuts, n];
  const out = edges.slice(0, -1).map((a, k) => {
    const b = edges[k + 1],
      half = (a + b) >> 1;
    return {
      from: bars[a],
      to: bars[b],
      level: avg(power, a, b),
      low: avg(low, a, b),
      rise: avg(power, half, b) - avg(power, a, half),
    };
  });
  return named(out, cues, duration, repeated);
}
function named(parts, cues, duration, repeated) {
  const sung = cues.filter(isSung),
    first = sung[0]?.t ?? Infinity,
    last = sung.at(-1),
    ended = last ? lineEnd(last, null, duration) : Infinity;
  const share = (p) => {
    const lines = sung.filter((q) => q.t >= p.from - 0.4 && q.t < p.to - 0.4);
    return lines.length
      ? lines.filter((q) => repeated.has(plain(q.text))).length / lines.length
      : 0;
  };
  for (const p of parts) p.again = share(p);
  const weight = (p) => p.level + 0.12 * p.low + 0.16 * p.again;
  const top = Math.max(...parts.map(weight));
  parts.forEach((p, i) => {
    const was = parts[i - 1];
    p.type =
      weight(p) >= top - 0.14 && (i || parts.length === 1)
        ? "drop"
        : was?.type === "drop" && p.level < was.level - 0.12
          ? "breakdown"
          : "verse";
  });
  if (!parts.some((p) => p.type === "drop"))
    parts.reduce((a, b) => (weight(b) > weight(a) ? b : a)).type = "drop";
  const head = parts[0],
    tail = parts.at(-1);
  if (parts.length > 1 && (head.type !== "drop" || head.to <= first)) {
    if (head.level < top - 0.2 || head.to <= first + 0.5) head.type = "intro";
  }
  if (
    parts.length > 2 &&
    (tail.from >= ended - 1 || tail.level < top - 0.25) &&
    tail.to - tail.from < duration * 0.3
  )
    tail.type = "outro";
  // The run-up to a big part.
  parts.forEach((p, i) => {
    const next = parts[i + 1];
    if (
      next?.type === "drop" &&
      p.type !== "drop" &&
      p.type !== "intro" &&
      (p.rise > 0.04 || p.to - p.from < 18)
    )
      p.type = "build";
  });
  // Long parts before a drop build only in their last stretch.
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p.type !== "build" || p.to - p.from < 20) continue;
    const cut = p.to - Math.min(16, (p.to - p.from) / 2);
    parts.splice(i, 1, { ...p, to: cut, type: "verse" }, { ...p, from: cut });
    i++;
  }
  return parts;
}
// Without a recording the lyrics tell where the parts are.
function partsFromWords(cues, duration, repeated) {
  const sung = cues.filter(isSung);
  if (sung.length < 4) {
    const plan = [
      [0, "intro", 0.25],
      [0.09, "verse", 0.5],
      [0.27, "build", 0.65],
      [0.35, "drop", 0.95],
      [0.55, "breakdown", 0.35],
      [0.66, "build", 0.65],
      [0.74, "drop", 1],
      [0.92, "outro", 0.25],
    ];
    return plan.map(([a, type, level], i) => ({
      from: a * duration,
      to: (plan[i + 1]?.[0] ?? 1) * duration,
      type,
      level,
      low: level,
      rise: 0,
      again: 0,
    }));
  }
  const gaps = sung.slice(1).map((q, i) => q.t - sung[i].t),
    usual = at(sorted(gaps), 0.5);
  const parts = [];
  if (sung[0].t > 3)
    parts.push({ from: 0, to: sung[0].t, level: 0.25, low: 0.2, rise: 0 });
  let from = sung[0].t,
    kind = null;
  const close = (to) => {
    if (to - from < 1) return;
    parts.push({
      from,
      to,
      level: kind ? 0.92 : 0.55,
      low: kind ? 0.9 : 0.5,
      rise: 0,
    });
    from = to;
  };
  // A single repeated line inside a verse is not a chorus.
  const again = sung.map((q) => repeated.has(plain(q.text)));
  const calm = again.map(
    (v, i) => +v + +(again[i - 1] ?? v) + +(again[i + 1] ?? v) >= 2,
  );
  sung.forEach((q, i) => {
    if (kind === null) kind = calm[i];
    else if (calm[i] !== kind && q.t - from > 6) {
      close(q.t);
      kind = calm[i];
    }
    const over = lineEnd(q, sung[i + 1]?.t, duration),
      next = sung[i + 1]?.t ?? duration;
    if (next - over > Math.max(8, usual * 2.2) && i < sung.length - 1) {
      close(over);
      parts.push({ from: over, to: next, level: 0.4, low: 0.4, rise: 0.1 });
      from = next;
      kind = null;
    }
  });
  const ended = lineEnd(sung.at(-1), null, duration);
  close(duration - ended > 3 ? ended : duration);
  if (duration - ended > 3)
    parts.push({ from: ended, to: duration, level: 0.2, low: 0.2, rise: 0 });
  return named(parts, cues, duration, repeated);
}

// The second edition never stays in one part for most of a song. Lyrics without a
// chorus to find get the shape most songs have, cut where lines begin, and what
// runs on for long is cut where a line begins.
const shape = [
  [0, "intro", 0.25],
  [0.08, "verse", 0.5],
  [0.25, "build", 0.65],
  [0.32, "drop", 0.92],
  [0.46, "verse", 0.52],
  [0.6, "breakdown", 0.35],
  [0.68, "build", 0.65],
  [0.74, "drop", 1],
  [0.93, "outro", 0.25],
];
function paced(parts, cues, duration) {
  const starts = cues.filter(isSung).map((q) => q.t),
    line = (t) => {
      const q = starts.reduce(
        (a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a),
        Infinity,
      );
      return Math.abs(q - t) < 5 ? q : t;
    };
  const most = Math.max(...parts.map((p) => p.to - p.from));
  if (duration > 40 && most > duration * 0.5) {
    const edges = shape.map(([u], i) => (i ? line(u * duration) : 0));
    return shape
      .map(([, type, level], i) => ({
        from: edges[i],
        to: edges[i + 1] ?? duration,
        type,
        level,
        low: level,
        rise: 0,
        again: 0,
      }))
      .filter((p) => p.to - p.from > 0.5);
  }
  return parts.flatMap((p) => {
    const n = Math.floor((p.to - p.from) / 34);
    if (n < 2) return [p];
    const edges = Array.from({ length: n + 1 }, (_, i) =>
      i % n ? line(mix(p.from, p.to, i / n)) : i ? p.to : p.from,
    );
    return edges
      .slice(1)
      .map((to, i) => ({ ...p, from: edges[i], to }))
      .filter((q) => q.to - q.from > 0.5);
  });
}

const known = new WeakMap(),
  loose = new Map();
export function study({ sound, cues, duration, grid, kind, arc = false }) {
  const real = sound?.getChannelData ? sound : null;
  const key =
    (arc ? "arc|" : "") +
    duration.toFixed(2) +
    "|" +
    grid.bpm +
    "|" +
    grid.origin +
    "|" +
    kind +
    "|" +
    cues
      .map(
        (q) =>
          q.t.toFixed(2) +
          q.text +
          (q.accents ? JSON.stringify(q.accents) : "") +
          (q.felt ? JSON.stringify(q.felt) : "") +
          (q.words ? q.words.at(-1)?.end.toFixed(1) : ""),
      )
      .join("\n");
  let shelf = loose;
  if (real) {
    shelf = known.get(real);
    if (!shelf) known.set(real, (shelf = new Map()));
  }
  let out = shelf.get(key);
  if (!out) {
    if (shelf.size > 6) shelf.clear();
    // The heavy part does not depend on the lyrics.
    if (real && !shelf.curves) shelf.curves = prepare(real);
    shelf.set(
      key,
      (out = build(shelf.curves, { cues, duration, grid, kind, key, arc })),
    );
  }
  return out;
}
function prepare(sound) {
  const c = curves(sound);
  const soft = smooth(
    c.all.map((v) => 10 ** v),
    55,
  ).map((v) => Math.log10(v + 1e-7));
  const s = sorted(soft),
    hi = at(s, 0.95),
    lo = Math.min(at(s, 0.1), hi - 1);
  c.level = soft.map((v) => clamp((v - lo) / (hi - lo)));
  const bass = smooth(c.low, 4),
    bs = sorted(bass),
    bh = at(bs, 0.95),
    bl = Math.min(at(bs, 0.2), bh - 1);
  c.bass = bass.map((v) => clamp((v - bl) / (bh - bl)));
  c.kicks = onsets(c.low, 14, 2.1);
  c.snares = onsets(c.mid, 16, 2.4);
  c.hats = onsets(c.high, 7, 1.7);
  return c;
}
const read = (x, t) => {
  const p = t * rate,
    i = Math.floor(p);
  if (i < 0) return x[0] ?? 0;
  if (i >= x.length - 1) return x.at(-1) ?? 0;
  return x[i] + (x[i + 1] - x[i]) * (p - i);
};

function build(c, { cues, duration, grid, kind, key, arc }) {
  const beat = 60 / grid.bpm,
    sung = cues.filter(isSung);
  const seen = new Map();
  for (const q of sung)
    seen.set(plain(q.text), (seen.get(plain(q.text)) ?? 0) + 1);
  const repeated = new Set([...seen].filter(([, n]) => n > 1).map(([s]) => s));
  // Bars of four beats, or two seconds where the tempo makes little sense.
  const bar = beat * (beat < 0.42 ? 8 : 4);
  const bars = [0];
  const start = grid.origin - Math.ceil(grid.origin / bar) * bar;
  for (let t = start + bar; t < duration - bar * 0.5; t += bar)
    if (t > bar * 0.5) bars.push(t);
  bars.push(duration);
  const heard = c && bars.length > 5,
    found = heard
      ? partsFromSound(c, bars, bar, cues, duration, repeated)
      : partsFromWords(cues, duration, repeated),
    parts = arc && !heard ? paced(found, cues, duration) : found;
  const peak = parts
    .filter((p) => p.type === "drop")
    .reduce((a, b) =>
      b.level * Math.min(1, (b.to - b.from) / 8) >
      a.level * Math.min(1, (a.to - a.from) / 8)
        ? b
        : a,
    );
  const partAt = (t) => parts.findLast((p) => p.from <= t) ?? parts[0];
  const feel = {
    intro: 0.18,
    verse: 0.5,
    build: 0.62,
    drop: 1,
    breakdown: 0.32,
    outro: 0.16,
  };
  // The level of a part, easing over its edge.
  const partLevel = (t) => {
    const i = parts.indexOf(partAt(t)),
      p = parts[i],
      was = parts[i - 1] ?? p;
    let v = feel[p.type];
    if (p.type === "build")
      v = mix(0.42, 0.86, ease((t - p.from) / (p.to - p.from)));
    if (p.type === "drop" && p !== peak) v = 0.9;
    const f = clamp((t - p.from) / (p.type === "drop" ? 0.12 : 1.6));
    const before =
      was.type === "build" ? 0.86 : was.type === "drop" ? 0.95 : feel[was.type];
    return mix(before, v, ease(f));
  };
  const energy = (t) =>
    c ? 0.55 * read(c.level, t) + 0.45 * partLevel(t) : partLevel(t);
  // Hits, from the recording or from the beat grid.
  const beats = (t) => (t - grid.origin) / beat;
  const swing = (t, every, offset, decay) => {
    const b = beats(t) - offset,
      age = (((b % every) + every) % every) * beat;
    return Math.exp(-age * decay) * Math.min(1, age / 0.012 + 0.35);
  };
  const kick = (t) =>
    c ? ringing(c.kicks, t, 7) : swing(t, 1, 0, 7) * mix(0.35, 1, partLevel(t));
  const snare = (t) =>
    c
      ? ringing(c.snares, t, 9)
      : swing(t, 2, 1, 9) * mix(0.15, 0.95, partLevel(t));
  const hat = (t) =>
    c
      ? ringing(c.hats, t, 16)
      : swing(t, 0.5, 0.25, 16) * mix(0.1, 0.8, partLevel(t));
  const bass = (t) =>
    c ? read(c.bass, t) : clamp(0.25 + 0.75 * kick(t)) * partLevel(t);
  // Sung words, as a level that swells and lets go.
  const words = sung.flatMap((q) => q.words ?? []);
  const voice = (t) => {
    let i = words.length;
    let lo = 0;
    while (lo < i) {
      const m = (lo + i) >> 1;
      if (words[m].start <= t) lo = m + 1;
      else i = m;
    }
    let v = 0;
    for (let k = lo - 1; k >= Math.max(0, lo - 3); k--) {
      const w = words[k],
        age = t - w.start,
        past = t - w.end;
      v = Math.max(
        v,
        Math.min(1, age / 0.06) * (past > 0 ? Math.exp(-past * 4) : 1),
      );
    }
    return v;
  };
  const drops = parts.filter((p) => p.type === "drop").map((p) => p.from);
  const dropAge = (t) => {
    const at = drops.findLast((d) => d <= t);
    return at === undefined ? 1e3 : t - at;
  };
  const acts = actsOf(cues, duration);

  // ---- The journey. It leaves once the world has opened and arrives before the
  // last sound, faster where the music pushes.
  const short = Math.min(1, duration / 27);
  const open = 1.2 * short,
    opened = 3.3 * short,
    depart = 3.6 * short;
  const arrive =
    duration - Math.max(2.4 * short, Math.min(9, duration * 0.045));
  const steps = Math.max(40, Math.ceil((arrive - depart) * 10)),
    way = new Float32Array(steps + 1);
  let sum = 0;
  for (let i = 1; i <= steps; i++) {
    const t = depart + ((i - 0.5) / steps) * (arrive - depart),
      left = arrive - t;
    const e = energy(t),
      push = acts.level("drive", t) * 0.9 + acts.level("fly", t) * 0.5;
    const speed =
      (0.42 + 1.15 * e * e + push) *
      ease((t - depart) / Math.min(2.2, (arrive - depart) * 0.12) + 0.08) *
      ease(left / Math.min(3.5, (arrive - depart) * 0.2) + 0.03);
    sum += speed;
    way[i] = sum;
  }
  for (let i = 0; i <= steps; i++) way[i] /= sum || 1;
  const trip = (t) => {
    const p = clamp((t - depart) / (arrive - depart)) * steps,
      i = Math.min(steps - 1, Math.floor(p));
    return way[i] + (way[i + 1] - way[i]) * (p - i);
  };
  // When the traveller passes a place on the way.
  const when = (s) => {
    if (s <= 0) return depart;
    let lo = 0,
      hi = steps;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (way[m] < s) lo = m + 1;
      else hi = m;
    }
    const a = way[Math.max(0, lo - 1)],
      b = way[lo],
      f = b > a ? (s - a) / (b - a) : 0;
    return depart + ((Math.max(0, lo - 1) + f) / steps) * (arrive - depart);
  };
  return {
    key,
    kind,
    heard: !!c,
    duration,
    beat,
    parts,
    peak,
    drops,
    partAt,
    partLevel,
    energy,
    kick,
    snare,
    hat,
    bass,
    voice,
    beats,
    dropAge,
    acts,
    open,
    opened,
    depart,
    arrive,
    short,
    trip,
    when,
    kicks: c?.kicks,
    snares: c?.snares,
  };
}
