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
          out[i * 3 + j] = m.lo[j] + (axes[j][i] / 4095) * (m.hi[j] - m.lo[j]);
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
  red,
  lamp;
const seen = new Float32Array(3 * 6000);
// The picture of one model. look: { sun:[x,y,z], key:[r,g,b], fill:[r,g,b],
// low:[r,g,b], tint:[r,g,b,amount], snow, lit }. Returns RGBA bytes.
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
  } = o;
  const fine = px > 420 ? 1 : 2,
    scale = px * fine,
    a = Math.cos(yaw),
    b = Math.sin(yaw);
  const half = Math.ceil(m.reach * px) + 2,
    up = Math.ceil(m.tall * lift * cp * px + m.reach * sp * px) + 2,
    down = Math.ceil(m.reach * sp * px - Math.min(0, m.lo[1]) * cp * px) + 2,
    w = half * 2,
    h = up + down,
    W = w * fine,
    H = h * fine,
    n = W * H;
  if (n > room) {
    room = Math.ceil(n * 1.3);
    depth = new Float32Array(room);
    red = new Float32Array(room * 3);
    lamp = new Uint8Array(room);
  }
  depth.fill(-1e9, 0, n);
  if (!lights) lamp.fill(0, 0, n);
  else lamp.fill(0, 0, n);
  const pts = m.poses[pose % m.poses.length],
    ox = half * fine,
    oy = up * fine;
  // The view: x to the right, y up the screen, z toward the viewer.
  for (let i = 0; i < m.v; i++) {
    const x = pts[i * 3],
      y = pts[i * 3 + 1],
      z = pts[i * 3 + 2],
      X = x * a - z * b,
      Z = x * b + z * a;
    seen[i * 3] = ox + X * scale;
    seen[i * 3 + 1] = oy + (Z * sp - y * lift * cp) * scale;
    seen[i * 3 + 2] = (Z * cp + y * lift * sp) * scale;
  }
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
    let r = m.colors[c * 3],
      g = m.colors[c * 3 + 1],
      u = m.colors[c * 3 + 2];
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
      if (!shine) shine = -1;
    }
    const side = Math.round(nx * 2) * 3 + Math.round(nz * 2);
    const e = foot * (0.35 + 0.65 * sky);
    let R, G, U;
    if (lights)
      [R, G, U] =
        shine > 0
          ? [look.lamp[0] * shine, look.lamp[1] * shine, look.lamp[2] * shine]
          : [0, 0, 0];
    else {
      R = r * (key[0] * lit + fill[0] * e + low[0] * (1 - sky));
      G = g * (key[1] * lit + fill[1] * e + low[1] * (1 - sky));
      U = u * (key[2] * lit + fill[2] * e + low[2] * (1 - sky));
      // Edges turned away from us catch the light behind.
      const rim = Math.max(0, 1 - Math.abs(wz * cp + ny * sp)) ** 3 * look.rim;
      R += key[0] * rim;
      G += key[1] * rim;
      U += key[2] * rim;
    }
    const left = Math.max(0, Math.floor(Math.min(x0, x1, x2))),
      right = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2))),
      top = Math.max(0, Math.floor(Math.min(y0, y1, y2))),
      foot2 = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2))),
      inv = 1 / area;
    const s1 = (y2 - y0) * inv,
      s2 = -(x2 - x0) * inv,
      t1 = -(y1 - y0) * inv,
      t2 = (x1 - x0) * inv;
    for (let y = top; y <= foot2; y++) {
      const dy = y + 0.5 - y0;
      let s = (left + 0.5 - x0) * s1 + dy * s2,
        t = (left + 0.5 - x0) * t1 + dy * t2,
        q = y * W + left;
      for (let x = left; x <= right; x++, q++, s += s1, t += t1) {
        if (s < -1e-4 || t < -1e-4 || s + t > 1.0001) continue;
        const z = z0 + s * (z1 - z0) + t * (z2 - z0);
        if (z <= depth[q]) continue;
        depth[q] = z;
        if (floors) {
          // Long panes run past many floors, so each floor has its own light.
          const y1 =
              pts[i + 1] +
              s * (pts[j + 1] - pts[i + 1]) +
              t * (pts[k + 1] - pts[i + 1]),
            w1 =
              pts[i] +
              pts[i + 2] +
              s * (pts[j] + pts[j + 2] - pts[i] - pts[i + 2]) +
              t * (pts[k] + pts[k + 2] - pts[i] - pts[i + 2]),
            row = y1 * m.floors,
            col = w1 * 13 + 40,
            here =
              row % 1 > 0.22 &&
              hash(
                Math.floor(row) * 71 +
                  Math.floor(col) * 13 +
                  side * 7 +
                  seed * 17,
              ) < look.lit;
          lamp[q] = here ? 1 : 0;
          if (here) {
            const f =
              0.62 +
              0.38 * hash(Math.floor(row) * 5 + Math.floor(col) * 3 + seed);
            red[q * 3] = look.lamp[0] * f;
            red[q * 3 + 1] = look.lamp[1] * f;
            red[q * 3 + 2] = look.lamp[2] * f;
          }
          continue;
        }
        red[q * 3] = R;
        red[q * 3 + 1] = G;
        red[q * 3 + 2] = U;
        lamp[q] = shine < 0 ? 0 : 1;
      }
    }
  }
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let r = 0,
        g = 0,
        u = 0,
        cover = 0;
      for (let j = 0; j < fine; j++)
        for (let i = 0; i < fine; i++) {
          const q = (y * fine + j) * W + x * fine + i;
          if (depth[q] < -1e8 || !lamp[q]) continue;
          cover++;
          r += red[q * 3];
          g += red[q * 3 + 1];
          u += red[q * 3 + 2];
        }
      if (!cover) continue;
      const at = (y * w + x) * 4,
        f = 255 / cover;
      out[at] = r * f;
      out[at + 1] = g * f;
      out[at + 2] = u * f;
      out[at + 3] = (cover / (fine * fine)) * 255;
    }
  return { w, h, x: half, y: up, data: out };
}
export { TAU, clamp, surface };
