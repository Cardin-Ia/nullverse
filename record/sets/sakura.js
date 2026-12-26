// Sakura Garden. A cyclist rolls under cherry trees, past stone lanterns and a
// pond of slow koi, to the pagoda.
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
  pool,
  rod,
  tube,
} from "../space.js";
import { asphalt, flecks, patches, ribbon, strew } from "../lands.js";
import { part, person, rock } from "../pieces.js";
import { bench, biker, disc, hip, line, shape, stand } from "../builds.js";
import { moon } from "../sky.js";

export function blossom(S, o, p) {
  const { v, c, g } = S,
    h = o.h * p.rise;
  if (h < 0.006) return;
  const wood = c.see("#4a2f34", 0.05),
    sway = 0.004 * S.sway * h * 8,
    top = [p.x + (o.r1 - 0.5) * h * 0.3 + sway, h * 0.62, p.z];
  rod(
    v,
    [p.x, 0, p.z],
    [p.x + (o.r2 - 0.5) * h * 0.14, h * 0.35, p.z],
    h * 0.085,
    wood,
  );
  rod(v, [p.x + (o.r2 - 0.5) * h * 0.14, h * 0.33, p.z], top, h * 0.06, wood);
  const tones = ["#ff9ec4", "#ffb8d4", "#ff86b4", "#ffd2e2"].map((q) =>
    c.see(q, 0.16 + 0.12 * S.lamps),
  );
  for (let j = 0; j < 8; j++) {
    const a = j * 2.4 + o.r3 * 9,
      r = h * (j ? 0.27 : 0),
      x = top[0] + Math.cos(a) * r + sway,
      y = h * (0.72 + 0.17 * Math.sin(j * 1.7 + o.r4 * 5)),
      q =
        h *
        (0.2 + 0.09 * hash(j * 3 + Math.floor(o.r5 * 99))) *
        (1 + 0.05 * S.kick);
    const X = v.X(x),
      Y = v.Y(y, p.z + Math.sin(a) * r * 0.5);
    disc(
      g,
      dark(tones[2], 0.28),
      X,
      Y + q * v.k * 0.16,
      q * v.k,
      q * v.k * 0.86,
    );
    disc(g, tones[j % 4], X, Y, q * v.k * 0.95, q * v.k * 0.8);
    disc(
      g,
      light(tones[j % 4], 0.35),
      X + q * v.k * 0.25,
      Y - q * v.k * 0.3,
      q * v.k * 0.42,
      q * v.k * 0.32,
    );
  }
}
function torii(S, o, p) {
  const { v, c } = S,
    s = 0.13 * (o.size ?? 1) * p.rise,
    red = c.see("#dd4030", 0.25);
  if (p.rise < 0.05) return;
  const at = (u, y) => {
    const q = part(p, u * s, 0);
    return [q.x, y * s, q.z];
  };
  for (const u of [-0.36, 0.36])
    rod(v, at(u * 1.05, 0), at(u, 0.9), 0.085 * s, red);
  rod(v, at(-0.46, 0.7), at(0.46, 0.7), 0.07 * s, red);
  rod(v, at(-0.6, 0.98), at(0, 0.93), 0.1 * s, red);
  rod(v, at(0, 0.93), at(0.6, 0.98), 0.1 * s, red);
  rod(v, at(-0.64, 1.05), at(0, 0.99), 0.05 * s, c.see("#2a1c26", 0.1));
  rod(v, at(0, 0.99), at(0.64, 1.05), 0.05 * s, c.see("#2a1c26", 0.1));
}
function toro(S, o, p) {
  const { v, c } = S,
    h = 0.055 * p.rise,
    stone = c.see("#9a96a4", 0.08);
  if (p.rise < 0.05) return;
  tube(v, p.x, p.z, 0, 0.014, h * 0.12, stone);
  tube(v, p.x, p.z, h * 0.12, 0.006, h * 0.4, stone, { top: null });
  tube(v, p.x, p.z, h * 0.52, 0.013, h * 0.08, stone);
  tube(
    v,
    p.x,
    p.z,
    h * 0.6,
    0.009,
    h * 0.2,
    blend(stone, light(c.warm, 0.4), clamp(S.lamps)),
    { top: null },
  );
  tube(v, p.x, p.z, h * 0.8, 0.019, h * 0.2, dark(stone, 0.2), { r1: 0.003 });
  glow(
    v.g,
    c.warm,
    v.X(p.x),
    v.Y(h * 0.7, p.z),
    v.k * 0.05,
    v.k * 0.04,
    0.8 * S.lamps * (0.8 + 0.3 * S.kick),
  );
  pool(v, c.warm, p.x, p.z, 0.08, 0.35 * S.lamps);
}
const pond = { r: 0.55, a: 3.6, w: 0.17, d: 0.125 };
function water(S) {
  const { g, v, c, t, song } = S,
    e = ease((t - song.when(0.3)) / 1.6);
  if (e <= 0) return;
  const p = S.polar(pond.r, pond.a);
  flat(v, 0.001, 0, () => {
    g.translate(p.x, p.z);
    g.rotate(v.turn);
    g.scale(e, e);
    const edge = (k) => {
      g.beginPath();
      for (let j = 0; j <= 40; j++) {
        const a = (j / 40) * TAU,
          r = 1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5);
        g.lineTo(Math.cos(a) * pond.w * r * k, Math.sin(a) * pond.d * r * k);
      }
      g.closePath();
    };
    edge(1.09);
    g.fillStyle = c.see("#a9a2a0", 0.05);
    g.fill();
    edge(1);
    g.fillStyle = blend("#2f7f92", c.wall, 0.3);
    g.fill();
    g.save();
    g.clip();
    g.strokeStyle = "#ffffff";
    g.lineWidth = 0.0025;
    for (let j = 0; j < 4; j++) {
      const u = (t * 0.3 + j / 4) % 1;
      g.globalAlpha = 0.5 * (1 - u);
      g.beginPath();
      g.arc(
        (hash(j) - 0.5) * 0.18,
        (hash(j * 3) - 0.5) * 0.12,
        u * 0.07,
        0,
        TAU,
      );
      g.stroke();
    }
    g.globalAlpha = 1;
    // Koi: a body of shrinking dots that bends as it swims.
    for (let j = 0; j < 7; j++) {
      const w = t * (0.35 + 0.2 * hash(j)) * (j % 2 ? 1 : -1) + j * 2,
        R = 0.4 + 0.42 * hash(j * 7);
      for (let i = 7; i >= 0; i--) {
        const a = w - i * 0.075 * (j % 2 ? 1 : -1),
          x = Math.cos(a) * pond.w * R + Math.sin(t * 5 + i * 0.8) * 0.0015 * i,
          y = Math.sin(a * 1) * pond.d * R;
        disc(
          g,
          i % 3 === j % 3
            ? "#ffffff"
            : ["#ff7a2e", "#ff4f3a", "#ffc04a"][j % 3],
          x,
          y,
          0.0088 * (1 - i / 9) + 0.001,
        );
      }
    }
    for (let j = 0; j < 9; j++) {
      const a = hash(j * 13) * TAU,
        r = 0.62 + 0.3 * hash(j * 17);
      g.fillStyle = c.see("#5fae6a", 0.1);
      g.beginPath();
      g.arc(
        Math.cos(a) * pond.w * r,
        Math.sin(a) * pond.d * r,
        0.013,
        a,
        a + 5.6,
      );
      g.lineTo(Math.cos(a) * pond.w * r, Math.sin(a) * pond.d * r);
      g.fill();
      if (j % 3 === 0)
        disc(
          g,
          "#ffb6d6",
          Math.cos(a) * pond.w * r,
          Math.sin(a) * pond.d * r,
          0.005,
        );
    }
    g.restore();
  });
}
export default {
  name: "Sakura Garden",
  note: "a bicycle under cherry trees, koi, a pagoda",
  fits: "Love Wonder",
  tags: { Emotional: 1.4, Chill: 1.2, Pop: 0.9 },
  words:
    "love flower flowers bloom spring pink petal petals garden rose cherry beautiful sweet heart kiss tender fall falling soft",
  talk: [
    "petal",
    "spring",
    "soft",
    "bloom",
    "koi",
    "pink",
    "wind",
    "bell",
    "slow",
    "stone",
    "you",
  ],
  hand: "cyclist",
  verbs: ["petals.fall", "blossom.open", "koi.swim"],
  hour: "Dawn",
  weather: "Petals",
  backdrops: ["Bedroom Desk", "Cafe Table"],
  tones: {
    wall: "#5c3a78",
    shelf: "#c27ab4",
    trim: "#ffc7d9",
    desk: "#2a1a3c",
    a: "#ff7fb0",
    b: "#8fe0c8",
    warm: "#ffc98a",
    glass: "#ffe9b0",
    body: "#3a2448",
    line: "#fff0f6",
    cream: "#ffd2e0",
  },
  way: { laps: 1.5, from: 0.83, to: 0.27, width: 0.105 },
  ground(g, R, c, words) {
    const lawn = blend("#7fb765", c.wall, 0.1 + 0.36 * c.night);
    asphalt(g, R, c, words, {
      color: lawn,
      tone: blend("#3f6a4a", c.wall, 0.2),
      level: 0.45,
      under: (q) =>
        patches(
          q,
          R,
          [light(lawn, 0.18), dark(lawn, 0.18), blend(lawn, "#ffb3cf", 0.35)],
          280,
          13,
          { alpha: 0.42 },
        ),
    });
    flecks(
      g,
      R,
      ["#ffb3cf", "#ff8fb8", "#ffe1ec", "#ffffff"],
      2600,
      27,
      0.0058,
      0.9,
    );
  },
  path(g, R, c, way) {
    const stone = blend("#efe2d8", c.wall, 0.25);
    ribbon(g, R, way, dark(stone, 0.3), 1);
    ribbon(g, R, way, stone, 0.88);
    strew(g, R, way, 520, 11, (q, x, y, r) => {
      q.globalAlpha = 0.5;
      q.strokeStyle = dark(stone, 0.4);
      q.lineWidth = R * 0.0022;
      q.beginPath();
      q.ellipse(
        x,
        y,
        R * 0.013 * (0.5 + r()),
        R * 0.009 * (0.5 + r()),
        r() * 3,
        0,
        TAU,
      );
      q.stroke();
    });
    strew(g, R, way, 420, 12, (q, x, y, r) => {
      q.globalAlpha = 0.9;
      q.fillStyle = r() > 0.5 ? "#ff9ec4" : "#ffd2e2";
      q.beginPath();
      q.ellipse(x, y, R * 0.0055, R * 0.0033, r() * 6, 0, TAU);
      q.fill();
    });
  },
  plan({ row, scatter }) {
    const h = (a, b) => (q) => ({ h: mix(a, b, q()) });
    row("torii", {
      side: 1,
      step: 0.8,
      away: 0.07,
      size0: 0.06,
      from: 0.05,
      turn: 0,
    });
    row("blossom", {
      side: 1,
      step: 0.105,
      away: 0.045,
      size0: 0.04,
      each: h(0.12, 0.2),
    });
    row("blossom", {
      side: -1,
      step: 0.13,
      away: 0.05,
      size0: 0.04,
      to: 0.78,
      each: h(0.11, 0.17),
    });
    row("toro", { side: -1, step: 0.18, away: 0.008, size0: 0.012 });
    scatter("blossom", 14, {
      inner: 0.3,
      outer: 0.92,
      size0: 0.045,
      each: h(0.12, 0.22),
    });
    scatter("rock", 12, {
      inner: 0.3,
      outer: 0.93,
      size0: 0.02,
      size: 0.022,
      color: "#8f8a98",
    });
    scatter("bench", 5, { inner: 0.35, outer: 0.9, size0: 0.035 });
    scatter("guest", 8, { inner: 0.3, outer: 0.9, size0: 0.02 });
  },
  pieces: {
    blossom,
    torii,
    toro,
    rock,
    bench,
    guest: (S, o, p) =>
      person(S, p.x, p.z, {
        h: 0.06 * p.rise,
        coat: ["#7a9ad8", "#f4efe6", "#e07a8a", "#5a4a7a"][
          Math.floor(o.r1 * 4)
        ],
        umbrella:
          o.r2 > 0.45
            ? ["#ff7fb0", "#f2efe8", "#d9473c"][Math.floor(o.r3 * 3)]
            : undefined,
        face: o.r4 > 0.5 ? 1 : -1,
        lit: 0.3,
      }),
  },
  base: water,
  center(S, push) {
    const { v, c } = S,
      e = S.early(0.3, 1.2);
    if (e <= 0) return;
    push(0.02, () => {
      const on = S.keep,
        turn = 0.4,
        red = c.see("#c8392e", 0.2),
        slate = c.see("#3f4a66", 0.1);
      pool(v, c.warm, 0, 0.08, 0.34, 0.45 * on, 0);
      box(v, { x: 0, z: 0, turn }, 0.22, 0.22, 0.018, {
        color: c.see("#b5aeb4", 0.1),
      });
      let y = 0.018;
      for (let j = 0; j < 4; j++) {
        const w = 0.13 - j * 0.022,
          up = clamp(e * 4.4 - j),
          h = 0.046 * up;
        if (up <= 0) break;
        const p = { x: 0, z: 0, turn, y };
        box(v, p, w, w, h, { color: red, top: null });
        box(v, { ...p, y: y + h * 0.24 }, w * 0.72, w * 1.012, h * 0.5, {
          color: blend("#2a1418", light(c.glass, 0.1), on),
          top: null,
        });
        box(v, { ...p, y: y + h * 0.24 }, w * 1.012, w * 0.72, h * 0.5, {
          color: blend("#2a1418", light(c.glass, 0.1), on),
          top: null,
        });
        hip(S, { ...p, y: 0 }, w * 1.55, w * 1.55, y + h, 0.036 * up, slate, {
          lift: 0.008,
          top: 0.42,
        });
        y += h + 0.026 * up;
      }
      rod(v, [0, y, 0], [0, y + 0.07 * e, 0], 0.006, c.see("#e8c25a", 0.4));
      ball(v, 0, 0, y + 0.075 * e, 0.009, "#ffe08a");
    });
    const q = S.spotAt(0.17, 0.9);
    push(
      q.z + 0.03,
      () =>
        S.s > 0.93 &&
        person(S, q.x, q.z, {
          h: 0.08,
          coat: "#ff7fb0",
          legs: "#5a3a6a",
          hair: "#2a1a24",
          umbrella: "#ffd9e6",
          wave: S.arrived,
          lit: 0.55,
        }),
    );
  },
  hero(S, push, p) {
    const { v, c } = S;
    push(p.z + 0.012, () => {
      pool(v, c.warm, p.x, p.z, 0.12, 0.45);
      biker(S, p, {
        size: 0.12,
        color: "#38a89a",
        coat: "#f7f0e4",
        legs: "#3f5a94",
        hair: "#3a2024",
        scarf: "#ff5f8f",
      });
      const q = part(p, 0.05, 0);
      glow(
        v.g,
        "#fff3d0",
        v.X(q.x),
        v.Y(p.y + 0.055, q.z),
        v.k * 0.05,
        v.k * 0.045,
        0.8 * S.go,
      );
      // Flowers in the basket.
      const X = v.X(part(p, 0.045, 0).x),
        Y = v.Y(p.y + 0.063, q.z);
      for (let j = 0; j < 5; j++)
        disc(
          v.g,
          ["#ff7fb0", "#ffe08a", "#ffffff"][j % 3],
          X + (hash(j) - 0.5) * v.k * 0.022,
          Y - hash(j * 3) * v.k * 0.012,
          v.k * 0.005,
        );
    });
  },
  sky: {
    name: "a pink moon behind a branch",
    draw(S, x, z, y) {
      const { g, c, t } = S,
        m = moon(S, x, z, y, 0.162, {
          color: "#ffdbe6",
          halo: "#ff8fbc",
          craters: 9,
        }),
        r = m.R,
        b = c.see("#3f2630", 0.1),
        w = 0.03 * Math.sin(t * 0.9);
      g.save();
      g.translate(m.X - r * 1.15, m.Y + r * 0.62);
      g.rotate(w);
      line(g, b, r * 0.09, [
        [0, 0],
        [r * 0.6, -r * 0.34],
        [r * 1.25, -r * 0.42],
        [r * 1.9, -r * 0.8],
      ]);
      line(g, b, r * 0.05, [
        [r * 0.6, -r * 0.34],
        [r * 0.85, -r * 0.85],
      ]);
      line(g, b, r * 0.05, [
        [r * 1.25, -r * 0.42],
        [r * 1.62, -r * 0.3],
      ]);
      for (const [a, d, s] of [
        [0.3, -0.18, 1],
        [0.6, -0.42, 1.2],
        [0.87, -0.9, 1.1],
        [1.22, -0.5, 1],
        [1.62, -0.28, 1.1],
        [1.88, -0.84, 1.25],
        [1.45, -0.62, 0.8],
        [0.72, -0.68, 0.8],
      ]) {
        for (let j = 0; j < 5; j++)
          disc(
            g,
            j % 2 ? "#ff8fb8" : "#ffb8d4",
            (a + 0.075 * s * Math.cos(j * 1.257)) * r,
            (d + 0.075 * s * Math.sin(j * 1.257)) * r,
            0.062 * s * r,
          );
        disc(g, "#ffe6a0", a * r, d * r, 0.035 * s * r);
      }
      g.restore();
    },
  },
};
void [fade, stand, shape];
