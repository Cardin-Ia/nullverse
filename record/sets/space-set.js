// Space. A rocket crosses a dark disc of stars, past small planets on their
// orbits and a station, back to the one with the light on.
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
  poly,
  pool,
  rod,
  surface,
  tube,
  wrap,
} from "../space.js";
import { asphalt, flecks, ribbon, strew, warmth } from "../lands.js";
import { house, part, person } from "../pieces.js";
import { disc, line, shape, stand } from "../builds.js";

const kinds = [
  ["#e8743b", "#ffd08a", 1],
  ["#5aa9e8", "#dff3ff", 0],
  ["#b45ae0", "#ffb0f0", 1],
  ["#5fd08f", "#e4ffd8", 0],
  ["#e8c25a", "#fff2c0", 1],
  ["#d9505f", "#ffc0b0", 0],
];
export function planet(S, X, Y, r, look, turn, ring = look[2]) {
  const { g } = S,
    [tone, pale] = look;
  if (r < 1) return;
  const face = keep("planet" + tone, () => {
    const q = surface(256, 128),
      p = q.getContext("2d");
    p.fillStyle = tone;
    p.fillRect(0, 0, 256, 128);
    for (let j = 0; j < 40; j++) {
      p.globalAlpha = 0.22 + 0.3 * hash(j);
      p.fillStyle = j % 3 ? blend(tone, pale, 0.6) : dark(tone, 0.4);
      const y = hash(j * 7) * 128,
        x = hash(j * 3) * 256;
      for (const d of [0, -256]) {
        p.beginPath();
        p.ellipse(
          x + d,
          y,
          20 + 60 * hash(j * 11),
          2 + 8 * hash(j * 5),
          0,
          0,
          TAU,
        );
        p.fill();
      }
    }
    return q;
  });
  const band = (front) => {
    if (!ring) return;
    g.save();
    g.translate(X, Y);
    g.rotate(-0.32);
    for (const [w, a] of [
      [1.85, 0.75],
      [1.55, 0.45],
    ]) {
      g.strokeStyle = fade(pale, a);
      g.lineWidth = r * 0.16;
      g.beginPath();
      g.ellipse(
        0,
        0,
        r * w,
        r * w * 0.26,
        0,
        front ? 0 : Math.PI,
        front ? Math.PI : TAU,
      );
      g.stroke();
    }
    g.restore();
  };
  band(false);
  g.save();
  g.beginPath();
  g.arc(X, Y, r, 0, TAU);
  g.clip();
  const u = wrap(turn, 1) * 2 * r * 2;
  g.drawImage(face, X - r - u, Y - r, r * 4, r * 2);
  g.drawImage(face, X - r - u + r * 4, Y - r, r * 4, r * 2);
  const m = g.createRadialGradient(
    X + r * 0.45,
    Y - r * 0.45,
    r * 0.1,
    X,
    Y,
    r * 1.05,
  );
  m.addColorStop(0, "#ffffff40");
  m.addColorStop(0.5, "#00000000");
  m.addColorStop(1, "#000010d0");
  g.fillStyle = m;
  g.fillRect(X - r, Y - r, 2 * r, 2 * r);
  g.restore();
  band(true);
}
function world(S, o, p) {
  const { v, t, g, c } = S,
    r = o.size * p.rise,
    y = o.y * p.rise + r + 0.012 * Math.sin(t * 0.8 + o.r1 * 9),
    look = kinds[Math.floor(o.r3 * kinds.length)];
  g.globalAlpha = 0.5;
  disc(
    g,
    "#000008",
    v.X(p.x),
    v.Y(0, p.z),
    r * v.k * 1.1,
    r * v.k * v.sp * 1.1,
  );
  g.globalAlpha = 1;
  pool(v, look[0], p.x, p.z, r * 2.6, 0.4 * S.lamps);
  // A thread of light down to the groove it belongs to.
  g.globalAlpha = 0.35;
  rod(v, [p.x, 0, p.z], [p.x, y, p.z], 0.002, light(c.b, 0.4));
  g.globalAlpha = 1;
  glow(
    g,
    look[0],
    v.X(p.x),
    v.Y(y, p.z),
    r * v.k * 2.3,
    r * v.k * 2.3,
    0.35 + 0.25 * S.kick,
    0,
  );
  planet(
    S,
    v.X(p.x),
    v.Y(y, p.z),
    r * v.k * (1 + 0.05 * S.kick),
    look,
    t * 0.03 + o.r2,
  );
  if (o.r5 > 0.5) {
    const a = t * 0.9 + o.r1 * 9;
    if (Math.sin(a) > -0.2)
      ball(
        v,
        p.x + Math.cos(a) * r * 1.7,
        p.z,
        y + Math.sin(a) * r * 0.35,
        r * 0.2,
        "#d9d6e2",
      );
  }
}
function station(S, o, p) {
  const { v, c, t, g } = S,
    e = p.rise,
    y = 0.2 * e + 0.008 * Math.sin(t * 0.7),
    metal = c.see("#d3d8e6", 0.35);
  pool(v, c.b, p.x, p.z, 0.16, 0.4 * S.lamps);
  g.save();
  g.translate(v.X(p.x), v.Y(y, p.z));
  g.scale(v.k * 0.13 * e, v.k * 0.13 * e);
  g.rotate(-0.12 + 0.05 * Math.sin(t * 0.3));
  for (const s of [-1, 1]) {
    line(g, metal, 0.05, [
      [0, 0],
      [s * 0.55, 0],
    ]);
    for (const q of [-0.3, 0.3]) {
      g.fillStyle = c.see("#2b55b0", 0.45);
      g.fillRect(s * 0.85 - 0.28, q - 0.13, 0.56, 0.26);
      g.strokeStyle = "#bcd4ff80";
      g.lineWidth = 0.015;
      for (let j = 0; j < 5; j++)
        line(g, "#bcd4ff80", 0.015, [
          [s * 0.85 - 0.28 + j * 0.14, q - 0.13],
          [s * 0.85 - 0.28 + j * 0.14, q + 0.13],
        ]);
    }
  }
  g.strokeStyle = metal;
  g.lineWidth = 0.13;
  g.beginPath();
  g.ellipse(0, 0, 0.42, 0.17, 0, 0, TAU);
  g.stroke();
  for (let j = 0; j < 10; j++) {
    const a = (j / 10) * TAU + t * 0.4;
    disc(
      g,
      Math.sin(a) > -0.1 ? blend("#2a2a3a", c.glass, clamp(S.lamps)) : "#0000",
      Math.cos(a) * 0.42,
      Math.sin(a) * 0.17,
      0.03,
    );
  }
  g.fillStyle = metal;
  g.fillRect(-0.11, -0.36, 0.22, 0.72);
  disc(g, light(metal, 0.3), 0, -0.38, 0.12);
  g.restore();
  glow(
    g,
    "#ff4a4a",
    v.X(p.x),
    v.Y(y + 0.062, p.z),
    v.k * 0.04,
    v.k * 0.04,
    S.blink(o.r1),
  );
}
export default {
  name: "Space",
  note: "a rocket among small planets, going home",
  fits: "Wonder Party",
  tags: { Electronic: 1.3, Chill: 0.9, Pop: 0.6, Emotional: 0.6 },
  words:
    "space star stars moon planet rocket galaxy universe orbit gravity cosmic fly alien astronaut earth sky satellite comet",
  talk: [
    "orbit",
    "star",
    "comet",
    "apollo",
    "drift",
    "zero",
    "signal",
    "nova",
    "void",
    "lunar",
    "home",
  ],
  hand: "rocket",
  verbs: ["orbit.enter", "stars.map", "gravity.bend"],
  hour: "Night",
  weather: "Stars",
  backdrops: ["Deep Space", "Studio Monitors"],
  tones: {
    wall: "#0a0a24",
    shelf: "#37308a",
    trim: "#9a90ff",
    desk: "#05050f",
    a: "#ff6ac2",
    b: "#6ad7ff",
    warm: "#ffb35a",
    glass: "#fff0c0",
    body: "#0c0c1c",
    line: "#e0e4ff",
  },
  way: { laps: 1.8, from: 0.84, to: 0.27, width: 0.1 },
  ground(g, R, c, words) {
    asphalt(g, R, c, words, {
      color: "#04040f",
      tone: blend(c.trim, "#ffffff", 0.2),
      level: 0.26,
      under(q) {
        // Two arms of a galaxy.
        for (let arm = 0; arm < 2; arm++)
          for (let j = 0; j < 900; j++) {
            const u = hash(j * 3 + arm * 991),
              a =
                arm * Math.PI +
                u * 5.2 +
                (hash(j * 7 + arm) - 0.5) * 0.9 * (1.2 - u * 0.5),
              r = (0.08 + 0.86 * u) * R;
            q.globalAlpha = 0.05 + 0.1 * hash(j);
            disc(
              q,
              [c.shelf, c.a, c.b, c.trim][j % 4],
              R + Math.cos(a) * r,
              R + Math.sin(a) * r,
              R * (0.01 + 0.045 * hash(j * 11)),
            );
          }
        q.globalAlpha = 1;
      },
    });
    flecks(g, R, ["#ffffff", c.b, c.a, "#fff4cf"], 1500, 5, 0.0042, 1);
    g.lineWidth = R * 0.002;
    g.strokeStyle = fade(c.b, 0.3);
    for (const r of [0.4, 0.55, 0.7, 0.92]) {
      g.setLineDash([R * 0.012, R * 0.012]);
      g.beginPath();
      g.arc(R, R, r * R, 0, TAU);
      g.stroke();
    }
    g.setLineDash([]);
    warmth(g, R, c.b, 0.3, 0.35);
  },
  path(g, R, c, way) {
    ribbon(g, R, way, c.a, 0.6, 0.1);
    ribbon(g, R, way, c.b, 0.25, 0.14);
    strew(g, R, way, 2600, 3, (q, x, y, r) => {
      q.globalAlpha = 0.25 + 0.75 * r();
      q.fillStyle = ["#ffffff", "#ffffff", c.b, c.a, "#fff1b8"][
        Math.floor(r() * 5)
      ];
      const s = R * 0.0055 * (0.3 + r() ** 2);
      q.fillRect(x, y, s, s);
    });
  },
  plan({ row, scatter }) {
    row("world", {
      side: 1,
      step: 0.27,
      away: 0.07,
      size0: 0.055,
      near: 0.06,
      each: (q) => ({ size: mix(0.03, 0.062, q()), y: mix(0.05, 0.2, q()) }),
    });
    row("world", {
      side: -1,
      step: 0.36,
      away: 0.06,
      size0: 0.05,
      near: 0.06,
      to: 0.8,
      each: (q) => ({ size: mix(0.022, 0.05, q()), y: mix(0.04, 0.14, q()) }),
    });
    scatter("station", 2, { inner: 0.5, outer: 0.86, size0: 0.08, near: 0.06 });
    scatter("stone", 46, { inner: 0.3, outer: 0.96, size0: 0.014 });
    scatter("beacon", 9, { inner: 0.3, outer: 0.94, size0: 0.02 });
  },
  pieces: {
    world,
    station,
    stone(S, o, p) {
      const y = 0.02 + 0.09 * o.r1 + 0.008 * Math.sin(S.t + o.r2 * 9);
      ball(
        S.v,
        p.x,
        p.z,
        y,
        (0.006 + 0.011 * o.r3) * p.rise,
        S.c.see("#8d87a0", 0.15),
        { squash: 0.8 },
      );
    },
    beacon(S, o, p) {
      const { v, c, g } = S,
        y = 0.075 * p.rise;
      stand(S, p, 0.075, (q) => {
        line(q, c.see("#c9cede", 0.2), 0.05, [
          [-0.2, 0],
          [0, -0.5],
          [0.2, 0],
        ]);
        line(q, c.see("#c9cede", 0.2), 0.05, [
          [0, -0.5],
          [0, -0.95],
        ]);
        q.fillStyle = c.see("#c9cede", 0.3);
        q.beginPath();
        q.arc(0.05, -0.72, 0.2, -0.6, 2.2);
        q.fill();
      });
      glow(
        g,
        c.a,
        v.X(p.x),
        v.Y(y, p.z),
        v.k * 0.04,
        v.k * 0.04,
        0.4 + 0.6 * S.blink(o.r1),
      );
    },
  },
  center(S, push) {
    const { v, c, t, g } = S,
      e = S.early(0.3, 1.2);
    if (e <= 0) return;
    // Home: half a small green world with a house on top.
    push(0.02, () => {
      const r = 0.17 * e;
      glow(
        g,
        c.b,
        v.X(0),
        v.Y(0.05, 0),
        v.k * 0.42,
        v.k * 0.32,
        0.45 + 0.2 * S.kick,
        0,
      );
      const look = ["#2f86c9", "#6fd08a", 0];
      g.save();
      g.beginPath();
      g.rect(v.X(-0.5), v.Y(0.6, 0), v.k, v.Y(0, 0) - v.Y(0.6, 0));
      g.ellipse(v.X(0), v.Y(0, 0), r * v.k, r * v.k * v.sp, 0, 0, TAU);
      g.clip();
      planet(
        S,
        v.X(0),
        v.Y(0, 0) - r * 0.12 * v.k,
        r * v.k,
        look,
        t * 0.012,
        0,
      );
      g.restore();
      const top = 0.2 * e;
      house(
        S,
        { size: 0.62, on: S.keep, color: "#efe7d4", roof: "#d2443c", r1: 0.4 },
        { x: -0.02, z: 0.02, y: top * 0.86, turn: 0.35, rise: e },
      );
      rod(
        v,
        [0.075, top * 0.8, 0.02],
        [0.075, top * 0.8 + 0.12 * e, 0.02],
        0.005,
        "#e8e8f2",
      );
      const X = v.X(0.075),
        Y = v.Y(top * 0.8 + 0.12 * e, 0.02),
        w = v.k * 0.06;
      shape(g, c.a, [
        [X, Y],
        [X + w, Y + w * (0.16 + 0.1 * Math.sin(t * 4))],
        [X + w, Y + w * (0.66 + 0.1 * Math.sin(t * 4))],
        [X, Y + w * 0.56],
      ]);
      if (S.s > 0.93)
        person(S, 0.045, 0.06, {
          h: 0.075,
          y: top * 0.72,
          coat: "#f4f4fa",
          legs: "#d9dbe8",
          hair: "#e8ebf5",
          wave: S.arrived,
          lit: 0.8,
        });
    });
  },
  live(S, push) {
    // An astronaut on a line, and a comet once a phrase.
    const { t, v, c, g } = S;
    if (S.s < 0.1) return;
    const a = t * 0.1 + 2,
      x = Math.cos(a) * 0.55,
      z = Math.sin(a) * 0.45 - 0.1,
      y = 0.36 + 0.03 * Math.sin(t * 0.6);
    push(z + 0.3, () => {
      g.save();
      g.translate(v.X(x), v.Y(y, z));
      g.rotate(0.6 * Math.sin(t * 0.4));
      g.scale(v.k * 0.075, v.k * 0.075);
      g.lineCap = "round";
      const suit = c.see("#f2f2f8", 0.5);
      line(g, suit, 0.2, [
        [-0.12, 0.3],
        [-0.2, 0.62],
      ]);
      line(g, suit, 0.2, [
        [0.12, 0.3],
        [0.24, 0.58],
      ]);
      line(g, suit, 0.17, [
        [-0.2, -0.05],
        [-0.48, -0.26],
      ]);
      line(g, suit, 0.17, [
        [0.2, -0.05],
        [0.46, 0.12],
      ]);
      g.fillStyle = suit;
      g.beginPath();
      g.roundRect(-0.25, -0.18, 0.5, 0.56, 0.14);
      g.fill();
      disc(g, suit, 0, -0.38, 0.27);
      disc(g, "#1a2140", 0.03, -0.37, 0.18, 0.15);
      disc(g, c.b, 0.09, -0.42, 0.05);
      g.restore();
    });
  },
  hero(S, push, p) {
    const { v, c, t, g } = S,
      y = p.y + 0.075 + 0.008 * Math.sin(t * 2.2);
    push(p.z + 0.012, () => {
      pool(v, c.warm, p.x, p.z, 0.13, 0.6 * S.go);
      const b = part(p, -0.09, 0, 0);
      const X = v.X(b.x),
        Y = v.Y(y, b.z);
      for (let j = 0; j < 6; j++) {
        const q = part(p, -0.09 - j * 0.02 * (0.6 + S.speed), 0, 0),
          r = v.k * (0.055 - j * 0.007);
        glow(
          g,
          j < 2 ? "#fff2c0" : c.warm,
          v.X(q.x) + v.k * 0.004 * Math.sin(t * 31 + j),
          v.Y(y, q.z),
          r,
          r,
          S.go * (0.95 - j * 0.14),
        );
      }
      void [X, Y];
      stand(
        S,
        { ...p, y: y - 0.03 },
        0.155,
        (q) => {
          q.translate(0, -0.2);
          q.rotate(0.06 * Math.sin(t * 1.7));
          shape(q, c.see("#d63d3a", 0.5), [
            [-0.42, -0.02],
            [-0.66, -0.36],
            [-0.2, -0.16],
          ]);
          shape(q, c.see("#d63d3a", 0.5), [
            [-0.42, 0.02],
            [-0.66, 0.36],
            [-0.2, 0.16],
          ]);
          q.fillStyle = c.see("#f1f1f8", 0.6);
          q.beginPath();
          q.moveTo(-0.5, -0.15);
          q.quadraticCurveTo(0.1, -0.3, 0.44, -0.13);
          q.lineTo(0.44, 0.13);
          q.quadraticCurveTo(0.1, 0.3, -0.5, 0.15);
          q.fill();
          q.fillStyle = c.see("#d63d3a", 0.5);
          q.beginPath();
          q.moveTo(0.42, -0.14);
          q.quadraticCurveTo(0.62, -0.1, 0.72, 0);
          q.quadraticCurveTo(0.62, 0.1, 0.42, 0.14);
          q.fill();
          disc(q, c.see("#4a5570", 0.3), 0.14, -0.02, 0.115);
          disc(q, light(c.b, 0.3), 0.14, -0.02, 0.08);
          shape(q, "#3a3a48", [
            [-0.5, -0.12],
            [-0.6, -0.15],
            [-0.6, 0.15],
            [-0.5, 0.12],
          ]);
        },
        p.turn,
      );
    });
  },
  sky: {
    name: "a planet with rings",
    draw(S, x, z, y) {
      const { v, t, g } = S,
        r = 0.125 * v.k * (1 + 0.03 * S.kick),
        X = v.X(x),
        Y = v.Y(y, z) - r * 1.12;
      glow(g, "#ffb96a", X, Y, r * 3.6, r * 3.6, 0.45 * S.moon, 0);
      planet(S, X, Y, r, ["#d98a4a", "#ffe2b0", 1], t * 0.02);
    },
  },
};
void [box, ease, flat, poly, tube];
