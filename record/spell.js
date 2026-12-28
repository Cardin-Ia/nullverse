// Words become things. Reads every line with the library, works out what
// appears when, and builds it: it rises out of the ground as the word is sung,
// stands in the town for a few seconds and stays on as something small.
import { TAU, blend, clamp, ease, hash, pool, settle, soft } from "./space.js";
import { finds, library } from "./lexicon.js";
import { group } from "./group.js";
import { lifted } from "./terrain.js";
import { shows } from "./shows.js";

// How loudly the scene answers. big: size, stay: seconds, every: least time
// between two things, low: words that tell less than this are left alone.
export const strengths = {
  Subtle: { big: 0.72, stay: 2.6, every: 2.6, low: 0.45, show: 0.6, most: 2 },
  Normal: { big: 1, stay: 3.8, every: 0.16, low: 0, show: 0.92, most: 4 },
  Maximum: { big: 1.22, stay: 5.4, every: 0, low: 0, show: 1, most: 5 },
};
// Shows that change a lot take a little longer to go.
const linger = {
  tide: 2.2,
  flood: 2,
  frost: 1.8,
  snow: 1.8,
  knit: 1.8,
  city: 1.6,
  fire: 0.6,
  rain: 1,
  hush: -1.4,
  dark: -1,
  spot: 0.4,
  shatter: -1,
  boom: -1.6,
  hit: -2,
  glitch: -2.6,
  blur: -1,
  flashes: -1,
  shout: -1.6,
  fall: -1.4,
  redden: -0.6,
};
const busy = new Set([
  "dark",
  "spot",
  "hush",
  "drain",
  "fade",
  "redden",
  "blur",
  "night",
]);

const read = new Map();
export function spellOf(cues, want) {
  const key =
    want.onWords +
    JSON.stringify(want.pins ?? {}) +
    cues
      .map(
        (q) =>
          q.t.toFixed(2) +
          q.text +
          (q.words ? q.words.map((w) => w.start.toFixed(2)).join() : ""),
      )
      .join("\n");
  let out = read.get(key);
  if (out) return out;
  const how = strengths[want.onWords] ?? strengths.Normal,
    list = [],
    times = new Map();
  let lastAt = -9;
  cues.forEach((q, i) => {
    const words = q.text.match(/\S+/gu) ?? [],
      pins = pinsFor(want, i, words),
      next = cues[i + 1]?.t ?? q.t + 4;
    for (const f of finds(q.text, pins)) {
      const entry = library[f.name],
        w = q.words?.[f.word],
        // Lines without word times share their room out evenly.
        t =
          w?.start ??
          q.t +
            (Math.min(4, next - q.t) * 0.85 * f.word) /
              Math.max(1, words.length),
        pinned = !!pins && Object.hasOwn(pins, f.word);
      if (!pinned && (entry.pull < how.low || t - lastAt < how.every)) continue;
      const was = times.get(f.name);
      // The same word twice in one breath is one thing, held longer.
      if (!pinned && was && t - was.at < 1.1) {
        was.last.end = Math.max(was.last.end, t + how.stay);
        was.at = t;
        continue;
      }
      const e = {
        t,
        line: i,
        word: f.word,
        last: f.last,
        breaks: /br(ea|o)k|crack|shatter/i.test(
          words.slice(f.word, (f.last ?? f.word) + 1).join(" "),
        ),
        name: f.name,
        entry,
        neg: f.negated,
        n: was?.n ?? 0,
        pinned,
        id: list.length,
        end: Math.max(t + how.stay, (w?.end ?? t) + 1),
      };
      lastAt = t;
      list.push(e);
      times.set(f.name, { n: e.n + 1, at: t, last: e });
    }
  });
  list.sort((a, b) => a.t - b.t);
  // Never more at once than the eye can take: the oldest go early.
  for (let i = 0; i < list.length; i++) {
    const on = list.filter(
      (e) => e.t <= list[i].t && e.end > list[i].t && hasThing(e),
    );
    for (const e of on.slice(0, Math.max(0, on.length - how.most)))
      e.end = Math.max(e.t + 0.9, list[i].t);
  }
  out = { list, how };
  if (read.size > 24) read.clear();
  read.set(key, out);
  return out;
}
const hasThing = (e) => e.entry.things.length > 0;
// A pin holds the word it was made for, so it lets go when the lyric changes.
function pinsFor(want, i, words) {
  let out = null;
  for (const [k, [word, name]] of Object.entries(want.pins ?? {})) {
    const [line, j] = k.split(".").map(Number);
    if (line === i && words[j] === word) (out ??= {})[j] = name;
  }
  return out;
}
// ---- How strong each show is right now
export function casting(S, spell) {
  const { t } = S,
    { how, list } = spell,
    now = new Map();
  for (const e of list) {
    if (e.t > t) break;
    for (const w of e.entry.wonders) {
      // Glass answers to breaking itself, not to all that is said of it.
      if (w === "shatter" && !e.pinned && !e.breaks) continue;
      const extra = linger[w] ?? 0,
        stay = Math.max(0.7, (e.end - e.t) * 0.92 + extra);
      if (t > e.t + stay + 1.1) continue;
      const u = t - e.t,
        a =
          ease(clamp(u / 0.28)) *
          (1 - ease(clamp((u - stay) / 1))) *
          how.show *
          (busy.has(w) ? 0.85 : 1);
      if (a < 0.01) continue;
      const was = now.get(w);
      if (!was || a >= was.a)
        now.set(w, {
          a,
          o: { neg: e.neg, n: e.n, u, party: e.name === "Hands Up" },
        });
    }
  }
  return now;
}
// Those that belong to the same spot at the same time.
export function thingsNow(S, spell) {
  return spell.list.filter(
    (e) => hasThing(e) && e.t <= S.t && e.end + 0.6 > S.t,
  );
}
// Every plan keeps some ground open. Each thing takes the free place that is
// farthest from where the traveller will be, and never stands in front of them.
function sitesOf(S, spell) {
  const { song, lay } = S,
    key = song.key + lay.name + S.spin0;
  let all = (spell.sites ??= new Map()).get(key);
  if (all) return all;
  all = new Map();
  const until = lay.plots.map(() => -9);
  for (const e of spell.list) {
    if (!hasThing(e)) continue;
    // On a plan that turns, places are where we look, not on the record.
    const back = lay.turns ? -S.turnAt((e.t + e.end) / 2) : 0,
      cos = Math.cos(back),
      sin = Math.sin(back),
      walk = [e.t, (e.t + e.end) / 2, e.end].map((t) => {
        const p = lay.way.at(song.trip(t)),
          x = Math.cos(p.a) * p.r,
          y = Math.sin(p.a) * p.r;
        return [x * cos + y * sin, y * cos - x * sin];
      });
    let best = -1,
      score = -99;
    lay.plots.forEach(([x, y], i) => {
      let n = until[i] > e.t ? -4 - (until[i] - e.t) * 0.1 : 0;
      // The one free the longest, all else being equal.
      n += Math.min(0.12, (e.t - until[i]) * 0.006);
      let room = 9;
      for (const [a, b] of walk) {
        room = Math.min(room, Math.hypot(x - a, y - b));
        if (y > b - 0.03 && y < b + 0.42 && Math.abs(x - a) < 0.27) n -= 1.2;
      }
      n += Math.min(room, 0.6);
      if (room < 0.25) n -= 1.5;
      if (n > score) ((score = n), (best = i));
    });
    until[best] = Math.max(e.end, e.t + 0.4);
    const [x, y] = lay.plots[best],
      px = x * cos - y * sin,
      py = x * sin + y * cos;
    all.set(e.id, { px, py, plot: best });
  }
  if (spell.sites.size > 6) spell.sites.clear();
  spell.sites.set(key, all);
  return all;
}
// What the words are building at this moment, and where.
export function sitesNow(S, spell) {
  const all = sitesOf(S, spell);
  return thingsNow(S, spell).map((e) => {
    const q = all.get(e.id),
      here = ease(clamp((S.t - e.t) / 0.3)) * (1 - ease((S.t - e.end) / 0.5));
    return {
      ...q,
      e,
      a: here,
      size: 0.48 * spell.how.big * (1 + 0.1 * Math.min(4, e.n)),
    };
  });
}
function drawThing(S, q) {
  const { g, t, c } = S,
    { e } = q,
    u = t - e.t,
    p = S.polar(Math.hypot(q.px, q.py), Math.atan2(q.py, q.px)),
    away = ease(clamp((t - e.end) / 0.5)),
    size = q.size * (1 - 0.55 * away),
    poke = S.tapped(p.x, p.z, e.name, 0.4),
    // It comes up out of the ground and settles with the beat.
    hop = Math.exp(-((u - 0.3) ** 2) * 90) * 0.1 + S.hop * 0.5 + 0.2 * poke;
  const { v } = S;
  if (!e.neg)
    pool(
      v,
      c.warm,
      p.x,
      p.z,
      size * 0.75,
      0.6 * (1 - away) * (0.35 + 0.65 * c.night),
      0,
    );
  // The ground gives way in a little ring of dust.
  const dust = clamp((u - 0.04) / 0.8);
  if (dust > 0 && dust < 1) {
    const tone = blend(S.lay.tones?.(c).edge ?? c.shelf, "#cfc8bc", 0.35);
    for (let j = 0; j < 11; j++) {
      const b = (j / 11) * TAU + e.id,
        r = size * (0.22 + 0.36 * ease(dust)),
        w = v.k * size * (0.1 + 0.12 * dust) * (0.7 + 0.6 * hash(j + e.id));
      g.globalAlpha = 0.4 * (1 - dust);
      g.drawImage(
        soft(tone),
        v.X(p.x + Math.cos(b) * r) - w,
        v.Y(0.02 + 0.05 * dust, p.z + Math.sin(b) * r) - w * 0.7,
        w * 2,
        w * 1.4,
      );
    }
    g.globalAlpha = 1;
  }
  const hit = group(
    S,
    e.entry,
    {
      ...p,
      y: 0.1 * poke,
      turn: Math.PI / 2 + 0.12 * Math.sin(t * 0.5 + e.id) + 2 * poke,
    },
    { size, u, neg: e.neg, hop, alpha: 1 - away },
  );
  if (hit) S.touch?.(hit, e.name, p, { spell: e });
}
export function spellAmong(S, push, spell) {
  for (const q of S.sites) {
    const p = S.polar(Math.hypot(q.px, q.py), Math.atan2(q.py, q.px)),
      h = S.lay.high(q.px, q.py);
    push(p.z + 0.01, () => lifted(S, h, () => drawThing(S, q)));
  }
  // What was sung before stays small somewhere in the town.
  const past = [],
    { keeps } = S.world;
  for (
    let i = spell.list.length - 1;
    i >= 0 && past.length < keeps.length;
    i--
  ) {
    const e = spell.list[i];
    if (
      e.end + 0.35 > S.t ||
      !hasThing(e) ||
      past.some((q) => q.name === e.name)
    )
      continue;
    past.push(e);
  }
  const used = new Set();
  past.forEach((e, i) => {
    let j = e.id % keeps.length;
    while (used.has(j)) j = (j + 1) % keeps.length;
    used.add(j);
    const q = keeps[j],
      p = S.polar(q.r, q.a),
      up =
        settle(clamp((S.t - e.end - 0.35) / 0.5)) *
        (1 - ease((i - keeps.length + 3) / 3)) *
        (1 - ease((S.asleep - hash(e.id)) / 0.2)),
      size = 0.17 * (1 + 0.1 * Math.min(4, e.n)) * up * spell.how.big ** 0.5;
    if (size < 0.01) return;
    push(p.z, () =>
      lifted(S, q.h0, () =>
        group(S, e.entry, { ...p, turn: Math.PI / 2 }, { size, neg: e.neg }),
      ),
    );
  });
}
export { blend, shows };
