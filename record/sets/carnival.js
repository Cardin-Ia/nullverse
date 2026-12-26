// Carnival. The groove is a roller coaster. It rides over tents and past the big
// wheel, down to the carousel in the middle.
import {
  TAU,
  ball,
  blend,
  box,
  clamp,
  cone,
  dark,
  ease,
  fade,
  glow,
  hash,
  light,
  mix,
  poly,
  pool,
  rod,
  tube,
} from "../space.js";
import { asphalt, flecks, patches, ribbon, rungs } from "../lands.js";
import { dancer, part, person } from "../pieces.js";
import {
  beast,
  disc,
  garland,
  line,
  shape,
  stall,
  stand,
  tent,
} from "../builds.js";

// How high the rails are at each point of the ride.
export const climb = (s) => {
  const u = clamp(s);
  const ends = clamp(u / 0.06) * clamp((1 - u) / 0.05);
  return (
    0.012 +
    ends *
      (0.075 +
        0.07 * Math.sin(u * 31) * (0.7 + 0.3 * Math.sin(u * 7)) +
        0.03 * Math.sin(u * 53 + 1))
  );
};
function bigWheel(S, o, p) {
  const { v, c, g, t } = S,
    e = p.rise,
    r = 0.19 * e,
    y = r + 0.03,
    X = v.X(p.x),
    Y = v.Y(y, p.z),
    R = r * v.k,
    a0 = t * 0.35 + o.r1 * 9,
    tones = [c.a, c.b, c.warm, c.trim];
  if (e < 0.05) return;
  const steel = c.see("#cfc6de", 0.25);
  for (const s of [-1, 1])
    rod(v, [p.x + s * 0.09 * e, 0, p.z], [p.x, y, p.z], 0.008, steel);
  g.save();
  g.globalAlpha = 1;
  g.strokeStyle = steel;
  g.lineWidth = Math.max(1, v.k * 0.004);
  for (const q of [1, 0.88]) {
    g.beginPath();
    g.arc(X, Y, R * q, 0, TAU);
    g.stroke();
  }
  for (let j = 0; j < 12; j++) {
    const a = a0 + (j / 12) * TAU;
    line(g, fade(steel, 0.7), Math.max(0.7, v.k * 0.0022), [
      [X, Y],
      [X + Math.cos(a) * R, Y + Math.sin(a) * R],
    ]);
  }
  for (let j = 0; j < 36; j++) {
    const a = a0 + (j / 36) * TAU,
      on = S.lamps * ((j + Math.floor(S.beat * 2)) % 3 ? 0.45 : 1);
    const x = X + Math.cos(a) * R,
      q = Y + Math.sin(a) * R;
    disc(g, light(tones[j % 4], 0.5), x, q, v.k * 0.0042);
    glow(g, tones[j % 4], x, q, v.k * 0.026, v.k * 0.026, on);
  }
  for (let j = 0; j < 12; j++) {
    const a = a0 + (j / 12) * TAU,
      x = X + Math.cos(a) * R,
      q = Y + Math.sin(a) * R,
      w = v.k * 0.013;
    g.fillStyle = c.see(tones[j % 4], 0.5);
    g.beginPath();
    g.arc(x, q + w * 1.3, w, 0, Math.PI);
    g.fill();
    shape(g, c.see("#f4efe6", 0.4), [
      [x - w, q + w * 0.6],
      [x, q - w * 0.2],
      [x + w, q + w * 0.6],
    ]);
  }
  disc(g, light(c.warm, 0.3), X, Y, v.k * 0.014);
  glow(g, c.a, X, Y, R * 1.6, R * 1.6, 0.3 * S.lamps * (0.6 + 0.6 * S.kick), 0);
  g.restore();
}
function balloons(S, o, p) {
  const { v, c, g, t } = S;
  person(S, p.x, p.z, {
    h: 0.06 * p.rise,
    coat: "#d8473f",
    hat: "#f2efe8",
    lit: 0.35,
  });
  for (let j = 0; j < 7; j++) {
    const x =
        p.x +
        0.012 +
        (hash(j * 3) - 0.5) * 0.06 +
        0.006 * Math.sin(t * 1.5 + j),
      y = (0.1 + 0.045 * hash(j * 7)) * p.rise;
    line(g, "#ffffff70", Math.max(0.5, v.k * 0.0012), [
      [v.X(p.x + 0.012), v.Y(0.035 * p.rise, p.z)],
      [v.X(x), v.Y(y, p.z)],
    ]);
    const X = v.X(x),
      Y = v.Y(y, p.z),
      r = v.k * 0.013 * p.rise;
    disc(
      g,
      c.see([c.a, c.b, c.warm, "#ffffff"][j % 4], 0.4),
      X,
      Y - r,
      r,
      r * 1.2,
    );
    disc(g, "#ffffff90", X - r * 0.35, Y - r * 1.5, r * 0.25);
  }
}
// Rails, ties and legs, in short pieces so tents can stand in front of them.
function rails(S, push) {
  const { v, c } = S,
    n = 150,
    last = Math.floor(clamp(S.s + 0.012) * n * (S.s > 0 ? 1 : 0));
  const steel = c.see("#ff5f8a", 0.35),
    frame = c.see("#e9e2f2", 0.12);
  let a = S.spot(0),
    ya = climb(0);
  for (let i = 0; i < last; i++) {
    const s = (i + 1) / n,
      b = S.spot(s),
      yb = climb(s),
      from = a,
      y0 = ya;
    push((from.z + b.z) / 2 - 0.002, () => {
      const nx = -Math.sin(from.turn) * 0.016,
        nz = Math.cos(from.turn) * 0.016;
      if (i % 2 === 0 && y0 > 0.022) {
        rod(
          v,
          [from.x + nx, 0, from.z + nz],
          [from.x + nx, y0, from.z + nz],
          0.004,
          frame,
        );
        rod(
          v,
          [from.x - nx, 0, from.z - nz],
          [from.x - nx, y0, from.z - nz],
          0.004,
          frame,
        );
        if (y0 > 0.06)
          rod(
            v,
            [from.x + nx, 0.02, from.z + nz],
            [from.x - nx, y0 * 0.9, from.z - nz],
            0.0022,
            frame,
          );
      }
      rod(
        v,
        [from.x + nx * 1.2, y0, from.z + nz * 1.2],
        [from.x - nx * 1.2, y0, from.z - nz * 1.2],
        0.004,
        frame,
      );
      for (const q of [1, -1])
        rod(
          v,
          [from.x + nx * q, y0 + 0.004, from.z + nz * q],
          [b.x + nx * q, yb + 0.004, b.z + nz * q],
          0.0055,
          steel,
        );
      if (i % 3 === 0)
        glow(
          v.g,
          [c.warm, c.a, c.b][(i / 3) % 3],
          v.X(from.x),
          v.Y(y0, from.z),
          v.k * 0.022,
          v.k * 0.022,
          S.lamps * ((i / 3 + Math.floor(S.beat * 2)) % 2 ? 0.9 : 0.35),
        );
    });
    a = b;
    ya = yb;
  }
}
export default {
  name: "Carnival",
  note: "the groove is a roller coaster",
  fits: "Party Love",
  tags: { Pop: 1.5, Electronic: 0.8, Rock: 0.6 },
  words:
    "carnival circus ride rollercoaster coaster wheel fun laugh candy balloon game summer magic crazy clown spin round play happy smile",
  talk: [
    "round",
    "sugar",
    "ticket",
    "again",
    "spin",
    "lucky",
    "wheel",
    "popcorn",
    "higher",
    "whee",
    "pop",
  ],
  hand: "coaster",
  verbs: ["wheel.spin", "lights.chase", "tents.raise"],
  hour: "Night",
  backdrops: ["Rooftop", "Record Shelf"],
  tones: {
    wall: "#2a1246",
    shelf: "#8a3a8f",
    trim: "#ffb15a",
    desk: "#140a22",
    a: "#ff4f7a",
    b: "#45d8ff",
    warm: "#ffc83a",
    glass: "#ffe49a",
    body: "#1c1028",
    line: "#fff1d6",
    cream: "#fff0d2",
  },
  way: { laps: 1.45, from: 0.82, to: 0.3, width: 0.085 },
  ground(g, R, c, words) {
    const lawn = blend("#4d3f7a", c.wall, 0.4);
    asphalt(g, R, c, words, {
      color: lawn,
      tone: light(lawn, 0.4),
      level: 0.42,
      under: (q) =>
        patches(
          q,
          R,
          [dark(lawn, 0.3), blend(lawn, c.a, 0.18), blend(lawn, c.b, 0.12)],
          160,
          91,
          { alpha: 0.4 },
        ),
    });
    flecks(g, R, [c.a, c.b, c.warm, "#ffffff"], 1700, 33, 0.0058, 0.8);
  },
  path(g, R, c, way) {
    ribbon(g, R, way, "#0b0614", 0.9, 0.4);
    rungs(g, R, way, c.warm, 4, 0.7, 0.006, 0.35);
  },
  plan(kit) {
    kit.add("bigwheel", 0.62, 0.55, { size0: 0.1 });
    kit.add("bigwheel", 0.6, 3.9, { size0: 0.1 });
    kit.scatter("tent", 11, {
      inner: 0.34,
      outer: 0.92,
      size0: 0.062,
      near: 0.05,
      each: (q) => ({
        size: mix(0.046, 0.066, q()),
        color: ["#e0343f", "#2f86d8", "#e8a02e", "#8a4ad8"][
          Math.floor(q() * 4)
        ],
      }),
    });
    kit.scatter("stall", 8, {
      inner: 0.3,
      outer: 0.92,
      size0: 0.055,
      turn: 0,
      size: 0.72,
      each: (q) => ({
        text: ["CANDY", "POPCORN", "TICKETS", "GAMES"][Math.floor(q() * 4)],
        color: ["#e0343f", "#2f86d8"][Math.floor(q() * 2)],
      }),
    });
    kit.scatter("balloons", 7, { inner: 0.3, outer: 0.93, size0: 0.025 });
    kit.scatter("guest", 34, { inner: 0.28, outer: 0.95, size0: 0.014 });
  },
  pieces: {
    bigwheel: bigWheel,
    tent,
    stall,
    balloons,
    guest: (S, o, p) =>
      dancer(
        S,
        p.x,
        p.z,
        0.048 * p.rise,
        0.012 * S.kick * (o.r1 > 0.5 ? 1 : 0),
        Math.floor(o.r2 * 60),
      ),
  },
  live(S, push) {
    rails(S, push);
  },
  center(S, push) {
    const { v, c, t, g } = S,
      e = S.early(0.3, 1.2);
    if (e <= 0) return;
    const on = S.keep,
      turn = S.beat * 0.2,
      n = 8,
      r = 0.115;
    push(-0.01, () => {
      pool(v, c.warm, 0, 0.05, 0.36, 0.6 * on, 0);
      tube(v, 0, 0, 0, 0.16, 0.018, c.see("#c23a4e", 0.35), {
        top: c.see("#f2e2c4", 0.25),
      });
      tube(v, 0, 0, 0.018, 0.035, 0.11 * e, c.see("#f2d9a0", 0.5), {
        top: null,
      });
      // Horses go up and down on their poles.
      const horses = Array.from({ length: n }, (_, j) => {
        const a = turn + (j / n) * TAU;
        return { a, x: Math.cos(a) * r, z: Math.sin(a) * r, j };
      }).sort((p, q) => p.z - q.z);
      for (const h of horses) {
        const y = 0.034 + 0.013 * Math.sin(S.beat * Math.PI + h.j * 1.7);
        rod(
          v,
          [h.x, 0.018, h.z],
          [h.x, 0.128 * e, h.z],
          0.004,
          c.see("#ffd98a", 0.6),
        );
        beast(
          S,
          { x: h.x, z: h.z, y, turn: h.a + Math.PI / 2, rise: e },
          {
            kind: "deer",
            size: 0.055,
            color: ["#ffffff", c.a, c.b, c.warm][h.j % 4],
            lit: 0.6,
            slim: 0.17,
          },
        );
      }
      const m = 16,
        top = 0.128 * e;
      for (const back of [1, 0])
        for (let j = 0; j < m; j++) {
          const a0 = turn + (j / m) * TAU,
            a1 = turn + ((j + 1) / m) * TAU,
            s = Math.sin((a0 + a1) / 2);
          if (s < 0 !== !!back) continue;
          const col = c.see(j % 2 ? "#e0344a" : "#fff3dc", 0.35),
            lit = clamp(0.5 + 0.5 * Math.cos((a0 + a1) / 2));
          const P = (a, q, y) => [Math.cos(a) * q, y, Math.sin(a) * q];
          poly(
            v,
            [
              P(a0, 0.17, top),
              P(a1, 0.17, top),
              P(a1, 0.17, top + 0.02),
              P(a0, 0.17, top + 0.02),
            ],
            blend(dark(col, 0.35), col, lit),
          );
          poly(
            v,
            [
              P(a0, 0.17, top + 0.02),
              P(a1, 0.17, top + 0.02),
              [0, top + 0.095 * e, 0],
            ],
            blend(dark(col, 0.4), light(col, 0.08), lit),
          );
        }
      for (let j = 0; j < 20; j++) {
        const a = (j / 20) * TAU;
        if (Math.sin(a) < -0.3) continue;
        glow(
          g,
          c.warm,
          v.X(Math.cos(a) * 0.17),
          v.Y(top + 0.008, Math.sin(a) * 0.17),
          v.k * 0.024,
          v.k * 0.024,
          on * ((j + Math.floor(S.beat * 2)) % 2 ? 1 : 0.4),
        );
      }
      const X = v.X(0),
        Y = v.Y(top + 0.1 * e, 0);
      line(g, "#ffd98a", Math.max(1, v.k * 0.004), [
        [X, Y],
        [X, Y - v.k * 0.04],
      ]);
      shape(g, c.a, [
        [X, Y - v.k * 0.04],
        [X + v.k * 0.035, Y - v.k * (0.03 + 0.004 * Math.sin(t * 6))],
        [X, Y - v.k * 0.018],
      ]);
    });
    push(
      0.2,
      () =>
        S.s > 0.93 &&
        [-0.12, 0, 0.12].forEach((x, j) =>
          person(S, x, 0.195, {
            h: 0.065 + 0.012 * (j % 2),
            coat: [c.b, "#fff3dc", c.a][j],
            wave: S.arrived,
            dance: S.arrived * S.kick,
            lit: 0.6,
          }),
        ),
    );
  },
  hero(S, push) {
    const { v, c } = S;
    for (let j = 0; j < 4; j++) {
      const s = S.s - j * 0.0155;
      if (s < 0) continue;
      const p = S.spot(s),
        y = climb(s) + 0.008,
        tilt = Math.atan2(
          climb(s + 0.006) - climb(s - 0.006),
          0.012 * S.way.length,
        );
      push(p.z + 0.012, () => {
        stand(
          S,
          { ...p, y },
          0.1,
          (g) => {
            g.rotate(-tilt);
            const tone = c.see(["#ffcf3a", c.a, c.b, "#ffcf3a"][j], 0.55);
            for (const x of [-0.18, 0.18]) disc(g, "#15101c", x, -0.05, 0.065);
            shape(
              g,
              tone,
              j
                ? [
                    [-0.32, -0.34],
                    [0.3, -0.34],
                    [0.3, -0.08],
                    [-0.32, -0.08],
                  ]
                : [
                    [-0.32, -0.34],
                    [0.12, -0.34],
                    [0.46, -0.2],
                    [0.44, -0.08],
                    [-0.32, -0.08],
                  ],
            );
            line(g, light(tone, 0.6), 0.03, [
              [-0.32, -0.22],
              [0.3, -0.22],
            ]);
            // Hands up, all of them.
            for (const x of [-0.14, 0.12]) {
              disc(g, c.see("#eebb92", 0.4), x, -0.5, 0.08);
              line(g, c.see(["#ffffff", "#7ad0ff"][j % 2], 0.4), 0.05, [
                [x - 0.07, -0.38],
                [x - 0.12, -0.68 - 0.08 * S.kick],
              ]);
              line(g, c.see(["#ffffff", "#7ad0ff"][j % 2], 0.4), 0.05, [
                [x + 0.07, -0.38],
                [x + 0.12, -0.68 - 0.08 * S.kick],
              ]);
            }
          },
          p.turn,
        );
        if (!j) {
          const q = part(p, 0.05, 0);
          glow(
            v.g,
            "#fff3d0",
            v.X(q.x),
            v.Y(y + 0.015, q.z),
            v.k * 0.08,
            v.k * 0.07,
            0.95 * S.go,
          );
          pool(v, c.warm, p.x, p.z, 0.1, 0.4 * S.go);
        }
      });
    }
  },
  sky: {
    name: "a hot air balloon",
    draw(S, x, z, y) {
      const { v, g, c, t } = S,
        r = 0.15 * v.k,
        X = v.X(x) + v.k * 0.004 * Math.sin(t * 0.7),
        Y = v.Y(y, z) - r * 1.72 + v.k * 0.006 * Math.sin(t * 0.9),
        fire = 0.5 + 0.5 * S.kick;
      glow(g, c.warm, X, Y, r * 3, r * 3, (0.35 + 0.2 * fire) * S.moon, 0);
      line(g, "#d9c4a0", Math.max(0.8, r * 0.03), [
        [X - r * 0.42, Y + r * 0.82],
        [X - r * 0.17, Y + r * 1.4],
      ]);
      line(g, "#d9c4a0", Math.max(0.8, r * 0.03), [
        [X + r * 0.42, Y + r * 0.82],
        [X + r * 0.17, Y + r * 1.4],
      ]);
      g.fillStyle = "#8a5a34";
      g.fillRect(X - r * 0.2, Y + r * 1.38, r * 0.4, r * 0.3);
      glow(g, "#ffb03a", X, Y + r * 1.15, r * 0.5, r * 0.6, fire);
      g.save();
      g.beginPath();
      g.moveTo(X - r * 0.4, Y + r * 0.9);
      g.bezierCurveTo(
        X - r * 1.45,
        Y + r * 0.1,
        X - r * 0.95,
        Y - r * 1.05,
        X,
        Y - r * 1.05,
      );
      g.bezierCurveTo(
        X + r * 0.95,
        Y - r * 1.05,
        X + r * 1.45,
        Y + r * 0.1,
        X + r * 0.4,
        Y + r * 0.9,
      );
      g.closePath();
      g.clip();
      const tones = ["#e8364e", "#fff0d2", "#ff9a2e", "#fff0d2"];
      const n = 16;
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU + t * 0.12,
          b = ((j + 1) / n) * TAU + t * 0.12;
        if (Math.cos((a + b) / 2) < -0.1) continue;
        g.fillStyle = tones[j % 4];
        g.beginPath();
        g.moveTo(X, Y - r * 1.06);
        g.bezierCurveTo(
          X + Math.sin(a) * r * 1.25,
          Y - r * 0.8,
          X + Math.sin(a) * r * 1.2,
          Y + r * 0.35,
          X + Math.sin(a) * r * 0.42,
          Y + r * 0.92,
        );
        g.lineTo(X + Math.sin(b) * r * 0.42, Y + r * 0.92);
        g.bezierCurveTo(
          X + Math.sin(b) * r * 1.2,
          Y + r * 0.35,
          X + Math.sin(b) * r * 1.25,
          Y - r * 0.8,
          X,
          Y - r * 1.06,
        );
        g.fill();
      }
      const m = g.createRadialGradient(
        X - r * 0.3,
        Y - r * 0.4,
        r * 0.1,
        X,
        Y,
        r * 1.25,
      );
      m.addColorStop(0, "#ffffff40");
      m.addColorStop(0.55, "#00000000");
      m.addColorStop(1, "#1a042070");
      g.fillStyle = m;
      g.fillRect(X - r * 1.5, Y - r * 1.2, r * 3, r * 2.4);
      glow(g, "#ffc45a", X, Y + r * 0.8, r * 0.9, r * 0.9, 0.6 * fire);
      g.restore();
    },
  },
};
void [ball, box, cone, ease, garland];
