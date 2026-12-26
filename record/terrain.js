// Raised ground and the walls of a room, and the tools that put the rest of the
// scene onto them.
import { blend, clamp, dark, fade, flat, light, mix, place } from "./space.js";
import { landPicture, road } from "./vinyl.js";

// The same view, moved so that what is drawn at the middle appears at x, z and
// h above the ground, f times as large.
export function moved(v, x, z, h = 0, f = 1) {
  const cx = v.X(x),
    cy = v.Y(h, z),
    k = v.k * f;
  return {
    ...v,
    k,
    cx,
    cy,
    X: (a) => cx + k * a,
    Y: (y, b) => cy + k * (b * v.sp - y * v.cp),
  };
}
export function within(S, v, work) {
  const was = S.v;
  S.v = v;
  try {
    return work();
  } finally {
    S.v = was;
  }
}
export const lifted = (S, h, work) =>
  h > 1e-4 ? within(S, moved(S.v, 0, 0, h), work) : work();
// Everything pushed through this one stands h above the ground.
export const upon = (S, push, h) =>
  h > 1e-4 ? (z, f) => push(z, () => lifted(S, h, f)) : push;

const N = 480,
  rises = new WeakMap();
// The way climbs in steps, but whoever walks it does not jump.
export function riseAt(lay, s) {
  if (!lay.raise.length) return 0;
  let list = rises.get(lay);
  if (!list) {
    const raw = lay.way.points.map((p) => lay.high(p.x, p.y)),
      w = 9;
    list = raw.map((_, i) => {
      let n = 0,
        all = 0;
      for (let j = Math.max(0, i - w); j <= Math.min(N, i + w); j++)
        ((all += raw[j]), n++);
      return all / n;
    });
    rises.set(lay, list);
  }
  const p = clamp(s) * N,
    i = Math.min(N - 1, Math.floor(p));
  return mix(list[i], list[i + 1], p - i);
}
export function terrain(S) {
  const { g, v, lay, c } = S;
  if (lay.walls) walls(S);
  if (!lay.raise.length) return;
  const cos = Math.cos(v.turn),
    sin = Math.sin(v.turn),
    tones = lay.tones(c),
    picture = landPicture(S),
    n = 2 / picture.width;
  picture.paint ??= g.createPattern(picture, "no-repeat");
  picture.paint.setTransform(new DOMMatrix([n, 0, 0, n, -1, -1]));
  const at = ([x, y]) => [x * cos - y * sin, x * sin + y * cos];
  for (const q of lay.raise) {
    const line = q.line.map(at);
    let area = 0;
    line.forEach(([x, y], i) => {
      const [a, b] = line[(i + 1) % line.length];
      area += x * b - a * y;
    });
    const way = area > 0 ? 1 : -1;
    // Its shadow, then the sides we can see.
    g.save();
    g.globalAlpha = 0.34;
    g.fillStyle = "#04040a";
    g.beginPath();
    for (const [x, z] of line) g.lineTo(v.X(x), v.Y(0, z + q.h * 0.55));
    g.fill();
    g.restore();
    line.forEach(([x, z], i) => {
      const [a, b] = line[(i + 1) % line.length],
        l = Math.hypot(a - x, b - z) || 1,
        nz = (-(a - x) / l) * way,
        nx = ((b - z) / l) * way;
      if (nz < 0.02) return;
      const shade = clamp(0.32 + 0.26 * nx - 0.12 * nz + 0.1),
        color = dark(blend(tones.edge, tones.alt, 0.45), shade);
      const quad = (y0, y1, tone) => {
        g.fillStyle = tone;
        g.beginPath();
        g.moveTo(v.X(x) - 0.4, v.Y(y0, z));
        g.lineTo(v.X(a) + 0.4, v.Y(y0, b));
        g.lineTo(v.X(a) + 0.4, v.Y(y1, b));
        g.lineTo(v.X(x) - 0.4, v.Y(y1, z));
        g.fill();
      };
      quad(0, q.h, color);
      // Layers in the rock, or the joint under the edge.
      if (q.layers > 1)
        for (let j = 1; j < q.layers; j++) {
          const y = (q.h * j) / q.layers;
          quad(y, y + q.h * 0.08, dark(color, 0.25));
        }
      quad(q.h * 0.9, q.h, light(color, 0.16));
    });
    lifted(S, q.h, () => {
      flat(S.v, 0, v.turn, () => {
        g.fillStyle = picture.paint;
        g.beginPath();
        for (const [x, y] of q.line) g.lineTo(x, y);
        g.closePath();
        g.fill();
      });
      g.save();
      g.beginPath();
      for (const [x, z] of line) g.lineTo(S.v.X(x), S.v.Y(0, z));
      g.clip();
      road(S);
      g.restore();
    });
  }
  stairs(S, tones);
}
function stairs(S, tones) {
  const { g, v, lay } = S,
    { points, width } = lay.way,
    cos = Math.cos(v.turn),
    sin = Math.sin(v.turn),
    half = width * 0.5;
  for (let i = 0; i < N; i++) {
    const h0 = riseAt(lay, i / N),
      h1 = riseAt(lay, (i + 1) / N);
    if (Math.abs(h1 - h0) < 1e-4) continue;
    const p = points[i],
      q = points[i + 1],
      put = (a, s, h) => {
        const x = a.x + a.nx * half * s,
          y = a.y + a.ny * half * s;
        return [v.X(x * cos - y * sin), v.Y(h, x * sin + y * cos)];
      };
    g.fillStyle = i % 4 < 2 ? light(tones.edge, 0.2) : dark(tones.edge, 0.12);
    g.beginPath();
    for (const [x, y] of [
      put(p, -1, h0),
      put(p, 1, h0),
      put(q, 1, h1),
      put(q, -1, h1),
    ])
      g.lineTo(x, y);
    g.fill();
  }
}
function walls(S) {
  const { g, v, lay, c } = S,
    h = 0.6,
    [tone, stripe, glass] = lay.wall,
    lean = (x) => blend(x, c.shelf, 0.14);
  lay.walls.forEach(([x0, y0, x1, y1], side) => {
    const cos = Math.cos(v.turn),
      sin = Math.sin(v.turn),
      a = [x0 * cos - y0 * sin, x0 * sin + y0 * cos],
      b = [x1 * cos - y1 * sin, x1 * sin + y1 * cos],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      // Seen from behind there is no wall, so the room stays open to us.
      nz = (b[0] - a[0]) / l;
    if (nz < 0.05) return;
    g.save();
    g.transform(
      v.X(b[0]) - v.X(a[0]),
      v.Y(0, b[1]) - v.Y(0, a[1]),
      0,
      -h * v.k * v.cp,
      v.X(a[0]),
      v.Y(0, a[1]),
    );
    const base = dark(lean(tone), side ? 0.24 : 0.08),
      m = g.createLinearGradient(0, 0, 0, 1);
    m.addColorStop(0, base);
    m.addColorStop(1, dark(base, 0.25));
    g.fillStyle = m;
    g.fillRect(0, 0, 1, 1);
    g.fillStyle = fade(lean(stripe), side ? 0.32 : 0.5);
    for (let i = 0; i < 11; i++) g.fillRect(0.02 + i * 0.09, 0.09, 0.03, 0.91);
    g.fillStyle = dark(lean(stripe), side ? 0.3 : 0.12);
    g.fillRect(0, 0, 1, 0.07);
    g.fillStyle = light(lean(stripe), 0.18);
    g.fillRect(0, 0.965, 1, 0.035);
    // One wall has the night in it, the other what someone hung up.
    if (side === 0) {
      g.fillStyle = light(lean(stripe), 0.22);
      g.fillRect(0.12, 0.38, 0.3, 0.46);
      g.fillStyle = blend(glass, c.glass, 0.3);
      g.globalAlpha = 0.45 + 0.5 * S.lamps;
      g.fillRect(0.135, 0.405, 0.27, 0.41);
      g.globalAlpha = 1;
      g.fillStyle = light(lean(stripe), 0.22);
      g.fillRect(0.263, 0.4, 0.014, 0.42);
      g.fillRect(0.13, 0.6, 0.28, 0.02);
    } else
      for (const [x, y, w, t, own] of [
        [0.52, 0.5, 0.14, 0.3, c.a],
        [0.7, 0.42, 0.1, 0.2, c.b],
        [0.7, 0.67, 0.1, 0.14, c.warm],
      ]) {
        g.fillStyle = dark(lean(stripe), 0.45);
        g.fillRect(x, y, w, t);
        g.fillStyle = blend(lean(stripe), own, 0.45);
        g.fillRect(x + 0.012, y + 0.022, w - 0.024, t - 0.044);
      }
    g.restore();
  });
  void place;
}
