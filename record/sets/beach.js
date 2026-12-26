// Summer Beach. A camper with boards on the roof rolls along the shore to the
// bar under the palms. The rim of the record is the sea.
import {
  TAU,
  blend,
  box,
  clamp,
  cone,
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
import { asphalt, flecks, patches, ribbon, rungs } from "../lands.js";
import { dancer, palm, part, person, rock, wheels } from "../pieces.js";
import { disc, garland, hip, line, shape, stand } from "../builds.js";
import { sun } from "../sky.js";

function parasol(S, o, p) {
  const { v, c } = S,
    s = p.rise,
    h = 0.075 * s,
    tone = c.see(
      ["#ff5a5f", "#2fb8c9", "#ffb52e", "#f26fb0"][Math.floor(o.r1 * 4)],
      0.2,
    );
  if (s < 0.05) return;
  // Towel, someone on it, and shade.
  const f = o.r2 > 0.5 ? 1 : -1,
    q = { x: p.x + f * 0.035, z: p.z + 0.012, turn: 0.1 };
  box(v, q, 0.06, 0.026, 0.002, {
    color: c.see(["#ffffff", "#ffe07a", "#8fe0ff"][Math.floor(o.r3 * 3)], 0.15),
  });
  if (o.r4 > 0.35) {
    line(v.g, c.see("#e2a87c", 0.2), v.k * 0.009, [
      [v.X(q.x - 0.02), v.Y(0.007, q.z)],
      [v.X(q.x + 0.012), v.Y(0.007, q.z)],
    ]);
    line(
      v.g,
      c.see(["#ff5a5f", "#3b6fd8"][Math.floor(o.r5 * 2)], 0.2),
      v.k * 0.011,
      [
        [v.X(q.x - 0.008), v.Y(0.008, q.z)],
        [v.X(q.x + 0.002), v.Y(0.008, q.z)],
      ],
    );
    disc(
      v.g,
      c.see("#e2a87c", 0.2),
      v.X(q.x + 0.021),
      v.Y(0.009, q.z),
      v.k * 0.006,
    );
  }
  rod(v, [p.x, 0, p.z], [p.x, h, p.z], 0.004, c.see("#f4efe6", 0.1));
  const n = 10,
    r = 0.042 * s;
  for (const back of [1, 0])
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU,
        b = ((j + 1) / n) * TAU,
        m = Math.sin((a + b) / 2);
      if (m < 0 !== !!back) continue;
      const lit = clamp(0.6 + 0.4 * Math.cos((a + b) / 2)),
        col = j % 2 ? tone : c.see("#fff8ea", 0.2);
      shape(v.g, blend(dark(col, 0.3), light(col, 0.08), lit), [
        [v.X(p.x + Math.cos(a) * r), v.Y(h * 0.8, p.z + Math.sin(a) * r)],
        [v.X(p.x + Math.cos(b) * r), v.Y(h * 0.8, p.z + Math.sin(b) * r)],
        [v.X(p.x), v.Y(h * 1.08, p.z)],
      ]);
    }
}
function shack(S, o, p) {
  const { v, c } = S,
    s = 0.95,
    w = 0.09 * s,
    d = 0.06 * s,
    h = 0.05 * s * p.rise,
    tone = c.see(
      ["#ff8f7a", "#59c4c4", "#ffd06a", "#f4f0e4"][Math.floor(o.r1 * 4)],
      0.12,
    ),
    f = Math.cos(p.turn) >= 0 ? 1 : -1;
  if (p.rise < 0.05) return;
  for (const u of [-0.4, 0.4])
    for (const q of [-0.4, 0.4]) {
      const a = part(p, u * w, q * d);
      rod(v, [a.x, 0, a.z], [a.x, 0.014, a.z], 0.004, c.see("#7a5a40"));
    }
  box(v, { ...p, y: 0.014 }, w, d, h, { color: tone, top: null });
  box(
    v,
    { ...part(p, -w * 0.12, 0), y: 0.014 + h * 0.34 },
    w * 0.5,
    d * 1.012,
    h * 0.42,
    {
      color: blend("#2a2030", c.glass, clamp(S.lamps * c.night + 0.15)),
      top: null,
    },
  );
  hip(
    S,
    { ...p, y: 0 },
    w * 1.35,
    d * 1.6,
    0.014 + h,
    0.036 * p.rise,
    c.see("#c98f52", 0.1),
    { top: 0.4 },
  );
  // Boards against the wall.
  for (let j = 0; j < 3; j++) {
    const q = part(p, w * (0.3 + j * 0.13), f * (d / 2 + 0.008));
    stand(S, { ...q, rise: p.rise }, 0.062, (g) => {
      g.rotate(0.06 * (j - 1));
      disc(g, c.see([c.a, "#ffffff", c.b][j], 0.25), 0, -0.5, 0.13, 0.5);
      line(g, c.see("#ffffff", 0.2), 0.03, [
        [0, -0.08],
        [0, -0.92],
      ]);
    });
  }
}
function tower(S, o, p) {
  const { v, c } = S,
    e = p.rise,
    h = 0.06 * e;
  if (e < 0.05) return;
  for (const u of [-0.022, 0.022])
    for (const q of [-0.018, 0.018])
      rod(
        v,
        [p.x + u * 1.3, 0, p.z + q * 1.3],
        [p.x + u, h, p.z + q],
        0.004,
        c.see("#f4efe6", 0.1),
      );
  box(v, { ...p, y: h }, 0.058, 0.05, 0.005, { color: c.see("#e8dcc8", 0.1) });
  box(v, { ...p, y: h + 0.005 }, 0.044, 0.036, 0.034 * e, {
    color: c.see("#ff5a4a", 0.2),
    top: null,
  });
  box(v, { ...p, y: h + 0.017 }, 0.03, 0.0365, 0.014, {
    color: c.see("#bfeaff", 0.2),
    top: null,
  });
  hip(
    S,
    { ...p, y: 0 },
    0.066,
    0.056,
    h + 0.005 + 0.034 * e,
    0.018 * e,
    c.see("#fff6e6", 0.15),
  );
  rod(
    v,
    [p.x + 0.028, h, p.z],
    [p.x + 0.028, h + 0.09, p.z],
    0.003,
    c.see("#f4efe6", 0.1),
  );
  const X = v.X(p.x + 0.028),
    Y = v.Y(h + 0.09, p.z);
  shape(v.g, c.see("#ffcf2e", 0.4), [
    [X, Y],
    [X + v.k * 0.03, Y + v.k * (0.006 + 0.003 * Math.sin(S.t * 6))],
    [X, Y + v.k * 0.015],
  ]);
}
function surf(S) {
  // Water round the rim. It runs up the sand and slides back with the music.
  const { g, v, c, t } = S,
    e = S.open;
  flat(v, 0.0015, v.turn, () => {
    const edge = (r, k, ph) => {
      g.beginPath();
      for (let j = 0; j <= 90; j++) {
        const a = (j / 90) * TAU;
        g.lineTo(
          Math.cos(a) *
            (r +
              k * Math.sin(a * 7 + ph) +
              k * 0.6 * Math.sin(a * 11 - ph * 0.7)),
          Math.sin(a) *
            (r +
              k * Math.sin(a * 7 + ph) +
              k * 0.6 * Math.sin(a * 11 - ph * 0.7)),
        );
      }
    };
    const run = 0.018 * Math.sin(t * 0.9) - 0.02 * S.bass;
    const sea = blend("#1fa8c4", c.wall, 0.3 * c.night);
    for (const [r, tone, a] of [
      [0.835 + run, light(sea, 0.4), 0.55],
      [0.87 + run * 0.6, sea, 0.85],
      [0.925 + run * 0.3, dark(sea, 0.22), 0.7],
    ]) {
      edge(r, 0.009, t * 0.5 + r * 9);
      g.arc(0, 0, 0.985, 0, TAU, true);
      g.globalAlpha = a * e;
      g.fillStyle = tone;
      g.fill("evenodd");
    }
    g.globalAlpha = 0.95 * e;
    g.strokeStyle = "#ffffff";
    g.lineWidth = 0.009;
    edge(0.835 + run, 0.009, t * 0.5 + 0.835 * 9);
    g.stroke();
    g.globalAlpha = 0.5 * e;
    g.lineWidth = 0.004;
    for (const r of [0.885, 0.935]) {
      g.setLineDash([0.09, 0.07]);
      g.lineDashOffset = t * 0.03;
      edge(r + run * 0.4, 0.006, -t * 0.6 + r * 20);
      g.stroke();
    }
    g.setLineDash([]);
    g.globalAlpha = 1;
  });
}
export default {
  name: "Summer Beach",
  note: "a camper, palms, and the sea round the rim",
  fits: "Chill Love Party",
  tags: { Pop: 1.5, Chill: 1, "Hip-Hop": 0.5, Electronic: 0.6 },
  words:
    "summer beach sun sunshine sand sea surf wave waves palm vacation holiday hot island swim ocean bikini tan paradise party bright",
  talk: [
    "salt",
    "sun",
    "wave",
    "palm",
    "tide",
    "lime",
    "surf",
    "golden",
    "breeze",
    "towel",
    "splash",
  ],
  hand: "camper",
  verbs: ["tide.roll", "palms.sway", "boards.wax"],
  hour: "Day",
  backdrops: ["City Window", "Plain Gradient"],
  tones: {
    wall: "#3f8fc4",
    shelf: "#7cc7e8",
    trim: "#ffe0a0",
    desk: "#1f4a6a",
    a: "#ff5f6d",
    b: "#1fd0c8",
    warm: "#ffc23a",
    glass: "#fff0b0",
    body: "#3c5a74",
    line: "#ffffff",
    cream: "#fff2b8",
  },
  way: { laps: 1.25, from: 0.74, to: 0.27, width: 0.105 },
  ground(g, R, c, words) {
    const sand = blend("#f2d79c", c.wall, 0.06 + 0.34 * c.night);
    asphalt(g, R, c, words, {
      color: sand,
      tone: blend("#b8894e", c.wall, 0.15),
      level: 0.5,
      loud: 0.85,
      under: (q) =>
        patches(
          q,
          R,
          [light(sand, 0.3), dark(sand, 0.1), blend(sand, "#ffb87a", 0.3)],
          300,
          37,
          { alpha: 0.35 },
        ),
    });
    flecks(g, R, ["#ffffff", "#c98f5a", "#ff9a8a"], 1100, 45, 0.004, 0.7);
  },
  path(g, R, c, way) {
    const wood = c.see("#c99a62", 0.05);
    ribbon(g, R, way, dark(wood, 0.45), 1.02);
    rungs(g, R, way, wood, 1.35, 0.94, 0.0092, 1);
    rungs(g, R, way, light(wood, 0.25), 1.35, 0.94, 0.0092, 0.6, (j) =>
      hash(j * 7) > 0.6 ? 1 : 0,
    );
    for (const s of [-0.46, 0.46])
      ribbon(g, R, way, dark(wood, 0.25), 0.04, 1, s);
  },
  plan({ row, scatter }) {
    row("shack", { side: 1, step: 0.42, away: 0.055, size0: 0.055 });
    row("palm", {
      side: -1,
      step: 0.17,
      away: 0.035,
      size0: 0.026,
      each: (q) => ({ h: mix(0.15, 0.25, q()) }),
    });
    row("palm", {
      side: 1,
      step: 0.23,
      away: 0.03,
      size0: 0.024,
      each: (q) => ({ h: mix(0.14, 0.24, q()) }),
    });
    scatter("tower", 3, { inner: 0.45, outer: 0.8, size0: 0.045 });
    scatter("parasol", 26, {
      inner: 0.27,
      outer: 0.8,
      size0: 0.042,
      gap: -0.004,
    });
    scatter("rock", 8, {
      inner: 0.3,
      outer: 0.82,
      size0: 0.018,
      size: 0.018,
      color: "#a89a8a",
    });
    scatter("guest", 12, { inner: 0.28, outer: 0.82, size0: 0.014 });
    scatter("surfer", 7, { inner: 0.89, outer: 0.94, size0: 0.03, gap: -0.05 });
  },
  pieces: {
    shack,
    palm,
    tower,
    parasol,
    rock,
    guest: (S, o, p) =>
      dancer(S, p.x, p.z, 0.05 * p.rise, 0.014 * S.kick, Math.floor(o.r1 * 60)),
    surfer(S, o, p) {
      const { v, c, t } = S,
        y = 0.004 + 0.007 * Math.sin(t * 1.8 + o.r1 * 9);
      disc(v.g, "#ffffffb0", v.X(p.x), v.Y(0, p.z), v.k * 0.036, v.k * 0.014);
      disc(
        v.g,
        c.see([c.a, c.warm, "#ffffff"][Math.floor(o.r2 * 3)], 0.3),
        v.X(p.x),
        v.Y(y, p.z),
        v.k * 0.034,
        v.k * 0.0065,
      );
      person(S, p.x, p.z, {
        h: 0.055 * p.rise,
        y: y + 0.002,
        coat: [c.b, c.a, "#2b3a6a"][Math.floor(o.r3 * 3)],
        legs: "#e2a87c",
        lean: 0.14 * Math.sin(t * 1.8 + o.r1 * 9),
        wave: 0.4,
        lit: 0.3,
      });
    },
  },
  base: surf,
  center(S, push) {
    const { v, c, t } = S,
      e = S.early(0.3, 1.1);
    if (e <= 0) return;
    palm(
      S,
      { h: 0.0001, r1: 0, r2: 0 },
      { x: 0, z: 0, turn: 0, rise: 0, up: 0 },
    );
    push(-0.02, () => {
      const on = S.keep,
        turn = 0.18,
        p = { x: 0, z: 0, turn };
      pool(v, c.warm, 0, 0.06, 0.32, 0.4 * on * (0.3 + c.night), 0);
      box(v, p, 0.24, 0.16, 0.012, { color: c.see("#c99a62", 0.1) });
      for (const u of [-0.09, 0.09])
        for (const q of [-0.055, 0.055]) {
          const a = part(p, u, q);
          rod(
            v,
            [a.x, 0.012, a.z],
            [a.x, 0.11 * e, a.z],
            0.007,
            c.see("#8a6238", 0.15),
          );
        }
      box(v, { ...p, y: 0.012 }, 0.15, 0.06, 0.04 * e, {
        color: c.see("#a8743e", 0.2),
        top: c.see("#e0b070", 0.2),
      });
      for (let j = 0; j < 9; j++) {
        const a = part(p, (j - 4) * 0.016, 0.01, 0.052 * e);
        disc(
          v.g,
          [c.a, c.b, c.warm, "#8fdc6a"][j % 4],
          v.X(a.x),
          v.Y(a.y + 0.006, a.z),
          v.k * 0.004,
          v.k * 0.007,
        );
      }
      person(S, 0.0, -0.012, {
        h: 0.078 * e,
        y: 0.012,
        coat: c.a,
        hat: "#f4e2b8",
        lit: 0.4,
        dance: 0.4 * S.kick,
      });
      hip(
        S,
        { ...p, y: 0 },
        0.27,
        0.19,
        0.105 * e,
        0.075 * e,
        c.see("#d3a45c", 0.15),
        { top: 0.2 },
      );
      hip(
        S,
        { ...p, y: 0 },
        0.17,
        0.12,
        0.145 * e,
        0.055 * e,
        c.see("#e2b56c", 0.15),
        { top: 0.1 },
      );
      garland(
        S,
        part(p, -0.12, 0.085),
        part(p, 0.12, 0.085),
        0.1 * e,
        [c.a, c.warm, c.b],
        0.014,
        9,
      );
    });
    push(-0.06, () =>
      palm(
        S,
        { h: 0.27, r1: 0.2, r2: 0.6, r3: 0.4, r4: 0.3, r5: 0.5 },
        { x: -0.155, z: -0.06, turn: 0, rise: e, up: 1 },
      ),
    );
    push(0.05, () =>
      palm(
        S,
        { h: 0.22, r1: 0.8, r2: 0.3, r3: 0.6, r4: 0.7, r5: 0.2 },
        { x: 0.16, z: 0.03, turn: 0, rise: e, up: 1 },
      ),
    );
    push(0.12, () => {
      if (S.s > 0.93)
        [-0.06, 0.02, 0.1].forEach((x, j) =>
          person(S, x, 0.125, {
            h: 0.075,
            coat: [c.b, "#ffffff", c.warm][j],
            legs: "#e2a87c",
            hair: ["#3a2418", "#d9a85a", "#1c1216"][j],
            wave: S.arrived,
            dance: S.arrived * S.kick,
            lit: 0.5,
          }),
        );
    });
    void t;
  },
  hero(S, push, p) {
    const { v, c, t } = S,
      y = p.y + 0.012 + 0.003 * Math.abs(Math.sin(S.beat * Math.PI)) * S.go;
    push(p.z + 0.012, () => {
      wheels(S, p, 0.12, 0.05, 0.015);
      const q = { ...p, y };
      box(v, q, 0.13, 0.056, 0.026, {
        color: c.see("#22b8b0", 0.3),
        top: null,
      });
      box(v, { ...q, y: y + 0.026 }, 0.128, 0.054, 0.028, {
        color: c.see("#fff6e4", 0.3),
        top: c.see("#fffaf0", 0.3),
      });
      for (const u of [-0.042, -0.012, 0.018])
        box(v, { ...part(q, u, 0), y: y + 0.031 }, 0.022, 0.055, 0.016, {
          color: c.see("#2c4a60", 0.25),
          top: null,
        });
      box(v, { ...part(q, 0.05, 0), y: y + 0.031 }, 0.03, 0.0545, 0.018, {
        color: c.see("#2c4a60", 0.25),
        top: null,
      });
      // Boards on the roof.
      for (const [d, tone] of [
        [-0.012, c.a],
        [0.014, c.warm],
      ]) {
        const a = part(q, -0.055, d, 0.06),
          b = part(q, 0.055, d, 0.06);
        rod(v, [a.x, a.y, a.z], [b.x, b.y, b.z], 0.014, c.see(tone, 0.35));
        rod(
          v,
          [a.x, a.y + 0.002, a.z],
          [b.x, b.y + 0.002, b.z],
          0.003,
          "#ffffff",
        );
      }
      const l = part(q, 0.07, 0);
      glow(
        v.g,
        "#fff6d8",
        v.X(l.x),
        v.Y(y + 0.014, l.z),
        v.k * 0.05,
        v.k * 0.04,
        0.35 + 0.6 * c.night * S.go,
      );
    });
    void t;
  },
  sky: {
    name: "a bright sun",
    draw: (S, x, z, y) =>
      sun(S, x, z, y, 0.16, { color: "#ffd23a", low: "#ff9a2e" }),
  },
};
void [cone, ease, fade];
