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

import { layoutOf } from "./layouts.js";
import { moved, riseAt, within } from "./terrain.js";
import { shape, skinOf } from "./shapes.js";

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
const made = new Map();
// How many of each kind, and how large. Few and large reads better on a phone
// than many and small.
const share = { tall: 1, mid: 0.9, small: 0.5 },
  grow = { tall: 1.06, mid: 1.12, small: 1.65 };
export const heightOf = (o) =>
  (shape(o.name) ?? modelOf(o.name))?.tall * o.size || 0;
export function worldOf(set, seed, old = []) {
  // Room for a model is measured, so a town laid out before they arrive is not kept.
  const key = set.name + "|" + seed + "|" + modelsReady();
  let w = made.get(key);
  if (w) return w;
  const lay = layoutOf(set, seed),
    { way } = lay,
    spec = worlds[set.name] ?? {},
    r = stream((textSeed(set.name + "world") % 9973) + seed * 57),
    list = [],
    taken = [];
  const free = (x, y, size, slack = 1) => {
    for (const o of taken)
      if (Math.hypot(o.px - x, o.py - y) < (o.size0 + size) * slack)
        return false;
    return true;
  };
  const add = (o) => {
    taken.push(o);
    list.push(o);
    return o;
  };
  const near = (x, y) => way.nearest(Math.hypot(x, y), Math.atan2(y, x));
  const point = (s) => {
    const p = way.at(s);
    return p.x === undefined
      ? [Math.cos(p.a) * p.r, Math.sin(p.a) * p.r]
      : [p.x, p.y];
  };
  const chance = () => ({ rank: r(), r1: r(), r2: r(), r4: r() });
  // The heroes choose first, and keep a little room around them.
  lay.heroes.forEach((o, i) => {
    const m = shape(o.name) ?? modelOf(o.name);
    if (!m) return;
    add({
      ...o,
      kind: "model",
      layer: "tall",
      hero: true,
      flags: [],
      r: Math.hypot(o.x, o.y),
      a: Math.atan2(o.y, o.x),
      px: o.x,
      py: o.y,
      s: 0,
      h0: lay.high(o.x, o.y),
      size0: o.size * Math.min(0.42, m.wide * 0.46),
      scale: o.size,
      tone: dyes[o.dye]?.[i % dyes[o.dye].length],
      ...chance(),
    });
  });
  if (lay.center)
    taken.push({
      px: lay.center.x,
      py: lay.center.y,
      size0: 0.15 * lay.center.s,
    });
  // Words need open ground.
  for (const [x, y] of lay.turns ? [] : lay.plots)
    taken.push({ px: x, py: y, size0: 0.13 });
  // A place in the zone the layout keeps for this kind of thing.
  const settleAt = (layer, size0, i, name, tries = 60) => {
    const wants = lay.wants(name),
      wet = wants && !!lay.sea,
      zone = wet
        ? lay.sea
        : (lay[layer] ?? (layer === "crowd" ? lay.small : null) ?? null);
    for (let n = 0; n < tries; n++) {
      let x, y;
      if (zone) [x, y] = zone(r, i + n);
      else {
        // The old round: beside the way, or anywhere.
        const [inner, outer] = {
          tall: [0.3, 0.88],
          mid: [0.24, 0.92],
          small: [0.2, 0.95],
          crowd: [0.2, 0.9],
        }[layer];
        const R = Math.sqrt(mix(inner * inner, outer * outer, r())),
          A = r() * TAU;
        [x, y] = [Math.cos(A) * R, Math.sin(A) * R];
      }
      if (Math.hypot(x, y) > 0.975 - size0 * 0.9) continue;
      if (lay.sea && lay.isWet(x, y) !== wet) continue;
      const q = near(x, y),
        gap = layer === "small" || layer === "crowd" ? 0.75 : 1;
      if (q.d < way.width * 0.56 + size0 * gap) continue;
      if (!free(x, y, size0, n > tries * 0.7 ? 0.74 : 0.92)) continue;
      const [wx, wy] = point(q.s);
      return {
        px: x,
        py: y,
        r: Math.hypot(x, y),
        a: Math.atan2(y, x),
        s: q.s,
        h0: lay.high(x, y),
        // Fronts look toward the way, and never quite away from us.
        look: lay.face
          ? lay.face(x, y)
          : lay.turns
            ? Math.atan2(wy - y, wx - x)
            : Math.atan2(Math.max(0.25, wy - y + 0.3), (wx - x) * 0.7),
      };
    }
    return null;
  };
  const put = (item, layer, i) => {
    const m = modelOf(item.name),
      size = item.size * grow[layer],
      foot = m ? Math.min(0.62, Math.max(0.24, (m.wide ?? 0.6) * 0.5)) : 0.4,
      size0 = size * foot,
      q = settleAt(layer, size0, i, item.name);
    if (!q) return false;
    const tones = dyes[item.dye];
    add({
      ...item,
      ...q,
      kind: "model",
      layer,
      size0,
      look: q.look + (item.flags.includes("free") ? r() * TAU : 0),
      scale: size * mix(0.88, 1.1, r()),
      tone: tones ? tones[Math.floor(r() * tones.length)] : undefined,
      ...chance(),
    });
    return true;
  };
  // Worlds made from models alone need more of everything than those that also
  // have the pieces of the first edition.
  const more = old.length
    ? { tall: 1, mid: 1, small: 1 }
    : { tall: 1.5, mid: 1.5, small: 1.7 };
  let turn = 0;
  const plenty = (layer) => {
    for (const item of parse(spec[layer])) {
      const n = Math.max(1, Math.round(item.n * more[layer] * share[layer]));
      for (let j = 0; j < n; j++) put(item, layer, turn++);
    }
  };
  plenty("tall");
  // What the set always had moves into its zone: a few of each kind, larger.
  const by = {};
  for (const o of old) (by[o.kind] ??= []).push(o);
  for (const [kind, all] of Object.entries(by)) {
    if (spec.drop?.includes(kind)) continue;
    const [n, big] = lay.keep?.[kind] ?? [0, 1];
    // The smallest have newer selves, which are lit against their ground.
    const now = newer[kind];
    if (now && all[0].size0 <= 0.024 && modelOf(now[0])) {
      const item = { name: now[0], size: now[1], flags: [], dye: "" };
      for (let j = 0; j < Math.min(n, all.length); j++)
        put(item, "small", turn++);
      continue;
    }
    for (let j = 0; j < Math.min(n, all.length); j++) {
      const o = all[Math.floor(((j + 0.5) / n) * all.length)],
        size0 = Math.max(0.02, o.size0 * big),
        layer = o.tall ? "tall" : o.size0 > 0.024 ? "mid" : "small",
        q = settleAt(layer, size0, turn++, kind);
      if (!q) continue;
      add({
        ...o,
        ...q,
        // Pieces keep notes of their own under this name.
        look: undefined,
        size0,
        big,
        layer,
        old: true,
        // Old pieces face inward when their turn is nothing.
        turn: q.look - Math.PI / 2 - (q.a + Math.PI / 2),
        rank: r(),
      });
    }
  }
  plenty("mid");
  plenty("small");
  // Those who stay near one spot need that spot.
  const movers = [];
  parse(spec.movers).forEach((item, k) => {
    // Three quarters of the people, a little larger.
    const n = Math.max(1, Math.round(item.n * (item.n > 3 ? 0.75 : 1)));
    for (let j = 0; j < n; j++) {
      const m = {
        ...item,
        n,
        size: item.size * (item.path === "way" ? 1.1 : 1.22),
        j,
        k,
        r1: r(),
        r2: r(),
        r3: r(),
        r4: r(),
      };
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
        const size0 = m.size * 0.36,
          q = settleAt("crowd", size0, turn++, item.name, 90);
        if (!q) continue;
        Object.assign(m, { r: q.r, a: q.a, s: q.s, look: q.look, h0: q.h0 });
        taken.push({ px: q.px, py: q.py, size0 });
      }
      movers.push(m);
    }
  });
  // Room for what was sung before.
  const keeps = [];
  for (let i = 0; i < 24 && keeps.length < 9; i++) {
    const q =
      settleAt("small", 0.05, turn++, "keep", 30) ??
      settleAt("crowd", 0.04, turn++, "keep", 40);
    if (!q) continue;
    taken.push({ px: q.px, py: q.py, size0: 0.055 });
    keeps.push(q);
  }
  const kinds = new Set(list.map((o) => (o.old ? o.kind : o.name)));
  w = { list, movers, spec, kinds, lay, keeps };
  // The first two thirds and more stand from the start, a fair share of each layer.
  for (const layer of ["tall", "mid", "small"]) {
    const mine = list
      .filter((o) => o.layer === layer)
      .sort((a, b) => !!b.hero - !!a.hero || a.rank - b.rank);
    mine.forEach(
      (o, i) =>
        (o.first =
          !!o.hero || i < mine.length * (layer === "tall" ? 0.84 : 0.76)),
    );
  }
  if (made.size > 80) made.clear();
  made.set(key, w);
  return w;
}

// ---- One thing that stands still
const newer = {
  lamp: ["lamp-old", 0.17],
  pole: ["lamp-post", 0.19],
  rock: ["rock-a", 0.08],
  stone: ["rock-b", 0.08],
  cactus: ["cactus", 0.12],
  mushroom: ["mushrooms", 0.08],
  palm: ["palm", 0.2],
};
const bright = (S, o) =>
  // Windows light one after another as the trip goes by, and go out the same way.
  clamp(S.lamps * mix(0.42, 1, o.woke)) *
  (1 - 0.96 * ease((S.asleep - o.r1 * 0.72) / 0.2));
export function standing(S, o, p) {
  const { name, layer } = o;
  let up = 1,
    size = o.scale * p.rise;
  if (o.hero) {
    // The landmarks keep their height wherever they stand.
    const h = (modelOf(name)?.tall ?? 1) * size;
    if (h > p.most) up = Math.max(0.55, p.most / h);
  } else if (layer !== "small" && size > 0.12) {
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
  // Whoever walks behind a landmark is seen through it.
  const behind = p.behind ?? 0;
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
    skin: modelOf(name)?.made ? skinOf(S, name) : undefined,
    face: 0,
    alpha: 1 - 0.72 * behind,
    ground: layer === "small" && !o.hero ? S.landAt?.(o.px, o.py) : undefined,
    // Under a grey sky everything draws together, so it starts further apart.
    stand:
      1 +
      0.6 * (S.pick.grey ?? 0) +
      (S.set.name === "Drive-In Cinema" ? 0.7 : 0),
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
    const h0 = x.h0 ?? o.h0 ?? S.lift(p);
    push(p.z, () =>
      within(S, h0 ? moved(S.v, 0, 0, h0) : S.v, () => {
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
        x.after?.(got, p, S.v);
      }),
    );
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
          h0: riseAt(S.lay, u),
          high: 1 + 0.05 * hit,
          after: (got, p, v) => {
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
              // Clouds keep to the far edge, so nothing disappears under them.
              z: /^cloud/.test(o.name)
                ? -0.84 + 0.14 * Math.sin(A)
                : Math.sin(A) * R * 0.8 - 0.1,
              turn: A + (dir * Math.PI) / 2,
            }
          : { ...S.polar(R, A), turn: A + v.turn + (dir * Math.PI) / 2 };
      const p = {
        ...q,
        y: high
          ? mix(0.3, 0.62, o.r3) +
            (/^cloud/.test(o.name) ? 0.24 : 0) +
            0.03 * Math.sin(t * 1.4 + o.r1 * 9) +
            0.05 * hit
          : 0,
      };
      body(
        p,
        { high: 1 + 0.08 * hit, h0: high ? 0 : undefined },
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
