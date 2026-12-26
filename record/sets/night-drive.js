// Night Drive. A car follows the spiral road home while a city stands up
// behind it.
import { clamp, ease, glow, hash, mix, pool } from "../space.js";
import { asphalt, tarmac, warmth } from "../lands.js";
import {
  beams,
  car,
  house,
  lamp,
  person,
  sign,
  smear,
  tower,
  tree,
} from "../pieces.js";
import { moon } from "../sky.js";

export function traffic(S, base) {
  // The way home is not empty: a few tail lights far behind.
  for (let j = 1; j < 5; j++) {
    const s = S.s - 0.09 * j - 0.02 * hash(j * 3 + S.seed);
    if (s < 0.01) continue;
    const p = S.spot(s);
    base(p.z, () => {
      pool(
        S.v,
        j % 2 ? "#ff4a2a" : "#ffe9c0",
        p.x,
        p.z,
        0.028,
        0.7 * S.lamps,
        1,
      );
    });
  }
}

export default {
  name: "Night Drive",
  note: "a car on its way home, a city rising behind it",
  fits: "Night Hype",
  tags: {
    Electronic: 1.1,
    "Hip-Hop": 1,
    Pop: 1.1,
    Emotional: 0.8,
    Chill: 0.7,
    Rock: 0.6,
  },
  words:
    "drive driving ride road roads highway car wheel headlights night midnight home city streets lights town tonight miles",
  talk: [
    "signal",
    "road",
    "neon",
    "slow",
    "late",
    "glow",
    "night",
    "rain",
    "call",
    "drive",
    "red",
  ],
  hand: "car",
  verbs: ["streets.wake", "towers.rise", "headlights.reach"],
  hour: "Night",
  backdrops: ["Record Shelf", "City Window"],
  tones: {},
  way: { laps: 1.55, from: 0.83, to: 0.25, width: 0.122 },
  ground: (g, R, c, words) => {
    asphalt(g, R, c, words);
    // Warm earth around the house.
    warmth(g, R, c.warm, 0.2, 0.5);
  },
  path: (g, R, c, way) => tarmac(g, R, c, way),
  plan({ row, scatter, r }) {
    const block = (q, s) => {
      const tall = q() ** 1.6;
      return {
        w: mix(0.052, 0.078, q()),
        d: mix(0.046, 0.066, q()),
        h: mix(0.16, 0.5, tall) * (s < 0.12 ? 0.8 : 1),
      };
    };
    row("tower", {
      side: 1,
      step: 0.071,
      away: 0.05,
      size0: 0.037,
      tall: true,
      each: block,
    });
    row("tower", {
      side: -1,
      step: 0.073,
      away: 0.052,
      size0: 0.037,
      tall: true,
      to: 0.8,
      each: block,
    });
    row("tower", {
      side: 1,
      step: 0.082,
      away: 0.125,
      size0: 0.036,
      tall: true,
      each: (q) => ({ w: 0.066, d: 0.056, h: mix(0.26, 0.58, q()) }),
    });
    row("lamp", { side: 1, step: 0.19, away: 0.006, size0: 0.004, h: 0.05 });
    row("lamp", { side: -1, step: 0.21, away: 0.006, size0: 0.004, h: 0.05 });
    row("tree", {
      side: -1,
      step: 0.12,
      away: 0.05,
      size0: 0.02,
      from: 0.8,
      h: 0.06,
      color: "#3e6a52",
    });
    scatter("tree", 5, {
      inner: 0.13,
      outer: 0.24,
      size0: 0.02,
      gap: -0.03,
      h: 0.055,
      color: "#3e6a52",
    });
  },
  pieces: { tower, lamp, tree, sign },
  under(S, o, p) {
    if (o.kind !== "tower" || p.rise < 0.3) return;
    const back = clamp((0.25 - p.z) * 1.6);
    if (back < 0.05) return;
    const c = S.c,
      tone =
        o.r3 < 0.34
          ? c.b
          : o.r3 < 0.52
            ? c.a
            : o.r1 < 0.5
              ? "#fff1d8"
              : c.glass;
    smear(
      S,
      tone,
      p.x,
      p.z,
      o.w * 1.25,
      p.h * 0.7,
      0.5 * back * S.lamps * p.rise,
    );
  },
  center(S, push) {
    const { c, v } = S,
      p = S.polar(0, 0),
      e = S.early(0.3, 1.1);
    const turn = S.v.turn + 0.5;
    if (e <= 0) return;
    const tilt = 1 - ease((S.t - S.song.opened) / (2.4 * S.song.short)),
      on =
        clamp(0.25 + 0.75 * S.early(1.4, 1.2)) *
        mix(0.75, 1.15, S.act("home")) *
        mix(1, 1.1, S.kick);
    push(0.02, () => {
      pool(v, c.warm, 0, 0.05, 0.36, 0.5 * on * S.keep, 0);
      house(
        S,
        {
          on: on * S.keep,
          w: 0.205,
          d: 0.155,
          h: 0.078,
          peak: 0.082,
          roof: "#c23a2f",
          color: "#d8c0a0",
          r1: 0.2,
        },
        { x: 0, z: 0, turn: turn + tilt * 0.4, rise: e },
      );
    });
    const y = S.spotAt(0.125, 0.9);
    push(y.z, () => {
      const here = clamp((S.s - 0.93) / 0.05);
      if (here > 0)
        person(S, y.x, y.z, {
          h: 0.075,
          coat: "#f0b83a",
          wave: here * (0.4 + 0.6 * S.arrived),
          lit: 0.6,
        });
    });
  },
  hero(S, push, p) {
    traffic(S, push);
    push(p.z - 0.001, () => beams(S, p, { on: S.go, reach: 0.44 }));
    push(p.z + 0.012, () => {
      car(S, p, { color: S.c.see("#f0e4f4", 0.7) });
      const f = 0.05;
      const X = S.v.X(p.x + Math.cos(p.turn) * f),
        Y = S.v.Y(p.y + 0.018, p.z + Math.sin(p.turn) * f);
      glow(
        S.g,
        "#fff4d8",
        X,
        Y,
        S.v.k * 0.045,
        S.v.k * 0.035,
        0.75 * S.go * (0.8 + 0.4 * S.kick),
      );
    });
  },
  sky: { name: "the moon", draw: (S, x, z, y) => moon(S, x, z, y) },
};
