// The small world's geometry. The record is a disc of radius 1 lying flat, seen
// from above and in front with parallel lines kept parallel. That makes every
// flat surface a plain canvas transform, so pictures painted once can be turned
// and tilted for free. x runs right, z toward the viewer, y up.
import { ease, hash, mix, tint } from "../glyphs.js";
export { ease, hash, mix, tint };
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const TAU = Math.PI * 2;

export const surface = (w, h) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};
// Pictures that take time to paint are kept. The oldest make room.
let kept = new Map();
export function keep(key, make, room = 160) {
  let v = kept.get(key);
  if (v === undefined) {
    v = make();
    if (kept.size >= room) kept.delete(kept.keys().next().value);
  } else kept.delete(key);
  kept.set(key, v);
  return v;
}
// Big layers are few and heavy, so they have their own shelf.
let big = new Map();
export function shelf(key, make) {
  let v = big.get(key);
  if (v === undefined) {
    v = make();
    while (big.size >= 26) big.delete(big.keys().next().value);
  } else big.delete(key);
  big.set(key, v);
  return v;
}

// Small pictures for the menus use shelves of their own, so painting them never
// clears what the main picture needs.
let spare = [new Map(), new Map()];
export function aside(work) {
  const mine = [kept, big];
  [kept, big] = spare;
  try {
    return work();
  } finally {
    spare = [kept, big];
    [kept, big] = mine;
  }
}

// A repeatable stream of numbers for laying things out.
export const stream = (seed) => {
  let n = Math.floor(seed) | 0;
  return () => hash((n = (n + 7919) | 0));
};
export const textSeed = (s) => {
  let n = 2166136261;
  for (let i = 0; i < s.length; i++)
    n = Math.imul(n ^ s.charCodeAt(i), 16777619);
  return n >>> 0;
};

const alphas = new Map();
// "#rrggbb" with see-through amount 0 to 1.
export function fade(color, a) {
  const v = Math.round(clamp(a) * 255);
  const key = color + v;
  let s = alphas.get(key);
  if (!s) {
    if (alphas.size > 6000) alphas.clear();
    alphas.set(key, (s = color + v.toString(16).padStart(2, "0")));
  }
  return s;
}
const tints = new Map();
// Steps of a fiftieth are finer than the eye and keep the cache small.
export function blend(a, b, f) {
  const n = Math.round(clamp(f) * 50);
  if (!n) return a;
  const key = a + b + n;
  let s = tints.get(key);
  if (!s) {
    if (tints.size > 8000) tints.clear();
    tints.set(key, (s = tint(a, b, n / 50)));
  }
  return s;
}
export const light = (c, f) => blend(c, "#ffffff", f);
export const dark = (c, f) => blend(c, "#000000", f);

export function view(g, { cx, cy, k, pitch, yaw = 0, spin = 0 }) {
  const sp = Math.sin(pitch),
    cp = Math.cos(pitch);
  return {
    g,
    k,
    cx,
    cy,
    sp,
    cp,
    yaw,
    // Angle of the record itself on screen.
    turn: spin + yaw,
    cosY: Math.cos(yaw),
    sinY: Math.sin(yaw),
    X: (x) => cx + k * x,
    Y: (y, z) => cy + k * (z * sp - y * cp),
  };
}
// From the room's own directions to the camera's.
export const place = (v, x, z) => [
  x * v.cosY - z * v.sinY,
  x * v.sinY + z * v.cosY,
];
// Everything painted inside lies flat on the ground, in units of the radius.
export function flat(v, y, turn, paint) {
  const { g, k } = v;
  g.save();
  g.translate(v.cx, v.cy - y * k * v.cp);
  g.scale(k, k * v.sp);
  g.rotate(turn);
  paint(g);
  g.restore();
}

// ---- Solid shapes. p holds x, z, turn and y, already in camera directions.
function quad(g, a, b, c, d) {
  g.beginPath();
  g.moveTo(a[0], a[1]);
  g.lineTo(b[0], b[1]);
  g.lineTo(c[0], c[1]);
  g.lineTo(d[0], d[1]);
  g.closePath();
}
// A picture on an upright wall between two ground points.
export function wall(v, x0, z0, x1, z1, y, h, picture, alpha = 1, crop = 1) {
  const { g } = v;
  if (alpha < 0.012 || h <= 0) return;
  const X0 = v.X(x0),
    Y0 = v.Y(y + h, z0),
    H = h * v.k * v.cp,
    W = v.X(x1) - X0;
  // Seen edge on there is nothing to see.
  if (Math.abs(W) < 0.35) return;
  g.save();
  g.globalAlpha *= alpha;
  g.transform(W, v.Y(y + h, z1) - Y0, 0, H, X0, Y0);
  const top = crop < 1 ? picture.height * crop : picture.height;
  g.drawImage(picture, 0, 0, picture.width, top, 0, 0, 1, 1);
  g.restore();
}
export function box(v, p, w, d, h, o = {}) {
  const { g } = v,
    { x, z, turn = 0 } = p,
    y = p.y ?? 0;
  const cu = Math.cos(turn),
    su = Math.sin(turn);
  // Half vectors along the front and the depth.
  const ux = (cu * w) / 2,
    uz = (su * w) / 2,
    dx = (-su * d) / 2,
    dz = (cu * d) / 2;
  const front = dz >= 0 ? 1 : -1,
    side = uz >= 0 ? 1 : -1;
  // Corners, walking so that both visible walls read left to right.
  const fx = x + dx * front,
    fz = z + dz * front,
    ax = fx - ux * front,
    az = fz - uz * front,
    bx = fx + ux * front,
    bz = fz + uz * front;
  const sx = x + ux * side,
    sz = z + uz * side,
    ex = sx + dx * side,
    ez = sz + dz * side,
    qx = sx - dx * side,
    qz = sz - dz * side;
  const X = v.X,
    Y = v.Y,
    top = y + h;
  const body = o.color ?? "#15121f";
  const lit = o.light ?? 0.12;
  // How squarely each wall faces the lamp on the right.
  const f1 = clamp(0.5 + 0.5 * (dx * front * 1.4 + dz * front) * (2 / d)),
    f2 = clamp(0.5 + 0.5 * (ux * side * 1.4 + uz * side) * (2 / w));
  const paintWall = (x0, z0, x1, z1, f, tex, over, flip) => {
    if (o.solid !== false) {
      g.fillStyle = blend(dark(body, 0.35), light(body, lit), f);
      quad(
        g,
        [X(x0), Y(y, z0)],
        [X(x1), Y(y, z1)],
        [X(x1), Y(top, z1)],
        [X(x0), Y(top, z0)],
      );
      g.fill();
    }
    if (tex) wall(v, x0, z0, x1, z1, y, h, tex, o.texAlpha ?? 1, o.crop);
    if (over) wall(v, x0, z0, x1, z1, y, h, over, o.overAlpha ?? 1, o.crop);
  };
  // Left end first on screen.
  const order = (a, b) => (X(a[0]) <= X(b[0]) ? [a, b] : [b, a]);
  if (Math.abs(uz) > 0.0004) {
    const [m, n] = order([ex, ez], [qx, qz]);
    paintWall(
      m[0],
      m[1],
      n[0],
      n[1],
      f2,
      o.side ?? o.tex,
      o.sideOver ?? o.over,
    );
  }
  if (Math.abs(dz) > 0.0004) {
    const [m, n] = order([ax, az], [bx, bz]);
    paintWall(m[0], m[1], n[0], n[1], f1, o.tex, o.over);
  }
  if (o.top !== null) {
    g.fillStyle = o.top ?? light(body, lit * 1.3);
    const c = (i, j) => [X(x + ux * i + dx * j), Y(top, z + uz * i + dz * j)];
    quad(g, c(-1, -1), c(1, -1), c(1, 1), c(-1, 1));
    g.fill();
    if (o.edge) {
      g.strokeStyle = o.edge;
      g.lineWidth = o.edgeWidth ?? Math.max(1, v.k * 0.0022);
      g.stroke();
    }
  }
}
// A pitched roof on a box. The ridge runs along the front.
export function roof(v, p, w, d, base, h, o = {}) {
  const { g } = v,
    { x, z, turn = 0 } = p;
  const cu = Math.cos(turn),
    su = Math.sin(turn),
    over = o.over ?? 0.12;
  const at = (i, j, y) => {
    const a = (i * w * (1 + over)) / 2,
      b = (j * d * (1 + over)) / 2;
    return [v.X(x + cu * a - su * b), v.Y((p.y ?? 0) + y, z + su * a + cu * b)];
  };
  const color = o.color ?? "#8e2f2c",
    far = cu >= 0 ? -1 : 1;
  const slope = (j, f) => {
    g.fillStyle = blend(dark(color, 0.45), light(color, 0.12), f);
    quad(
      g,
      at(-1, j, base),
      at(1, j, base),
      at(1, 0, base + h),
      at(-1, 0, base + h),
    );
    g.fill();
    if (o.lines) {
      g.strokeStyle = o.lines;
      g.lineWidth = Math.max(0.6, v.k * 0.0016);
      g.beginPath();
      for (let n = 1; n < 4; n++) {
        const a = at(-1, j * (1 - n / 4), base + (h * n) / 4),
          b = at(1, j * (1 - n / 4), base + (h * n) / 4);
        g.moveTo(a[0], a[1]);
        g.lineTo(b[0], b[1]);
      }
      g.stroke();
    }
    if (o.snow) {
      g.globalAlpha *= clamp(o.snow);
      g.fillStyle = "#eef4ff";
      quad(
        g,
        at(-1, j * mix(0.2, 0.86, clamp(o.snow)), base + h * 0.1),
        at(1, j * mix(0.2, 0.92, clamp(o.snow)), base + h * 0.1),
        at(1, 0, base + h * 1.05),
        at(-1, 0, base + h * 1.05),
      );
      g.fill();
      g.globalAlpha /= clamp(o.snow) || 1;
    }
  };
  slope(far, 0.25);
  // The gable that faces us.
  const end = su >= 0 ? 1 : -1;
  const a = at(end, -1, base),
    b = at(end, 1, base),
    c = at(end, 0, base + h);
  g.fillStyle = o.gable ?? dark(color, 0.55);
  g.beginPath();
  g.moveTo(a[0], a[1]);
  g.lineTo(b[0], b[1]);
  g.lineTo(c[0], c[1]);
  g.fill();
  slope(-far, clamp(0.62 + 0.3 * Math.abs(cu)));
}
export function tube(v, x, z, y, r, h, color, o = {}) {
  const { g, k } = v,
    X = v.X(x),
    Y0 = v.Y(y, z),
    Y1 = v.Y(y + h, z),
    a = r * k,
    b = a * v.sp,
    a1 = (o.r1 ?? r) * k,
    b1 = a1 * v.sp;
  const m = g.createLinearGradient(X - a, 0, X + a, 0);
  m.addColorStop(0, dark(color, 0.5));
  m.addColorStop(0.35, dark(color, 0.15));
  m.addColorStop(0.72, light(color, o.shine ?? 0.25));
  m.addColorStop(1, dark(color, 0.3));
  g.fillStyle = m;
  g.beginPath();
  g.ellipse(X, Y0, a, b, 0, 0, Math.PI);
  g.lineTo(X - a1, Y1);
  g.ellipse(X, Y1, a1, b1, 0, Math.PI, TAU);
  g.closePath();
  g.fill();
  if (o.top !== null) {
    g.fillStyle = o.top ?? light(color, 0.18);
    g.beginPath();
    g.ellipse(X, Y1, a1, b1, 0, 0, TAU);
    g.fill();
  }
}
export function cone(v, x, z, y, r, h, color, o = {}) {
  const { g, k } = v,
    X = v.X(x),
    Y0 = v.Y(y, z),
    a = r * k,
    b = a * v.sp,
    top = v.Y(y + h, z);
  const lean = (o.lean ?? 0) * k;
  const m = g.createLinearGradient(X - a, 0, X + a, 0);
  m.addColorStop(0, dark(color, 0.45));
  m.addColorStop(0.7, light(color, o.shine ?? 0.12));
  m.addColorStop(1, dark(color, 0.2));
  g.fillStyle = m;
  g.beginPath();
  g.moveTo(X - a, Y0);
  g.ellipse(X, Y0, a, b, 0, Math.PI, 0, true);
  g.lineTo(X + lean, top);
  g.closePath();
  g.fill();
  if (o.snow > 0.02) {
    const s = clamp(o.snow);
    g.save();
    g.globalAlpha *= s;
    g.fillStyle = "#f1f6ff";
    g.beginPath();
    g.moveTo(X + lean, top - 1);
    const f = 0.62;
    g.lineTo(X + a * f, mix(top, Y0, f));
    g.quadraticCurveTo(
      X + a * 0.2,
      mix(top, Y0, 0.42),
      X,
      mix(top, Y0, f * 1.05),
    );
    g.quadraticCurveTo(
      X - a * 0.2,
      mix(top, Y0, 0.4),
      X - a * f,
      mix(top, Y0, f),
    );
    g.fill();
    g.restore();
  }
}
export function ball(v, x, z, y, r, color, o = {}) {
  const { g, k } = v;
  const s = keep("ball" + color + (o.shade ?? 0.6) + (o.shine ?? 0.35), () => {
    const c = surface(96, 96),
      q = c.getContext("2d"),
      m = q.createRadialGradient(60, 32, 4, 48, 48, 47);
    m.addColorStop(0, light(color, o.shine ?? 0.35));
    m.addColorStop(0.45, color);
    m.addColorStop(1, dark(color, o.shade ?? 0.6));
    q.fillStyle = m;
    q.beginPath();
    q.arc(48, 48, 47, 0, TAU);
    q.fill();
    return c;
  });
  const R = r * k;
  g.drawImage(
    s,
    v.X(x) - R,
    v.Y(y, z) - R * (o.squash ?? 1),
    R * 2,
    R * 2 * (o.squash ?? 1),
  );
}
export function rod(v, a, b, width, color) {
  const { g } = v;
  g.strokeStyle = color;
  g.lineWidth = Math.max(0.7, width * v.k);
  g.beginPath();
  g.moveTo(v.X(a[0]), v.Y(a[1], a[2]));
  g.lineTo(v.X(b[0]), v.Y(b[1], b[2]));
  g.stroke();
}
// A dark pool where something meets the ground.
export function contact(v, x, z, r, alpha = 0.5) {
  const { g, k } = v;
  g.globalAlpha = clamp(alpha);
  g.drawImage(
    soft("#000000"),
    v.X(x) - r * k,
    v.Y(0, z) - r * k * v.sp,
    2 * r * k,
    2 * r * k * v.sp,
  );
  g.globalAlpha = 1;
}
// Light falling away from its middle, wide or tight.
export function soft(color, tight = 0) {
  return keep("soft" + color + tight, () => {
    const c = surface(128, 128),
      q = c.getContext("2d"),
      m = q.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, a] of tight
      ? [
          [0, 1],
          [0.1, 0.62],
          [0.24, 0.24],
          [0.5, 0.07],
          [1, 0],
        ]
      : [
          [0, 0.92],
          [0.25, 0.6],
          [0.5, 0.27],
          [0.75, 0.07],
          [1, 0],
        ])
      m.addColorStop(at, fade(color, a));
    q.fillStyle = m;
    q.fillRect(0, 0, 128, 128);
    return c;
  });
}
// How light adds up. The second edition uses "screen", which never burns out.
let adding = "lighter";
export const addLight = (mode) => (adding = mode);
export function glow(g, color, x, y, rx, ry, alpha, tight = 1) {
  if (alpha < 0.012 || rx < 0.4) return;
  const was = g.globalCompositeOperation,
    a = g.globalAlpha;
  g.globalCompositeOperation = adding;
  g.globalAlpha = a * Math.min(1, alpha);
  g.drawImage(soft(color, tight), x - rx, y - ry, rx * 2, ry * 2);
  g.globalAlpha = a;
  g.globalCompositeOperation = was;
}
// Light on the ground, in units of the radius.
export const pool = (v, color, x, z, r, alpha, tight = 0) =>
  glow(v.g, color, v.X(x), v.Y(0, z), r * v.k, r * v.k * v.sp, alpha, tight);
// Overshoots a little before it settles, like something set down on a table.
export function settle(u) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return 1 - Math.exp(-6.2 * u) * Math.cos(u * 9.5) * (1 - u * u);
}
export const wrap = (v, n) => ((v % n) + n) % n;
// The shorter way round between two angles.
export const near = (a, b) => {
  const d = wrap(a - b + Math.PI, TAU) - Math.PI;
  return d;
};
export function poly(v, points, fill, stroke, width) {
  const { g } = v;
  g.beginPath();
  points.forEach(([x, y, z], i) =>
    i ? g.lineTo(v.X(x), v.Y(y, z)) : g.moveTo(v.X(x), v.Y(y, z)),
  );
  if (fill) {
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = Math.max(0.6, (width ?? 0.003) * v.k);
    g.stroke();
  }
}
