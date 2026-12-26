// Fills a record from a short list: tall things, middling things, small things
// and things that move. worlds.js holds the lists, this file places and draws
// them. Everything stands from the first second. The trip only adds to it.
import {
  TAU,
  blend,
  clamp,
  ease,
  fade,
  glow,
  hash,
  mix,
  pool,
  settle,
  stream,
  textSeed,
  wrap,
} from "./space.js";
import { modelOf, modelsReady } from "./mesh.js";
import { actor, model, people, shadow } from "./cast.js";
import { puff } from "./pieces.js";
import { flame } from "./effects.js";
import { worlds } from "./worlds.js";

const dyes = {
  roof: ["#b8453a", "#4d6fa8", "#7a5ea8", "#c98a3c", "#4b8b80", "#8d4a5e"],
  grey: ["#6d7f8c", "#52626f", "#7e7f86", "#5b7480"],
  leaf: ["#5f9a4a", "#4c8a4e", "#7aa84c"],
  fall: ["#d9772b", "#b8452a", "#e0a53a", "#c2562f"],
  pink: ["#f5a8c6", "#f7bcd4", "#e98fb4"],
  snow: ["#dfeaf6", "#c9d9ea", "#eef4fb"],
  dead: ["#6b5a4c", "#57493f", "#74655a"],
  sea: ["#5f8a86", "#4f7a80", "#7aa39c"],
  neon: ["#ff3fa8", "#3fe3d6", "#a46bff", "#ffb04f"],
  car: ["#e4574a", "#4a83d8", "#f0c24a", "#e8e4ee", "#58b58e", "#9a6bd8"],
  gold: ["#e6b34a", "#f2cf7a"],
  night: ["#3a3f63", "#2f3553", "#4a4470"],
  ember: ["#7a3a2a", "#5a2a22", "#8a4a30"],
};
const seasons = { Spring: "pink", Autumn: "fall", Winter: "snow" };
// "sky-a*3:.5@grey~water" is three of sky-a, half a radius tall, in greys.
export function parse(list) {
  return (list ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((s) => {
      const [, name, path, n, size, band, dye, flags] =
        /^([^=*:/@~]+)(?:=([^*:/@~]+))?(?:\*(\d+))?(?::([\d.]+))?(?:\/([a-z]+))?(?:@([a-z]+))?(?:~(.+))?$/.exec(
          s,
        ) ?? [];
      if (!name) throw Error("A world asks for something unreadable: " + s);
      return {
        name,
        path,
        n: +(n ?? 1),
        size: +(size ?? 0.1),
        band,
        dye,
        flags: (flags ?? "").split(","),
      };
    });
}
const layers = { tall: [0.3, 0.88], mid: [0.2, 0.92], small: [0.15, 0.95] };
const made = new Map();
export function worldOf(set, way, seed, old = []) {
  // Room for a model is measured, so a town laid out before they arrive is not kept.
  const key = set.name + "|" + seed + "|" + modelsReady();
  let w = made.get(key);
  if (w) return w;
  const spec = worlds[set.name] ?? {},
    r = stream((textSeed(set.name + "world") % 9973) + seed * 57),
    list = [];
  const at = (R, A) => [Math.cos(A) * R, Math.sin(A) * R];
  const free = (x, y, size, slack = 1) => {
    for (const o of list)
      if (Math.hypot(o.px - x, o.py - y) < (o.size0 + size) * slack)
        return false;
    return true;
  };
  // Worlds made from models alone need more of everything than those that also
  // have the pieces of the first edition.
  const more = old.length
    ? { tall: 1, mid: 1, small: 1 }
    : { tall: 1.5, mid: 1.8, small: 2.4 };
  const plenty = (x, layer) => ({
    ...x,
    n: Math.max(x.n, Math.round(x.n * more[layer])),
  });
  // Keep the middle for the centerpiece.
  const core = spec.core ?? 0.19;
  const put = (item, layer, j) => {
    const [inner, outer] = layers[layer],
      m = modelOf(item.name),
      foot = m ? Math.min(0.62, Math.max(0.24, (m.wide ?? 0.6) * 0.5)) : 0.4,
      size0 = item.size * foot;
    for (let n = 0; n < 44; n++) {
      // Things of one kind start in different quarters of the record.
      const beside = layer !== "small" ? n % 3 < 2 : n % 2 === 0;
      let R, A, s;
      if (beside) {
        s = clamp((j + r()) / item.n);
        const p = way.at(s),
          side = r() < (p.r > 0.62 ? 0.42 : 0.6) ? 1 : -1;
        R =
          p.r +
          side *
            (way.width / 2 +
              size0 * 1.02 +
              0.006 +
              r() * (layer === "tall" ? 0.09 : 0.05));
        A = p.a;
      } else {
        A = TAU * ((j + r()) / item.n) + r() * 0.4;
        R = Math.sqrt(mix(inner * inner, outer * outer, r()));
      }
      if (R < Math.max(core + size0 * 0.8, 0.1) || R > 0.975 - size0) continue;
      const near = way.nearest(R, A);
      if (near.d < way.width * 0.5 + size0 * (layer === "small" ? 0.6 : 0.92))
        continue;
      const [x, y] = at(R, A);
      if (!free(x, y, size0, n > 30 ? 0.72 : 0.9)) continue;
      const w0 = way.at(near.s),
        [wx, wy] = at(w0.r, w0.a),
        tones = dyes[item.dye];
      list.push({
        ...item,
        kind: "model",
        layer,
        r: R,
        a: A,
        px: x,
        py: y,
        s: near.s,
        size0,
        // Fronts look toward the way.
        look:
          Math.atan2(wy - y, wx - x) +
          (item.flags.includes("free") ? r() * TAU : 0),
        scale: item.size * mix(0.86, 1.12, r()),
        tone: tones ? tones[Math.floor(r() * tones.length)] : undefined,
        rank: r(),
        r1: r(),
        r2: r(),
        r4: r(),
      });
      return true;
    }
    return false;
  };
  for (const layer of ["tall", "mid"])
    for (const item of parse(spec[layer]).map((x) => plenty(x, layer)))
      for (let j = 0; j < item.n; j++) put(item, layer, j);
  // What the set always had moves into the room that is left.
  // Of the many it had of one kind, a fair share, spread along the way.
  const count = {};
  for (const o of old) count[o.kind] = (count[o.kind] ?? 0) + 1;
  const seen = {};
  for (const o of old) {
    const [x, y] = at(o.r, o.a),
      n = count[o.kind],
      i = (seen[o.kind] = (seen[o.kind] ?? 0) + 1),
      share = Math.min(1, 78 / n);
    if (Math.floor(i * share) === Math.floor((i - 1) * share)) continue;
    if (spec.drop?.includes(o.kind)) continue;
    if (!free(x, y, o.size0 * 0.9, 0.85)) continue;
    list.push({
      ...o,
      px: x,
      py: y,
      layer: o.tall ? "tall" : o.size0 > 0.024 ? "mid" : "small",
      old: true,
      rank: hash(o.r * 991 + o.a * 77),
    });
  }
  for (const item of parse(spec.small).map((x) => plenty(x, "small")))
    for (let j = 0; j < item.n; j++) put(item, "small", j);
  // Those who stay near one spot need that spot.
  const movers = [];
  parse(spec.movers).forEach((item, k) => {
    for (let j = 0; j < item.n; j++) {
      const m = { ...item, j, k, r1: r(), r2: r(), r3: r(), r4: r() };
      if (dyes[item.dye])
        m.tone = dyes[item.dye][Math.floor(m.r3 * dyes[item.dye].length)];
      if (
        [
          "stroll",
          "dance",
          "cheer",
          "sit",
          "idle",
          "wave",
          "spot",
          "bob",
        ].includes(item.path)
      ) {
        const before = list.length;
        put({ ...item, name: item.name, flags: [] }, "small", j);
        const got = list.length > before ? list.pop() : null;
        if (!got) continue;
        Object.assign(m, { r: got.r, a: got.a, s: got.s, look: got.look });
        list.push({ ...got, kind: "none", size0: Math.max(got.size0, 0.02) });
      }
      movers.push(m);
    }
  });
  const kinds = new Set([
    ...list
      .filter((o) => o.kind !== "none")
      .map((o) => (o.old ? o.kind : o.name)),
  ]);
  w = { list: list.filter((o) => o.kind !== "none"), movers, spec, kinds };
  // The first two thirds and more stand from the start, a fair share of each layer.
  for (const layer of ["tall", "mid", "small"]) {
    const mine = w.list
      .filter((o) => o.layer === layer)
      .sort((a, b) => a.rank - b.rank);
    mine.forEach(
      (o, i) => (o.first = i < mine.length * (layer === "tall" ? 0.84 : 0.76)),
    );
  }
  if (made.size > 80) made.clear();
  made.set(key, w);
  return w;
}

// ---- One thing that stands still
const bright = (S, o) =>
  // Windows light one after another as the trip goes by, and go out the same way.
  clamp(S.lamps * mix(0.42, 1, o.woke)) *
  (1 - 0.96 * ease((S.asleep - o.r1 * 0.72) / 0.2));
export function standing(S, o, p) {
  const { name, layer } = o;
  let up = 1,
    size = o.scale * p.rise;
  if (layer !== "small" && size > 0.12) {
    // Low in front, tall behind, so nothing hides the middle.
    const back = ease((0.42 - p.z) / 0.95),
      hard = size > 0.2 ? 0.26 : 0.55;
    if (
      /^(sky|shop|block|works|chimney|castle|church|home|tavern|column|obelisk|rock|arch|lamp|cottage)/.test(
        name,
      )
    )
      up = mix(hard, 1, back) * mix(0.8, 1, o.grown);
    else size *= mix(Math.min(1, hard * 1.7), 1, back) * mix(0.86, 1, o.grown);
    const m = modelOf(name);
    if (m) {
      const h = m.tall * size * up;
      if (h > p.most) {
        const f = Math.max(0.12, p.most / h);
        up *= Math.max(f, 0.2);
        if (f < 0.4) size *= 0.75;
      }
    }
  }
  const season = seasons[S.season],
    leafy = /tree|oak|bush|grass|fern/.test(name) && !/bare|pine/.test(name);
  const dye =
    season && leafy
      ? dyes[season][Math.floor(o.r2 * dyes[season].length)]
      : o.tone;
  const sway = /tree|oak|palm|fern|grass|flower|pine|bush/.test(name)
    ? 0.02 * S.sway * (0.5 + o.r1) + 0.07 * S.gust
    : 0;
  // Everything keeps time a little, light things more than heavy ones.
  const hop =
    S.hop *
    (0.4 + o.r4) *
    (layer === "tall" ? 0.35 : layer === "mid" ? 0.7 : 1.1);
  const hit = model(S, name, p, {
    size,
    up,
    dye,
    face: 0,
    lit: bright(S, o),
    steady: S.lampsOn * mix(0.42, 1, o.woke),
    lamp: 0.86 + 0.24 * S.kick * (o.r1 < 0.4 ? 1 : 0.3),
    seed: Math.floor(o.r1 * 5),
    high: 1 + hop,
    wide: 1 - hop * 0.4,
    lean: sway,
    mirror: S.shiny * (layer === "tall" ? 1 : 0.7),
  });
  if (!hit) return;
  S.touch?.(hit, name, p, o);
  const { v } = S;
  // Lamps throw light on the ground.
  if (/^lamp|torch|candles|campfire|lantern/.test(name)) {
    const on = (name === "campfire" ? 1 : S.lamps) * (0.8 + 0.3 * S.kick);
    pool(
      v,
      name === "campfire" ? "#ff8a3c" : S.c.warm,
      p.x,
      p.z,
      0.13,
      0.55 * on * (0.3 + 0.7 * S.c.night),
      0,
    );
    if (name === "campfire" || name === "torch")
      flame(
        S,
        p.x,
        p.z,
        name === "torch" ? size * 0.9 : 0.01,
        size * 0.7,
        on,
        o.r1 * 9,
      );
    else
      glow(
        S.g,
        S.c.warm,
        hit.X,
        hit.top + hit.px * 0.1,
        hit.px * 0.4,
        hit.px * 0.4,
        0.7 * on * S.c.night,
      );
  } else if (/^(church|tavern|cottage|home|market|castle)/.test(name))
    pool(
      v,
      S.c.warm,
      p.x + 0.02,
      p.z + 0.04,
      size * 0.7,
      0.4 * bright(S, o) * S.c.night,
      0,
    );
  if (
    /^(home|cottage|tavern|works-m|chimney)/.test(name) &&
    o.r2 < 0.45 &&
    S.keep
  )
    puff(
      S,
      p.x,
      p.z,
      hit.m.tall * size * up * 0.95,
      0.6 + 0.4 * S.bass,
      0.22,
      "#d8d4e4",
      0.2 * (1 - S.asleep),
    );
}

// ---- One thing that moves
const felt = (S, band) => (band ? (S[band] ?? 0) : S.kick);
export function moving(S, push, o) {
  const { t, v } = S,
    hit = felt(S, o.band),
    beats = S.beat,
    slow = 1 - 0.85 * S.hush,
    clock = S.clock;
  // The crowd grows with the song, but half of it is always there.
  const here =
    o.j < Math.ceil(o.n * 0.6)
      ? 1
      : ease((S.s - o.r1 * 0.55) * 7 + S.level * 2 - 0.8);
  const gone = ease((S.asleep - o.r2 * 0.6) / 0.25);
  const a = here * (1 - gone);
  if (a < 0.02) return;
  const size = o.size * (0.88 + 0.24 * o.r4) * (0.3 + 0.7 * a);
  const body = (p, x = {}, act, u) => {
    // Tapped, they jump.
    const poke = S.tapped(p.x, p.z, o.name, 0.3);
    if (poke) p = { ...p, y: (p.y ?? 0) + 0.09 * poke };
    push(p.z, () => {
      if (!p.y || p.y < 0.03) shadow(S, p, size * 0.34, size * 0.4, 0.55 * a);
      const o2 = {
          size,
          dye: o.tone,
          lit: S.lamps,
          seed: o.j,
          alpha: Math.min(1, a * 2),
          ...x,
        },
        got = act
          ? actor(
              S,
              o.name === "someone"
                ? people[(o.j * 5 + o.k * 3 + (S.seed % 12)) % 12]
                : o.name,
              p,
              { ...o2, act, u },
            )
          : model(S, o.name, p, o2);
      if (got) S.touch?.(got, o.name, p, o);
      x.after?.(got, p);
    });
  };
  const walks = !!modelOf(o.name)?.acts || o.name === "someone";
  switch (o.path) {
    case "way": {
      // Traffic: the near lane goes our way, the far one comes back.
      const back = o.j % 2,
        u = wrap(
          (back ? -1 : 1) * clock * (0.016 + 0.008 * o.r1) +
            o.j / o.n +
            o.r2 * 0.1,
          1,
        );
      if (Math.abs(u - S.s) < 0.05 + size * 0.12) return;
      const q = S.spot(u),
        side = back ? -1 : 1,
        off = S.way.width * 0.24 * side,
        p = {
          x: q.x - Math.sin(q.turn) * off,
          z: q.z + Math.cos(q.turn) * off,
          y: walks ? 0 : 0.004 * hit,
          turn: q.turn + (back ? Math.PI : 0),
        };
      const edge = clamp(Math.min(u, 1 - u) * 22);
      if (edge < 0.05) return;
      body(
        p,
        {
          alpha: edge,
          high: 1 + 0.05 * hit,
          after: (got) => {
            if (!got || walks || !o.flags.includes("lights")) return;
            const f = size * 0.55;
            glow(
              S.g,
              "#fff0cc",
              v.X(p.x + Math.cos(p.turn) * f),
              v.Y(0.02, p.z + Math.sin(p.turn) * f),
              got.px * 0.34,
              got.px * 0.22,
              (0.5 + 0.4 * hit) * S.c.night * edge,
            );
            glow(
              S.g,
              "#ff3a2a",
              v.X(p.x - Math.cos(p.turn) * f),
              v.Y(0.02, p.z - Math.sin(p.turn) * f),
              got.px * 0.2,
              got.px * 0.14,
              0.7 * S.c.night * edge,
            );
          },
        },
        walks ? "walk" : null,
        (clock * 1.7 + o.r1) * slow,
      );
      break;
    }
    case "ring":
    case "fly": {
      const high = o.path === "fly",
        R = high ? mix(0.35, 0.95, o.r1) : 0.93,
        dir = o.r2 < 0.5 ? 1 : -1,
        A =
          dir * clock * (high ? 0.16 + 0.12 * o.r3 : 0.05) +
          (o.j / o.n) * TAU +
          o.r1,
        q = high
          ? {
              x: Math.cos(A) * R,
              z: Math.sin(A) * R * 0.8 - 0.1,
              turn: A + (dir * Math.PI) / 2,
            }
          : { ...S.polar(R, A), turn: A + v.turn + (dir * Math.PI) / 2 };
      const p = {
        ...q,
        y: high
          ? mix(0.3, 0.62, o.r3) +
            0.03 * Math.sin(t * 1.4 + o.r1 * 9) +
            0.05 * hit
          : 0,
      };
      body(
        p,
        { high: 1 + 0.08 * hit },
        walks ? "walk" : null,
        clock * (high ? 1.6 : 1.2) + o.r1,
      );
      break;
    }
    case "stroll": {
      const q0 = S.polar(o.r, o.a),
        w = clock * (0.35 + 0.3 * o.r1) + o.r2 * TAU,
        reach = 0.02 + 0.022 * o.r3;
      const stop = Math.sin(clock * 0.21 + o.r4 * 20) > 0.62;
      body(
        {
          x: q0.x + Math.cos(w) * reach,
          z: q0.z + Math.sin(w) * reach * 0.8,
          turn: w + Math.PI / 2,
          y: 0.012 * hit * S.level,
        },
        {},
        stop ? "idle" : "walk",
        (clock * 1.3 + o.r1) * slow,
      );
      break;
    }
    case "dance":
    case "cheer":
    case "wave": {
      const q = S.polar(o.r, o.a),
        b = beats + (o.r1 < 0.3 ? 0.5 : 0),
        up =
          Math.abs(Math.sin(b * Math.PI)) ** 0.7 *
          (0.35 + 0.65 * S.level) *
          (1 - S.hush);
      const moves =
          o.path === "dance" ? ["jump", "cheer", "hold", "wave"] : [o.path],
        act = moves[Math.floor(b / 4 + o.r2 * 4) % moves.length] ?? "cheer";
      body(
        {
          ...q,
          turn:
            Math.PI / 2 +
            Math.sin(b * 0.5 + o.r3 * 6) * 0.7 +
            (o.path === "dance" ? Math.floor(b / 8 + o.r1 * 2) * 0.6 : 0),
          y: up * (o.path === "dance" ? 0.045 : 0.02) * (0.4 + hit),
        },
        { high: 1 + 0.12 * (up - 0.4) * S.level },
        act,
        b / (act === "jump" ? 1 : 2),
      );
      break;
    }
    case "sit":
    case "idle": {
      const q = S.polar(o.r, o.a);
      body(
        { ...q, turn: o.look + v.turn, y: 0 },
        { high: 1 + 0.05 * hit },
        o.path,
        clock * 0.5 + o.r1,
      );
      break;
    }
    case "bob": {
      const q = S.polar(o.r, o.a);
      body(
        {
          ...q,
          turn: o.look + v.turn + 0.2 * Math.sin(t * 0.7 + o.r1 * 7),
          y: 0.012 * Math.sin(t * 1.5 + o.r1 * 9) + 0.02 * hit,
        },
        { lean: 0.07 * Math.sin(t * 1.2 + o.r2 * 8) },
        walks ? "walk" : null,
        clock,
      );
      break;
    }
    case "spot": {
      const q = S.polar(o.r, o.a);
      body(
        {
          ...q,
          turn: o.look + v.turn + (o.flags.includes("spin") ? clock * 1.2 : 0),
          y: 0.03 * hit,
        },
        { high: 1 + 0.16 * hit, wide: 1 - 0.06 * hit },
      );
      break;
    }
  }
}
// How much of the world is standing, from 0 to 1, for the tests.
export function fullness(S, world) {
  let have = 0,
    all = 0;
  for (const o of world.list) {
    const w = { tall: 3, mid: 2, small: 1 }[o.layer];
    all += w;
    have += w * (o.now ?? 0);
  }
  return have / (all || 1);
}
export { blend, fade, settle, dyes };
