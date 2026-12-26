// Ocean. Waves run in the grooves, a small boat follows them to the lighthouse.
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
  keep,
  light,
  mix,
  pool,
  rod,
  surface,
  tube,
  wrap,
} from "../space.js";
import { asphalt, patches, ribbon, rungs, strew } from "../lands.js";
import { house, palm, part, person, rock } from "../pieces.js";
import { disc, line, shape, stand } from "../builds.js";

// Swell: heights run round with the grooves and grow with the bass.
const swell = (S, x, z) =>
  0.008 *
  (1 + 1.4 * S.bass) *
  Math.sin(Math.hypot(x, z) * 26 - S.t * 1.7 + Math.atan2(z, x) * 3);
function waves(S) {
  const { g, v, c, t, layout } = S;
  flat(v, 0.002, v.turn, () => {
    g.lineCap = "round";
    const crest = light(c.b, 0.4),
      step = layout.k > 500 ? 0.042 : 0.052;
    for (let r = 0.2, j = 0; r < 0.985; r += step, j++) {
      const n = Math.floor(7 + r * 20);
      for (let i = 0; i < n; i++) {
        const k = hash(j * 97 + i * 13),
          drift = t * (0.1 + 0.06 * hash(j)) * (j % 2 ? 1 : -0.7),
          a = (i / n) * TAU + drift + k,
          up = 0.5 + 0.5 * Math.sin(t * 1.6 - r * 26 + i);
        const strong = up * (0.35 + 0.5 * S.bass + 0.35 * S.level);
        if (strong < 0.12) continue;
        g.globalAlpha = clamp(strong * (0.35 + 0.65 * k)) * S.open;
        g.strokeStyle = k > 0.78 ? "#ffffff" : crest;
        g.lineWidth = 0.003 + 0.0055 * up;
        g.beginPath();
        g.arc(0, 0, r + 0.012 * up, a, a + (0.05 + 0.13 * k) / r / 2.2);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  });
}
function island(S, o, p) {
  const { c, v } = S,
    s = o.size0 * 1.5 * p.rise;
  if (s < 0.01) return;
  disc(
    v.g,
    blend(light(c.b, 0.55), c.wall, 0.3),
    v.X(p.x),
    v.Y(0, p.z),
    s * 1.18 * v.k,
    s * 1.18 * v.k * v.sp,
  );
  tube(v, p.x, p.z, 0, s, 0.012, c.see("#e0c48c", 0.1), {
    r1: s * 0.8,
    top: c.see("#efd8a4", 0.1),
  });
  if (o.r1 < 0.6)
    palm(
      S,
      { h: 0.15 + 0.05 * o.r2, r1: o.r3, r2: o.r4 },
      { ...p, x: p.x + 0.01 },
    );
  if (o.r1 > 0.35)
    house(
      S,
      {
        size: 0.62,
        color: "#e9dcc6",
        roof: o.r2 < 0.5 ? "#c9574a" : "#3f7d8f",
        r1: o.r3,
        chimney: false,
      },
      { ...p, y: 0.012, x: p.x - s * 0.3, z: p.z + 0.01 },
    );
}
function buoy(S, o, p) {
  const { v, c, t } = S,
    y = 0.004 + swell(S, p.x, p.z),
    tilt = 0.15 * Math.sin(t * 1.4 + o.r1 * 9);
  stand(S, { ...p, y }, 0.06, (g) => {
    g.rotate(tilt);
    shape(g, c.see("#e2483c", 0.3), [
      [-0.22, 0],
      [0.22, 0],
      [0.14, -0.28],
      [-0.14, -0.28],
    ]);
    line(g, c.see("#f2efe6", 0.3), 0.06, [
      [-0.1, -0.28],
      [0, -0.8],
      [0.1, -0.28],
    ]);
  });
  glow(
    v.g,
    "#ff4a3a",
    v.X(p.x),
    v.Y(y + 0.05, p.z),
    v.k * 0.05,
    v.k * 0.05,
    S.lamps * (0.3 + 0.7 * S.blink(o.r2)),
  );
}
function stack(S, o, p) {
  rock(
    S,
    {
      ...o,
      size: 0.045 + 0.03 * o.r2,
      tall: 1.6 + 1.6 * o.r3,
      color: "#5d6674",
    },
    p,
  );
  const { v, t, c } = S;
  v.g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 1.6 + o.r1 * 9);
  v.g.strokeStyle = light(c.b, 0.6);
  v.g.lineWidth = Math.max(1, v.k * 0.005);
  v.g.beginPath();
  v.g.ellipse(v.X(p.x), v.Y(0, p.z), v.k * 0.06, v.k * 0.036, 0, 0, Math.PI);
  v.g.stroke();
  v.g.globalAlpha = 1;
}
function whale(S, push) {
  // It comes up for air on the big moments, somewhere else each time.
  const { song, t, c, v } = S,
    every = song.beat * 16,
    n = Math.floor((t - song.opened) / every),
    u = (t - song.opened - n * every) / Math.min(every, 4.6);
  if (n < 0 || u > 1 || hash(n * 7) > 0.75 || S.s < 0.08) return;
  const a = hash(n * 3) * Math.PI + Math.PI,
    r = 0.62 + 0.18 * hash(n * 11),
    x = Math.cos(a) * r,
    z = Math.sin(a) * r * 0.9 + 0.12;
  push(z, () => {
    const e = Math.sin(Math.PI * u),
      g = v.g,
      X = v.X(x),
      Y = v.Y(0, z),
      s = v.k * 0.14,
      tone = c.see("#3a5f86", 0.15);
    g.save();
    g.beginPath();
    g.rect(X - s * 3, Y - s * 5, s * 6, s * 5);
    g.clip();
    g.translate(X, Y + s * (0.9 - 1.15 * e));
    g.fillStyle = tone;
    g.beginPath();
    g.moveTo(-s * 0.16, s);
    g.quadraticCurveTo(-s * 0.05, s * 0.2, -s * 0.06, -s * 0.2);
    g.quadraticCurveTo(-s * 0.5, -s * 0.42, -s * 0.82, -s * 0.72);
    g.quadraticCurveTo(-s * 0.3, -s * 0.78, 0, -s * 0.42);
    g.quadraticCurveTo(s * 0.3, -s * 0.78, s * 0.82, -s * 0.72);
    g.quadraticCurveTo(s * 0.5, -s * 0.42, s * 0.06, -s * 0.2);
    g.quadraticCurveTo(s * 0.05, s * 0.2, s * 0.16, s);
    g.fill();
    g.restore();
    g.strokeStyle = "#ffffff";
    for (let j = 0; j < 3; j++) {
      g.globalAlpha = e * (0.7 - j * 0.2);
      g.lineWidth = Math.max(1, v.k * 0.005);
      g.beginPath();
      g.ellipse(
        X,
        Y,
        s * (0.3 + 0.35 * j),
        s * (0.3 + 0.35 * j) * v.sp,
        0,
        0,
        Math.PI,
      );
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}
export default {
  name: "Ocean",
  note: "waves in the grooves, a boat, a lighthouse",
  fits: "Wonder Sad Chill",
  tags: { Chill: 1.3, Emotional: 1.2, Pop: 0.6 },
  words:
    "ocean sea wave waves water river tide shore boat sail sailing deep blue drown swim island harbor anchor",
  talk: [
    "tide",
    "deep",
    "salt",
    "wave",
    "harbor",
    "drift",
    "blue",
    "lamp",
    "north",
    "sail",
    "shore",
  ],
  hand: "boat",
  verbs: ["tide.rise", "beam.turn", "waves.roll"],
  hour: "Night",
  backdrops: ["City Window", "Deep Space"],
  tones: {
    wall: "#062038",
    shelf: "#1f6a8c",
    trim: "#6fc0d4",
    desk: "#07141f",
    a: "#ff7a6b",
    b: "#35d0d8",
    warm: "#ffc85a",
    glass: "#ffe6a0",
    body: "#0b1a26",
    line: "#d6f6ff",
    cream: "#ffb7d8",
  },
  way: { laps: 1.5, from: 0.82, to: 0.26, width: 0.12, wave: 0.012 },
  ground(g, R, c, words) {
    const deep = blend("#0b4a6e", c.wall, 0.4);
    asphalt(g, R, c, words, {
      color: dark(deep, 0.25),
      tone: light(c.b, 0.15),
      level: 0.42,
      under(q) {
        patches(
          q,
          R,
          [light(deep, 0.12), dark(deep, 0.35), blend(deep, c.b, 0.35)],
          200,
          71,
          { alpha: 0.4 },
        );
      },
    });
  },
  // A wake, not a road.
  path(g, R, c, way) {
    ribbon(g, R, way, light(c.b, 0.3), 0.5, 0.16);
    for (const s of [-0.3, 0.3]) ribbon(g, R, way, "#ffffff", 0.05, 0.32, s);
    rungs(g, R, way, "#ffffff", 2.6, 0.55, 0.004, 0.4, (j) => hash(j * 3));
    strew(g, R, way, 900, 9, (q, x, y, r) => {
      q.globalAlpha = 0.65 * r();
      q.fillStyle = r() > 0.3 ? "#ffffff" : light(c.b, 0.5);
      const s = R * 0.006 * (0.4 + r());
      q.fillRect(x, y, s * 1.6, s);
    });
  },
  plan({ row, scatter }) {
    row("island", { side: 1, step: 0.42, away: 0.09, size0: 0.062 });
    scatter("island", 4, { inner: 0.4, outer: 0.88, size0: 0.055 });
    scatter("stack", 11, { inner: 0.36, outer: 0.93, size0: 0.045 });
    row("buoy", { side: -1, step: 0.3, away: 0.03, size0: 0.015 });
    scatter("sail", 5, { inner: 0.4, outer: 0.9, size0: 0.04 });
  },
  pieces: {
    island,
    stack,
    buoy,
    sail(S, o, p) {
      // Little white sails far out.
      const { c, t } = S;
      stand(S, { ...p, y: swell(S, p.x, p.z) }, 0.1, (g) => {
        g.rotate(0.07 * Math.sin(t + o.r1 * 9));
        shape(g, c.see("#6d4a36"), [
          [-0.3, -0.12],
          [0.3, -0.12],
          [0.2, 0.02],
          [-0.2, 0.02],
        ]);
        shape(g, c.see("#f6f1e6", 0.15), [
          [0.02, -0.98],
          [0.02, -0.18],
          [0.36, -0.18],
        ]);
        shape(g, c.see([c.a, "#f6f1e6"][o.r2 > 0.5 ? 0 : 1], 0.15), [
          [-0.03, -0.85],
          [-0.03, -0.18],
          [-0.26, -0.18],
        ]);
      });
    },
  },
  base: waves,
  live: whale,
  center(S, push) {
    const { v, c, t } = S,
      e = S.early(0.3, 1.2);
    if (e <= 0) return;
    push(0.0, () => {
      const g = v.g,
        h = 0.36 * e;
      disc(
        g,
        light(c.b, 0.55),
        v.X(0),
        v.Y(0, 0),
        0.185 * v.k,
        0.185 * v.k * v.sp,
      );
      tube(v, 0, 0, 0, 0.17, 0.02, c.see("#6d6a72"), {
        r1: 0.145,
        top: c.see("#7f8a6e"),
      });
      rock(S, { size: 0.05, r1: 0.3 }, { x: -0.12, z: 0.07, rise: 1 });
      house(
        S,
        { size: 0.72, color: "#efe6d6", roof: "#c0392f", r1: 0.4, on: S.keep },
        { x: -0.085, z: 0.015, y: 0.02, turn: 0.3, rise: e },
      );
      // Red and white rings up to the lamp room.
      const n = 6;
      for (let j = 0; j < n; j++)
        tube(
          v,
          0.035,
          0,
          0.02 + (h * j) / n,
          mix(0.05, 0.031, j / n),
          h / n + 0.002,
          c.see(j % 2 ? "#f5f0e6" : "#d2382f", 0.2),
          { r1: mix(0.05, 0.031, (j + 1) / n), top: null },
        );
      tube(v, 0.035, 0, h + 0.02, 0.045, 0.01, c.see("#2b2a33"));
      tube(v, 0.035, 0, h + 0.03, 0.026, 0.042, light(c.warm, 0.5), {
        top: null,
      });
      tube(v, 0.035, 0, h + 0.072, 0.036, 0.03, c.see("#d2382f", 0.2), {
        r1: 0.004,
      });
      const X = v.X(0.035),
        Y = v.Y(h + 0.05, 0),
        on = S.lamps * 0.6 + 0.4 + 0.2 * S.kick;
      glow(g, c.warm, X, Y, v.k * 0.26, v.k * 0.26, on);
      // Two arms of light, a bar each. They stop on the boat when it comes home.
      const free = t * Math.PI * (0.5 / S.song.beat / 4),
        a0 = mix(
          free,
          Math.round((free - Math.atan2(S.hero.z, S.hero.x)) / Math.PI) *
            Math.PI +
            Math.atan2(S.hero.z, S.hero.x),
          S.arrived,
        );
      const beam = keep("lightbeam" + c.warm, () => {
        const q = surface(256, 64),
          k = q.getContext("2d"),
          m = k.createLinearGradient(0, 0, 256, 0);
        m.addColorStop(0, fade(light(c.warm, 0.6), 0.85));
        m.addColorStop(1, fade(c.warm, 0));
        k.fillStyle = m;
        k.beginPath();
        k.moveTo(0, 28);
        k.lineTo(256, 0);
        k.lineTo(256, 64);
        k.lineTo(0, 36);
        k.fill();
        return q;
      });
      for (const s of [0, Math.PI]) {
        const a = a0 + s;
        g.save();
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = clamp(
          on *
            (0.32 + 0.3 * Math.max(0, Math.sin(a))) *
            (0.4 + 0.6 * c.night) *
            e,
        );
        g.translate(X, Y);
        g.scale(1, v.sp);
        g.rotate(a);
        g.drawImage(beam, 0, -0.17 * v.k, 1.25 * v.k, 0.34 * v.k);
        g.restore();
        pool(
          v,
          c.warm,
          Math.cos(a) * 0.72,
          Math.sin(a) * 0.72,
          0.26,
          0.4 * on * c.night,
          0,
        );
      }
    });
    const q = S.spotAt(0.15, 0.9);
    push(
      q.z + 0.03,
      () =>
        S.s > 0.93 &&
        person(S, q.x, q.z, {
          h: 0.07,
          y: 0.015,
          coat: "#f0b83a",
          wave: S.arrived,
          lit: 0.6,
        }),
    );
  },
  hero(S, push, p) {
    const { v, c, t } = S,
      y = p.y + swell(S, p.x, p.z) + 0.004,
      roll = 0.06 * Math.sin(t * 1.5) + 0.04 * S.kick;
    push(p.z + 0.014, () => {
      const f = part(p, 0.16, 0);
      pool(v, c.warm, f.x, f.z, 0.16, 0.55 * S.go);
      stand(
        S,
        { ...p, y },
        0.125,
        (g) => {
          g.rotate(roll);
          shape(g, c.see("#c8402f", 0.3), [
            [-0.62, -0.32],
            [0.72, -0.4],
            [0.5, 0.02],
            [-0.5, 0.02],
          ]);
          shape(g, c.see("#f4efe4", 0.25), [
            [-0.64, -0.36],
            [0.74, -0.45],
            [0.7, -0.35],
            [-0.61, -0.26],
          ]);
          shape(g, c.see("#f4efe4", 0.2), [
            [-0.3, -0.72],
            [0.14, -0.72],
            [0.18, -0.34],
            [-0.34, -0.34],
          ]);
          shape(g, blend("#2a3a48", c.glass, clamp(S.lamps)), [
            [-0.24, -0.66],
            [0.08, -0.66],
            [0.1, -0.5],
            [-0.25, -0.5],
          ]);
          shape(g, c.see("#2f6f8f", 0.2), [
            [-0.36, -0.78],
            [0.2, -0.78],
            [0.2, -0.71],
            [-0.36, -0.71],
          ]);
          line(g, c.see("#8a6a4a", 0.2), 0.035, [
            [-0.1, -0.78],
            [-0.1, -1.16],
          ]);
          line(g, c.see("#8a6a4a", 0.2), 0.012, [
            [-0.1, -1.14],
            [0.7, -0.42],
          ]);
        },
        p.turn,
      );
      glow(
        v.g,
        c.warm,
        v.X(p.x),
        v.Y(y + 0.145, p.z),
        v.k * 0.09,
        v.k * 0.09,
        0.9 * (0.7 + 0.4 * S.kick),
      );
    });
  },
  sky: {
    name: "a jellyfish made of light",
    draw(S, x, z, y) {
      const { g, v, c, t } = S,
        beat = 0.08 * S.kick + 0.04 * Math.sin(t * 1.3),
        r = 0.155 * v.k,
        X = v.X(x),
        Y = v.Y(y, z) - r * 1.5;
      glow(g, c.cream, X, Y, r * 3, r * 3, 0.45 * S.moon, 0);
      g.save();
      g.lineCap = "round";
      for (let j = 0; j < 9; j++) {
        const u = (j / 8 - 0.5) * 1.5;
        g.strokeStyle = fade(j % 2 ? c.cream : light(c.b, 0.3), 0.75);
        g.lineWidth = Math.max(1, r * (j % 2 ? 0.05 : 0.025));
        g.beginPath();
        for (let n = 0; n < 12; n++) {
          const q = n / 11;
          g.lineTo(
            X +
              u * r * (1 - 0.35 * q) +
              Math.sin(t * 2 - q * 5 + j) * r * 0.1 * q,
            Y + r * (0.05 + 1.4 * q),
          );
        }
        g.stroke();
      }
      const m = g.createRadialGradient(
        X - r * 0.2,
        Y - r * 0.55,
        r * 0.1,
        X,
        Y - r * 0.2,
        r * 1.2,
      );
      m.addColorStop(0, "#ffffff");
      m.addColorStop(0.35, fade(c.cream, 0.95));
      m.addColorStop(1, fade(blend(c.a, c.shelf, 0.4), 0.85));
      g.fillStyle = m;
      const w = r * (1 + beat),
        h = r * (1.02 - beat);
      g.beginPath();
      g.moveTo(X - w, Y + r * 0.12);
      g.bezierCurveTo(
        X - w,
        Y - h * 1.25,
        X + w,
        Y - h * 1.25,
        X + w,
        Y + r * 0.12,
      );
      for (let j = 6; j >= 0; j--)
        g.quadraticCurveTo(
          X - w + ((j + 0.5) * 2 * w) / 7,
          Y + r * 0.32,
          X - w + (j * 2 * w) / 7,
          Y + r * 0.12,
        );
      g.fill();
      for (let j = 0; j < 5; j++)
        disc(
          g,
          "#ffffffa0",
          X + (j - 2) * r * 0.32,
          Y - r * (0.34 - 0.06 * Math.abs(j - 2)),
          r * 0.06,
        );
      g.restore();
    },
  },
};
void [ball, box, ease, rod, wrap];
