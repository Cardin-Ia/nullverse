// Snow Village. A sleigh glides from the edge of the woods to a cabin with the
// fire on, past chimneys, pines and a frozen pond.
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
  wrap,
} from "../space.js";
import {
  asphalt,
  flecks,
  patches,
  ribbon,
  rungs,
  strew,
  warmth,
} from "../lands.js";
import { house, lamp, part, person, pine, puff } from "../pieces.js";
import {
  beast,
  bench,
  disc,
  fence,
  line,
  shape,
  snowman,
  stand,
} from "../builds.js";

export function snowfield(g, R, c, words, o = {}) {
  const white = o.color ?? blend("#dfe9fb", c.wall, 0.42 * c.night);
  asphalt(g, R, c, words, {
    color: white,
    tone: blend("#7f97c4", c.wall, 0.3),
    level: 0.5,
    loud: 0.8,
    under(q) {
      patches(
        q,
        R,
        [light(white, 0.5), light(white, 0.25), blend(white, "#8fa9dd", 0.4)],
        260,
        41,
        { alpha: 0.42 },
      );
    },
  });
  flecks(g, R, ["#ffffff"], 700, 7, 0.004, 0.8);
}
// Skaters go round a little frozen pond.
export const pond = { r: 0.6, a: 4.2, size: 0.125 };
function ice(S) {
  const { g, v, c, t, song } = S,
    e = ease((t - song.when(0.42)) / 1.4);
  if (e <= 0) return;
  const p = S.polar(pond.r, pond.a);
  g.save();
  g.translate(v.X(p.x), v.Y(0, p.z));
  g.scale(v.k * e, v.k * v.sp * e);
  g.fillStyle = blend("#9fd0ea", c.wall, 0.35 * c.night);
  g.beginPath();
  g.ellipse(0, 0, pond.size * 1.15, pond.size, 0.3, 0, TAU);
  g.fill();
  g.strokeStyle = "#ffffffb0";
  g.lineWidth = 0.008;
  g.stroke();
  g.lineWidth = 0.003;
  g.strokeStyle = "#ffffff90";
  for (let j = 0; j < 7; j++) {
    g.beginPath();
    g.arc(
      (hash(j) - 0.5) * 0.12,
      (hash(j * 3) - 0.5) * 0.1,
      0.02 + 0.06 * hash(j * 7),
      j,
      j + 1.8,
    );
    g.stroke();
  }
  g.restore();
}
export function skaters(S, push, n = 4) {
  const { t, song } = S,
    e = ease((t - song.when(0.45)) / 1);
  if (e <= 0) return;
  const p = S.polar(pond.r, pond.a);
  for (let j = 0; j < n; j++) {
    const a = t * (0.7 + 0.2 * hash(j)) + (j * TAU) / n,
      x = p.x + Math.cos(a) * pond.size * 0.75,
      z = p.z + Math.sin(a) * pond.size * 0.6;
    push(z + 0.005, () =>
      person(S, x, z, {
        h: 0.05 * e,
        coat: ["#d8443f", "#3f8fc0", "#e6b23f", "#4ea36b"][j % 4],
        hat: ["#ffffff", "#d8443f"][j % 2],
        walk: 1,
        pace: 3,
        face: Math.sin(a) > 0 ? -1 : 1,
        lean: 0.12,
        lit: 0.45,
      }),
    );
  }
}
export function sleigh(S, push, p, o = {}) {
  const { c, v } = S;
  const lead = S.spot(clamp(S.s + 0.022));
  push(p.z + 0.012, () => {
    pool(v, c.warm, p.x, p.z, 0.16, 0.5 * S.go);
    stand(
      S,
      { ...p, rise: 1 },
      0.105,
      (g) => {
        const red = c.see(o.color ?? "#c4342f", 0.35),
          gold = c.see("#e6bd5c", 0.4);
        line(g, gold, 0.05, [
          [-0.62, -0.05],
          [0.45, -0.05],
          [0.62, -0.16],
          [0.62, -0.28],
        ]);
        line(g, gold, 0.03, [
          [-0.4, -0.05],
          [-0.36, -0.22],
        ]);
        line(g, gold, 0.03, [
          [0.24, -0.05],
          [0.24, -0.22],
        ]);
        g.fillStyle = red;
        g.beginPath();
        g.moveTo(-0.62, -0.66);
        g.bezierCurveTo(-0.52, -0.2, -0.4, -0.16, 0, -0.18);
        g.bezierCurveTo(0.36, -0.18, 0.5, -0.22, 0.54, -0.46);
        g.bezierCurveTo(0.36, -0.3, 0.1, -0.44, -0.22, -0.4);
        g.bezierCurveTo(-0.42, -0.4, -0.48, -0.6, -0.62, -0.66);
        g.fill();
        line(g, gold, 0.03, [
          [-0.6, -0.64],
          [-0.46, -0.46],
          [-0.22, -0.42],
          [0.1, -0.44],
          [0.4, -0.34],
          [0.53, -0.46],
        ]);
        o.load?.(g);
        line(g, c.see(o.coat ?? "#2f6f58", 0.35), 0.2, [
          [-0.06, -0.46],
          [-0.04, -0.7],
        ]);
        line(g, c.see(o.coat ?? "#2f6f58", 0.35), 0.07, [
          [-0.02, -0.7],
          [0.18, -0.56],
        ]);
        disc(g, c.see("#eabb92", 0.35), -0.02, -0.88, 0.1);
        shape(g, c.see(o.hat ?? "#e9e4dc", 0.35), [
          [-0.14, -0.9],
          [0.09, -0.9],
          [-0.04, -1.1],
        ]);
      },
      p.turn,
    );
  });
  push(lead.z + 0.012, () => {
    const g = v.g;
    g.strokeStyle = c.see("#5b4030", 0.2);
    g.lineWidth = Math.max(0.8, v.k * 0.003);
    g.beginPath();
    g.moveTo(v.X(p.x), v.Y(p.y + 0.045, p.z));
    g.lineTo(v.X(lead.x), v.Y(p.y + 0.05, lead.z));
    g.stroke();
    beast(
      S,
      { ...lead, y: p.y },
      {
        kind: "deer",
        size: 0.075,
        color: "#9a6b45",
        walk: S.arrived < 0.5,
        pace: 6 + 6 * S.speed,
        nose: o.nose,
        lit: 0.35,
      },
    );
    glow(
      g,
      c.warm,
      v.X(lead.x),
      v.Y(0.02, lead.z),
      v.k * 0.08,
      v.k * 0.05,
      0.5 * S.go,
    );
  });
}
export const cabin = (S, o, p) =>
  house(
    S,
    {
      ...o,
      color: ["#8a5a3c", "#7a4a36", "#9a6a48"][Math.floor(o.r1 * 3)],
      roof: ["#7b3b34", "#4a5a6a", "#5e4636"][Math.floor(o.r2 * 3)],
      w: 0.1,
      d: 0.08,
      h: 0.05,
      peak: 0.05,
      style: "log" + Math.floor(o.r1 * 3),
    },
    p,
  );

export default {
  name: "Snow Village",
  note: "a sleigh, warm windows and chimney smoke",
  fits: "Wonder Chill Love",
  tags: { Emotional: 1.1, Chill: 1.1, Pop: 0.7 },
  words:
    "snow winter cold frozen ice december january cabin village warm fire coat mountain white silent",
  talk: [
    "snow",
    "quiet",
    "cabin",
    "pine",
    "warm",
    "frost",
    "sleigh",
    "hush",
    "north",
    "ember",
    "wool",
  ],
  hand: "sleigh",
  verbs: ["chimney.smoke", "snow.settle", "pond.freeze"],
  hour: "Night",
  weather: "Snow",
  snowy: 0.75,
  backdrops: ["Fireplace", "City Window"],
  tones: {
    wall: "#14264a",
    shelf: "#4a6ea6",
    trim: "#a9c4ea",
    desk: "#0d182c",
    a: "#ff9a62",
    b: "#8fd4ff",
    warm: "#ffb95a",
    glass: "#ffdc90",
    body: "#182338",
    line: "#eaf3ff",
    cream: "#eaf2ff",
  },
  way: { laps: 1.45, from: 0.82, to: 0.26, width: 0.12 },
  ground(g, R, c, words) {
    snowfield(g, R, c, words);
    warmth(g, R, c.warm, 0.26, 0.6);
  },
  path(g, R, c, way) {
    ribbon(g, R, way, blend("#b3c4e4", c.wall, 0.42 * c.night), 0.95, 0.85);
    for (const s of [-0.16, 0.16])
      ribbon(g, R, way, blend("#6d86b8", c.wall, 0.35), 0.05, 0.9, s);
    strew(g, R, way, 420, 5, (q, x, y, r) => {
      q.globalAlpha = 0.5 * r();
      q.fillStyle = r() > 0.5 ? "#ffffff" : "#7f98c8";
      q.fillRect(x, y, R * 0.008, R * 0.004);
    });
    rungs(g, R, way, "#ffffff", 3.4, 0.16, 0.005, 0.35);
  },
  plan({ row, scatter }) {
    row("cabin", { side: 1, step: 0.2, away: 0.065, size0: 0.062 });
    row("cabin", { side: -1, step: 0.24, away: 0.07, size0: 0.062, to: 0.72 });
    row("pine", {
      side: 1,
      step: 0.075,
      away: 0.14,
      size0: 0.03,
      each: (q) => ({ h: mix(0.11, 0.2, q()) }),
    });
    row("lamp", { side: -1, step: 0.23, away: 0.008, size0: 0.005, h: 0.06 });
    scatter("pine", 34, {
      inner: 0.3,
      outer: 0.95,
      size0: 0.026,
      each: (q) => ({ h: mix(0.08, 0.17, q()) }),
    });
    scatter("snowman", 6, { inner: 0.3, outer: 0.9, size0: 0.025 });
    scatter("fence", 6, { inner: 0.35, outer: 0.9, size0: 0.04 });
  },
  pieces: { cabin, pine, lamp, snowman, fence, bench },
  base: ice,
  live: (S, push) => skaters(S, push),
  center(S, push) {
    const { v, c } = S,
      e = S.early(0.3, 1.1);
    if (e <= 0) return;
    push(0.02, () => {
      pool(v, c.warm, 0, 0.06, 0.36, 0.55 * S.keep, 0);
      house(
        S,
        {
          on: 1,
          w: 0.2,
          d: 0.15,
          h: 0.08,
          peak: 0.085,
          roof: "#5a4034",
          color: "#8f5f3e",
          r1: 0.2,
          style: "lodge",
        },
        { x: 0, z: 0, turn: v.turn + 0.5, rise: e },
      );
    });
    push(-0.02, () =>
      puff(S, 0.05, -0.02, 0.18, 1.1 * e, 0.4, "#eef3ff", 0.26),
    );
    const q = S.spotAt(0.14, 1.0);
    push(q.z + 0.02, () => {
      const here = clamp((S.s - 0.92) / 0.05);
      if (here <= 0) return;
      person(S, q.x, q.z, {
        h: 0.075,
        coat: "#d24a3c",
        hat: "#f2efe8",
        wave: here * (0.4 + 0.6 * S.arrived),
        lit: 0.6,
      });
      person(S, q.x - 0.045, q.z + 0.008, {
        h: 0.052,
        coat: "#4c86c0",
        hat: "#d24a3c",
        dance: S.arrived * S.kick,
        lit: 0.6,
      });
    });
  },
  hero: (S, push, p) => sleigh(S, push, p),
  sky: {
    name: "a crescent moon in frost",
    draw(S, x, z, y) {
      const { g, v, c, t } = S,
        r = 0.16 * v.k * (1 + 0.14 * S.act("night")),
        X = v.X(x),
        Y = v.Y(y, z) - r;
      glow(
        g,
        "#bcd8ff",
        X,
        Y,
        r * 3,
        r * 3,
        0.4 * S.moon * (0.4 + 0.6 * c.night) + 0.1 * S.kick,
        0,
      );
      const m = g.createLinearGradient(X - r, Y - r, X + r, Y + r);
      m.addColorStop(0, "#ffffff");
      m.addColorStop(1, "#a9c6f2");
      g.fillStyle = m;
      g.beginPath();
      g.arc(X, Y, r, 0.45, TAU - 0.95);
      g.quadraticCurveTo(
        X - r * 0.42,
        Y - r * 0.02,
        X + Math.cos(0.45) * r,
        Y + Math.sin(0.45) * r,
      );
      g.fill();
      // Icicles and one star hanging in the bend.
      for (let j = 0; j < 7; j++) {
        const a = 0.75 + j * 0.24,
          px = X + Math.cos(a) * r * 0.97,
          py = Y + Math.sin(a) * r * 0.97,
          l = r * (0.16 + 0.2 * hash(j * 3));
        shape(g, fade("#dcecff", 0.9), [
          [px - r * 0.045, py],
          [px + r * 0.045, py],
          [px, py + l],
        ]);
      }
      const sx = X + r * 0.42,
        sy = Y - r * 0.1 + r * 0.05 * Math.sin(t * 1.4);
      line(g, "#dcecff90", Math.max(0.6, r * 0.015), [
        [X + r * 0.42, Y - r * 0.78],
        [sx, sy],
      ]);
      for (let j = 0; j < 3; j++) {
        const a = (j * Math.PI) / 3 + t * 0.2;
        line(g, "#ffffff", Math.max(1, r * 0.05), [
          [sx - Math.cos(a) * r * 0.2, sy - Math.sin(a) * r * 0.2],
          [sx + Math.cos(a) * r * 0.2, sy + Math.sin(a) * r * 0.2],
        ]);
      }
      glow(g, "#ffffff", sx, sy, r * 0.6, r * 0.6, 0.6 + 0.4 * S.hat);
    },
  },
};
void [box, cone, dark, flat, rod, tube, wrap, part];
