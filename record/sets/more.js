// Sixteen more worlds. What stands and moves in them is listed in ../worlds.js.
// Here is the rest: the ground, the way, the centerpiece and the sky.
import {
  TAU,
  ball,
  blend,
  box,
  clamp,
  dark,
  ease,
  fade,
  flat,
  glow,
  hash,
  light,
  mix,
  poly,
  pool,
  rod,
  stream,
  tube,
  wrap,
} from "../space.js";
import {
  asphalt,
  dashes,
  flecks,
  patches,
  ribbon,
  rungs,
  strew,
  tarmac,
  warmth,
} from "../lands.js";
import { board, puff } from "../pieces.js";
import { garland } from "../builds.js";
import { actor, model, people, shadow } from "../cast.js";
import { flame } from "../effects.js";
import { moon, sun } from "../sky.js";

// The middle turns a little with the record but never shows its back.
const facing = (S, much = 0.4) => much * Math.sin(S.v.turn);
const disc = (g, R, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.arc(R, R, R, 0, TAU);
  g.fill();
};
// Rings pressed into any ground, so it stays a record.
const grooves = (g, R, color, alpha, step = 0.017) => {
  g.strokeStyle = color;
  g.lineWidth = Math.max(0.6, R * 0.0022);
  for (let r = 0.09; r < 0.985; r += step) {
    g.globalAlpha = alpha * (0.45 + 0.55 * hash(r * 991));
    g.beginPath();
    g.arc(R, R, r * R, 0, TAU);
    g.stroke();
  }
  g.globalAlpha = 1;
};
// Half of the record under water, with a ragged shore.
function sea(g, R, { deep, foam, from = 0.25, to = 1.02, side = 0.6 }) {
  const edge = (a, off) =>
    0.2 + 0.05 * Math.sin(a * 5) + 0.03 * Math.sin(a * 11 + 2) + off;
  const path = (off) => {
    g.beginPath();
    for (let j = 0; j <= 90; j++) {
      const y = mix(-1.02, 1.02, j / 90),
        x = edge(y * 2, off) + side * 0.1;
      g.lineTo(R + x * R, R + y * R);
    }
    g.lineTo(R + to * R * 1.2, R + R * 1.1);
    g.lineTo(R + to * R * 1.2, R - R * 1.1);
    g.closePath();
  };
  g.save();
  g.beginPath();
  g.arc(R, R, R, 0, TAU);
  g.clip();
  [0, 0.05, 0.13, 0.25].forEach((off, i) => {
    path(off);
    g.fillStyle = deep[Math.min(i, deep.length - 1)];
    g.globalAlpha = i ? 0.55 : 1;
    g.fill();
  });
  g.globalAlpha = 0.75;
  g.strokeStyle = foam;
  for (const [off, w] of [
    [0, 0.012],
    [0.03, 0.005],
    [0.075, 0.003],
  ]) {
    path(off);
    g.lineWidth = w * R;
    g.stroke();
  }
  g.restore();
  g.globalAlpha = 1;
  void from;
}
const at = (S, r, a) => S.spotAt(r, a);
function crowdBand(
  S,
  push,
  {
    z = 0,
    y = 0.05,
    names = ["max-e", "ella-e", "max-d"],
    w = 0.1,
    size = 0.13,
  },
) {
  const b = S.beat;
  names.forEach((n, j) => {
    const p = {
      x: (j - (names.length - 1) / 2) * w,
      z: z + 0.012 * (j % 2),
      y: y + 0.02 * Math.abs(Math.sin(b * Math.PI + j)) * (0.3 + S.level),
      turn: Math.PI / 2 + 0.3 * Math.sin(b * 0.7 + j * 2),
    };
    push(p.z + 0.03, () =>
      actor(S, n, p, {
        size,
        act: j % 2 ? "hold" : "cheer",
        u: b / 2 + j * 0.3,
        lean: 0.06 * Math.sin(b * Math.PI + j) * S.level,
      }),
    );
  });
}
function stage(S, w, d, h, color) {
  const { v, c } = S,
    turn = facing(S, 0.22);
  pool(v, c.a, 0, 0.1, 0.42, 0.55 * S.lamps, 0);
  box(v, { x: 0, z: 0, turn }, w, d, h, {
    color,
    light: 0.18,
    edge: fade(c.a, 0.8),
    top: light(color, 0.06),
  });
  return turn;
}
const stack = (S, push, x, z, y, size, n = 2) =>
  push(z, () => {
    for (let j = 0; j < n; j++)
      model(
        S,
        "speaker",
        { x, z, y: y + j * size * 0.92, turn: Math.PI / 2 + facing(S, 0.2) },
        { size: size * (1 + 0.05 * S.kick), high: 1 + 0.06 * S.bass },
      );
  });
// Spots hung over a stage, swinging with the beat.
function rays(S, x, z, y, tones, n, reach = 0.8, a = 1) {
  const { g, v } = S;
  g.save();
  g.globalCompositeOperation = "screen";
  for (let j = 0; j < n; j++) {
    const X = v.X(x + (j - (n - 1) / 2) * 0.09),
      Y = v.Y(y, z),
      ang =
        -Math.PI / 2 +
        (j - (n - 1) / 2) * 0.24 +
        0.35 * Math.sin(S.beat * 0.4 + j * 1.7),
      l = reach * v.k,
      w = 0.075;
    const m = g.createLinearGradient(
      X,
      Y,
      X + Math.cos(ang) * l,
      Y + Math.sin(ang) * l,
    );
    const on = a * (0.2 + 0.5 * S.level) * (0.6 + 0.6 * S.kick) * S.lamps;
    m.addColorStop(0, fade(tones[j % tones.length], 0.55 * clamp(on)));
    m.addColorStop(1, fade(tones[j % tones.length], 0));
    g.fillStyle = m;
    g.beginPath();
    g.moveTo(X, Y);
    g.lineTo(X + Math.cos(ang - w) * l, Y + Math.sin(ang - w) * l);
    g.lineTo(X + Math.cos(ang + w) * l, Y + Math.sin(ang + w) * l);
    g.fill();
  }
  g.restore();
}
const plain = (o) => ({
  verbs: ["world.wake", "lights.on", "record.turn"],
  plan() {},
  pieces: {},
  words: "",
  tags: {},
  tones: {},
  v: 2,
  ...o,
});

export function lighthouse(S, x, z, h, on) {
  const { v, c, g } = S;
  const bands = 5,
    r0 = h * 0.15;
  for (let j = 0; j < bands; j++)
    tube(
      v,
      x,
      z,
      (h * 0.78 * j) / bands,
      mix(r0, r0 * 0.66, j / bands),
      (h * 0.78) / bands + 0.001,
      c.see(j % 2 ? "#a9463f" : "#e6e4df", 0.12),
      {
        r1: mix(r0, r0 * 0.66, (j + 1) / bands),
        shine: 0.12,
      },
    );
  tube(v, x, z, h * 0.78, r0 * 0.86, h * 0.02, c.see("#3a3f47", 0.1));
  tube(v, x, z, h * 0.8, r0 * 0.5, h * 0.1, blend("#5c5a4c", "#fff0b8", on), {
    shine: 0.4,
  });
  tube(v, x, z, h * 0.9, r0 * 0.62, h * 0.1, c.see("#8f3a34", 0.12), {
    r1: 0.002,
    top: null,
  });
  // The lamp goes round and sweeps the mist.
  const X = v.X(x),
    Y = v.Y(h * 0.85, z);
  glow(g, "#fff1c4", X, Y, h * 0.5 * v.k, h * 0.5 * v.k, 0.9 * on);
  g.save();
  g.globalCompositeOperation = "screen";
  for (const side of [0, Math.PI]) {
    const a = S.t * 0.7 + side,
      dx = Math.cos(a),
      dz = Math.sin(a),
      l = 1.5 * v.k;
    const ex = X + dx * l,
      ey = Y + dz * l * v.sp * 0.5,
      m = g.createLinearGradient(X, Y, ex, ey);
    m.addColorStop(0, fade("#fff1c4", 0.5 * on));
    m.addColorStop(1, fade("#fff1c4", 0));
    g.fillStyle = m;
    const nx = -(ey - Y) / l,
      ny = (ex - X) / l,
      w = 0.13 * v.k;
    g.beginPath();
    g.moveTo(X, Y);
    g.lineTo(ex + nx * w, ey + ny * w);
    g.lineTo(ex - nx * w, ey - ny * w);
    g.fill();
  }
  g.restore();
}
const lamps = (S) => clamp(0.35 + 0.75 * S.lamps);

export const more = [
  plain({
    name: "Overcast Coast",
    note: "a grey sea, a boardwalk and a lighthouse in the mist",
    hand: "walker",
    hour: "Day",
    weather: "Fog",
    // Grey enough by itself: fog and rain leave the town clear.
    haze: 0.3,
    backdrops: ["Grey Window", "Cafe Table"],
    talk: [
      "coast",
      "grey",
      "tide",
      "salt",
      "wool",
      "low",
      "shore",
      "mist",
      "hold",
      "still",
      "sea",
    ],
    verbs: ["tide.rise", "lighthouse.turn", "fog.settle"],
    tones: {
      wall: "#59626d",
      shelf: "#46525f",
      trim: "#8d9aa6",
      desk: "#2e343c",
      a: "#8fb0bd",
      b: "#a9c4c4",
      warm: "#f2cf94",
      glass: "#ffe3ad",
      cream: "#d5dbdf",
      ink: "#0d1115",
      body: "#23282f",
      line: "#dfe8ec",
    },
    grey: 0.5,
    way: { laps: 1.45, from: 0.82, to: 0.27, width: 0.115, wave: 0.012 },
    ground(g, R, c, words) {
      disc(g, R, "#4d5350");
      patches(g, R, ["#5d625b", "#6b6d62", "#444c4d", "#77766a"], 90, 5, {
        alpha: 0.5,
      });
      sea(g, R, {
        deep: ["#5b7378", "#46616a", "#375058", "#2b424b"],
        foam: "#dfe9ea",
      });
      flecks(g, R, ["#c9cdc4", "#8f9690", "#2f3638"], 420, 8, 0.004, 0.5);
      grooves(g, R, "#10171b", 0.42);
      grooves(g, R, "#c3d0d4", 0.1, 0.031);
      void [c, words];
    },
    path(g, R, c, way) {
      ribbon(g, R, way, "#2a2c2d", 1.14, 0.6);
      ribbon(g, R, way, "#776c5e", 1);
      rungs(
        g,
        R,
        way,
        "#a19583",
        3,
        1,
        0.011,
        0.9,
        (j) => 0.55 + 0.45 * hash(j * 7),
      );
      rungs(g, R, way, "#393633", 3.02, 1, 0.0022, 0.8);
      ribbon(g, R, way, "#5d554b", 0.05, 1, 0.47);
      ribbon(g, R, way, "#5d554b", 0.05, 1, -0.47);
      void c;
    },
    center(S, push) {
      push(-0.01, () => {
        for (let j = 0; j < 6; j++) {
          const p = at(S, 0.1, j * 1.05);
          model(
            S,
            j % 2 ? "stone-a" : "rock-b",
            { ...p, turn: p.turn + j },
            { size: 0.13, dye: "#6d757a", tint: [0.42, 0.46, 0.48, 0.75] },
          );
        }
      });
      push(0.03, () => lighthouse(S, 0, 0, 0.46, lamps(S)));
    },
    sky: {
      name: "a pale sun behind cloud",
      draw: (S, x, z, y) =>
        moon(S, x, z, y, 0.14, {
          color: "#cfd6da",
          halo: "#aeb9c0",
          craters: 0,
        }),
    },
  }),
  plain({
    name: "Autumn Town",
    note: "leaves over a small town, a clock tower and long shadows",
    hand: "walker",
    hour: "Sunset",
    weather: "Leaves",
    backdrops: ["Cafe Table", "Fireplace"],
    talk: [
      "amber",
      "leaf",
      "october",
      "home",
      "slow",
      "rust",
      "cider",
      "walk",
      "gold",
      "again",
    ],
    verbs: ["leaves.fall", "porch.glow", "bells.ring"],
    tones: {
      wall: "#4a2a22",
      shelf: "#7a4a30",
      trim: "#c98a52",
      desk: "#2c1a14",
      a: "#ff9a4a",
      b: "#e2574a",
      warm: "#ffb85a",
      glass: "#ffdc94",
      cream: "#f3dcb4",
    },
    way: { laps: 1.5, from: 0.82, to: 0.26, width: 0.115 },
    ground(g, R) {
      disc(g, R, "#3f3a22");
      patches(g, R, ["#5a4a26", "#6d4a22", "#4a4a28", "#7a4a20"], 110, 3, {
        alpha: 0.5,
      });
      flecks(
        g,
        R,
        ["#d9772b", "#b8452a", "#e8b04a", "#8a3a22"],
        1500,
        6,
        0.007,
        0.85,
      );
      grooves(g, R, "#120c08", 0.4);
    },
    path(g, R, c, way) {
      ribbon(g, R, way, "#2d211b", 1.1);
      ribbon(g, R, way, "#8a6a52", 0.96);
      rungs(g, R, way, "#5d4538", 1.6, 0.94, 0.003, 0.7);
      dashes(g, R, way, "#a88468", 0.24, 0.02, 0.01, 0.006, 0.6);
      strew(g, R, way, 240, 5, (q, x, y, r) => {
        q.fillStyle = ["#e08a34", "#b8452a", "#efc05a"][Math.floor(r() * 3)];
        q.fillRect(x, y, R * 0.011, R * 0.007);
      });
    },
    center(S, push) {
      const p = { x: 0, z: 0, turn: Math.PI / 2 + facing(S, 0.6) };
      push(-0.06, () =>
        model(
          S,
          "big-tree",
          { x: -0.12, z: -0.06, turn: S.v.turn },
          { size: 0.3, dye: "#d9772b", lean: 0.02 * S.sway },
        ),
      );
      push(-0.05, () =>
        model(
          S,
          "round-tree",
          { x: 0.15, z: -0.05, turn: S.v.turn },
          { size: 0.24, dye: "#b8452a", lean: 0.02 * S.sway },
        ),
      );
      push(0.03, () => {
        pool(S.v, S.c.warm, 0, 0.1, 0.34, 0.6 * lamps(S), 0);
        model(S, "church", p, { size: 0.36, dye: "#8a3d30", lit: lamps(S) });
        glow(
          S.g,
          S.c.glass,
          S.v.X(0),
          S.v.Y(0.05, 0.12),
          S.v.k * 0.09,
          S.v.k * 0.07,
          0.7 * lamps(S),
        );
      });
    },
    sky: {
      name: "a low orange sun",
      draw: (S, x, z, y) =>
        sun(S, x, z, y, 0.15, { color: "#ffa94a", low: "#d9482e" }),
    },
  }),
  plain({
    name: "Rooftop Summer Night",
    note: "string lights, a warm breeze and the city below",
    hand: "walker",
    hour: "Night",
    weather: "None",
    backdrops: ["Rooftop", "City Window"],
    talk: [
      "rooftop",
      "warm",
      "tonight",
      "skyline",
      "stay",
      "glow",
      "breeze",
      "late",
      "dance",
    ],
    verbs: ["strings.glow", "city.hum", "ice.clink"],
    tones: {
      wall: "#1b1a44",
      shelf: "#3c3a86",
      trim: "#8c86e0",
      desk: "#15142e",
      a: "#ff7a9c",
      b: "#5fd0ff",
      warm: "#ffc25a",
      glass: "#ffe0a0",
    },
    way: { laps: 1.5, from: 0.82, to: 0.27, width: 0.118 },
    ground(g, R, c, words) {
      asphalt(g, R, c, words, { color: "#14132a", level: 0.3 });
      patches(g, R, ["#1e2146", "#241f42", "#191a38"], 40, 4, { alpha: 0.6 });
      warmth(g, R, c.warm, 0.42, 0.4);
    },
    path(g, R, c, way) {
      ribbon(g, R, way, "#0c0b18", 1.1);
      ribbon(g, R, way, "#5d4a4a", 0.98);
      rungs(
        g,
        R,
        way,
        "#7d6458",
        2.4,
        0.96,
        0.009,
        0.75,
        (j) => 0.5 + 0.5 * hash(j),
      );
      ribbon(g, R, way, c.warm, 0.03, 0.7, 0.5);
      ribbon(g, R, way, c.warm, 0.03, 0.7, -0.5);
    },
    center(S, push) {
      const { c } = S;
      const posts = [0, 1, 2, 3, 4].map((j) => at(S, 0.18, (j / 5) * TAU));
      push(-0.02, () => {
        box(S.v, { x: 0, z: 0, turn: S.v.turn }, 0.3, 0.26, 0.05, {
          color: "#2b2a4c",
          light: 0.2,
          edge: fade(c.a, 0.6),
          top: "#3b3550",
        });
        pool(S.v, c.warm, 0, 0, 0.34, 0.6 * S.lamps, 0);
      });
      push(0, () => {
        model(
          S,
          "roof-tank",
          { x: 0.02, z: -0.05, y: 0.05, turn: S.v.turn },
          { size: 0.2 },
        );
        model(
          S,
          "sofa",
          { x: -0.06, z: 0.05, y: 0.05, turn: Math.PI / 2 },
          { size: 0.11 },
        );
      });
      posts.forEach((p, j) => {
        const q = posts[(j + 1) % 5];
        push(Math.max(p.z, q.z), () => {
          rod(S.v, [p.x, 0, p.z], [p.x, 0.2, p.z], 0.006, "#8a86a8");
          garland(S, p, q, 0.2, [c.warm, c.a, c.b, "#fff0c0"], 0.045, 7);
        });
      });
    },
    sky: {
      name: "a big summer moon",
      draw: (S, x, z, y) => moon(S, x, z, y, 0.16, { color: "#ffe6b8" }),
    },
  }),
  plain({
    name: "Underwater City",
    note: "a drowned city, lanterns lit, fish between the columns",
    hand: "diver",
    hour: "Night",
    weather: "None",
    backdrops: ["Deep Water", "Plain Gradient"],
    talk: [
      "deep",
      "blue",
      "drift",
      "quiet",
      "pressure",
      "coral",
      "below",
      "breathe",
      "slow",
    ],
    verbs: ["bubbles.rise", "coral.sway", "bells.sink"],
    tones: {
      wall: "#06303f",
      shelf: "#0f6076",
      trim: "#46b3bf",
      desk: "#052029",
      a: "#35d6c8",
      b: "#7aa8ff",
      warm: "#ffd98a",
      glass: "#d8ffe9",
      cream: "#c9f2ea",
      body: "#06222c",
    },
    under: true,
    way: { laps: 1.5, from: 0.82, to: 0.27, width: 0.118, wave: 0.015 },
    ground(g, R, c) {
      disc(g, R, "#0b3440");
      patches(g, R, ["#14505a", "#0e3d4e", "#1d6463", "#0a2c3a"], 100, 7, {
        alpha: 0.5,
      });
      flecks(g, R, ["#e8d9a0", "#7fe0d0", "#d88a7a"], 500, 2, 0.005, 0.6);
      grooves(g, R, "#03141b", 0.45);
      warmth(g, R, c.b, 0.6, 0.2);
    },
    path(g, R, c, way) {
      ribbon(g, R, way, "#c9b98a", 1.05, 0.55);
      ribbon(g, R, way, "#a89a72", 0.8, 0.5);
      rungs(g, R, way, "#d9cb9c", 2.2, 0.9, 0.004, 0.4);
      ribbon(g, R, way, c.a, 0.03, 0.6, 0.5);
      ribbon(g, R, way, c.a, 0.03, 0.6, -0.5);
    },
    base(S) {
      // Light from the surface plays over the sand.
      const { g, v, t } = S;
      flat(v, 0.001, v.yaw, () => {
        g.globalCompositeOperation = "screen";
        g.strokeStyle = "#8ff0e4";
        for (let j = 0; j < 26; j++) {
          const r = 0.1 + 0.85 * hash(j * 3),
            a = hash(j * 7) * TAU + 0.1 * Math.sin(t * 0.5 + j);
          g.globalAlpha = 0.09 * (1 + Math.sin(t * 1.2 + j * 2));
          g.lineWidth = 0.012;
          g.beginPath();
          g.arc(
            0.06 * Math.sin(t * 0.4 + j),
            0,
            r,
            a,
            a + 0.5 + 0.3 * Math.sin(t * 0.8 + j),
          );
          g.stroke();
        }
        g.globalAlpha = 1;
        g.globalCompositeOperation = "source-over";
      });
    },
    center(S, push) {
      push(0.02, () => {
        pool(S.v, S.c.a, 0, 0.06, 0.4, 0.55 * S.lamps, 0);
        model(
          S,
          "castle",
          { x: 0, z: 0, turn: S.v.turn },
          { size: 0.42, dye: "#2f8a94", lit: 1 },
        );
        for (let j = 0; j < 5; j++)
          glow(
            S.g,
            S.c.warm,
            S.v.X(0.07 * Math.cos(j * 2 + S.v.turn)),
            S.v.Y(0.08 + 0.06 * j, 0.05),
            S.v.k * 0.035,
            S.v.k * 0.035,
            0.8 * S.lamps,
          );
      });
      push(0.6, () => {
        const { g, v, t } = S;
        for (let j = 0; j < 34; j++) {
          const u = wrap(t * (0.09 + 0.07 * hash(j)) + hash(j * 3), 1),
            x = (hash(j * 5) - 0.5) * 1.7 + 0.03 * Math.sin(t * 2 + j),
            z = (hash(j * 11) - 0.5) * 1.3,
            r = (0.006 + 0.012 * hash(j * 13)) * v.k * (0.6 + u);
          g.globalAlpha = 0.6 * Math.sin(Math.PI * u);
          g.strokeStyle = "#d4fffa";
          g.lineWidth = Math.max(0.7, r * 0.16);
          g.beginPath();
          g.arc(v.X(x), v.Y(u * 0.75, z), r, 0, TAU);
          g.stroke();
        }
        g.globalAlpha = 1;
      });
    },
    sky: {
      name: "the sun through the surface",
      draw: (S, x, z, y) =>
        moon(S, x, z, y, 0.13, {
          color: "#bff5ec",
          halo: "#4fd8cc",
          craters: 0,
        }),
    },
  }),
  plain({
    name: "Drive-In Cinema",
    note: "rows of cars under a giant screen",
    hand: "car",
    hour: "Night",
    weather: "None",
    backdrops: ["Record Shelf", "Rooftop"],
    talk: [
      "reel",
      "popcorn",
      "scene",
      "summer",
      "park",
      "kiss",
      "roll",
      "credits",
      "silver",
    ],
    verbs: ["projector.roll", "cars.park", "popcorn.pop"],
    tones: {
      wall: "#2b1740",
      shelf: "#6a3a78",
      trim: "#c98ad0",
      desk: "#1a1026",
      a: "#ff5f7a",
      b: "#5fd6d0",
      warm: "#ffc46a",
      glass: "#fff0c0",
    },
    way: { laps: 1.5, from: 0.83, to: 0.3, width: 0.12 },
    ground(g, R, c, words) {
      asphalt(g, R, c, words, { color: "#1c1424" });
      patches(g, R, ["#33263c", "#2a2032"], 50, 9, { alpha: 0.5 });
      flecks(g, R, ["#ffffff", c.warm], 160, 3, 0.004, 0.4);
    },
    path: (g, R, c, way) => tarmac(g, R, c, way),
    center(S, push) {
      const { v, c, g } = S,
        turn = facing(S, 0.3),
        w = 0.44,
        h = 0.25,
        y = 0.13;
      push(-0.05, () => {
        for (const x of [-0.17, 0.17])
          rod(
            v,
            [x * Math.cos(turn), 0, x * Math.sin(turn)],
            [x * Math.cos(turn), y, x * Math.sin(turn)],
            0.014,
            "#4a4058",
          );
        box(v, { x: 0, z: 0, y, turn }, w + 0.03, 0.02, h + 0.03, {
          color: "#1a1420",
          light: 0.2,
          edge: fade(c.a, 0.7),
        });
        const cu = Math.cos(turn) * w * 0.5,
          su = Math.sin(turn) * w * 0.5,
          on = 0.35 + 0.65 * S.open,
          P = (i, j) => [i * cu, y + 0.015 + j * h, i * su + 0.012];
        poly(
          v,
          [P(-1, 0), P(1, 0), P(1, 1), P(-1, 1)],
          blend("#2a2436", blend("#e9f0ff", c.a, 0.12), on),
        );
        // What is on the screen: two people and a sunset, cut to the beat.
        g.save();
        g.beginPath();
        for (const q of [P(-1, 0), P(1, 0), P(1, 1), P(-1, 1)])
          g.lineTo(v.X(q[0]), v.Y(q[1], q[2]));
        g.clip();
        const scene = Math.floor(Math.max(0, S.beat) / 8) % 4,
          X = v.X(0),
          Y = v.Y(y + h * 0.5, 0.012),
          k = v.k;
        const tones = [
          ["#ffb36a", "#c84a7a"],
          ["#7ac0e8", "#2a4a8a"],
          ["#e86a7a", "#3a1a4a"],
          ["#f0e0b0", "#7a5a4a"],
        ][scene];
        const m = g.createLinearGradient(0, Y - k * 0.14, 0, Y + k * 0.12);
        m.addColorStop(0, tones[1]);
        m.addColorStop(1, tones[0]);
        g.globalAlpha = 0.85 * on * (0.92 + 0.08 * hash(Math.floor(S.t * 12)));
        g.fillStyle = m;
        g.fillRect(X - k * 0.3, Y - k * 0.2, k * 0.6, k * 0.4);
        g.fillStyle = "#1a0f1c";
        const slide = Math.sin(S.t * 0.3) * k * 0.03;
        if (scene % 2 === 0) {
          for (const s of [-1, 1]) {
            g.beginPath();
            g.arc(
              X + slide + s * k * (0.055 - 0.012 * S.voice),
              Y - k * 0.005,
              k * 0.033,
              0,
              TAU,
            );
            g.fill();
            g.beginPath();
            g.ellipse(
              X + slide + s * k * 0.075,
              Y + k * 0.1,
              k * 0.06,
              k * 0.075,
              0,
              0,
              TAU,
            );
            g.fill();
          }
        } else {
          g.fillStyle = "#fff4cf";
          g.beginPath();
          g.arc(X + slide * 2, Y - k * 0.01, k * 0.045, 0, TAU);
          g.fill();
          g.fillStyle = "#1a0f1c";
          g.fillRect(X - k * 0.3, Y + k * 0.06, k * 0.6, k * 0.1);
          for (let j = 0; j < 9; j++)
            g.fillRect(
              X - k * 0.25 + j * k * 0.06,
              Y + k * (0.06 - 0.05 * hash(j)),
              k * 0.035,
              k * 0.1,
            );
        }
        g.restore();
        glow(
          g,
          "#dfe8ff",
          X,
          Y,
          k * 0.42,
          k * 0.3,
          0.3 * on * (0.8 + 0.3 * S.kick),
          0,
        );
        pool(v, "#cfe0ff", 0, 0.22, 0.42, 0.55 * on, 0);
      });
    },
    sky: { name: "a silver moon", draw: (S, x, z, y) => moon(S, x, z, y) },
  }),
  plain({
    name: "Skate Park",
    note: "ramps, spray paint and a long afternoon",
    hand: "skater",
    hour: "Sunset",
    weather: "None",
    backdrops: ["Record Shop", "Studio Monitors"],
    talk: [
      "kick",
      "flip",
      "roll",
      "crew",
      "spray",
      "drop in",
      "again",
      "summer",
      "grind",
    ],
    verbs: ["wheels.roll", "ramp.launch", "paint.dry"],
    tones: {
      wall: "#2c2a55",
      shelf: "#d0563c",
      trim: "#f0a24a",
      desk: "#1d1a30",
      a: "#ff6a3c",
      b: "#38c6b4",
      warm: "#ffc14a",
      glass: "#ffe4a8",
    },
    way: { laps: 1.6, from: 0.82, to: 0.28, width: 0.12, wave: 0.02 },
    ground(g, R, c) {
      disc(g, R, "#8a8790");
      patches(g, R, ["#9a97a0", "#7a7884", "#a6a2a6"], 70, 5, { alpha: 0.5 });
      const r = stream(77);
      for (let j = 0; j < 26; j++) {
        // Sprayed shapes.
        const a = r() * TAU,
          d = Math.sqrt(r()) * R * 0.9,
          x = R + Math.cos(a) * d,
          y = R + Math.sin(a) * d,
          s = R * mix(0.03, 0.09, r());
        g.globalAlpha = 0.75;
        g.strokeStyle = g.fillStyle = [c.a, c.b, c.warm, "#e84a8a", "#f4f0ff"][
          j % 5
        ];
        g.lineWidth = s * 0.22;
        g.beginPath();
        if (j % 3 === 0) g.arc(x, y, s, 0, TAU);
        else if (j % 3 === 1) {
          for (let i = 0; i <= 5; i++)
            g.lineTo(x + (i - 2.5) * s * 0.5, y + (i % 2 ? s : -s) * 0.6);
        } else {
          for (let i = 0; i <= 10; i++)
            g.lineTo(
              x + Math.cos((i * TAU) / 10) * s * (i % 2 ? 0.45 : 1),
              y + Math.sin((i * TAU) / 10) * s * (i % 2 ? 0.45 : 1),
            );
        }
        j % 3 === 2 ? g.fill() : g.stroke();
      }
      g.globalAlpha = 1;
      grooves(g, R, "#2a2834", 0.36);
    },
    path(g, R, c, way) {
      ribbon(g, R, way, "#3a3846", 1.1);
      ribbon(g, R, way, "#5d5a6a", 0.98);
      ribbon(g, R, way, c.warm, 0.05, 0.9, 0.46);
      ribbon(g, R, way, c.b, 0.05, 0.9, -0.46);
      dashes(g, R, way, "#ffffff", 0, 0.006, 0.03, 0.03, 0.5);
    },
    center(S, push) {
      // A half-pipe with someone always in the air.
      const { v, c } = S,
        turn = facing(S, 0.5),
        cu = Math.cos(turn),
        su = Math.sin(turn),
        N = 12,
        d = 0.09;
      const rim = (u) => [u * 0.21, 0.13 * Math.abs(u) ** 2.4 + 0.012];
      const P = (u, j) => {
        const [x, y] = rim(u);
        return [x * cu - j * d * su, y, x * su + j * d * cu];
      };
      push(0, () => {
        for (let i = 0; i < N; i++) {
          const a = mix(-1, 1, i / N),
            b = mix(-1, 1, (i + 1) / N);
          poly(
            v,
            [P(a, -1), P(b, -1), P(b, 1), P(a, 1)],
            blend(
              "#c98a4a",
              i < N / 2 ? "#5a3a2a" : "#ffe0a8",
              0.15 + 0.35 * Math.abs(a),
            ),
            "#5a3a2433",
            0.003,
          );
        }
        for (const s of [-1, 1]) {
          const e = P(s, 1),
            f = P(s, -1);
          poly(v, [e, f, [f[0], 0, f[2]], [e[0], 0, e[2]]], "#7a4e30");
          rod(v, e, f, 0.008, light(c.b, 0.3));
        }
        poly(
          v,
          [
            P(-1, 1),
            ...Array.from({ length: 13 }, (_, i) => P(mix(-1, 1, i / 12), 1)),
            [P(1, 1)[0], 0, P(1, 1)[2]],
            [P(-1, 1)[0], 0, P(-1, 1)[2]],
          ],
          blend(c.a, "#000000", 0.25),
        );
      });
      push(0.05, () => {
        const w = S.beat * Math.PI * 0.25,
          u = Math.sin(w),
          fly = Math.max(0, Math.abs(u) - 0.86) / 0.14,
          [x, y] = rim(clamp(u, -1, 1));
        const p = {
          x: x * cu,
          z: x * su + 0.02,
          y: y + 0.1 * fly,
          turn: turn + (Math.cos(w) > 0 ? 0 : Math.PI) + fly * 3,
        };
        actor(S, "ella-f", p, {
          size: 0.12,
          act: fly > 0.2 ? "jump" : "hold",
          u: 0.4,
          lean: -u * 0.5,
        });
        box(
          v,
          { x: p.x, z: p.z, y: p.y - 0.004, turn: p.turn },
          0.05,
          0.016,
          0.005,
          { color: c.b, light: 0.3 },
        );
      });
    },
    sky: {
      name: "the last sun of the day",
      draw: (S, x, z, y) => sun(S, x, z, y, 0.15),
    },
  }),
  plain({
    name: "Mountain Cabin Storm",
    note: "one lit window under the peaks while the storm rolls in",
    hand: "climber",
    hour: "Night",
    weather: "Storm",
    backdrops: ["Fireplace", "Grey Window"],
    talk: [
      "thunder",
      "pine",
      "shelter",
      "ridge",
      "hold on",
      "north",
      "wind",
      "ember",
    ],
    verbs: ["thunder.roll", "pines.bend", "fire.hold"],
    tones: {
      wall: "#1b2230",
      shelf: "#3f4c60",
      trim: "#7f93ad",
      desk: "#1a1512",
      a: "#7fa4d8",
      b: "#9ac0d0",
      warm: "#ffab4e",
      glass: "#ffd28a",
      cream: "#ccd6e2",
    },
    grey: 0.2,
    way: { laps: 1.5, from: 0.82, to: 0.27, width: 0.11, wave: 0.025 },
    ground(g, R) {
      disc(g, R, "#202a28");
      patches(g, R, ["#2d3a34", "#36453a", "#273036", "#1a2324"], 110, 11, {
        alpha: 0.55,
      });
      flecks(g, R, ["#6f7f84", "#95a3a8", "#141b1c"], 700, 4, 0.006, 0.6);
      grooves(g, R, "#080c0d", 0.45);
    },
    path(g, R, c, way) {
      ribbon(g, R, way, "#14100d", 1.15, 0.6);
      ribbon(g, R, way, "#4e4035", 0.95);
      strew(g, R, way, 320, 9, (q, x, y, r) => {
        q.fillStyle = r() < 0.5 ? "#6b5a4a" : "#332820";
        q.fillRect(x, y, R * 0.009, R * 0.006);
      });
      ribbon(g, R, way, "#2a211b", 0.12, 0.7, 0.2);
      ribbon(g, R, way, "#2a211b", 0.12, 0.7, -0.2);
      void c;
    },
    center(S, push) {
      const on = clamp(0.6 + 0.5 * S.lamps);
      push(-0.08, () => {
        model(
          S,
          "mountain",
          { x: -0.09, z: -0.08, turn: S.v.turn },
          { size: 0.34, up: 1.25, tint: [0.42, 0.48, 0.58, 0.45] },
        );
        model(
          S,
          "pine-b",
          { x: 0.15, z: -0.07, turn: 0 },
          { size: 0.24, lean: 0.05 * S.sway + 0.08 * S.gust },
        );
      });
      push(0.05, () => {
        pool(S.v, S.c.warm, 0.02, 0.15, 0.34, 0.8 * on, 0);
        model(
          S,
          "cottage",
          { x: 0.02, z: 0.03, turn: Math.PI / 2 + facing(S, 0.5) },
          { size: 0.24, dye: "#7a4234" },
        );
        glow(
          S.g,
          "#ffb45a",
          S.v.X(0.02),
          S.v.Y(0.06, 0.13),
          S.v.k * 0.1,
          S.v.k * 0.08,
          on * (0.85 + 0.15 * Math.sin(S.t * 9)),
        );
        puff(S, 0.08, 0, 0.21, 1.2, 0.3, "#b8c0cc", 0.3);
      });
    },
    sky: {
      name: "a moon behind the storm",
      draw: (S, x, z, y) => moon(S, x, z, y, 0.14, { color: "#aebbcb" }),
    },
  }),
  plain({
    name: "Subway Late Night",
    note: "the last train, white tiles and tired faces",
    hand: "train",
    hour: "Night",
    weather: "None",
    backdrops: ["Subway Wall", "City Window"],
    talk: [
      "platform",
      "last train",
      "mind the gap",
      "late",
      "tile",
      "hum",
      "alone",
      "next stop",
    ],
    verbs: ["train.arrive", "lights.flicker", "doors.open"],
    tones: {
      wall: "#1d2a2e",
      shelf: "#2f5a5c",
      trim: "#7fb0aa",
      desk: "#141a1c",
      a: "#4fd0b8",
      b: "#ffd166",
      warm: "#ffe08a",
      glass: "#f4ffe0",
      cream: "#e4ead8",
    },
    way: { laps: 1.5, from: 0.83, to: 0.3, width: 0.13 },
    ground(g, R, c, words) {
      disc(g, R, "#2a3032");
      const r = stream(3);
      for (let d = 0.12; d < 0.98; d += 0.05)
        for (let a = 0; a < TAU; a += 0.055 / d) {
          g.globalAlpha = 0.12 + 0.28 * r();
          g.fillStyle = r() < 0.06 ? c.a : "#aab6b4";
          g.beginPath();
          g.arc(R, R, (d + 0.022) * R, a, a + 0.05 / d);
          g.arc(R, R, (d - 0.022) * R, a + 0.05 / d, a, true);
          g.fill();
        }
      g.globalAlpha = 1;
      grooves(g, R, "#0a0e0f", 0.34);
      void words;
    },
    path(g, R, c, way) {
      ribbon(g, R, way, "#0b0d0f", 1.12);
      ribbon(g, R, way, c.b, 0.07, 1, 0.55);
      ribbon(g, R, way, c.b, 0.07, 1, -0.55);
      rungs(g, R, way, "#3b3430", 2.2, 0.72, 0.009, 1);
      ribbon(g, R, way, "#b9c4c8", 0.05, 1, 0.24);
      ribbon(g, R, way, "#b9c4c8", 0.05, 1, -0.24);
    },
    center(S, push) {
      const { v, c } = S,
        turn = facing(S, 0.4),
        on = lamps(S) * (hash(Math.floor(S.t * 7)) < 0.05 ? 0.75 : 1);
      push(0, () => {
        pool(v, "#eafff2", 0, 0.1, 0.4, 0.55 * on, 0);
        box(v, { x: 0, z: 0, turn }, 0.34, 0.2, 0.03, {
          color: "#59666a",
          light: 0.2,
          top: "#8b9896",
          edge: c.b,
        });
        for (const x of [-0.13, 0.13])
          model(
            S,
            "pillar",
            {
              x: x * Math.cos(turn),
              z: x * Math.sin(turn) - 0.05,
              y: 0.03,
              turn,
            },
            { size: 0.2 },
          );
        box(v, { x: 0, z: -0.05, y: 0.21, turn }, 0.36, 0.08, 0.02, {
          color: "#3a474a",
          light: 0.2,
        });
        glow(
          S.g,
          "#f0fff4",
          v.X(0),
          v.Y(0.2, -0.03),
          v.k * 0.24,
          v.k * 0.05,
          0.9 * on,
        );
        model(
          S,
          "bench",
          { x: -0.05, z: 0.03, y: 0.03, turn: turn + Math.PI / 2 },
          { size: 0.1 },
        );
      });
      push(0.05, () => {
        actor(
          S,
          "max-d",
          { x: -0.05, z: 0.035, y: 0.03, turn: turn + Math.PI / 2 },
          { size: 0.11, act: "sit" },
        );
        board(S, 0, 0.0, 0.265, "LAST TRAIN", c.b, 0.026, on);
      });
    },
    sky: {
      name: "a station clock",
      draw: (S, x, z, y) => stationClock(S, x, z, y),
    },
  }),
  plain({
    name: "Y2K Bedroom",
    note: "a chunky computer, posters, a disco ball and glitter gel pens",
    hand: "dancer",
    hour: "Dawn",
    weather: "None",
    backdrops: ["Bedroom Desk", "Dorm Desk"],
    talk: [
      "brb",
      "burned cd",
      "glitter",
      "dial up",
      "crush",
      "away msg",
      "butterfly",
      "2002",
    ],
    verbs: ["modem.sing", "disco.spin", "phone.flip"],
    tones: {
      wall: "#7a4fb0",
      shelf: "#ff7ac0",
      trim: "#9fe0ff",
      desk: "#4a2f70",
      a: "#ff5fc0",
      b: "#5fe0ff",
      warm: "#ffd24a",
      glass: "#e8f8ff",
      cream: "#fff0fa",
      body: "#5a3a80",
    },
    way: { laps: 1.5, from: 0.82, to: 0.28, width: 0.118 },
    ground(g, R, c) {
      disc(g, R, "#8a5fc0");
      for (let j = 0; j < 8; j++) {
        g.fillStyle = j % 2 ? "#a878d8" : "#ff8fd0";
        g.globalAlpha = 0.5;
        g.beginPath();
        g.moveTo(R, R);
        g.arc(R, R, R, (j / 8) * TAU, ((j + 0.5) / 8) * TAU);
        g.fill();
      }
      g.globalAlpha = 1;
      const r = stream(5);
      for (let j = 0; j < 46; j++) {
        const a = r() * TAU,
          d = Math.sqrt(r()) * R * 0.93,
          s = R * mix(0.012, 0.032, r());
        g.fillStyle = [c.b, c.warm, "#ffffff", c.a][j % 4];
        g.globalAlpha = 0.8;
        g.beginPath();
        for (let i = 0; i < 10; i++)
          g.lineTo(
            R +
              Math.cos(a) * d +
              Math.cos((i * TAU) / 10) * s * (i % 2 ? 0.45 : 1),
            R +
              Math.sin(a) * d +
              Math.sin((i * TAU) / 10) * s * (i % 2 ? 0.45 : 1),
          );
        g.fill();
      }
      g.globalAlpha = 1;
      grooves(g, R, "#3a1f60", 0.3);
    },
    path(g, R, c, way) {
      ribbon(g, R, way, "#ffffff", 1.12, 0.9);
      ribbon(g, R, way, c.b, 0.98);
      dashes(g, R, way, "#ffffff", 0, 0.05, 0.02, 0.05, 0.75);
      ribbon(g, R, way, c.a, 0.06, 1, 0.42);
      ribbon(g, R, way, c.a, 0.06, 1, -0.42);
    },
    center(S, push) {
      const turn = Math.PI / 2 + facing(S, 0.5);
      push(0, () => {
        pool(S.v, S.c.b, 0, 0.12, 0.34, 0.6 * S.lamps, 0);
        model(
          S,
          "bed",
          { x: -0.07, z: -0.03, turn: turn + 0.4 },
          { size: 0.24, dye: "#ff7ac0" },
        );
      });
      push(0.05, () => {
        model(
          S,
          "computer",
          { x: 0.1, z: 0.05, turn: turn - 0.3 },
          { size: 0.17 },
        );
        glow(
          S.g,
          "#7af0ff",
          S.v.X(0.09),
          S.v.Y(0.1, 0.1),
          S.v.k * 0.09,
          S.v.k * 0.08,
          0.7 + 0.3 * S.hat,
        );
      });
      push(0.02, () => mirrorBall(S, 0, 0, 0.42, 0.055));
    },
    sky: {
      name: "a disco ball",
      draw: (S, x, z, y) => mirrorBall(S, x, z, y + 0.13, 0.13),
    },
  }),
  plain({
    name: "Cathedral of Light",
    note: "columns, candles and colored light from a rose window",
    hand: "pilgrim",
    hour: "Night",
    weather: "Dust Motes",
    backdrops: ["Plain Gradient", "Fireplace"],
    talk: [
      "grace",
      "rise",
      "holy",
      "echo",
      "stone",
      "choir",
      "light",
      "mercy",
      "above",
    ],
    verbs: ["choir.rise", "candles.wake", "glass.burn"],
    tones: {
      wall: "#241a4a",
      shelf: "#6a5ab8",
      trim: "#e0c880",
      desk: "#171230",
      a: "#9a7aff",
      b: "#ffcf6a",
      warm: "#ffd98a",
      glass: "#fff0c8",
      cream: "#fff6e0",
    },
    way: { laps: 1.5, from: 0.82, to: 0.28, width: 0.115 },
    ground(g, R, c) {
      disc(g, R, "#3a3560");
      const tones = [c.a, "#5f8aff", c.b, "#e0607a", "#58c8a8"];
      // Light through stained glass, thrown on the floor.
      for (let ring = 0; ring < 4; ring++) {
        const n = [12, 18, 24, 30][ring],
          r0 = 0.24 + ring * 0.185,
          r1 = r0 + 0.17;
        for (let j = 0; j < n; j++) {
          g.globalAlpha = 0.16 + 0.24 * hash(j * 7 + ring * 31);
          g.fillStyle = tones[(j + ring * 2) % 5];
          g.beginPath();
          g.arc(R, R, r1 * R, (j / n) * TAU + 0.02, ((j + 1) / n) * TAU - 0.02);
          g.arc(
            R,
            R,
            r0 * R,
            ((j + 1) / n) * TAU - 0.02,
            (j / n) * TAU + 0.02,
            true,
          );
          g.fill();
        }
      }
      g.globalAlpha = 1;
      grooves(g, R, "#0f0c24", 0.45);
      warmth(g, R, c.warm, 0.4, 0.4);
    },
    path(g, R, c, way) {
      ribbon(g, R, way, "#e6c878", 1.08, 0.9);
      ribbon(g, R, way, "#7a2440", 0.94);
      rungs(g, R, way, "#a43a5a", 1.4, 0.8, 0.004, 0.6);
      ribbon(g, R, way, "#e6c878", 0.025, 0.9, 0.36);
      ribbon(g, R, way, "#e6c878", 0.025, 0.9, -0.36);
      void c;
    },
    center(S, push) {
      const { v, g, c } = S,
        turn = facing(S, 0.35),
        on = lamps(S);
      push(-0.05, () => {
        pool(v, c.warm, 0, 0.12, 0.44, 0.7 * on, 0);
        model(
          S,
          "arch",
          { x: 0, z: -0.02, turn: turn + Math.PI / 2 },
          { size: 0.34, tint: [0.75, 0.72, 0.86, 0.5] },
        );
        // The rose window.
        const X = v.X(0),
          Y = v.Y(0.36, -0.02),
          R = 0.115 * v.k * (1 + 0.03 * S.voice);
        glow(g, c.b, X, Y, R * 3.2, R * 3.2, 0.7 * on);
        const tones = [
          "#ff6a8a",
          "#ffd06a",
          "#6ad0ff",
          "#a07aff",
          "#6ae0a8",
          "#ff9a5a",
        ];
        for (let ring = 0; ring < 3; ring++) {
          const n = [6, 12, 12][ring],
            r1 = R * [0.4, 0.72, 0.97][ring],
            r0 = R * [0.08, 0.44, 0.76][ring];
          for (let j = 0; j < n; j++) {
            const a0 = (j / n) * TAU + S.t * 0.04 * (ring % 2 ? -1 : 1),
              a1 = a0 + (TAU / n) * 0.86;
            g.globalAlpha = clamp(
              on * (0.6 + 0.4 * S.bands[(j * 3 + ring * 7) % 32]),
            );
            g.fillStyle = tones[(j + ring) % 6];
            g.beginPath();
            g.arc(X, Y, r1, a0, a1);
            g.arc(X, Y, r0, a1, a0, true);
            g.fill();
          }
        }
        g.globalAlpha = 1;
        g.strokeStyle = "#f4e6c0";
        g.lineWidth = Math.max(1, R * 0.05);
        g.beginPath();
        g.arc(X, Y, R, 0, TAU);
        g.stroke();
        g.save();
        g.globalCompositeOperation = "screen";
        for (let j = 0; j < 6; j++) {
          const a =
              Math.PI / 2 + (j - 2.5) * 0.2 + 0.05 * Math.sin(S.t * 0.4 + j),
            l = 0.95 * v.k,
            m = g.createLinearGradient(
              X,
              Y,
              X + Math.cos(a) * l,
              Y + Math.sin(a) * l,
            );
          m.addColorStop(0, fade(tones[j], 0.34 * on));
          m.addColorStop(1, fade(tones[j], 0));
          g.fillStyle = m;
          g.beginPath();
          g.moveTo(X, Y);
          g.lineTo(X + Math.cos(a - 0.07) * l, Y + Math.sin(a - 0.07) * l);
          g.lineTo(X + Math.cos(a + 0.07) * l, Y + Math.sin(a + 0.07) * l);
          g.fill();
        }
        g.restore();
      });
      for (const s of [-1, 1])
        push(0.08, () => {
          model(
            S,
            "candles",
            { x: s * 0.13, z: 0.07, turn: 0 },
            { size: 0.09 },
          );
          flame(S, s * 0.13, 0.07, 0.085, 0.022, 0.9, s + 3);
        });
    },
    sky: { name: "a halo of light", draw: (S, x, z, y) => halo(S, x, z, y) },
  }),
  plain({
    name: "Wasteland Embers",
    note: "burnt towers, sparks and one truck that still runs",
    hand: "truck",
    hour: "Sunset",
    weather: "Embers",
    backdrops: ["Studio Monitors", "Plain Gradient"],
    talk: [
      "ash",
      "rust",
      "burn",
      "nothing",
      "left",
      "iron",
      "smoke",
      "still here",
      "march",
    ],
    verbs: ["ash.fall", "engine.growl", "fire.hold"],
    tones: {
      wall: "#3a120c",
      shelf: "#7a2a18",
      trim: "#c06a3a",
      desk: "#170a08",
      a: "#ff5a2a",
      b: "#ffb03a",
      warm: "#ff8a3c",
      glass: "#ffb45a",
      cream: "#e8c8a0",
    },
    way: { laps: 1.5, from: 0.82, to: 0.27, width: 0.12 },
    ground(g, R, c) {
      disc(g, R, "#1f1411");
      patches(g, R, ["#33201a", "#3f261a", "#170e0c", "#4a2a1a"], 110, 13, {
        alpha: 0.6,
      });
      // Cracks that glow.
      const r = stream(41);
      for (let j = 0; j < 34; j++) {
        let x = R + (r() - 0.5) * 1.7 * R,
          y = R + (r() - 0.5) * 1.7 * R,
          a = r() * TAU;
        g.strokeStyle = j % 3 ? "#ff6a24" : "#ffc05a";
        g.lineWidth = R * mix(0.003, 0.008, r());
        g.globalAlpha = 0.75;
        g.beginPath();
        g.moveTo(x, y);
        for (let i = 0; i < 6; i++) {
          a += (r() - 0.5) * 1.5;
          x += Math.cos(a) * R * 0.045;
          y += Math.sin(a) * R * 0.045;
          if (Math.hypot(x - R, y - R) < R * 0.97) g.lineTo(x, y);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
      grooves(g, R, "#080403", 0.5);
      warmth(g, R, c.a, 0.45, 0.45);
    },
    path: (g, R, c, way) =>
      tarmac(g, R, c, way, { color: "#c05a2a", bed: "#120a08", alpha: 0.55 }),
    center(S, push) {
      push(-0.03, () =>
        model(
          S,
          "ruin",
          { x: 0, z: -0.04, turn: S.v.turn },
          { size: 0.3, tint: [0.3, 0.17, 0.13, 0.5] },
        ),
      );
      push(0.06, () => {
        pool(S.v, "#ff6a24", 0, 0.08, 0.5, 0.95, 0);
        for (let j = 0; j < 6; j++)
          model(
            S,
            "logs",
            {
              x: 0.05 * Math.cos(j),
              z: 0.05 + 0.04 * Math.sin(j),
              turn: j * 1.1,
            },
            { size: 0.09 },
          );
        flame(S, 0, 0.06, 0.02, 0.13 * (1 + 0.35 * S.bass), 1, 2);
        flame(S, -0.04, 0.07, 0.02, 0.08, 1, 5);
        flame(S, 0.045, 0.07, 0.02, 0.075, 1, 8);
        puff(S, 0, 0, 0.3, 1.6, 0.1, "#5a4038", 0.5);
      });
    },
    sky: {
      name: "a red sun in the smoke",
      draw: (S, x, z, y) =>
        sun(S, x, z, y, 0.15, { color: "#ff5a34", low: "#8a1a14", bars: true }),
    },
  }),
  plain({
    name: "Cloud Kingdom",
    note: "a castle on the clouds and a long way down",
    hand: "dreamer",
    hour: "Dawn",
    weather: "None",
    backdrops: ["Plain Gradient", "Cafe Table"],
    talk: [
      "float",
      "above",
      "soft",
      "light",
      "dream",
      "higher",
      "pastel",
      "forever",
      "wing",
    ],
    verbs: ["clouds.drift", "bells.float", "gates.open"],
    tones: {
      wall: "#8a9ae8",
      shelf: "#c0a8f0",
      trim: "#fff0f8",
      desk: "#6a78c8",
      a: "#ff9ad0",
      b: "#8ae0ff",
      warm: "#ffe0a0",
      glass: "#fff8e0",
      cream: "#fff8ff",
      body: "#7a80c8",
      line: "#ffffff",
    },
    way: { laps: 1.5, from: 0.82, to: 0.29, width: 0.115 },
    ground(g, R) {
      disc(g, R, "#9ab0ee");
      patches(g, R, ["#ffffff", "#e8e4ff", "#ffe0f2", "#d8f0ff"], 190, 17, {
        alpha: 0.6,
        small: 0.05,
        large: 0.17,
      });
      grooves(g, R, "#6a70b8", 0.3);
    },
    path(g, R, c, way) {
      const tones = [
        "#ff8a9a",
        "#ffc07a",
        "#fff09a",
        "#9af0b0",
        "#8ad0ff",
        "#c0a0ff",
      ];
      ribbon(g, R, way, "#ffffff", 1.14, 0.95);
      tones.forEach((q, i) =>
        ribbon(g, R, way, q, 0.165, 0.95, (i - 2.5) * 0.16),
      );
      void c;
    },
    center(S, push) {
      push(-0.02, () => {
        for (let j = 0; j < 8; j++) {
          const a = j * 0.79 + S.v.turn,
            r = 0.12;
          model(
            S,
            j % 2 ? "cloud" : "cloud-small",
            {
              x: Math.cos(a) * r,
              z: Math.sin(a) * r,
              y: 0.01 * Math.sin(S.t + j),
              turn: a,
            },
            { size: 0.17 },
          );
        }
      });
      push(0.03, () => {
        pool(S.v, "#fff0c0", 0, 0.05, 0.4, 0.5, 0);
        model(
          S,
          "castle",
          {
            x: 0,
            z: 0,
            y: 0.05 + 0.008 * Math.sin(S.t * 0.8),
            turn: Math.PI / 2 + facing(S, 0.5),
          },
          { size: 0.44, dye: "#ff9ac8", tint: [1, 0.96, 1, 0.55], lit: 0.6 },
        );
      });
    },
    sky: {
      name: "a soft morning sun",
      draw: (S, x, z, y) =>
        sun(S, x, z, y, 0.14, { color: "#fff0b8", low: "#ffb0c8" }),
    },
  }),
  plain({
    name: "Jersey Club Block Party",
    note: "a wall of speakers on the block and everybody outside",
    hand: "dancer",
    hour: "Sunset",
    weather: "None",
    backdrops: ["Studio Monitors", "Record Shop"],
    talk: [
      "bounce",
      "bed squeak",
      "block",
      "run it",
      "cook",
      "again",
      "five kicks",
      "outside",
    ],
    verbs: ["speakers.stack", "block.bounce", "hydrant.burst"],
    tones: {
      wall: "#3a1a4e",
      shelf: "#b83a6a",
      trim: "#ffb03a",
      desk: "#1f1028",
      a: "#ff3f6a",
      b: "#ffd23a",
      warm: "#ffb84a",
      glass: "#ffe6a0",
    },
    way: { laps: 1.45, from: 0.83, to: 0.31, width: 0.13 },
    ground(g, R, c, words) {
      asphalt(g, R, c, words, { color: "#2b2030", level: 0.3 });
      const r = stream(8);
      // Chalk.
      for (let j = 0; j < 22; j++) {
        const a = r() * TAU,
          d = Math.sqrt(r()) * R * 0.88,
          x = R + Math.cos(a) * d,
          y = R + Math.sin(a) * d,
          s = R * 0.03;
        g.strokeStyle = ["#ffffff", c.b, c.a, "#7ae0ff"][j % 4];
        g.globalAlpha = 0.6;
        g.lineWidth = R * 0.005;
        if (j % 2)
          for (let i = 0; i < 4; i++)
            g.strokeRect(x + i * s, y + (i % 2) * s * 0.5, s, s);
        else {
          g.beginPath();
          g.arc(x, y, s * 1.2, 0, TAU);
          g.stroke();
        }
      }
      g.globalAlpha = 1;
    },
    path: (g, R, c, way) =>
      tarmac(g, R, c, way, { color: "#ffc04a", bed: "#171018" }),
    center(S, push) {
      const { c } = S;
      push(-0.03, () => {
        stage(S, 0.4, 0.2, 0.05, "#3a2238");
        rays(S, 0, -0.05, 0.36, [c.a, c.b, "#7ae0ff"], 5, 0.75);
      });
      for (const s of [-1, 1]) stack(S, push, s * 0.17, -0.02, 0.05, 0.13, 3);
      push(0.02, () =>
        model(
          S,
          "bar",
          { x: 0, z: 0.02, y: 0.05, turn: Math.PI / 2 },
          { size: 0.12 },
        ),
      );
      crowdBand(S, push, { z: -0.02, y: 0.06, names: ["max-b"], size: 0.15 });
      crowdBand(S, push, {
        z: 0.13,
        y: 0,
        names: ["ella-a", "max-f", "ella-f", "max-a"],
        size: 0.12,
        w: 0.095,
      });
      push(0.05, () =>
        board(S, 0, -0.06, 0.4, "BLOCK PARTY", c.b, 0.03, S.lamps),
      );
    },
    sky: { name: "a hot low sun", draw: (S, x, z, y) => sun(S, x, z, y, 0.15) },
  }),
  plain({
    name: "House Warehouse Rave",
    note: "concrete, smoke and lasers until morning",
    hand: "raver",
    hour: "Night",
    weather: "None",
    backdrops: ["Studio Monitors", "Plain Gradient"],
    talk: [
      "four",
      "floor",
      "sweat",
      "strobe",
      "again",
      "system",
      "loop",
      "sunrise",
      "deeper",
    ],
    verbs: ["system.on", "lasers.sweep", "floor.shake"],
    tones: {
      wall: "#0c1030",
      shelf: "#2a2a8a",
      trim: "#7a7aff",
      desk: "#08091c",
      a: "#7a4aff",
      b: "#2affc0",
      warm: "#ff5fae",
      glass: "#c0b0ff",
      cream: "#d8d8ff",
    },
    way: { laps: 1.5, from: 0.83, to: 0.31, width: 0.125 },
    ground(g, R, c, words) {
      asphalt(g, R, c, words, { color: "#0d0e20", level: 0.5 });
      patches(g, R, ["#1a1c38", "#14162c"], 40, 15, { alpha: 0.6 });
      for (let j = 0; j < 12; j++) {
        g.strokeStyle = j % 2 ? c.a : c.b;
        g.globalAlpha = 0.35;
        g.lineWidth = R * 0.005;
        g.beginPath();
        g.moveTo(
          R + Math.cos((j / 12) * TAU) * R * 0.3,
          R + Math.sin((j / 12) * TAU) * R * 0.3,
        );
        g.lineTo(
          R + Math.cos((j / 12) * TAU) * R * 0.97,
          R + Math.sin((j / 12) * TAU) * R * 0.97,
        );
        g.stroke();
      }
      g.globalAlpha = 1;
    },
    path(g, R, c, way) {
      ribbon(g, R, way, "#05060e", 1.1);
      rungs(g, R, way, c.a, 4, 0.9, 0.014, 0.7, (j) => (j % 2 ? 0.35 : 1));
      ribbon(g, R, way, c.b, 0.04, 1, 0.48);
      ribbon(g, R, way, c.b, 0.04, 1, -0.48);
    },
    center(S, push) {
      const { c, v } = S;
      push(-0.05, () => {
        stage(S, 0.44, 0.2, 0.07, "#1a1a3a");
        rays(S, 0, -0.06, 0.34, [c.a, c.b, c.warm], 7, 0.95, 1.2);
        // A wall of light behind the booth.
        for (let i = 0; i < 9; i++)
          for (let j = 0; j < 4; j++) {
            const b = S.bands[(i * 3 + j) % 32] > j * 0.22 + 0.12;
            glow(
              S.g,
              b ? [c.a, c.b, c.warm][(i + j) % 3] : "#20224a",
              v.X((i - 4) * 0.042),
              v.Y(0.13 + j * 0.05, -0.08),
              v.k * 0.026,
              v.k * 0.026,
              b ? 1 : 0.5,
            );
          }
      });
      for (const s of [-1, 1]) stack(S, push, s * 0.2, -0.01, 0.07, 0.13, 3);
      push(0.03, () =>
        box(
          v,
          { x: 0, z: 0.03, y: 0.07, turn: facing(S, 0.2) },
          0.17,
          0.05,
          0.055,
          { color: "#2a2a5a", light: 0.3, edge: c.b, top: "#12122a" },
        ),
      );
      push(0.01, () =>
        actor(
          S,
          "max-a",
          { x: 0, z: 0.005, y: 0.08 + 0.02 * S.kick, turn: Math.PI / 2 },
          {
            size: 0.15,
            act: Math.floor(S.beat / 4) % 2 ? "cheer" : "hold",
            u: S.beat / 2,
          },
        ),
      );
      crowdBand(S, push, {
        z: 0.15,
        y: 0,
        names: ["ella-e", "max-c", "ella-d", "max-f", "ella-b"],
        size: 0.115,
        w: 0.08,
      });
    },
    sky: {
      name: "a mirror ball",
      draw: (S, x, z, y) => mirrorBall(S, x, z, y + 0.13, 0.13),
    },
  }),
  plain({
    name: "Emo Basement Show",
    note: "a loud band, a low ceiling, everyone singing along",
    hand: "singer",
    hour: "Night",
    weather: "None",
    backdrops: ["Basement", "Dorm Desk"],
    talk: [
      "scream",
      "last song",
      "black nails",
      "feedback",
      "sorry",
      "ruin",
      "louder",
      "again",
    ],
    verbs: ["amps.hum", "crowd.surf", "strings.snap"],
    tones: {
      wall: "#241318",
      shelf: "#5a1f2a",
      trim: "#b84a5a",
      desk: "#120a0c",
      a: "#e02a44",
      b: "#b8b0c0",
      warm: "#ff8a6a",
      glass: "#ffc0a0",
      cream: "#e8dce0",
    },
    way: { laps: 1.45, from: 0.82, to: 0.3, width: 0.12 },
    ground(g, R, c, words) {
      asphalt(g, R, c, words, { color: "#1a1114", level: 0.35 });
      for (let j = 0; j < 16; j++) {
        // A checkered floor, half worn away.
        for (let i = 0; i < 5; i++) {
          if (hash(j * 7 + i * 3) < 0.35) continue;
          g.globalAlpha = 0.3;
          g.fillStyle = (i + j) % 2 ? "#d8ccd0" : "#7a1a28";
          g.beginPath();
          g.arc(
            R,
            R,
            (0.36 + i * 0.13) * R,
            (j / 16) * TAU,
            ((j + 1) / 16) * TAU,
          );
          g.arc(
            R,
            R,
            (0.24 + i * 0.13) * R,
            ((j + 1) / 16) * TAU,
            (j / 16) * TAU,
            true,
          );
          g.fill();
        }
      }
      g.globalAlpha = 1;
    },
    path(g, R, c, way) {
      ribbon(g, R, way, "#0a0708", 1.1);
      ribbon(g, R, way, "#3a1a22", 0.96);
      rungs(g, R, way, "#5a2632", 1.6, 0.9, 0.005, 0.7);
      dashes(g, R, way, c.a, 0.42, 0.006, 0.03, 0.02, 0.8);
      dashes(g, R, way, c.a, -0.42, 0.006, 0.03, 0.02, 0.8);
    },
    center(S, push) {
      const { c, v } = S;
      push(-0.05, () => {
        stage(S, 0.42, 0.21, 0.045, "#2a171b");
        rays(S, 0, -0.06, 0.32, [c.a, "#ffffff", c.a], 5, 0.7);
        // The drum kit.
        ball(v, 0, -0.045, 0.085, 0.042, "#c8c0c8");
        for (const x of [-0.06, 0.06]) {
          tube(v, x, -0.04, 0.06, 0.022, 0.03, "#8a2030", { top: "#f0e8ea" });
          rod(
            v,
            [x * 1.3, 0.045, -0.05],
            [x * 1.3, 0.13, -0.05],
            0.004,
            "#aaa",
          );
          S.g.fillStyle = "#e8c070";
          S.g.beginPath();
          S.g.ellipse(
            v.X(x * 1.3),
            v.Y(0.13 + 0.006 * S.hat, -0.05),
            v.k * 0.03,
            v.k * 0.009,
            0.1 * S.hat * Math.sign(x),
            0,
            TAU,
          );
          S.g.fill();
        }
        actor(
          S,
          "max-c",
          { x: 0, z: -0.07, y: 0.06, turn: Math.PI / 2 },
          { size: 0.12, act: "cheer", u: S.beat },
        );
      });
      for (const s of [-1, 1]) stack(S, push, s * 0.18, -0.03, 0.045, 0.11, 2);
      crowdBand(S, push, {
        z: 0.035,
        y: 0.05,
        names: ["ella-e", "max-d", "ella-f"],
        size: 0.14,
        w: 0.1,
      });
      crowdBand(S, push, {
        z: 0.16,
        y: 0,
        names: ["max-e", "ella-c", "max-f", "ella-d"],
        size: 0.11,
        w: 0.085,
      });
    },
    sky: { name: "one bare bulb", draw: (S, x, z, y) => bulb(S, x, z, y) },
  }),
  plain({
    name: "Anime Rooftop Sunset",
    note: "a school roof, huge clouds and something left unsaid",
    hand: "student",
    hour: "Sunset",
    weather: "None",
    backdrops: ["Sunset Sky", "Rooftop"],
    talk: [
      "wait",
      "sunset",
      "cicada",
      "promise",
      "summer",
      "say it",
      "wind",
      "tomorrow",
    ],
    verbs: ["clouds.tower", "bell.ring", "wind.turn"],
    tones: {
      wall: "#c8586a",
      shelf: "#7a4a9a",
      trim: "#ffc08a",
      desk: "#3a2450",
      a: "#ff7a6a",
      b: "#7ab8ff",
      warm: "#ffc060",
      glass: "#ffe8b0",
      cream: "#fff0d8",
      body: "#4a2a5a",
    },
    way: { laps: 1.5, from: 0.82, to: 0.29, width: 0.115 },
    ground(g, R, c) {
      disc(g, R, "#8a6a86");
      for (let j = 0; j < 20; j++)
        for (let i = 0; i < 7; i++) {
          g.globalAlpha = 0.16 + 0.2 * hash(i * 31 + j);
          g.fillStyle = hash(i * 5 + j * 3) < 0.5 ? "#c89aa0" : "#6a5078";
          g.beginPath();
          g.arc(
            R,
            R,
            (0.29 + i * 0.115) * R,
            (j / 20) * TAU,
            ((j + 0.94) / 20) * TAU,
          );
          g.arc(
            R,
            R,
            (0.185 + i * 0.115) * R,
            ((j + 0.94) / 20) * TAU,
            (j / 20) * TAU,
            true,
          );
          g.fill();
        }
      g.globalAlpha = 1;
      grooves(g, R, "#3a2444", 0.36);
      warmth(g, R, c.warm, 0.7, 0.35);
    },
    path(g, R, c, way) {
      ribbon(g, R, way, "#4a3458", 1.1, 0.8);
      ribbon(g, R, way, "#e8c8a8", 0.96, 0.85);
      rungs(g, R, way, "#a8848a", 3, 0.94, 0.003, 0.8);
      ribbon(g, R, way, c.a, 0.04, 0.9, 0.42);
      ribbon(g, R, way, c.a, 0.04, 0.9, -0.42);
    },
    center(S, push) {
      const { v, c } = S,
        turn = facing(S, 0.5);
      push(-0.02, () => {
        box(v, { x: 0, z: 0, turn }, 0.32, 0.24, 0.09, {
          color: "#b88a94",
          light: 0.25,
          top: "#d8aea8",
          edge: fade("#ffffff", 0.3),
        });
        box(v, { x: -0.07, z: -0.03, y: 0.09, turn }, 0.12, 0.1, 0.1, {
          color: "#d8a8a0",
          light: 0.25,
          top: "#e8c4b4",
        });
        box(
          v,
          { x: -0.07 - 0.052 * Math.sin(turn), z: 0.021, y: 0.09, turn },
          0.04,
          0.004,
          0.07,
          { color: "#5a6a9a", light: 0.2 },
        );
        model(
          S,
          "roof-tank",
          { x: 0.09, z: -0.05, y: 0.09, turn: v.turn },
          { size: 0.15 },
        );
      });
      push(0.12, () => {
        // A fence along the edge, and one of them leaning on it.
        for (let j = 0; j < 11; j++) {
          const x = (j - 5) * 0.03;
          rod(
            v,
            [
              x * Math.cos(turn) - 0.115 * Math.sin(turn),
              0.09,
              x * Math.sin(turn) + 0.115 * Math.cos(turn),
            ],
            [
              x * Math.cos(turn) - 0.115 * Math.sin(turn),
              0.15,
              x * Math.sin(turn) + 0.115 * Math.cos(turn),
            ],
            0.0035,
            "#4a5a7a",
          );
        }
        for (const y of [0.12, 0.15])
          rod(
            v,
            [
              -0.15 * Math.cos(turn) - 0.115 * Math.sin(turn),
              y,
              -0.15 * Math.sin(turn) + 0.115 * Math.cos(turn),
            ],
            [
              0.15 * Math.cos(turn) - 0.115 * Math.sin(turn),
              y,
              0.15 * Math.sin(turn) + 0.115 * Math.cos(turn),
            ],
            0.004,
            "#5a6a8a",
          );
      });
      push(0.09, () => {
        actor(
          S,
          "max-a",
          { x: 0.05, z: 0.07, y: 0.09, turn: Math.PI / 2 },
          { size: 0.14, act: S.arrived > 0.5 ? "wave" : "idle", u: S.t * 0.4 },
        );
        void c;
      });
    },
    sky: {
      name: "an enormous evening sun",
      draw: (S, x, z, y) =>
        sun(S, x, z, y, 0.19, { color: "#ffb45a", low: "#ff5a6a" }),
    },
  }),
];
// ---- Things that hang in the sky of these worlds
export function mirrorBall(S, x, z, y, r) {
  const { v, g, c } = S,
    X = v.X(x),
    Y = v.Y(y, z),
    R = r * v.k * (1 + 0.04 * S.kick);
  glow(g, c.b, X, Y, R * 2.8, R * 2.8, 0.35 + 0.3 * S.kick, 0);
  g.strokeStyle = "#9a9ab8";
  g.lineWidth = Math.max(0.7, R * 0.05);
  g.beginPath();
  g.moveTo(X, Y - R);
  g.lineTo(X, Y - R * 1.5);
  g.stroke();
  g.fillStyle = "#4a4a68";
  g.beginPath();
  g.arc(X, Y, R, 0, TAU);
  g.fill();
  const rows = R < 14 ? 6 : 9;
  for (let j = 0; j < rows; j++) {
    const la = ((j + 0.5) / rows - 0.5) * Math.PI,
      n = Math.max(4, Math.round(Math.cos(la) * rows * 2));
    for (let i = 0; i < n; i++) {
      const lo = wrap((i / n) * TAU + S.t * 0.5, TAU) - Math.PI;
      if (Math.abs(lo) > 1.45) continue;
      const w = (Math.cos(la) * Math.cos(lo) * R * TAU) / n,
        h = ((R * Math.PI) / rows) * Math.cos(la),
        f = hash(i * 7 + j * 13 + Math.floor(S.beat * 2));
      g.globalAlpha = 0.35 + 0.65 * f;
      g.fillStyle =
        f > 0.86
          ? "#ffffff"
          : blend("#8a8ab0", [c.a, c.b, c.warm][(i + j) % 3], f * 0.7);
      g.fillRect(
        X + Math.sin(lo) * Math.cos(la) * R - w * 0.42,
        Y + Math.sin(la) * R - h * 0.42,
        w * 0.84,
        h * 0.84,
      );
    }
  }
  g.globalAlpha = 1;
}
function stationClock(S, x, z, y) {
  const { v, g } = S,
    R = 0.13 * v.k,
    X = v.X(x),
    Y = v.Y(y, z) - R;
  glow(g, "#fff8dc", X, Y, R * 2.2, R * 2.2, 0.55, 0);
  g.fillStyle = "#1c2628";
  g.beginPath();
  g.arc(X, Y, R * 1.1, 0, TAU);
  g.fill();
  g.fillStyle = "#f8f4e0";
  g.beginPath();
  g.arc(X, Y, R, 0, TAU);
  g.fill();
  const hand = (a, l, w) => {
    g.strokeStyle = "#1c2628";
    g.lineWidth = w * R;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(X, Y);
    g.lineTo(X + Math.sin(a) * l * R, Y - Math.cos(a) * l * R);
    g.stroke();
    g.lineCap = "butt";
  };
  for (let j = 0; j < 12; j++) {
    g.fillStyle = "#1c2628";
    g.beginPath();
    g.arc(
      X + Math.sin((j / 12) * TAU) * R * 0.84,
      Y - Math.cos((j / 12) * TAU) * R * 0.84,
      R * 0.05,
      0,
      TAU,
    );
    g.fill();
  }
  // Midnight comes when the song ends.
  hand(-0.5 * (1 - S.progress), 0.5, 0.11);
  hand(-TAU * (1 - S.progress), 0.78, 0.07);
  g.strokeStyle = "#e04a3a";
  g.lineWidth = R * 0.035;
  g.beginPath();
  g.moveTo(X, Y);
  const s = (Math.floor(S.beat) / 16) * TAU;
  g.lineTo(X + Math.sin(s) * R * 0.86, Y - Math.cos(s) * R * 0.86);
  g.stroke();
}
function halo(S, x, z, y) {
  const { v, g, c } = S,
    R = 0.15 * v.k,
    X = v.X(x),
    Y = v.Y(y, z) - R;
  glow(g, c.warm, X, Y, R * 3.4, R * 3.4, 0.6 + 0.2 * S.voice, 0);
  for (let j = 0; j < 24; j++) {
    const a = (j / 24) * TAU + S.t * 0.06,
      l = R * (1.15 + 0.35 * S.bands[j % 32]);
    g.strokeStyle = fade(j % 2 ? "#fff3cf" : c.b, 0.75);
    g.lineWidth = R * 0.03;
    g.beginPath();
    g.moveTo(X + Math.cos(a) * R, Y + Math.sin(a) * R);
    g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l);
    g.stroke();
  }
  g.strokeStyle = "#fff0c0";
  g.lineWidth = R * 0.09;
  g.beginPath();
  g.arc(X, Y, R * 0.9, 0, TAU);
  g.stroke();
}
function bulb(S, x, z, y) {
  const { v, g } = S,
    sw = 0.05 * Math.sin(S.t * 1.3) * (0.4 + S.level),
    X = v.X(x + sw),
    Y = v.Y(y + 0.14, z),
    R = 0.05 * v.k,
    on = 0.75 + 0.25 * S.kick;
  g.strokeStyle = "#2a2022";
  g.lineWidth = Math.max(1, R * 0.16);
  g.beginPath();
  g.moveTo(v.X(x), v.Y(y + 0.55, z));
  g.lineTo(X, Y - R);
  g.stroke();
  glow(g, "#ffcf8a", X, Y, R * 7, R * 7, 0.6 * on, 0);
  g.fillStyle = "#3a3034";
  g.fillRect(X - R * 0.45, Y - R * 1.5, R * 0.9, R * 0.8);
  g.fillStyle = "#fff2cc";
  g.beginPath();
  g.arc(X, Y, R, 0, TAU);
  g.fill();
}
void [ease, dark, people, shadow];
