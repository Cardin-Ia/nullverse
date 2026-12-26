// Paints a room once, tells it again in small type, and lays it behind the record.
import {
  blend,
  clamp,
  dark,
  fade,
  glow,
  light,
  shelf,
  surface,
} from "./space.js";
import { page } from "./vinyl.js";
import { backdrops, wash } from "./backdrops.js";

// ---- Painting a room once
const cell = 0.0245;
function type(w, h, size, words, seed) {
  return shelf(
    "type" + [w, h, size.toFixed(2), words.join(), seed].join("|"),
    () => {
      const q = surface(w, h);
      const p = q.getContext("2d");
      page(p, w, h, size, "#ffffff", 0.78, words, seed, 0.009, 1.25);
      return q;
    },
  );
}
// The picture told again in small type: every letter takes the light of the
// place it covers.
export function told(
  picture,
  size,
  words,
  seed,
  { base = 0.72, gain = 1.9, ink: strong = 1 } = {},
) {
  const w = picture.width,
    h = picture.height,
    cols = Math.ceil(w / (size * 0.6)),
    rows = Math.ceil(h / (size * 1.32));
  const small = surface(cols, rows),
    s = small.getContext("2d");
  s.imageSmoothingQuality = "high";
  // Halving twice first keeps thin bright lines from dropping out.
  const half = surface(w / 3, h / 3),
    f = half.getContext("2d");
  f.imageSmoothingQuality = "high";
  f.drawImage(picture, 0, 0, half.width, half.height);
  s.drawImage(half, 0, 0, cols, rows);
  const ink = surface(w, h),
    k = ink.getContext("2d");
  k.imageSmoothingEnabled = false;
  k.drawImage(small, 0, 0, cols * size * 0.6, rows * size * 1.32);
  k.globalCompositeOperation = "lighter";
  for (let left = gain; left > 0; left -= 1) {
    k.globalAlpha = Math.min(1, left);
    k.drawImage(small, 0, 0, cols * size * 0.6, rows * size * 1.32);
  }
  k.globalAlpha = 1;
  k.globalCompositeOperation = "destination-in";
  k.drawImage(type(w, h, size, words, seed), 0, 0);
  const out = surface(w, h),
    o = out.getContext("2d");
  o.globalAlpha = base;
  o.drawImage(picture, 0, 0);
  o.globalAlpha = strong;
  o.globalCompositeOperation = "lighter";
  o.drawImage(ink, 0, 0);
  return out;
}
export const deskLine = -1.17;
function room(S) {
  const { base: k, layout, c } = S,
    b = backdrops[S.backdrop];
  // How much of the wall can ever come into view.
  const line = deskLine * 0.6,
    l = -layout.cx / k - 0.5,
    r = (layout.W - layout.cx) / k + 0.5,
    u = layout.cy / k + line + 0.75,
    d = (layout.H - layout.cy) / k - line + 0.25;
  const q = Math.min(1, 1500 / ((r - l) * k)),
    s = k * q;
  return shelf(
    "room" +
      [
        S.backdrop,
        c.key,
        S.wordKey,
        s.toFixed(1),
        l.toFixed(2),
        r.toFixed(2),
        u.toFixed(2),
        d.toFixed(2),
        S.type,
        S.soft ? "soft" : "",
      ].join("|"),
    () => {
      const w = Math.ceil((r - l) * s),
        area = { l, r, u, d, c };
      const start = (h, y0) => {
        const q0 = surface(w, h * s),
          g = q0.getContext("2d");
        g.scale(s, s);
        g.translate(-l, y0);
        return [q0, g];
      };
      const size = cell * 1.62 * s;
      // In the second edition the room is a picture first, with a hint of type.
      const print = (picture, seed, o) =>
        S.type && !b.plain
          ? told(
              picture,
              size,
              S.words,
              seed,
              S.soft ? { base: 1, gain: 0.3, ink: 0.11 } : o,
            )
          : picture;
      const [wall0, wg] = start(u, u);
      b.paint(wg, c, area);
      const [lit0, lg] = start(u, u);
      b.lit?.(lg, c, area);
      // Type inside the lights reads as dark letters.
      lg.setTransform(1, 0, 0, 1, 0, 0);
      if (S.type && !b.plain) {
        lg.globalCompositeOperation = "source-atop";
        lg.globalAlpha = S.soft ? 0.16 : 0.95;
        const t = type(wall0.width, wall0.height, size, S.words, 21);
        const shade = surface(wall0.width, wall0.height),
          sg = shade.getContext("2d");
        sg.drawImage(t, 0, 0);
        sg.globalCompositeOperation = "source-in";
        sg.fillStyle = dark(c.a, 0.72);
        sg.fillRect(0, 0, shade.width, shade.height);
        lg.drawImage(shade, 0, 0);
      }
      const haze = surface(
          Math.max(8, lit0.width / 26),
          Math.max(8, lit0.height / 26),
        ),
        hg = haze.getContext("2d");
      hg.imageSmoothingQuality = "high";
      hg.drawImage(lit0, 0, 0, haze.width, haze.height);
      const [desk0, dg] = start(d, 0);
      (b.desk ?? plainDesk)(dg, c, area);
      return {
        wall: print(wall0, 21, b.print),
        lit: b.lit ? lit0 : null,
        haze,
        desk: print(desk0, 33, { base: 0.62, gain: 1.6 }),
        l,
        r,
        u,
        d,
      };
    },
  );
}
function plainDesk(g, c, { l, r, d }) {
  wash(g, l, 0, r - l, d, [
    [0, light(c.desk, 0.05)],
    [0.45, c.desk],
    [1, dark(c.desk, 0.55)],
  ]);
  // Boards run away from us.
  for (let y = 0.22, j = 0; y < d; y *= 1.42, j++) {
    g.fillStyle = "#00000055";
    g.fillRect(l, y, r - l, 0.012);
    g.fillStyle = fade(light(c.desk, 0.5), 0.12);
    g.fillRect(l, y + 0.012, r - l, 0.006);
  }
}
// Lays the room behind the record for this camera.
function bright(p) {
  const c = surface(p.lit.width, p.lit.height),
    g = c.getContext("2d");
  g.globalAlpha = 0.42;
  g.drawImage(p.haze, 0, 0, c.width, c.height);
  g.globalAlpha = 1;
  g.drawImage(p.lit, 0, 0);
  return c;
}
export function backdrop(S) {
  const { g, v, layout } = S,
    b = backdrops[S.backdrop],
    p = room(S);
  const tall = v.cp / 0.8,
    deep = v.sp / 0.6;
  const x = v.cx - v.yaw * v.k * 0.55,
    y = v.cy + deskLine * v.sp * v.k;
  const X = x + p.l * v.k,
    W = (p.r - p.l) * v.k;
  // Only where the wall and the desk leave a gap.
  if (
    !S.live ||
    X > 0 ||
    X + W < layout.W ||
    y - p.u * v.k * tall > 0 ||
    y + p.d * v.k * deep < layout.H ||
    v.tilted
  ) {
    g.fillStyle = dark(S.c.wall, 0.6);
    g.fillRect(0, 0, layout.W, layout.H);
  }
  // Far away, so it moves less than the record when the camera moves in.
  g.drawImage(p.wall, X, y - p.u * v.k * tall, W, p.u * v.k * tall);
  S.wallAt = (a, h) => [x + a * v.k, y + h * v.k * tall];
  b.behind?.(S, S.wallAt, p);
  if (p.lit) {
    const on =
      clamp(
        (0.5 + 0.24 * S.level + 0.14 * S.voice + 0.2 * S.kick) * S.roomLights,
      ) *
      (0.35 + 0.65 * S.c.night);
    const top = y - p.u * v.k * tall,
      high = p.u * v.k * tall;
    g.globalAlpha = on;
    if (S.glows) {
      // The haze lies under the lamps in one picture, which draws in half the time.
      p.both ??= bright(p);
      g.drawImage(p.both, X, top, W, high);
    } else {
      g.drawImage(p.lit, X, top, W, high);
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = on * 0.42;
      g.drawImage(p.haze, X, top, W, high);
      g.globalCompositeOperation = "source-over";
    }
    g.globalAlpha = 1;
    for (const [sx, sy, rx, ry, tone] of b.spill ?? []) {
      const [gx, gy] = S.wallAt(sx, sy);
      glow(
        g,
        tone ? S.c[tone] : S.c.a,
        gx,
        gy,
        rx * v.k,
        ry * v.k * tall,
        on * 0.4,
        0,
      );
    }
  }
  b.live?.(S, S.wallAt);
  g.drawImage(p.desk, X, y - 1, W, p.d * v.k * deep + 1);
  // Where the wall meets the desk.
  if (b.open) return;
  g.fillStyle = "#00000066";
  g.fillRect(0, y - v.k * 0.006, layout.W, v.k * 0.014);
}
