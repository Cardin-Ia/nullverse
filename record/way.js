// The spiral the traveller follows, and where a town may stand along it.
import { TAU, clamp, mix, near, stream } from "./space.js";

const N = 480;
export function spiral({
  laps = 1.5,
  from = 0.83,
  to = 0.27,
  width = 0.125,
  start = Math.PI / 2 + 0.12,
  wave = 0,
}) {
  // Even steps along the ground, not around the middle.
  const fine = 4000,
    pts = [];
  let total = 0,
    last;
  const raw = Array.from({ length: fine + 1 }, (_, i) => {
    const u = i / fine,
      r =
        mix(from, to, u) +
        wave * Math.sin(u * laps * TAU * 3) * Math.sin(u * Math.PI),
      a = start + laps * TAU * u;
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    if (last) total += Math.hypot(x - last[0], y - last[1]);
    last = [x, y];
    return [total, r, a];
  });
  for (let i = 0, j = 0; i <= N; i++) {
    const want = (i / N) * total;
    while (j < fine - 1 && raw[j + 1][0] < want) j++;
    const [d0, r0, a0] = raw[j],
      [d1, r1, a1] = raw[j + 1],
      f = clamp((want - d0) / (d1 - d0 || 1));
    pts.push({ r: mix(r0, r1, f), a: mix(a0, a1, f) });
  }
  const at = (s) => {
    const p = clamp(s) * N,
      i = Math.min(N - 1, Math.floor(p)),
      f = p - i,
      a = pts[i],
      b = pts[i + 1];
    const A = mix(a.a, b.a, f),
      R = mix(a.r, b.r, f);
    // Which way the groove points here, on the record itself.
    const dr = b.r - a.r,
      da = (b.a - a.a) * R;
    return {
      r: R,
      a: A,
      dir: Math.atan2(
        Math.sin(A) * dr + Math.cos(A) * da,
        Math.cos(A) * dr - Math.sin(A) * da,
      ),
    };
  };
  // Nearest place on the way, and how far from it.
  const nearest = (r, a) => {
    let best = 9,
      s = 0;
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    for (let i = 0; i <= N; i += 2) {
      const p = pts[i],
        d = Math.hypot(Math.cos(p.a) * p.r - x, Math.sin(p.a) * p.r - y);
      if (d < best - 0.012) ((best = d), (s = i / N));
    }
    return { d: best, s };
  };
  return { points: pts, width, length: total, at, nearest };
}
// Spots beside the way. side: 1 outside, -1 inside. Nothing overlaps.
export function planner(way, seed) {
  const r = stream(seed * 7919 + 13),
    out = [],
    rolls = () => ({ r1: r(), r2: r(), r3: r(), r4: r(), r5: r() });
  const free = (R, A, size) =>
    out.every((o) => {
      const d = Math.hypot(
        Math.cos(o.a) * o.r - Math.cos(A) * R,
        Math.sin(o.a) * o.r - Math.sin(A) * R,
      );
      return d > (o.size0 + size) * 0.98;
    });
  const api = {
    r,
    list: out,
    // One thing exactly here.
    add(kind, R, A, o = {}) {
      const near0 = way.nearest(R, A);
      out.push({
        kind,
        r: R,
        a: A,
        s: near0.s,
        size0: o.size0 ?? 0.03,
        ...rolls(),
        ...o,
      });
      return api;
    },
    // Tries many spots and keeps those with room.
    scatter(kind, count, o = {}) {
      const {
        inner = 0.2,
        outer = 0.94,
        size0 = 0.03,
        gap = 0.01,
        ...rest
      } = o;
      let left = count;
      for (let n = 0; n < count * 14 && left > 0; n++) {
        const R = Math.sqrt(mix(inner * inner, outer * outer, r())),
          A = r() * TAU,
          w = way.nearest(R, A);
        if (w.d < way.width * 0.5 + size0 + gap || !free(R, A, size0)) continue;
        out.push({
          kind,
          r: R,
          a: A,
          s: w.s,
          size0,
          ...rolls(),
          ...rest,
          ...(rest.each?.(r) ?? {}),
        });
        left--;
      }
      return api;
    },
    // Rows along the way, like buildings on a street.
    row(kind, o = {}) {
      const {
        side = 1,
        step = 0.08,
        away = 0.04,
        size0 = 0.03,
        from = 0,
        to = 1,
        chance = 1,
        ...rest
      } = o;
      for (let d = step * 0.5; d < way.length; d += step) {
        const s = d / way.length;
        if (s < from || s > to || r() > chance) continue;
        const p = way.at(s),
          R = p.r + side * (way.width / 2 + away),
          A = p.a + (r() - 0.5) * 0.02;
        if (R < 0.2 || R > 0.955 - size0 * 0.6) continue;
        const w = way.nearest(R, A);
        if (w.d < way.width * 0.5 + size0 * 0.62 || !free(R, A, size0))
          continue;
        out.push({
          kind,
          r: R,
          a: A,
          s: Math.min(s, w.s),
          size0,
          side,
          ...rolls(),
          ...rest,
          ...(rest.each?.(r, s) ?? {}),
        });
      }
      return api;
    },
  };
  return api;
}
export { near };
