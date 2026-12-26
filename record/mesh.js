// Small 3D models drawn onto the 2D canvas. Each one is turned, lit and filled
// triangle by triangle in plain memory, then kept as a picture until it turns
// again. No WebGL, so the preview, the export and the tests share one path.
import { TAU, clamp, hash, surface } from "./space.js";

// ---- The file: a line of JSON, then the numbers.
const book = new Map();
let asked,
  landed = false;
const waiting = new Set();
export function unpackModels(buffer) {
  const bytes = new Uint8Array(buffer),
    size = new DataView(buffer).getUint32(0, true),
    index = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + size)));
  let at = 4 + size;
  // Numbers are stored as steps from the one before, low bytes then high.
  const shorts = (n, signed) => {
    const out = signed ? new Int16Array(n) : new Uint16Array(n);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const v = bytes[at + i] | (bytes[at + n + i] << 8),
        step = (v >>> 1) ^ -(v & 1);
      out[i] = last = (last + step) & 65535;
    }
    at += n * 2;
    return out;
  };
  for (const m of index) {
    const poses = [];
    for (let p = 0; p < (m.poses ?? 1); p++) {
      const axes = [shorts(m.v), shorts(m.v), shorts(m.v)],
        out = new Float32Array(m.v * 3);
      for (let i = 0; i < m.v; i++)
        for (let j = 0; j < 3; j++)
          // A point a hair below the lowest was stored as minus one.
          out[i * 3 + j] =
            m.lo[j] + (((axes[j][i] << 16) >> 16) / 4095) * (m.hi[j] - m.lo[j]);
      poses.push(out);
    }
    const faces = shorts(m.f * 3),
      paint = bytes.slice(at, at + m.f);
    at += m.f;
    const colors = Float32Array.from(
        m.colors.flatMap((c) =>
          [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255),
        ),
      ),
      glass = Uint8Array.from(m.colors, (_, i) => +(m.glass ?? []).includes(i));
    book.set(m.name, {
      ...m,
      poses,
      faces,
      paint,
      colors,
      glass,
      panes: glass.includes(1),
      floors: /^sky/.test(m.name) ? 15 : 0,
      dyed: dyes(colors, m.dye),
      reach: Math.hypot(
        Math.max(-m.lo[0], m.hi[0]),
        Math.max(-m.lo[2], m.hi[2]),
      ),
      tall: m.hi[1],
      wide: Math.max(m.hi[0] - m.lo[0], m.hi[2] - m.lo[2]),
    });
  }
  landed = true;
  for (const f of waiting) f();
  waiting.clear();
}
// How bright each changeable color is beside the others like it.
function dyes(colors, list) {
  if (!list) return null;
  const out = new Float32Array(colors.length / 3).fill(-1),
    lum = (i) =>
      colors[i * 3] * 0.3 + colors[i * 3 + 1] * 0.59 + colors[i * 3 + 2] * 0.11,
    mean = list.reduce((n, i) => n + lum(i), 0) / list.length || 1;
  for (const i of list) out[i] = lum(i) / mean;
  return out;
}
// A model made here instead of read from the file. It joins the same book.
export function addModel(name, o) {
  const m = {
    ...o,
    name,
    v: o.pose.length / 3,
    f: o.paint.length,
    poses: [o.pose],
    both: 1,
    colors: Float32Array.from(
      o.colors.flatMap((c) =>
        [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255),
      ),
    ),
    glass: Uint8Array.from(o.glass),
    panes: [...new Set(o.paint)].some((i) => o.glass[i]),
    floors: 0,
    dyed: null,
    reach: Math.hypot(Math.max(-o.lo[0], o.hi[0]), Math.max(-o.lo[2], o.hi[2])),
    tall: o.hi[1],
    wide: Math.max(o.hi[0] - o.lo[0], o.hi[2] - o.lo[2]),
  };
  book.set(name, m);
  return m;
}
export const modelNames = () => [...book.keys()];
export const modelOf = (name) => book.get(name);
export const modelsReady = () => landed;
export function loadModels() {
  return (asked ??= fetch(new URL("./art/models.bin", import.meta.url))
    .then((r) => {
      if (!r.ok) throw Error("The models did not load");
      return r.arrayBuffer();
    })
    .then(unpackModels)
    .catch((e) => {
      asked = undefined;
      throw e;
    }));
}

// ---- Filling triangles
let room = 0,
  depth,
  ink,
  lamp;
const seen = new Float32Array(3 * 9000);
const pack = (r, g, b) =>
  0xff000000 |
  (Math.max(0, Math.min(255, b * 255 + 0.5)) << 16) |
  (Math.max(0, Math.min(255, g * 255 + 0.5)) << 8) |
  Math.max(0, Math.min(255, r * 255 + 0.5));
// The picture of one model. look: { sun:[x,y,z], key:[r,g,b], fill:[r,g,b],
// low:[r,g,b], tint:[r,g,b,amount], snow, lit }. Returns RGBA bytes, and with
// lights a second picture of the lit windows alone, found on the same pass.
export function raster(m, o) {
  const {
    px,
    yaw,
    sp,
    cp,
    look,
    pose = 0,
    lights = false,
    seed = 0,
    dye,
    up: lift = 1,
    colors = m.colors,
  } = o;
  const fine = px > 420 ? 1 : 2,
    scale = px * fine,
    a = Math.cos(yaw),
    b = Math.sin(yaw);
  const pts = m.poses[pose % m.poses.length];
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  // The view: x to the right, y up the screen, z toward the viewer.
  for (let i = 0; i < m.v; i++) {
    const x = pts[i * 3],
      y = pts[i * 3 + 1],
      z = pts[i * 3 + 2],
      X = x * a - z * b,
      Z = x * b + z * a;
    const sx = X * scale,
      sy = (Z * sp - y * lift * cp) * scale;
    if (sx < x0) x0 = sx;
    if (sx > x1) x1 = sx;
    if (sy < y0) y0 = sy;
    if (sy > y1) y1 = sy;
    seen[i * 3] = sx;
    seen[i * 3 + 1] = sy;
    seen[i * 3 + 2] = (Z * cp + y * lift * sp) * scale;
  }
  // Only as large as what is seen from here.
  const half = Math.ceil(-x0 / fine) + 1,
    up = Math.ceil(-y0 / fine) + 1,
    w = Math.max(1, half + Math.ceil(x1 / fine) + 1),
    h = Math.max(1, up + Math.ceil(y1 / fine) + 1),
    W = w * fine,
    H = h * fine,
    n = W * H,
    ox = half * fine,
    oy = up * fine;
  for (let i = 0; i < m.v; i++) {
    seen[i * 3] += ox;
    seen[i * 3 + 1] += oy;
  }
  if (n > room) {
    room = Math.ceil(n * 1.3);
    depth = new Float32Array(room);
    ink = new Uint32Array(room);
    lamp = new Uint32Array(room);
  }
  depth.fill(-1e9, 0, n);
  ink.fill(0, 0, n);
  if (lights) lamp.fill(0, 0, n);
  const { sun, key, fill, low, tint, snow = 0 } = look;
  for (let f = 0; f < m.f; f++) {
    const i = m.faces[f * 3] * 3,
      j = m.faces[f * 3 + 1] * 3,
      k = m.faces[f * 3 + 2] * 3;
    const x0 = seen[i],
      y0 = seen[i + 1],
      z0 = seen[i + 2],
      x1 = seen[j],
      y1 = seen[j + 1],
      z1 = seen[j + 2],
      x2 = seen[k],
      y2 = seen[k + 1],
      z2 = seen[k + 2];
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (area >= -1e-6 && !m.both) continue;
    if (Math.abs(area) < 1e-6) continue;
    const c = m.paint[f],
      glass = m.glass[c];
    // The way this face looks, in the world: x right, y up, z to the viewer.
    const px0 = pts[i] - pts[k],
      py0 = pts[i + 1] - pts[k + 1],
      pz0 = pts[i + 2] - pts[k + 2],
      qx = pts[j] - pts[k],
      qy = pts[j + 1] - pts[k + 1],
      qz = pts[j + 2] - pts[k + 2];
    let nx = py0 * qz - pz0 * qy,
      ny = pz0 * qx - px0 * qz,
      nz = px0 * qy - py0 * qx;
    const l = Math.hypot(nx, ny, nz) || 1;
    if (m.both && area > 0) ((nx = -nx), (ny = -ny), (nz = -nz));
    nx /= l;
    ny /= l;
    nz /= l;
    const wx = nx * a - nz * b,
      wz = nx * b + nz * a,
      lit = Math.max(0, wx * sun[0] + ny * sun[1] + wz * sun[2]),
      sky = 0.5 + 0.5 * ny,
      mid = (pts[i + 1] + pts[j + 1] + pts[k + 1]) / 3 / (m.tall || 1),
      // Feet of things sit in their own shade.
      foot = 0.72 + 0.28 * Math.min(1, mid * 3.2);
    let r = colors[c * 3],
      g = colors[c * 3 + 1],
      u = colors[c * 3 + 2];
    const shade = dye && m.dyed ? m.dyed[c] : -1;
    if (shade >= 0) {
      r = dye[0] * shade;
      g = dye[1] * shade;
      u = dye[2] * shade;
    }
    if (tint) {
      r += (tint[0] - r) * tint[3];
      g += (tint[1] - g) * tint[3];
      u += (tint[2] - u) * tint[3];
    }
    if (snow && ny > 0.42 && !glass) {
      const s = Math.min(1, (ny - 0.42) * 4) * snow;
      r += (0.93 - r) * s;
      g += (0.96 - g) * s;
      u += (1 - u) * s;
    }
    let shine = 0,
      floors = false;
    if (lights) {
      if (glass && m.floors) {
        shine = 1;
        floors = true;
      } else if (glass) {
        // Neighbouring panes belong to one room.
        const room = hash(
          Math.round((pts[i + 1] + pts[j + 1] + pts[k + 1]) * 5.2) * 13 +
            Math.round(nx * 2) * 7 +
            Math.round(nz * 2) * 31 +
            Math.round((pts[i] + pts[j] + pts[k]) * 2.6) * 57 +
            Math.round((pts[i + 2] + pts[j + 2] + pts[k + 2]) * 2.6) * 91 +
            seed * 17,
        );
        shine = room < look.lit ? 0.7 + 0.3 * hash(room * 999) : 0;
      }
    }
    const side = Math.round(nx * 2) * 3 + Math.round(nz * 2);
    const e = foot * (0.35 + 0.65 * sky);
    // Edges turned away from us catch the light behind.
    const rim = Math.max(0, 1 - Math.abs(wz * cp + ny * sp)) ** 3 * look.rim;
    const body = pack(
        r * (key[0] * lit + fill[0] * e + low[0] * (1 - sky)) + key[0] * rim,
        g * (key[1] * lit + fill[1] * e + low[1] * (1 - sky)) + key[1] * rim,
        u * (key[2] * lit + fill[2] * e + low[2] * (1 - sky)) + key[2] * rim,
      ),
      bulb = (f) => pack(look.lamp[0] * f, look.lamp[1] * f, look.lamp[2] * f),
      glows = shine > 0 && !floors ? bulb(shine) : 0;
    const left = Math.max(0, Math.floor(Math.min(x0, x1, x2))),
      right = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2))),
      top = Math.max(0, Math.floor(Math.min(y0, y1, y2))),
      foot2 = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2))),
      inv = 1 / area;
    const s1 = (y2 - y0) * inv,
      s2 = -(x2 - x0) * inv,
      t1 = -(y1 - y0) * inv,
      t2 = (x1 - x0) * inv;
    const zs = z1 - z0,
      zt = z2 - z0,
      zx = s1 * zs + t1 * zt,
      u1 = s1 + t1;
    let level0 = NaN,
      col0 = NaN,
      pane = 0;
    for (let y = top; y <= foot2; y++) {
      const dy = y + 0.5 - y0,
        sa = (left + 0.5 - x0) * s1 + dy * s2,
        ta = (left + 0.5 - x0) * t1 + dy * t2,
        ua = 1.0001 - sa - ta;
      // Where this row enters the triangle and where it leaves.
      let lo = 0,
        hi = right - left;
      if (s1 > 0) lo = Math.max(lo, Math.ceil((-1e-4 - sa) / s1));
      else if (s1 < 0) hi = Math.min(hi, Math.floor((-1e-4 - sa) / s1));
      else if (sa < -1e-4) continue;
      if (t1 > 0) lo = Math.max(lo, Math.ceil((-1e-4 - ta) / t1));
      else if (t1 < 0) hi = Math.min(hi, Math.floor((-1e-4 - ta) / t1));
      else if (ta < -1e-4) continue;
      if (u1 > 0) hi = Math.min(hi, Math.floor(ua / u1));
      else if (u1 < 0) lo = Math.max(lo, Math.ceil(ua / u1));
      else if (ua < 0) continue;
      let q = y * W + left + lo,
        z = z0 + (sa + lo * s1) * zs + (ta + lo * t1) * zt;
      for (let x = lo; x <= hi; x++, q++, z += zx) {
        if (z <= depth[q]) continue;
        depth[q] = z;
        ink[q] = body;
        if (!lights) continue;
        if (floors) {
          // Long panes run past many floors, so each floor has its own light.
          const s = sa + x * s1,
            t = ta + x * t1,
            y1 =
              pts[i + 1] +
              s * (pts[j + 1] - pts[i + 1]) +
              t * (pts[k + 1] - pts[i + 1]),
            w1 =
              pts[i] +
              pts[i + 2] +
              s * (pts[j] + pts[j + 2] - pts[i] - pts[i + 2]) +
              t * (pts[k] + pts[k + 2] - pts[i] - pts[i + 2]),
            row = y1 * m.floors,
            level = Math.floor(row),
            col = Math.floor(w1 * 13 + 40);
          // The same window answers for many dots in a row.
          if (level !== level0 || col !== col0) {
            level0 = level;
            col0 = col;
            pane =
              hash(level * 71 + col * 13 + side * 7 + seed * 17) < look.lit
                ? bulb(0.62 + 0.38 * hash(level * 5 + col * 3 + seed))
                : 0;
          }
          lamp[q] = row % 1 > 0.22 ? pane : 0;
        } else lamp[q] = glows;
      }
    }
  }
  return {
    w,
    h,
    x: half,
    y: up,
    data: gather(ink, w, h, W, fine),
    glow: lights ? gather(lamp, w, h, W, fine) : null,
  };
}
// Four fine dots make one, so edges are smooth.
function gather(from, w, h, W, fine) {
  const out = new Uint32Array(w * h),
    bytes = new Uint8ClampedArray(out.buffer);
  if (fine === 1) {
    out.set(from.subarray(0, w * h));
    return bytes;
  }
  for (let y = 0, at = 0; y < h; y++)
    for (let x = 0, q = y * 2 * W; x < w; x++, at++, q += 2) {
      const a = from[q],
        b = from[q + 1],
        c = from[q + W],
        d = from[q + W + 1];
      if (a === b && a === c && a === d) {
        out[at] = a;
        continue;
      }
      const n = (a ? 1 : 0) + (b ? 1 : 0) + (c ? 1 : 0) + (d ? 1 : 0),
        sum = (s) =>
          ((((a >>> s) & 255) +
            ((b >>> s) & 255) +
            ((c >>> s) & 255) +
            ((d >>> s) & 255)) /
            n) |
          0;
      out[at] =
        (((n * 255) / 4) << 24) | (sum(16) << 16) | (sum(8) << 8) | sum(0);
    }
  return bytes;
}
export { TAU, clamp, surface };
