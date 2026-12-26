// Ground and ways, seen from straight above and painted once. R is the radius
// in pixels and the middle of the picture is the middle of the record.
import { TAU, blend, dark, fade, hash, light, mix, stream } from "./space.js";
import { ringDash, ringText } from "./vinyl.js";

// Any ground that still reads as grooves.
export function asphalt(g, R, c, words, o = {}) {
  g.fillStyle = o.color ?? "#060509";
  g.beginPath();
  g.arc(R, R, R, 0, TAU);
  g.fill();
  const tone = o.tone ?? blend(c.shelf, "#a7b4c8", 0.45);
  o.under?.(g, R);
  ringDash(g, R, {
    from: 0.05,
    to: 0.985,
    step: 0.0145,
    width: Math.max(0.8, R * 0.0042),
    ink: (r, a, n) => [tone, (o.level ?? 0.42) * (0.14 + 0.8 * hash(n) ** 2)],
  });
  ringText(g, R, {
    from: 0.3,
    to: 0.96,
    step: o.type ?? 0.058,
    size: Math.max(5, R * 0.024),
    words,
    seed: 3,
    ink: (r, a, n, spoken) =>
      spoken
        ? [light(tone, 0.45), o.loud ?? 0.6]
        : hash(n * 3) < 0.12
          ? [tone, 0.3]
          : null,
  });
}
// Uneven patches: grass, sand, snow, moss.
export function patches(g, R, tones, count, seed, o = {}) {
  const r = stream(seed);
  g.save();
  g.beginPath();
  g.arc(R, R, R, 0, TAU);
  g.clip();
  for (let j = 0; j < count; j++) {
    const a = r() * TAU,
      d = Math.sqrt(r()) * R * (o.reach ?? 1),
      s = R * mix(o.small ?? 0.03, o.large ?? 0.16, r());
    g.globalAlpha = (o.alpha ?? 0.35) * (0.4 + 0.6 * r());
    g.fillStyle = tones[Math.floor(r() * tones.length)];
    g.save();
    g.translate(R + Math.cos(a) * d, R + Math.sin(a) * d);
    g.rotate(a + Math.PI / 2);
    g.beginPath();
    // Stretched along the groove, as if the record had turned under the brush.
    g.ellipse(0, 0, s * (1.4 + r() * 1.6), s * (0.35 + r() * 0.5), 0, 0, TAU);
    g.fill();
    g.restore();
  }
  g.restore();
}
// Small marks strewn about: tufts, pebbles, sparkles.
export function flecks(g, R, tones, count, seed, size = 0.004, alpha = 0.6) {
  const r = stream(seed);
  for (let j = 0; j < count; j++) {
    const a = r() * TAU,
      d = Math.sqrt(r()) * R * 0.98;
    g.globalAlpha = alpha * (0.3 + 0.7 * r());
    g.fillStyle = tones[Math.floor(r() * tones.length)];
    const s = R * size * (0.5 + r());
    g.fillRect(
      R + Math.cos(a) * d - s / 2,
      R + Math.sin(a) * d - s / 2,
      s * 1.5,
      s,
    );
  }
  g.globalAlpha = 1;
}
export function warmth(g, R, color, r, alpha) {
  const m = g.createRadialGradient(R, R, 0, R, R, R * r);
  m.addColorStop(0, fade(color, alpha));
  m.addColorStop(1, fade(color, 0));
  g.fillStyle = m;
  g.fillRect(R * (1 - r), R * (1 - r), 2 * R * r, 2 * R * r);
}
const tracer = (R, way) => {
  const { points } = way;
  const spot = (i, off) => {
    const p = points[i];
    if (p.nx !== undefined)
      return [R + (p.x + p.nx * off) * R, R + (p.y + p.ny * off) * R];
    return [
      R + Math.cos(p.a) * (p.r + off) * R,
      R + Math.sin(p.a) * (p.r + off) * R,
    ];
  };
  return {
    n: points.length - 1,
    spot,
    trace(g, off, from = 0, to = points.length - 1) {
      g.beginPath();
      for (let i = from; i <= to; i++) g.lineTo(...spot(i, off));
    },
  };
};
// A plain ribbon with soft or hard edges.
export function ribbon(g, R, way, color, wide = 1, alpha = 1, off = 0) {
  const p = tracer(R, way);
  g.lineJoin = "round";
  g.lineCap = "round";
  g.globalAlpha = alpha;
  g.strokeStyle = color;
  g.lineWidth = way.width * R * wide;
  p.trace(g, off * way.width);
  g.stroke();
  g.globalAlpha = 1;
  g.lineCap = "butt";
}
export function dashes(g, R, way, color, off, wide, on, gap, alpha = 1) {
  g.setLineDash([on * R, gap * R]);
  const p = tracer(R, way);
  g.globalAlpha = alpha;
  g.strokeStyle = color;
  g.lineWidth = wide * R;
  p.trace(g, off * way.width);
  g.stroke();
  g.setLineDash([]);
  g.globalAlpha = 1;
}
// Things laid across the way: planks, sleepers, stripes. each(i) may skip.
export function rungs(g, R, way, color, every, wide, thick, alpha = 1, each) {
  const p = tracer(R, way);
  g.strokeStyle = color;
  g.lineWidth = thick * R;
  for (let i = 0, j = 0; i <= p.n; i += every, j++) {
    const at = Math.floor(i),
      k = each ? each(j) : 1;
    if (!k) continue;
    g.globalAlpha = alpha * k;
    g.beginPath();
    g.moveTo(...p.spot(at, -way.width * 0.5 * wide));
    g.lineTo(...p.spot(at, way.width * 0.5 * wide));
    g.stroke();
  }
  g.globalAlpha = 1;
}
export function strew(g, R, way, count, seed, paint) {
  const p = tracer(R, way),
    r = stream(seed);
  for (let j = 0; j < count; j++) {
    const [x, y] = p.spot(
      Math.floor(r() * p.n),
      (r() - 0.5) * way.width * 0.92,
    );
    paint(g, x, y, r, j);
  }
  g.globalAlpha = 1;
}
// A road laid in short amber marks that follow the bend.
export function tarmac(g, R, c, way, o = {}) {
  const { width } = way,
    lanes = o.lanes ?? 9,
    warm = o.color ?? c.warm,
    p = tracer(R, way),
    n = p.n;
  g.lineJoin = "round";
  g.strokeStyle = o.bed ?? blend(warm, "#0a0608", 0.88);
  g.lineWidth = width * R;
  p.trace(g, 0);
  g.stroke();
  const step = 8;
  for (let l = 0; l < lanes; l++) {
    const off = ((l + 0.5) / lanes - 0.5) * width,
      middle = Math.abs(off) / width;
    g.lineWidth = Math.max(0.8, (width * R * 0.6) / lanes);
    for (let i = 0; i < n; i += step) {
      const k = hash(l * 991 + i * 7),
        lampNear = 0.55 + 0.45 * Math.cos((i / n) * way.length * 24);
      g.strokeStyle = blend(
        warm,
        k > 0.86 ? "#ffffff" : (o.low ?? "#a8541c"),
        0.2 + 0.4 * k,
      );
      g.globalAlpha =
        (0.3 + 0.7 * k) *
        (0.5 + 0.5 * lampNear) *
        (1 - middle * 0.75) *
        (o.alpha ?? 1);
      const d = R * (0.0075 + 0.004 * k);
      g.setLineDash([d, d * 0.55]);
      p.trace(g, off, i, Math.min(n, i + step));
      g.stroke();
    }
  }
  g.setLineDash([]);
  g.globalAlpha = 1;
}
export { dark, fade };
