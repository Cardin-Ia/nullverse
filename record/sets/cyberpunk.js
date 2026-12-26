// Neon Cyberpunk. A bike without wheels threads a city of signs and ghosts made
// of light, up to the spire in the middle.
import {
  TAU,
  blend,
  box,
  clamp,
  dark,
  ease,
  fade,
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
import { asphalt, dashes, ribbon, rungs } from "../lands.js";
import { board, facade, part, person, smear } from "../pieces.js";
import { disc, line, shape, stand } from "../builds.js";

const words = [
  "NEON",
  "24H",
  "SYNTH",
  "NULL",
  "RAMEN",
  "DATA",
  "HOTEL",
  "VOID",
  "//RUN",
  "CLUB",
  "0xFF",
  "ZERO",
];
// A slab tower: steps back twice, edges drawn in light.
function slab(S, o, p) {
  const { v, c } = S,
    h = p.h * p.rise;
  if (h < 0.004) return;
  const tone = o.r3 < 0.5 ? c.a : c.b,
    on = clamp(S.lamps * (0.7 + 0.5 * o.r5) + S.flash * 0.5);
  const f = facade(c, {
    cols: 3 + Math.floor(o.r1 * 3),
    rows: 11,
    seed: 1 + Math.floor(o.r2 * 5),
    sign: o.r3 < 0.5 ? 2 : 1,
    warm: 0.12,
    kind: "neo",
  });
  let y = 0,
    w = o.w,
    d = o.d;
  for (const [part0, shrink] of [
    [0.55, 1],
    [0.3, 0.76],
    [0.15, 0.5],
  ]) {
    const hh = h * part0,
      crop = clamp(hh / 0.3);
    box(v, { ...p, y }, w * shrink, d * shrink, hh, {
      tex: f.base,
      crop,
      solid: false,
      top: blend(c.body, tone, 0.12),
      edge: fade(tone, 0.85 * on),
    });
    box(v, { ...p, y }, w * shrink, d * shrink, hh, {
      tex: f.lit,
      texAlpha: on * 0.8,
      crop,
      solid: false,
      top: null,
    });
    y += hh;
  }
  if (o.r4 > 0.55 && p.up > 0.7) {
    // A vertical line of light on the corner.
    const q = part(p, w * 0.5, d * 0.5 * (Math.cos(p.turn) >= 0 ? 1 : -1));
    const g = v.g;
    g.globalCompositeOperation = "lighter";
    rod(
      v,
      [q.x, 0.01, q.z],
      [q.x, h * 0.55, q.z],
      0.009,
      fade(tone, 0.85 * on),
    );
    g.globalCompositeOperation = "source-over";
    glow(
      g,
      tone,
      v.X(q.x),
      v.Y(h * 0.28, q.z),
      v.k * 0.05,
      h * 0.5 * v.k,
      0.35 * on,
    );
  }
  if (o.r5 > 0.68 && p.up > 0.8)
    board(
      S,
      p.x,
      p.z + d * 0.5,
      h * 0.42,
      words[Math.floor(o.r1 * words.length)],
      o.r3 < 0.5 ? c.b : c.a,
      0.022,
      on * (o.r2 > 0.85 ? 0.4 + 0.6 * S.blink(o.r2) : 1),
    );
}
// A figure made of lines that turns above the roofs.
function hologram(S, o, p) {
  const { v, c, t } = S,
    g = v.g,
    on =
      p.rise *
      S.lamps *
      (0.75 + 0.35 * S.voice) *
      (hash(Math.floor(t * 13) + o.r1 * 99) > 0.06 ? 1 : 0.3),
    y = 0.05,
    s = 0.13 * v.k,
    X = v.X(p.x),
    Y = v.Y(y, p.z);
  tube(v, p.x, p.z, 0, 0.034, 0.02, dark(c.trim, 0.5), {
    top: light(c.b, 0.3),
  });
  g.save();
  g.globalCompositeOperation = "lighter";
  g.globalAlpha = 0.26 * on;
  shape(
    g,
    c.b,
    [
      [X - s * 0.2, Y + s * 0.3],
      [X - s, Y - s * 2.2],
      [X + s, Y - s * 2.2],
      [X + s * 0.2, Y + s * 0.3],
    ].map(([a, b]) => [a, b]),
  );
  g.globalAlpha = 0.9 * on;
  g.strokeStyle = o.r2 < 0.5 ? c.b : c.a;
  g.lineWidth = Math.max(1, v.k * 0.0035);
  const kind = Math.floor(o.r3 * 3),
    cy = Y - s * 1.25;
  if (kind === 0) {
    // A koi swimming round nothing.
    for (let j = 0; j < 14; j++) {
      const u = j / 13,
        a = t * 0.9 - u * 1.7,
        r = s * 0.75,
        w = s * 0.24 * Math.sin(Math.PI * (0.12 + 0.88 * (1 - u)));
      g.beginPath();
      g.ellipse(
        X + Math.cos(a) * r,
        cy + Math.sin(a) * r * 0.35,
        w * 0.5,
        w,
        0,
        0,
        TAU,
      );
      g.stroke();
    }
  } else if (kind === 1) {
    for (let j = 0; j < 5; j++) {
      const w = Math.cos(t * 0.8 + (j * Math.PI) / 5) * s * 0.72;
      g.beginPath();
      g.ellipse(X, cy, Math.abs(w), s * 0.72, 0, 0, TAU);
      g.stroke();
      g.beginPath();
      g.ellipse(
        X,
        cy - s * 0.5 + j * s * 0.25,
        s * 0.72 * Math.sqrt(1 - ((j - 2) / 2.9) ** 2),
        s * 0.08,
        0,
        0,
        TAU,
      );
      g.stroke();
    }
  } else {
    // A dancer.
    const b = Math.sin(S.beat * Math.PI);
    g.lineWidth = Math.max(1.4, v.k * 0.007);
    const L = (q) =>
      line(
        g,
        g.strokeStyle,
        g.lineWidth,
        q.map(([a, d]) => [X + a * s, cy + d * s]),
      );
    L([
      [0, -0.45],
      [0.06 * b, 0.1],
      [0.22, 0.45],
      [0.16 + 0.1 * b, 0.9],
    ]);
    L([
      [0.06 * b, 0.1],
      [-0.2, 0.42],
      [-0.26 - 0.1 * b, 0.9],
    ]);
    L([
      [-0.42, -0.75 * b - 0.2],
      [-0.2, -0.32],
      [0, -0.38],
      [0.24, -0.34],
      [0.46, -0.2 + 0.7 * b],
    ]);
    g.beginPath();
    g.arc(X, cy - s * 0.64, s * 0.15, 0, TAU);
    g.stroke();
  }
  g.restore();
  glow(g, c.b, X, cy, s * 1.6, s * 1.8, 0.28 * on, 0);
}
function drones(S, push) {
  const { v, c, t } = S;
  for (let j = 0; j < 9; j++) {
    const a = t * (0.16 + 0.07 * hash(j)) * (j % 2 ? 1 : -1) + j * 1.9,
      r = 0.42 + 0.5 * hash(j * 3),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r * 0.9 - 0.1,
      y = 0.4 + 0.26 * hash(j * 7) + 0.01 * Math.sin(t * 2 + j);
    if (S.s < 0.05 + j * 0.03) continue;
    push(z + 0.2, () => {
      const X = v.X(x),
        Y = v.Y(y, z);
      v.g.fillStyle = c.see("#2c3850");
      v.g.fillRect(X - v.k * 0.014, Y - v.k * 0.004, v.k * 0.028, v.k * 0.009);
      glow(
        v.g,
        j % 2 ? c.a : c.b,
        X,
        Y,
        v.k * 0.045,
        v.k * 0.03,
        0.8 * S.lamps,
      );
    });
  }
}

export default {
  name: "Neon Cyberpunk",
  note: "a flying bike, signs, and ghosts made of light",
  fits: "Party Night Hard",
  tags: { Electronic: 1.5, "Hip-Hop": 0.8, Rock: 0.8, Pop: 0.6 },
  words:
    "neon cyber future robot machine digital code computer glitch system electric synth laser matrix hologram data android",
  talk: [
    "neon",
    "grid",
    "zero",
    "synth",
    "null",
    "wire",
    "chrome",
    "ghost",
    "pulse",
    "data",
    "volt",
  ],
  hand: "bike",
  verbs: ["grid.boot", "signs.flicker", "holo.project"],
  hour: "Night",
  backdrops: ["Studio Monitors", "City Window", "Rooftop"],
  tones: {
    wall: "#07172e",
    shelf: "#1c4a78",
    trim: "#4aa6d8",
    desk: "#071020",
    a: "#ff2bd0",
    b: "#1ff0ff",
    warm: "#ffe14a",
    glass: "#8af4ff",
    body: "#060d18",
    line: "#9defff",
  },
  way: { laps: 1.75, from: 0.85, to: 0.27, width: 0.105 },
  ground(g, R, c, words) {
    asphalt(g, R, c, words, {
      color: "#03070d",
      tone: blend(c.b, "#446a88", 0.55),
      level: 0.34,
    });
    // Traces, as on a circuit board.
    g.lineWidth = R * 0.004;
    for (let j = 0; j < 90; j++) {
      const a = hash(j * 3) * TAU,
        r = 0.2 + 0.75 * hash(j * 7),
        b = a + 0.1 + 0.25 * hash(j * 11),
        q = r + (hash(j * 13) - 0.5) * 0.12;
      g.globalAlpha = 0.5;
      g.strokeStyle =
        j % 3 ? blend(c.b, "#04121c", 0.45) : blend(c.a, "#04121c", 0.5);
      g.beginPath();
      g.arc(R, R, r * R, a, b);
      g.lineTo(R + Math.cos(b) * q * R, R + Math.sin(b) * q * R);
      g.stroke();
      disc(
        g,
        light(c.b, 0.3),
        R + Math.cos(b) * q * R,
        R + Math.sin(b) * q * R,
        R * 0.006,
      );
    }
    g.globalAlpha = 1;
  },
  path(g, R, c, way) {
    ribbon(g, R, way, "#050c16");
    rungs(g, R, way, blend(c.b, "#04121c", 0.55), 4, 0.9, 0.004, 0.75);
    for (const s of [-0.47, 0.47]) {
      ribbon(g, R, way, c.b, 0.15, 0.25, s);
      ribbon(g, R, way, light(c.b, 0.35), 0.045, 1, s);
    }
    dashes(g, R, way, c.a, 0, 0.012, 0.03, 0.03);
  },
  plan({ row, scatter }) {
    const size = (q) => ({
      w: mix(0.055, 0.085, q()),
      d: mix(0.05, 0.07, q()),
      h: mix(0.26, 0.7, q() ** 1.3),
    });
    row("slab", {
      side: 1,
      step: 0.086,
      away: 0.052,
      size0: 0.04,
      tall: true,
      each: size,
    });
    row("slab", {
      side: -1,
      step: 0.09,
      away: 0.054,
      size0: 0.04,
      tall: true,
      to: 0.74,
      each: size,
    });
    scatter("holo", 5, { inner: 0.36, outer: 0.86, size0: 0.05, near: 0.12 });
    scatter("pylon", 16, { inner: 0.3, outer: 0.94, size0: 0.018 });
  },
  pieces: {
    slab,
    holo: hologram,
    pylon(S, o, p) {
      const { v, c } = S,
        h = 0.07 * p.rise,
        tone = o.r1 < 0.5 ? c.a : c.b;
      rod(v, [p.x, 0, p.z], [p.x, h, p.z], 0.006, c.see("#31445e"));
      glow(v.g, tone, v.X(p.x), v.Y(h, p.z), v.k * 0.035, v.k * 0.035, S.lamps);
      pool(v, tone, p.x, p.z, 0.08, 0.3 * S.lamps);
    },
  },
  under(S, o, p) {
    if (o.kind !== "slab" || p.rise < 0.3) return;
    const back = clamp((0.3 - p.z) * 1.6);
    if (back > 0.05)
      smear(
        S,
        o.r3 < 0.5 ? S.c.a : S.c.b,
        p.x,
        p.z,
        o.w * 1.2,
        p.h * 0.7,
        0.55 * back * S.lamps,
      );
  },
  center(S, push) {
    const { v, c } = S,
      e = S.early(0.3, 1.2);
    if (e <= 0) return;
    push(0.03, () => {
      const g = v.g,
        on = clamp(0.4 + 0.6 * S.lamps),
        h = 0.36 * e;
      pool(v, c.b, 0, 0.04, 0.34, 0.55 * on, 0);
      // Pad, rings, and a spire that narrows as it climbs.
      tube(v, 0, 0, 0, 0.17, 0.018, dark(c.trim, 0.65), { top: "#08131f" });
      g.strokeStyle = light(c.b, 0.2);
      g.lineWidth = Math.max(1, v.k * 0.006);
      for (const r of [0.155, 0.115]) {
        g.globalAlpha = 0.5 + 0.5 * S.kick;
        g.beginPath();
        g.ellipse(v.X(0), v.Y(0.019, 0), r * v.k, r * v.k * v.sp, 0, 0, TAU);
        g.stroke();
      }
      g.globalAlpha = 1;
      for (let j = 0; j < 6; j++)
        tube(
          v,
          0,
          0,
          0.018 + (h * j) / 6,
          0.066 * (1 - j * 0.14),
          h / 6,
          blend(c.body, c.trim, 0.16 + 0.05 * j),
          {
            r1: 0.066 * (1 - (j + 1) * 0.14),
            top: j === 5 ? undefined : null,
            shine: 0.3,
          },
        );
      g.globalCompositeOperation = "lighter";
      for (let j = 0; j < 8; j++) {
        const y = 0.03 + (h * (j + ((S.beat * 0.5) % 1))) / 8;
        g.globalAlpha = on * (1 - y / (h * 1.2));
        g.strokeStyle = j % 2 ? c.a : c.b;
        g.beginPath();
        g.ellipse(
          v.X(0),
          v.Y(y, 0),
          0.072 * (1 - (y / h) * 0.72) * v.k,
          0.072 * (1 - (y / h) * 0.72) * v.k * v.sp,
          0,
          0,
          Math.PI,
        );
        g.stroke();
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
      // Arriving turns the spire into a beam.
      const up = Math.max(S.arrived, S.act("home"));
      const b = keep("skybeam" + c.b, () => {
        const q = surface(16, 128),
          k = q.getContext("2d"),
          m = k.createLinearGradient(0, 128, 0, 0);
        m.addColorStop(0, fade(light(c.b, 0.5), 0.9));
        m.addColorStop(1, fade(c.b, 0));
        k.fillStyle = m;
        k.fillRect(0, 0, 16, 128);
        return q;
      });
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = up * (0.7 + 0.3 * S.kick);
      g.drawImage(
        b,
        v.X(0) - v.k * 0.022,
        v.Y(h, 0) - v.k * 1.3 * up,
        v.k * 0.044,
        v.k * 1.3 * up,
      );
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
      glow(
        g,
        c.b,
        v.X(0),
        v.Y(h, 0),
        v.k * 0.14,
        v.k * 0.14,
        on * (0.6 + 0.5 * S.kick) + up * 0.4,
      );
    });
    const q = S.spotAt(0.14, 1.1);
    push(
      q.z + 0.03,
      () =>
        S.s > 0.93 &&
        person(S, q.x, q.z, {
          h: 0.075,
          y: 0.018,
          coat: c.a,
          legs: "#1a2136",
          hair: c.b,
          wave: S.arrived,
          lit: 0.8,
        }),
    );
  },
  live: drones,
  hero(S, push, p) {
    const { v, c, t } = S,
      y = p.y + 0.055 + 0.006 * Math.sin(t * 2.6);
    push(p.z - 0.002, () => {
      // Two ribbons of light hang in the air behind it.
      const g = v.g;
      g.globalCompositeOperation = "lighter";
      for (const [off, tone] of [
        [-0.012, c.a],
        [0.012, c.b],
      ]) {
        for (let j = 0; j < 26; j++) {
          const s = S.s - j * 0.0045 * (0.4 + S.speed);
          if (s < 0) break;
          const a = S.spot(s),
            b = S.spot(Math.max(0, s - 0.0055 * (0.4 + S.speed)));
          g.globalAlpha = (1 - j / 26) ** 1.5 * S.go;
          rod(
            v,
            [a.x, y - 0.012, a.z + off],
            [b.x, y - 0.012, b.z + off],
            0.01 * (1 - j / 30),
            tone,
          );
        }
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
    });
    push(p.z + 0.012, () => {
      pool(v, c.b, p.x, p.z, 0.13, 0.7 * (0.8 + 0.4 * S.kick));
      stand(
        S,
        { ...p, y },
        0.115,
        (g) => {
          shape(g, c.see("#1e2c44", 0.5), [
            [-0.62, -0.08],
            [-0.42, -0.34],
            [0.1, -0.38],
            [0.66, -0.12],
            [0.3, 0.02],
            [-0.45, 0.04],
          ]);
          shape(g, light(c.a, 0.15), [
            [-0.5, -0.3],
            [-0.1, -0.36],
            [0.12, -0.3],
            [-0.42, -0.2],
          ]);
          line(g, c.b, 0.04, [
            [-0.5, 0.02],
            [0.32, 0.0],
            [0.62, -0.12],
          ]);
          line(g, c.see("#2a2438", 0.4), 0.14, [
            [-0.12, -0.4],
            [0.08, -0.28],
            [0.02, -0.1],
          ]);
          line(g, c.see("#d9dbea", 0.5), 0.2, [
            [-0.14, -0.46],
            [0.04, -0.72],
          ]);
          line(g, c.see("#d9dbea", 0.4), 0.08, [
            [0.04, -0.7],
            [0.24, -0.5],
            [0.34, -0.42],
          ]);
          disc(g, "#0c1220", 0.12, -0.9, 0.13);
          line(g, c.b, 0.05, [
            [0.13, -0.9],
            [0.24, -0.88],
          ]);
        },
        p.turn,
      );
      const f = part(p, 0.08, 0, y + 0.012);
      glow(
        v.g,
        "#e8ffff",
        v.X(f.x),
        v.Y(f.y - p.y, f.z),
        v.k * 0.07,
        v.k * 0.05,
        0.9 * S.go,
      );
      const b = part(p, -0.075, 0, y);
      glow(
        v.g,
        c.a,
        v.X(b.x),
        v.Y(b.y - p.y, b.z),
        v.k * (0.07 + 0.05 * S.speed),
        v.k * 0.04,
        0.9 * S.go,
      );
    });
  },
  // A globe of data on the arm's post.
  sky: {
    name: "a holographic globe",
    draw(S, x, z, y) {
      const { v, c, t, g } = S,
        r = 0.155 * v.k * (1 + 0.04 * S.kick),
        X = v.X(x),
        Y = v.Y(y, z) - r;
      glow(g, c.b, X, Y, r * 2.8, r * 2.8, 0.5 * S.moon, 0);
      g.save();
      g.globalCompositeOperation = "lighter";
      g.lineWidth = Math.max(1, v.k * 0.004);
      disc(g, fade(c.b, 0.14), X, Y, r);
      for (let j = 0; j < 7; j++) {
        const w = Math.cos(t * 0.35 + (j * Math.PI) / 7);
        g.strokeStyle = fade(light(c.b, 0.2), 0.35 + 0.5 * Math.abs(w));
        g.beginPath();
        g.ellipse(X, Y, Math.abs(w) * r, r, 0, 0, TAU);
        g.stroke();
        const q = (j - 3) / 3.6;
        g.beginPath();
        g.ellipse(X, Y + q * r, r * Math.sqrt(1 - q * q), r * 0.13, 0, 0, TAU);
        g.stroke();
      }
      for (let j = 0; j < 24; j++) {
        const a = wrap(hash(j * 3) * TAU + t * 0.35, TAU),
          b = (hash(j * 7) - 0.5) * 2.2;
        if (Math.cos(a) < 0) continue;
        const px = X + Math.sin(a) * Math.cos(b) * r,
          py = Y + Math.sin(b) * r;
        glow(g, j % 3 ? c.a : c.warm, px, py, r * 0.14, r * 0.14, 0.9);
      }
      g.strokeStyle = c.a;
      g.lineWidth = Math.max(1.5, v.k * 0.008);
      g.beginPath();
      g.ellipse(X, Y, r * 1.42, r * 0.36, -0.35, 0.25 + t, 5.4 + t);
      g.stroke();
      g.restore();
      void ease;
    },
  },
};
