// Shared type-as-particle toolkit. Everything here is a pure function of its
// arguments, so preview, seeking and export all paint the same frame.
export const clamp = (x) => Math.min(1, Math.max(0, x));
export const ease = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export const mix = (a, b, f) => a + (b - a) * f;

// Integer hash to [0, 1). No mutable generator, identical in every browser.
export function hash(n) {
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  n = Math.imul(n ^ (n >>> 15), 0x9e3779b1);
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
}
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function tint(a, b, f) {
  if (!(f > 0)) return a;
  const x = rgb(a),
    y = rgb(b);
  return (
    "#" +
    x
      .map((v, i) =>
        Math.round(mix(v, y[i], clamp(f)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
// Two octaves of value noise, for smoke and drifting light.
function lattice(x, y, seed) {
  const xi = Math.floor(x),
    yi = Math.floor(y);
  const u = ease(x - xi),
    v = ease(y - yi);
  const at = (i, j) =>
    hash(Math.imul(xi + i, 374761) + Math.imul(yi + j, 668265) + seed);
  return mix(mix(at(0, 0), at(1, 0), u), mix(at(0, 1), at(1, 1), u), v);
}
export const cloud = (x, y, seed) =>
  lattice(x, y, seed) * 0.66 + lattice(x * 2.3, y * 2.3, seed + 71) * 0.34;

function surface(width, height) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c;
}
const soft = { willReadFrequently: true };
const atlas = new Map();
function cached(key, make) {
  let s = atlas.get(key);
  if (!s) {
    if (atlas.size > 1200) atlas.clear();
    atlas.set(key, (s = make()));
  }
  return s;
}
// A character rendered once per color, size and focus distance.
export function sprite(text, color, size, blur = 0) {
  return cached(text + color + size + "~" + blur, () => {
    const pad = Math.ceil(blur * 2.6 + 3);
    const c = surface(
      Math.ceil(text.length * size * 0.62) + pad * 2,
      Math.ceil(size * 1.34) + pad * 2,
    );
    const g = c.getContext("2d", soft);
    g.font = "500 " + size + 'px "IBM Plex Mono"';
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.fillStyle = color;
    let away = 0;
    if (blur) {
      // Only the shadow lands on the surface. Works without canvas filters.
      away = 4000;
      g.shadowColor = color;
      g.shadowBlur = blur * 2;
      g.shadowOffsetX = away;
    }
    g.fillText(text, c.width / 2 - away, c.height / 2);
    return c;
  });
}
// Photographic falloff around a light source.
export function halo(color) {
  return cached("halo" + color, () => {
    const c = surface(160, 160),
      g = c.getContext("2d", soft);
    const v = g.createRadialGradient(80, 80, 0, 80, 80, 80);
    for (const [at, a] of [
      [0, "c8"],
      [0.08, "7a"],
      [0.2, "38"],
      [0.42, "14"],
      [0.7, "05"],
      [1, "00"],
    ])
      v.addColorStop(at, color + a);
    g.fillStyle = v;
    g.fillRect(0, 0, 160, 160);
    return c;
  });
}
// Fades a whole scene without a second full-size canvas.
export let gain = 1;
export function faded(level, paint) {
  gain = level;
  try {
    paint();
  } finally {
    gain = 1;
  }
}
export function stamp(g, s, x, y, alpha, rot = 0, sx = 1, sy = sx) {
  alpha *= gain;
  if (!(alpha > 0.012)) return;
  const w = s.width * sx,
    h = s.height * sy;
  if (x < -w || x > 1080 + w || y < -h || y > 1920 + h) return;
  g.globalAlpha = Math.min(1, alpha);
  if (!rot) return void g.drawImage(s, x - w / 2, y - h / 2, w, h);
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.drawImage(s, -w / 2, -h / 2, w, h);
  g.restore();
}
// Scenery thins out around the sung line so the words keep the focus.
export const clear = (y, amount = 0.78) =>
  1 - amount * Math.exp(-(((y - 930) / 165) ** 2));

// A coarse light map stretched over the frame reads as volume, not as shapes.
const maps = new Map();
export function volume(g, name, cols, rows, alpha, shade) {
  let m = maps.get(name);
  if (!m) {
    const c = surface(cols, rows),
      k = c.getContext("2d", soft);
    maps.set(name, (m = { c, k, d: k.createImageData(cols, rows) }));
  }
  const px = m.d.data;
  for (let y = 0, i = 0; y < rows; y++)
    for (let x = 0; x < cols; x++, i += 4) {
      const [r, gr, b, a] = shade(x, y);
      px[i] = r;
      px[i + 1] = gr;
      px[i + 2] = b;
      px[i + 3] = 255 * clamp(a);
    }
  m.k.putImageData(m.d, 0, 0);
  g.save();
  g.globalAlpha = alpha * gain;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "medium";
  g.drawImage(m.c, 0, 0, 1080, 1920);
  g.restore();
}
export const channels = rgb;

// Branching discharge drawn with the slashes and pipes that match its slope.
export function bolt(seed, x, y, tx, ty, spread = 1) {
  const cells = [];
  const step = 32;
  function run(x, y, tx, ty, level, start, s) {
    const n = Math.max(1, Math.round((ty - y) / step));
    let lean = 0;
    for (let i = 0; i < n; i++) {
      const r = hash(s + i * 13);
      if (hash(s + i * 7 + 3) < 0.42) lean = (r - 0.5) * 46 * spread;
      const dx = lean + (tx - x) / (n - i) + (r - 0.5) * 9;
      cells.push({
        x: x + dx / 2,
        y: y + step / 2,
        ch: dx > 11 ? "\\" : dx < -11 ? "/" : "|",
        level,
        at: start + i,
      });
      x += dx;
      y += step;
      if (level < 2 && i > 2 && hash(s + i * 31) < 0.17) {
        const side = hash(s + i * 37) < 0.5 ? -1 : 1,
          reach = (0.22 + hash(s + i * 41) * 0.3) * (ty - y);
        if (reach > step * 3)
          run(
            x,
            y,
            x + side * reach * (0.5 + hash(s + i * 43) * 0.7),
            y + reach,
            level + 1,
            start + i,
            s + i * 997 + 17,
          );
      }
    }
  }
  run(x, y, tx, ty, 0, 0, seed);
  return cells;
}
// One glyph sprite, centered, in the 1080-wide world.
export const put = (
  g,
  ch,
  color,
  size,
  x,
  y,
  a,
  rot = 0,
  sx = 1,
  sy = sx,
  blur = 0,
) => stamp(g, sprite(ch, color, size, blur), x, y, a, rot, sx, sy);
