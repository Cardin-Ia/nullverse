// Bigger toys shared by several sets: stalls, tents, trains, riders, animals.
import {
  TAU,
  ball,
  blend,
  box,
  clamp,
  cone,
  dark,
  fade,
  glow,
  hash,
  keep,
  light,
  mix,
  poly,
  pool,
  rod,
  roof,
  surface,
  tube,
  wrap,
} from "./space.js";
import { board, part, person, puff } from "./pieces.js";
import { flame } from "./effects.js";

// A flat figure that always faces us. paint works in units of its height, feet at
// 0, 0 and up negative. turn squeezes it when it walks toward or away from us.
export function stand(S, p, size, paint, turn) {
  const { v } = S,
    g = v.g,
    k = size * v.k * (p.rise ?? 1);
  if (k < 0.8) return;
  g.save();
  g.translate(v.X(p.x), v.Y(p.y ?? 0, p.z));
  if (turn !== undefined) {
    const c = Math.cos(turn);
    g.scale((c >= 0 ? 1 : -1) * mix(0.5, 1, Math.abs(c)), 1);
  }
  g.scale(k, k);
  g.lineCap = "round";
  g.lineJoin = "round";
  paint(g);
  g.restore();
}
export const shape = (g, color, points) => {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
export const line = (g, color, width, points) => {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
export const disc = (g, color, x, y, r, ry = r) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, TAU);
  g.fill();
};
// How far the traveller's wheels have turned.
export const rolled = (S, r) => (S.s * S.way.length) / r;

// ---- Roofs of cloth
export function tent(S, o, p) {
  const { v, c } = S,
    r = (o.size ?? 0.07) * p.rise,
    h = r * (o.tall ?? 1.5),
    a = c.see(o.color ?? "#d8473f", 0.12),
    b = c.see(o.stripe ?? "#f2ece0", 0.12);
  if (p.rise < 0.05) return;
  const n = o.sides ?? 12,
    wall = h * (o.wall ?? 0.42);
  const at = (i, y, q = 1) => {
    const t = (i / n) * TAU + p.turn;
    return [p.x + Math.cos(t) * r * q, y, p.z + Math.sin(t) * r * q];
  };
  for (let i = 0; i < n; i++) {
    const m = Math.sin(((i + 0.5) / n) * TAU + p.turn),
      tone = i % 2 ? a : b,
      lit = clamp(0.5 + 0.5 * Math.cos(((i + 0.5) / n) * TAU + p.turn));
    if (m > -0.1 && wall)
      poly(
        v,
        [at(i, 0), at(i + 1, 0), at(i + 1, wall), at(i, wall)],
        blend(dark(tone, 0.45), tone, lit),
      );
  }
  for (const back of [1, 0])
    for (let i = 0; i < n; i++) {
      const m = Math.sin(((i + 0.5) / n) * TAU + p.turn);
      if (m < 0 !== !!back) continue;
      const tone = i % 2 ? a : b,
        lit = clamp(0.55 + 0.45 * Math.cos(((i + 0.5) / n) * TAU + p.turn));
      poly(
        v,
        [at(i, wall, 1.1), at(i + 1, wall, 1.1), [p.x, h, p.z]],
        blend(dark(tone, 0.4), light(tone, 0.08), lit),
      );
    }
  if (o.flag !== false) {
    rod(v, [p.x, h, p.z], [p.x, h * 1.25, p.z], 0.004, c.see("#dcd6e2"));
    const w = 0.03 * p.rise,
      X = v.X(p.x),
      Y = v.Y(h * 1.25, p.z);
    shape(v.g, c.see(o.flag ?? c.warm, 0.3), [
      [X, Y],
      [
        X + w * v.k,
        Y + w * v.k * (0.3 + 0.12 * Math.sin(S.t * 5 + (o.r1 ?? 0) * 9)),
      ],
      [X, Y + w * v.k * 0.6],
    ]);
  }
  if (o.glow !== false)
    pool(v, c.warm, p.x, p.z + r * 0.7, r * 1.6, 0.3 * S.lamps * c.night);
}
export function campTent(S, o, p) {
  const { v, c } = S,
    w = 0.1 * (o.size ?? 1) * p.rise,
    tone = c.see(o.color ?? "#e08a3c", 0.12);
  if (p.rise < 0.05) return;
  roof(v, p, w * 1.25, w * 1.15, 0, w * 0.8, {
    color: tone,
    gable: dark(tone, 0.35),
    over: 0,
  });
  const q = part(p, w * 0.6 * (Math.sin(p.turn) >= 0 ? 1 : -1), 0),
    X = v.X(q.x),
    Y = v.Y(0, q.z);
  shape(v.g, blend("#1a1014", c.warm, 0.7 * S.lamps), [
    [X - w * 0.22 * v.k, Y],
    [X, Y - w * 0.55 * v.k],
    [X + w * 0.22 * v.k, Y],
  ]);
  glow(
    v.g,
    c.warm,
    X,
    Y - w * 0.2 * v.k,
    w * 1.1 * v.k,
    w * 0.8 * v.k,
    0.5 * S.lamps * c.night,
  );
}
// A stall or small shop with a striped awning and lanterns.
export function stall(S, o, p) {
  const { v, c } = S,
    s = (o.size ?? 1) * 1,
    w = 0.12 * s,
    d = 0.075 * s,
    h = 0.085 * s * p.rise,
    base = c.see(o.wall ?? "#5a3a2c", 0.05),
    cloth = c.see(o.color ?? "#d9403a", 0.2),
    on = S.lamps;
  if (p.rise < 0.05) return;
  const tex = keep("stall" + base + (o.text ?? ""), () => {
    const q = surface(96, 68),
      g = q.getContext("2d");
    g.fillStyle = base;
    g.fillRect(0, 0, 96, 68);
    g.fillStyle = "#140d10";
    g.fillRect(8, 14, 80, 28);
    g.fillStyle = dark(base, 0.3);
    for (let x = 0; x < 96; x += 12) g.fillRect(x, 46, 1.5, 22);
    return q;
  });
  const lit = keep("stalllit" + c.glass, () => {
    const q = surface(96, 68),
      g = q.getContext("2d"),
      m = g.createLinearGradient(0, 14, 0, 42);
    m.addColorStop(0, light(c.glass, 0.3));
    m.addColorStop(1, c.warm);
    g.fillStyle = m;
    g.fillRect(8, 14, 80, 28);
    g.fillStyle = "#1a0f0c";
    for (const x of [24, 40, 58, 72]) {
      g.beginPath();
      g.arc(x, 34, 4.5, 0, TAU);
      g.fill();
      g.fillRect(x - 5, 36, 10, 8);
    }
    return q;
  });
  box(v, p, w, d, h, { tex, color: base, top: dark(base, 0.2) });
  if (on > 0.05)
    box(v, p, w, d, h, {
      tex: lit,
      texAlpha: clamp(on),
      solid: false,
      top: null,
    });
  // The awning leans out over the counter.
  const f = Math.cos(p.turn) >= 0 ? 1 : -1;
  for (let j = 0; j < 6; j++) {
    const a = part(p, (j / 6 - 0.5) * w * 1.1, f * d * 0.5, h),
      b = part(p, ((j + 1) / 6 - 0.5) * w * 1.1, f * d * 0.5, h),
      e = part(
        p,
        ((j + 1) / 6 - 0.5) * w * 1.1,
        f * (d * 0.5 + 0.03 * s),
        h * 0.8,
      ),
      q = part(p, (j / 6 - 0.5) * w * 1.1, f * (d * 0.5 + 0.03 * s), h * 0.8);
    poly(
      v,
      [
        [a.x, a.y, a.z],
        [b.x, b.y, b.z],
        [e.x, e.y, e.z],
        [q.x, q.y, q.z],
      ],
      j % 2 ? cloth : light(cloth, 0.75),
    );
  }
  for (const u of [-0.5, 0.5]) {
    const q = part(p, u * w * 1.05, f * (d * 0.5 + 0.03 * s), h * 0.66);
    lantern(S, q.x, q.z, q.y, 0.012 * s, o.lamp ?? "#ff5a3c");
  }
  pool(v, c.warm, p.x, p.z + 0.03, 0.12 * s, 0.45 * on * c.night);
  if (o.steam && on > 0.2) puff(S, p.x, p.z, h * 1.1, 0.9 * on, o.r1);
  if (o.text)
    board(
      S,
      p.x,
      p.z,
      h * 1.12,
      o.text,
      c.see(o.lamp ?? c.a, 1),
      0.02 * s,
      on * (0.7 + 0.4 * S.kick),
    );
}
export function lantern(S, x, z, y, r, color = "#ff5a3c", on = S.lamps) {
  const { v } = S,
    g = v.g,
    X = v.X(x + 0.003 * S.sway),
    Y = v.Y(y, z),
    R = r * v.k;
  g.fillStyle = blend(
    "#3a1a18",
    light(color, 0.35),
    clamp(on * (0.8 + 0.3 * S.kick)),
  );
  g.beginPath();
  g.ellipse(X, Y, R, R * 1.18, 0, 0, TAU);
  g.fill();
  g.fillStyle = "#1a1012";
  g.fillRect(X - R * 0.5, Y - R * 1.3, R, R * 0.28);
  g.fillRect(X - R * 0.5, Y + R * 1.02, R, R * 0.28);
  glow(g, color, X, Y, R * 3.6, R * 3.6, 0.7 * clamp(on) * S.c.night);
}
export function snowman(S, o, p) {
  const s = (o.size ?? 0.055) * p.rise;
  if (p.rise < 0.05) return;
  const { v, c } = S,
    tone = c.see("#f4f7ff", 0.25);
  ball(v, p.x, p.z, s * 0.28, s * 0.32, tone, { shade: 0.3 });
  ball(v, p.x, p.z, s * 0.72, s * 0.23, tone, { shade: 0.3 });
  ball(v, p.x, p.z, s * 1.04, s * 0.16, tone, { shade: 0.3 });
  stand(S, p, s, (g) => {
    line(g, c.see("#5b4030"), 0.035, [
      [-0.2, -0.8],
      [-0.45, -0.98],
    ]);
    line(g, c.see("#5b4030"), 0.035, [
      [0.2, -0.8],
      [0.45, -1.0 - 0.1 * S.kick],
    ]);
    shape(g, "#ff8a2e", [
      [0.02, -1.04],
      [0.2, -1.0],
      [0.02, -0.98],
    ]);
    disc(g, "#16121a", -0.05, -1.1, 0.02);
    disc(g, "#16121a", 0.07, -1.1, 0.02);
    g.fillStyle = "#1b1622";
    g.fillRect(-0.15, -1.22, 0.3, 0.05);
    g.fillRect(-0.1, -1.42, 0.2, 0.21);
    line(g, c.see("#c93a34", 0.3), 0.07, [
      [-0.13, -0.92],
      [0.13, -0.92],
    ]);
  });
}
export function pumpkin(S, o, p) {
  const s = (o.size ?? 0.03) * p.rise,
    { v, c } = S;
  if (s < 0.004) return;
  for (const [d, r] of [
    [-0.42, 0.62],
    [0.42, 0.62],
    [0, 0.78],
  ])
    ball(v, p.x + d * s, p.z, s * 0.55, s * r, c.see("#e0701e", 0.25), {
      squash: 0.86,
    });
  stand(S, p, s, (g) => {
    const lit = blend(
      "#2a1006",
      "#ffd36a",
      clamp(S.lamps * (0.6 + 0.5 * S.kick)),
    );
    shape(g, lit, [
      [-0.45, -0.72],
      [-0.12, -0.72],
      [-0.28, -1.0],
    ]);
    shape(g, lit, [
      [0.45, -0.72],
      [0.12, -0.72],
      [0.28, -1.0],
    ]);
    shape(g, lit, [
      [-0.55, -0.5],
      [-0.25, -0.42],
      [0, -0.5],
      [0.25, -0.42],
      [0.55, -0.5],
      [0.3, -0.2],
      [-0.3, -0.2],
    ]);
    line(g, c.see("#3f6a35"), 0.16, [
      [0, -1.12],
      [0.12, -1.4],
    ]);
  });
  glow(
    v.g,
    "#ff9a2e",
    v.X(p.x),
    v.Y(s * 0.5, p.z),
    s * 3 * v.k,
    s * 2.4 * v.k,
    0.6 * S.lamps * c.night,
  );
}
export function fence(S, o, p) {
  const { v, c } = S,
    n = o.posts ?? 4,
    h = (o.h ?? 0.035) * p.rise,
    w = o.w ?? 0.09,
    tone = c.see(o.color ?? "#8a7a6a");
  if (p.rise < 0.1) return;
  const at = (u, y) => {
    const q = part(p, (u - 0.5) * w, 0);
    return [q.x, y, q.z];
  };
  for (let j = 0; j <= n; j++) rod(v, at(j / n, 0), at(j / n, h), 0.005, tone);
  for (const y of [0.45, 0.85]) rod(v, at(0, h * y), at(1, h * y), 0.004, tone);
}
export function bench(S, o, p) {
  const { v, c } = S,
    tone = c.see("#7a5638"),
    y = 0.018 * p.rise;
  if (p.rise < 0.1) return;
  box(v, { ...p, y }, 0.07, 0.02, 0.005, {
    color: tone,
    top: light(tone, 0.15),
  });
  for (const u of [-0.028, 0.028]) {
    const q = part(p, u, 0);
    rod(v, [q.x, 0, q.z], [q.x, y, q.z], 0.004, dark(tone, 0.4));
  }
}
// A string of small lamps between two poles.
export function garland(S, a, b, h, tones, sag = 0.03, n = 9) {
  const { v, c } = S,
    g = v.g;
  const at = (u) => [
    v.X(mix(a.x, b.x, u)),
    v.Y(h - sag * Math.sin(u * Math.PI), mix(a.z, b.z, u)),
  ];
  g.strokeStyle = c.see("#4a4456");
  g.lineWidth = Math.max(0.6, v.k * 0.002);
  g.beginPath();
  for (let j = 0; j <= 10; j++) g.lineTo(...at(j / 10));
  g.stroke();
  for (let j = 0; j < n; j++) {
    const [X, Y] = at((j + 0.5) / n),
      on = S.lamps * (0.6 + 0.5 * ((j + Math.floor(S.beat)) % 2));
    disc(g, light(tones[j % tones.length], 0.4), X, Y, v.k * 0.0055);
    glow(g, tones[j % tones.length], X, Y, v.k * 0.028, v.k * 0.028, on);
  }
}

// A roof with four slopes and lifted corners.
export function hip(S, p, w, d, base, h, color, o = {}) {
  const { v } = S,
    y = (p.y ?? 0) + base,
    lift = o.lift ?? 0,
    top = o.top ?? 0;
  const at = (i, j, up, q = 1) => {
    const a = part(p, (i * w * q) / 2, (j * d * q) / 2);
    return [a.x, y + up, a.z];
  };
  const faces = [
    [-1, -1, 1, -1],
    [1, -1, 1, 1],
    [1, 1, -1, 1],
    [-1, 1, -1, -1],
  ].map(([a, b, c, e]) => ({
    a,
    b,
    c,
    e,
    z: at((a + c) / 2, (b + e) / 2, 0)[2] - p.z,
  }));
  faces.sort((m, n) => m.z - n.z);
  for (const f of faces) {
    const lit = clamp(0.5 + (f.z / (w * 0.6)) * 0.5);
    poly(
      v,
      [
        at(f.a, f.b, lift),
        at((f.a + f.c) / 2, (f.b + f.e) / 2, 0, 0.94),
        at(f.c, f.e, lift),
        at(f.c, f.e, h, top),
        at(f.a, f.b, h, top),
      ],
      blend(dark(color, 0.45), light(color, 0.1), lit),
    );
  }
}
// ---- Things on rails. at(d) gives the spot d behind the front.
export function train(S, at, push, o = {}) {
  const { v, c } = S,
    n = o.cars ?? 4,
    gap = o.gap ?? 0.034;
  for (let j = 0; j < n; j++) {
    const p = at(j * gap);
    if (!p) continue;
    push(p.z + 0.01, () => {
      const tone = c.see(
          j ? (o.color ?? "#d9dde8") : (o.front ?? o.color ?? "#d9dde8"),
          0.2,
        ),
        w = o.long ?? 0.1,
        h = o.h ?? 0.045,
        d = o.wide ?? 0.045;
      const lit = keep("carlit" + c.glass, () => {
        const q = surface(96, 40),
          g = q.getContext("2d");
        g.fillStyle = c.glass;
        for (let i = 0; i < 6; i++) g.fillRect(6 + i * 15, 9, 11, 13);
        return q;
      });
      box(v, p, w, d, h, {
        color: tone,
        top: light(tone, 0.2),
        edge: fade("#ffffff", 0.25),
      });
      box(v, p, w, d, h, {
        tex: lit,
        texAlpha: clamp(S.lamps + 0.2),
        solid: false,
        top: null,
      });
      const stripe = { ...p, y: (p.y ?? 0) + h * 0.12 };
      box(v, stripe, w * 1.01, d * 1.02, h * 0.16, {
        color: c.see(o.stripe ?? c.a, 0.6),
        top: null,
      });
      if (!j) {
        const q = part(p, w * 0.5, 0, h * 0.4);
        glow(
          v.g,
          "#fff3d0",
          v.X(q.x),
          v.Y(q.y, q.z),
          v.k * 0.06,
          v.k * 0.05,
          0.9 * S.lamps,
        );
      }
    });
  }
}

// ---- Riders, seen from the side
export function biker(S, p, o = {}) {
  const { c } = S,
    roll = rolled(S, 0.02) * (o.back ?? 1),
    ped = roll * 0.45;
  stand(
    S,
    { ...p, rise: 1 },
    o.size ?? 0.1,
    (g) => {
      const wheel = (x, r) => {
        g.strokeStyle = c.see(o.tyre ?? "#15131c", 0.3);
        g.lineWidth = o.motor ? 0.11 : 0.05;
        g.beginPath();
        g.arc(x, -r, r - g.lineWidth / 2, 0, TAU);
        g.stroke();
        g.lineWidth = 0.016;
        g.strokeStyle = c.see("#b9b6c6", 0.3);
        for (let j = 0; j < 3; j++) {
          const a = roll + (j * Math.PI) / 3;
          line(g, g.strokeStyle, 0.016, [
            [x - Math.cos(a) * r * 0.8, -r - Math.sin(a) * r * 0.8],
            [x + Math.cos(a) * r * 0.8, -r + Math.sin(a) * r * 0.8],
          ]);
        }
      };
      const frame = c.see(o.color ?? "#e8504f", 0.35),
        coat = c.see(o.coat ?? "#2c2a3a", 0.25),
        skin = c.see("#e9b98f", 0.3);
      if (o.motor) {
        wheel(-0.36, 0.19);
        wheel(0.38, 0.19);
        shape(g, frame, [
          [-0.34, -0.32],
          [-0.1, -0.5],
          [0.2, -0.46],
          [0.36, -0.24],
          [0.1, -0.16],
          [-0.2, -0.16],
        ]);
        line(g, c.see("#c9c7d6", 0.3), 0.05, [
          [0.38, -0.19],
          [0.22, -0.62],
          [0.12, -0.64],
        ]);
        line(g, c.see("#c9c7d6", 0.3), 0.05, [
          [-0.14, -0.2],
          [-0.52, -0.16],
        ]);
        shape(g, "#17141f", [
          [-0.42, -0.44],
          [-0.02, -0.5],
          [-0.04, -0.42],
          [-0.4, -0.37],
        ]);
        line(g, c.see(o.legs ?? "#232338", 0.2), 0.12, [
          [-0.18, -0.5],
          [0.08, -0.42],
          [0.02, -0.18],
        ]);
        line(g, coat, 0.2, [
          [-0.18, -0.56],
          [-0.08, -0.88],
        ]);
        line(g, coat, 0.08, [
          [-0.06, -0.86],
          [0.08, -0.7],
          [0.18, -0.66],
        ]);
        disc(g, frame, -0.02, -1.05, 0.125);
        shape(g, "#0c0a12", [
          [0.02, -1.1],
          [0.11, -1.08],
          [0.1, -0.99],
          [0.03, -1.0],
        ]);
      } else {
        wheel(-0.3, 0.17);
        wheel(0.32, 0.17);
        line(g, frame, 0.035, [
          [-0.3, -0.17],
          [-0.02, -0.17],
          [0.2, -0.46],
          [-0.14, -0.44],
          [-0.02, -0.17],
        ]);
        line(g, frame, 0.035, [
          [-0.3, -0.17],
          [-0.14, -0.44],
          [-0.16, -0.52],
        ]);
        line(g, frame, 0.035, [
          [0.32, -0.17],
          [0.19, -0.56],
          [0.1, -0.58],
        ]);
        const foot = (a) => [
          -0.02 + Math.cos(a) * 0.075,
          -0.17 + Math.sin(a) * 0.075,
        ];
        for (const s of [Math.PI, 0]) {
          const [fx, fy] = foot(ped + s);
          line(g, c.see(o.legs ?? "#33476e", s ? 0.05 : 0.25), 0.075, [
            [-0.15, -0.56],
            [0.03 + fx * 0.3, -0.4 + fy * 0.2],
            [fx, fy - 0.02],
          ]);
        }
        line(g, coat, 0.17, [
          [-0.14, -0.6],
          [-0.02, -0.86],
        ]);
        line(g, coat, 0.06, [
          [0, -0.84],
          [0.12, -0.66],
        ]);
        disc(g, skin, 0.03, -1.03, 0.1);
        g.fillStyle = c.see(o.hair ?? "#2a1a1c", 0.2);
        g.beginPath();
        g.arc(0.02, -1.055, 0.108, Math.PI * 0.85, TAU * 0.98);
        g.fill();
        if (o.scarf)
          line(g, c.see(o.scarf, 0.4), 0.06, [
            [-0.02, -0.92],
            [-0.24, -0.9 + 0.04 * Math.sin(S.t * 9)],
            [-0.36, -0.94 + 0.05 * Math.sin(S.t * 9 + 1)],
          ]);
      }
    },
    p.turn,
  );
}
// Four legs and a tail. kind changes ears, horns and tail.
export function beast(S, p, o = {}) {
  const { c, t } = S,
    walk = o.walk ? t * (o.pace ?? 8) + (o.r1 ?? 0) * 9 : 0,
    tone = c.see(o.color ?? "#8a5a38", o.lit ?? 0.2);
  stand(
    S,
    { ...p, rise: p.rise ?? 1 },
    o.size ?? 0.06,
    (g) => {
      for (const [x, s] of [
        [-0.3, 0],
        [-0.22, Math.PI],
        [0.2, Math.PI * 0.6],
        [0.28, Math.PI * 1.6],
      ])
        line(g, dark(tone, s ? 0.25 : 0.1), o.thin ?? 0.08, [
          [x, -0.42],
          [x + 0.13 * Math.sin(walk + s) * (o.walk ? 1 : 0), 0],
        ]);
      g.fillStyle = tone;
      g.beginPath();
      g.ellipse(0, -0.55, 0.42, o.slim ?? 0.19, 0, 0, TAU);
      g.fill();
      if (o.kind === "deer") {
        line(g, tone, 0.12, [
          [0.32, -0.62],
          [0.46, -0.92],
        ]);
        g.beginPath();
        g.ellipse(0.54, -0.97, 0.13, 0.08, 0.25, 0, TAU);
        g.fill();
        if (o.nose) {
          disc(g, "#ff3b30", 0.66, -0.95, 0.045);
          glow(g, "#ff3b30", 0.66, -0.95, 0.28, 0.28, 0.8);
        }
        const horn = c.see("#d9bd93", 0.2);
        for (const s of [-1, 1])
          line(g, horn, 0.03, [
            [0.47, -1.02],
            [0.44 + s * 0.09, -1.22],
            [0.42 + s * 0.17, -1.38],
          ]);
        for (const s of [-1, 1])
          line(g, horn, 0.025, [
            [0.44 + s * 0.09, -1.22],
            [0.5 + s * 0.12, -1.32],
          ]);
      } else {
        // A cat, tail up.
        disc(g, tone, 0.44, -0.8, 0.19, 0.17);
        shape(g, tone, [
          [0.3, -0.88],
          [0.32, -1.1],
          [0.43, -0.95],
        ]);
        shape(g, tone, [
          [0.46, -0.95],
          [0.57, -1.1],
          [0.6, -0.86],
        ]);
        disc(g, "#ffe27a", 0.5, -0.82, 0.03);
        const w = Math.sin(t * 3) * 0.1;
        g.strokeStyle = tone;
        g.lineWidth = 0.09;
        g.beginPath();
        g.moveTo(-0.38, -0.6);
        g.bezierCurveTo(-0.62, -0.62, -0.6, -1.0, -0.52 + w, -1.18);
        g.stroke();
      }
    },
    p.turn,
  );
}
export { cone, flame, hash, person, tube, wrap };
