// Words become things. Reads every line with the library, works out what
// appears when, and draws it: it pops in as the word is sung, stands for a few
// seconds and stays on as something small on the vinyl.
import {
  TAU,
  blend,
  clamp,
  ease,
  glow,
  hash,
  light,
  mix,
  pool,
  settle,
  soft,
} from "./space.js";
import { finds, library } from "./lexicon.js";
import { modelOf } from "./mesh.js";
import { actor, model } from "./cast.js";
import { drawPicture } from "./pictures.js";
import { shows } from "./shows.js";

// How loudly the scene answers. big: size, stay: seconds, every: least time
// between two things, low: words that tell less than this are left alone.
export const strengths = {
  Subtle: { big: 0.72, stay: 2.6, every: 2.6, low: 0.45, show: 0.6, most: 2 },
  Normal: { big: 1, stay: 3.8, every: 0.16, low: 0, show: 0.92, most: 6 },
  Maximum: { big: 1.32, stay: 5.4, every: 0, low: 0, show: 1, most: 9 },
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
        name: f.name,
        entry,
        neg: f.negated,
        n: was?.n ?? 0,
        pinned,
        id: list.length,
        slot: 0,
        end: Math.max(t + how.stay, (w?.end ?? t) + 1),
      };
      lastAt = t;
      list.push(e);
      times.set(f.name, { n: e.n + 1, at: t, last: e });
    }
  });
  list.sort((a, b) => a.t - b.t);
  // Places: the one that has been free the longest.
  const free = Array(slots.length).fill(-9);
  for (const e of list) {
    if (!e.entry.pictures.length && !e.entry.models.length) continue;
    let best = 0;
    for (let j = 1; j < free.length; j++)
      if (free[j] < free[best] - 0.01) best = j;
    e.slot = best;
    free[best] = Math.max(e.end, e.t + 0.1);
  }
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
const hasThing = (e) => e.entry.pictures.length + e.entry.models.length > 0;
// A pin holds the word it was made for, so it lets go when the lyric changes.
function pinsFor(want, i, words) {
  let out = null;
  for (const [k, [word, name]] of Object.entries(want.pins ?? {})) {
    const [line, j] = k.split(".").map(Number);
    if (line === i && words[j] === word) (out ??= {})[j] = name;
  }
  return out;
}
// Where things appear, around the middle and clear of the arm.
const slots = [
  [-0.56, 0.3, 0.02],
  [0.5, 0.42, 0.02],
  [-0.62, -0.34, 0.06],
  [0.3, -0.62, 0.1],
  [-0.12, 0.66, 0],
  [-0.2, -0.72, 0.12],
  [0.66, 0.02, 0.05],
];
// ---- How strong each show is right now
export function casting(S, spell) {
  const { t } = S,
    { how, list } = spell,
    now = new Map();
  for (const e of list) {
    if (e.t > t) break;
    for (const w of e.entry.wonders) {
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
function drawThing(S, e, spell) {
  const { v, g, t, c } = S,
    { how } = spell,
    u = t - e.t,
    leave = ease(clamp((t - e.end) / 0.5)),
    [x, z, lift] = slots[e.slot],
    grow = 1 + 0.13 * Math.min(4, e.n);
  // Anticipation, pop, settle.
  const pop =
      u < 0.09
        ? 0.25 * (u / 0.09)
        : mix(0.25, 1, settle(clamp((u - 0.09) / 0.5))),
    size = 0.5 * how.big * grow * pop * (1 - 0.72 * leave),
    drop = 0.36 * (1 - ease(clamp(u / 0.2))),
    squash = Math.exp(-((u - 0.24) ** 2) * 160) * 0.2;
  const poke = S.tapped(x, z, e.name, 0.4),
    beat = S.kick * 0.06 + 0.2 * poke,
    y =
      lift +
      drop +
      0.1 * poke +
      0.018 * Math.sin(t * 1.9 + e.id) -
      (e.neg ? 0.03 : 0);
  const px = size * v.k,
    X = v.X(x),
    Y = v.Y(y, z),
    floor = v.Y(0, z),
    tone = e.neg ? "#8b95a0" : [c.a, c.b, c.warm][e.id % 3],
    // Never hides the traveller: it turns to glass while they pass behind.
    cover =
      z > S.hero.z - 0.04 && z - S.hero.z < 0.5
        ? 1 - ease((Math.abs(x - S.hero.x) - size * 0.45 - 0.05) / 0.12)
        : 0,
    a = (1 - leave) * (1 - 0.6 * cover);
  g.save();
  // Its own light, its shadow, and a ring when it lands.
  g.globalAlpha = 0.55 * a;
  g.drawImage(soft("#000000"), X - px * 0.5, floor - px * 0.2, px, px * 0.4);
  g.globalAlpha = 1;
  if (!e.neg) {
    pool(v, tone, x, z, size * 0.95, 0.75 * a, 0);
    glow(
      g,
      light(tone, 0.25),
      X,
      Y - px * 0.5,
      px * 0.95,
      px * 0.95,
      0.42 * a,
      0,
    );
  }
  const land = (u - 0.2) / 0.55;
  if (land > 0 && land < 1) {
    g.globalCompositeOperation = "screen";
    g.strokeStyle = tone;
    g.globalAlpha = (1 - land) * 0.9;
    g.lineWidth = v.k * 0.02 * (1 - land) + 1;
    g.beginPath();
    g.ellipse(
      X,
      floor,
      px * (0.3 + 0.8 * land),
      px * (0.3 + 0.8 * land) * v.sp,
      0,
      0,
      TAU,
    );
    g.stroke();
    for (let j = 0; j < 9; j++) {
      const b = (j / 9) * TAU + e.id,
        r = px * (0.35 + 0.6 * ease(land));
      glow(
        g,
        j % 2 ? "#ffffff" : tone,
        X + Math.cos(b) * r,
        Y - px * 0.4 + Math.sin(b) * r * 0.8,
        px * 0.08 * (1 - land),
        px * 0.08 * (1 - land),
        1,
      );
    }
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
  }
  const tilt =
      0.07 * Math.sin(t * 1.5 + e.id * 2) +
      (e.neg ? 0.2 * ease(clamp((u - 0.7) / 0.6)) : 0),
    shape = { wide: 1 + squash - beat * 0.5, high: 1 - squash + beat },
    first = e.entry.models[0];
  const figure = (thick) => {
    // A little more light than the town has, so it stands out at night.
    const dim = S.look;
    S.look = S.wordLook;
    // Repeats bring friends.
    const friends = Math.min(3, e.n);
    for (let j = 0; j <= friends; j++) {
      const s = j ? 0.46 : 1,
        side = j ? (j % 2 ? -1 : 1) * (0.55 + 0.14 * j) : 0;
      const late = j ? settle(clamp((u - 0.18 - j * 0.09) / 0.4)) : 1;
      if (first && modelOf(first)) {
        const m = modelOf(first),
          p = {
            x: x + side * size,
            z: z + (j ? 0.03 : 0),
            y: Math.max(0, y - (j ? lift * 0.4 : 0)),
            turn: 1.15 + 0.5 * Math.sin(t * 0.8 + e.id) + j,
          },
          o = {
            size: size * 1.08 * s * late,
            alpha: a * thick,
            dye: e.neg ? "#878f98" : undefined,
            tint: e.neg ? [0.52, 0.55, 0.59, 0.8] : undefined,
            lit: e.neg ? 0 : 1,
            high: shape.high,
            wide: shape.wide,
          };
        const hit = m.acts
          ? actor(S, first, p, { ...o, act: "walk", u: t * 1.1 })
          : model(S, first, p, o);
        if (hit && !j && thick === 1) S.touch?.(hit, e.name, p, { spell: e });
      } else {
        const pic =
          e.entry.pictures[j % Math.max(1, e.entry.pictures.length)] ??
          e.entry.pictures[0];
        drawPicture(
          S,
          pic,
          X + side * px,
          Y - (px * s) / 2 + (j ? px * 0.06 : 0),
          px * s * late,
          {
            tilt: tilt * (j ? -1 : 1),
            alpha: a * thick,
            grey: e.neg,
            ...shape,
          },
        );
        if (!j && thick === 1)
          S.touch?.(
            { X, Y, top: Y - px, px },
            e.name,
            { x, z, y },
            { spell: e },
          );
      }
    }
    S.look = dim;
  };
  figure(1);
  g.restore();
  // Grey scenes take the color out of everything but the word.
  const keep = 0.75 * (S.pick.grey ?? 0);
  if (keep > 0.05 && !e.neg && a > 0.05)
    S.kept.push(() => {
      g.save();
      figure(keep);
      g.restore();
    });
}
export function spellAmong(S, push, spell) {
  for (const e of thingsNow(S, spell))
    push(slots[e.slot][1] + 0.02, () => drawThing(S, e, spell));
  // What was sung before stays small on the vinyl.
  const past = [];
  for (let i = spell.list.length - 1; i >= 0 && past.length < 13; i--) {
    const e = spell.list[i];
    if (
      e.end + 0.35 > S.t ||
      !hasThing(e) ||
      past.some((q) => q.name === e.name)
    )
      continue;
    past.push(e);
  }
  past.forEach((e, i) => {
    const b = hash(e.id * 7 + 3) * TAU,
      r = 0.42 + 0.48 * hash(e.id * 13 + 1),
      p = S.polar(r, b),
      up =
        settle(clamp((S.t - e.end - 0.35) / 0.5)) *
        (1 - ease((i - 10) / 2)) *
        (1 - ease((S.asleep - hash(e.id)) / 0.2)),
      size = 0.115 * (1 + 0.16 * Math.min(4, e.n)) * up * spell.how.big ** 0.5;
    if (size < 0.01) return;
    push(p.z, () => {
      const { v, g } = S,
        px = size * v.k,
        first = e.entry.models[0];
      g.globalAlpha = 0.4;
      g.drawImage(
        soft("#000000"),
        v.X(p.x) - px * 0.5,
        v.Y(0, p.z) - px * 0.2,
        px,
        px * 0.4,
      );
      g.globalAlpha = 1;
      if (first && modelOf(first))
        model(
          S,
          first,
          { ...p, y: 0 },
          {
            size: size * 1.1,
            tint: e.neg ? [0.5, 0.53, 0.57, 0.8] : undefined,
          },
        );
      else
        drawPicture(
          S,
          e.entry.pictures[0],
          v.X(p.x),
          v.Y(0, p.z) - px * 0.46,
          px,
          { grey: e.neg, high: 1 + 0.08 * S.kick },
        );
    });
  });
}
export { blend, shows };
