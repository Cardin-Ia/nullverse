// Small solids for the words of a song, made here out of blocks, turned shapes
// and cut outlines. They go into the same book as the baked models, so they are
// turned, lit, shaded and hazed exactly like the houses around them. Their
// colors are only roles (wood, cloth, metal, light), and every set says for
// itself what its wood and its cloth look like.
import { TAU, blend, clamp } from "./space.js";
import { addModel, modelOf } from "./mesh.js";

export const roles = {
  wood: "#7a5a40",
  plank: "#a1805c",
  metal: "#8b919b",
  dark: "#2f3138",
  pale: "#d9d3c6",
  stone: "#8d8b86",
  cloth: "#a8564c",
  weave: "#5f7f8c",
  leaf: "#5c7a4c",
  brass: "#b8924e",
  glow: "#ffd9a0",
  glass: "#9fb6c0",
  bloom: "#eaa9bf",
};
const names = Object.keys(roles);

// ---- The bench: every tool adds points and faces to the piece being made.
function bench() {
  const pts = [],
    tris = [],
    paint = [];
  let move = (p) => p;
  const point = (p) => pts.push(move(p)) - 1,
    face = (role, a, b, c) => {
      tris.push(a, b, c);
      paint.push(names.indexOf(role));
    },
    quad = (role, a, b, c, d) => (face(role, a, b, c), face(role, a, c, d));
  const k = {
    pts,
    tris,
    paint,
    // Everything made inside is moved: at x, y, z, turned, scaled.
    put(x, y, z, o, f) {
      const was = move,
        { rx = 0, ry = 0, rz = 0, s = 1 } = o,
        [cx, sx, cy, sy, cz, sz] = [rx, ry, rz].flatMap((r) => [
          Math.cos(r),
          Math.sin(r),
        ]);
      move = ([a, b, c]) => {
        ((a *= s), (b *= s), (c *= s));
        [a, b] = [a * cz - b * sz, a * sz + b * cz];
        [b, c] = [b * cx - c * sx, b * sx + c * cx];
        [a, c] = [a * cy + c * sy, -a * sy + c * cy];
        return was([a + x, b + y, c + z]);
      };
      f();
      move = was;
      return k;
    },
    // A block standing on y. in: how much narrower it is at the top.
    box(role, x, y, z, w, h, d, o = {}) {
      const t = o.in ?? 1,
        u = o.deep ?? t,
        c = [];
      for (const [yy, f, e] of [
        [y, 1, 1],
        [y + h, t, u],
      ])
        for (const [i, j] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ])
          c.push(point([x + (i * w * f) / 2, yy, z + (j * d * e) / 2]));
      const top = o.top ?? role;
      quad(top, c[4], c[7], c[6], c[5]);
      quad(role, c[0], c[1], c[2], c[3]);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        quad(role, c[i], c[4 + i], c[4 + j], c[j]);
      }
      return k;
    },
    // Turned on a lathe: [radius, height] from the bottom up.
    turn(role, x, y, z, line, n = 10, flat = 1) {
      const rings = line.map(([r, h]) =>
        Array.from({ length: n }, (_, i) => {
          const a = (i / n) * TAU;
          return point([
            x + Math.cos(a) * r,
            y + h,
            z + Math.sin(a) * r * flat,
          ]);
        }),
      );
      for (let j = 0; j + 1 < rings.length; j++) {
        const own = Array.isArray(role) ? role[j % role.length] : role;
        for (let i = 0; i < n; i++) {
          const e = (i + 1) % n;
          quad(own, rings[j][i], rings[j + 1][i], rings[j + 1][e], rings[j][e]);
        }
      }
      const cap = (ring, [r, h], own) => {
        if (r < 1e-3) return;
        const c = point([x, y + h, z]);
        for (let i = 0; i < n; i++) face(own, c, ring[i], ring[(i + 1) % n]);
      };
      const one = (i) => (Array.isArray(role) ? role.at(i) : role);
      cap(rings[0], line[0], one(0));
      cap(rings.at(-1), line.at(-1), one(-1));
      return k;
    },
    ball(role, x, y, z, r, o = {}) {
      const n = o.n ?? 8;
      return k.turn(
        role,
        x,
        y,
        z,
        Array.from({ length: 6 }, (_, i) => {
          const a = -Math.PI / 2 + (i / 5) * Math.PI;
          return [Math.cos(a) * r + 1e-4, Math.sin(a) * r * (o.tall ?? 1)];
        }),
        n,
        o.flat ?? 1,
      );
    },
    // A bent rod through points.
    rod(role, line, r, n = 6) {
      const ring = (i) => {
        const a = line[Math.max(0, i - 1)],
          b = line[Math.min(line.length - 1, i + 1)],
          d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          l = Math.hypot(...d) || 1,
          t = d.map((v) => v / l),
          up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
          s = cross(t, up),
          sl = Math.hypot(...s),
          p = s.map((v) => v / sl),
          q = cross(t, p),
          w = Array.isArray(r) ? r[i] : r;
        return Array.from({ length: n }, (_, j) => {
          const e = (j / n) * TAU,
            c = Math.cos(e) * w,
            v = Math.sin(e) * w;
          return point([0, 1, 2].map((m) => line[i][m] + p[m] * c + q[m] * v));
        });
      };
      const rings = line.map((_, i) => ring(i));
      for (let j = 0; j + 1 < rings.length; j++)
        for (let i = 0; i < n; i++) {
          const e = (i + 1) % n;
          quad(
            role,
            rings[j][i],
            rings[j + 1][i],
            rings[j + 1][e],
            rings[j][e],
          );
        }
      for (const e of [rings[0], rings.at(-1)])
        for (let i = 1; i + 1 < n; i++) face(role, e[0], e[i], e[i + 1]);
      return k;
    },
    // A round loop, standing up.
    loop(role, x, y, z, R, r, o = {}) {
      const n = o.n ?? 16,
        from = o.from ?? 0,
        to = o.to ?? TAU;
      return k.rod(
        role,
        Array.from({ length: n + 1 }, (_, i) => {
          const a = from + ((to - from) * i) / n;
          return [x + Math.cos(a) * R, y + Math.sin(a) * R * (o.tall ?? 1), z];
        }),
        r,
        o.m ?? 5,
      );
    },
    // An outline cut from a board of some depth.
    cut(role, line, z, d, side = role) {
      const n = line.length,
        a = line.map(([x, y]) => point([x, y, z + d / 2])),
        b = line.map(([x, y]) => point([x, y, z - d / 2]));
      for (const [i, j, m] of ears(line)) {
        face(role, a[i], a[j], a[m]);
        face(role, b[i], b[m], b[j]);
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        quad(side, a[i], b[i], b[j], a[j]);
      }
      return k;
    },
  };
  return k;
}
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
// Cuts an outline into triangles.
function ears(line) {
  const area = line.reduce((n, [x, y], i) => {
      const [u, v] = line[(i + 1) % line.length];
      return n + x * v - u * y;
    }, 0),
    left = line.map((_, i) => i),
    out = [];
  if (area < 0) left.reverse();
  const side = (a, b, c) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = 0; left.length > 3 && guard < 400; guard++) {
    for (let i = 0; i < left.length; i++) {
      const p = left[(i + left.length - 1) % left.length],
        q = left[i],
        r = left[(i + 1) % left.length],
        [a, b, c] = [line[p], line[q], line[r]];
      if (side(a, b, c) <= 1e-9) continue;
      if (
        left.some(
          (m) =>
            m !== p &&
            m !== q &&
            m !== r &&
            side(a, b, line[m]) > 0 &&
            side(b, c, line[m]) > 0 &&
            side(c, a, line[m]) > 0,
        )
      )
        continue;
      out.push([p, q, r]);
      left.splice(i, 1);
      break;
    }
  }
  out.push(left);
  return out;
}
const arc = (x, y, r, from, to, n = 8, tall = 1) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r * tall];
  });
const PI = Math.PI;

// ---- Parts that several things share
const garment = (k, x, y, o = {}) =>
  // Hangs from y: shoulders, sleeves, a collar and a hem.
  k.put(x, y, 0, { s: o.s ?? 1, rz: o.lean ?? 0 }, () => {
    const l = o.long ?? 0.42,
      w = o.wide ?? 0.17,
      own = o.cloth ?? "cloth";
    k.box(own, 0, -l, 0, w * 2 * (o.hem ?? 1.02), l, 0.13, {
      in: 0.94 / (o.hem ?? 1.02),
      deep: 0.7,
    });
    if (o.sleeves !== 0)
      for (const s of [-1, 1]) {
        k.rod(
          own,
          [
            [s * w * 0.82, -0.045, 0],
            [s * (w + 0.09), -0.13, 0.01],
            [s * (w + 0.12), -0.13 - (o.sleeves ?? 0.24), 0.02],
          ],
          [0.062, 0.056, 0.046],
        );
        k.rod(
          o.cuff ?? "pale",
          [
            [s * (w + 0.12), -0.12 - (o.sleeves ?? 0.24), 0.02],
            [s * (w + 0.121), -0.17 - (o.sleeves ?? 0.24), 0.021],
          ],
          0.052,
        );
      }
    k.turn(o.cuff ?? "pale", 0, -0.012, 0, [
      [0.075, 0],
      [0.064, 0.05],
    ]);
    if (o.bands)
      for (const b of [0.34, 0.52])
        k.box("pale", 0, -l * b - 0.03, 0, w * 1.99, 0.035, 0.128, {
          deep: 1,
        });
  });
const foot = (k, w = 0.3, d = 0.24) =>
  k.box("stone", 0, 0, 0, w, 0.05, d, { in: 0.9, top: "stone" });
const strings = (k, x, y0, y1, n, w) => {
  for (let i = 0; i < n; i++)
    k.box("metal", x + (i - (n - 1) / 2) * w, y0, 0.075, 0.007, y1 - y0, 0.007);
};
const fiddle = (k, waist) => {
  k.cut(
    "plank",
    [
      ...arc(0, 0.2, 0.19, -PI * 0.98, -PI * 0.02, 10),
      [0.12, 0.33],
      ...arc(0, 0.42, waist, -0.3, PI + 0.3, 10),
      [-0.12, 0.33],
    ],
    0,
    0.11,
    "wood",
  );
  k.box("dark", 0, 0.42, 0.045, 0.05, 0.42, 0.03);
  k.box("wood", 0, 0.82, 0.04, 0.085, 0.13, 0.035, { in: 0.8 });
  k.turn("dark", 0, 0.3, 0.05, [
    [0.055, 0],
    [0.055, 0.012],
  ]);
  k.box("dark", 0, 0.13, 0.065, 0.13, 0.02, 0.02);
  strings(k, 0, 0.14, 0.84, 4, 0.01);
};
const wheel = (k, x, y, z, r, role = "dark") =>
  k.put(x, y, z, { rx: PI / 2 }, () => {
    k.turn(
      role,
      0,
      -0.03,
      0,
      [
        [r, 0],
        [r, 0.06],
      ],
      14,
    );
    k.turn(
      "metal",
      0,
      -0.035,
      0,
      [
        [r * 0.5, 0],
        [r * 0.5, 0.07],
      ],
      10,
    );
  });

// ---- The things
const list = {
  // Cloth
  sweater(k) {
    // On a wooden drying rack, sleeves hanging.
    for (const s of [-1, 1]) {
      k.rod(
        "wood",
        [
          [s * 0.4, 0, -0.14],
          [s * 0.36, 0.82, 0],
        ],
        0.022,
      );
      k.rod(
        "wood",
        [
          [s * 0.4, 0, 0.16],
          [s * 0.36, 0.82, 0],
        ],
        0.022,
      );
    }
    k.rod(
      "wood",
      [
        [-0.44, 0.82, 0],
        [0.44, 0.82, 0],
      ],
      0.022,
    );
    garment(k, 0, 0.8, { s: 1.25, bands: true, cuff: "pale" });
  },
  washline(k) {
    for (const s of [-1, 1]) {
      k.rod(
        "wood",
        [
          [s * 0.5, 0, 0],
          [s * 0.5, 0.72, 0],
        ],
        0.024,
      );
      k.rod(
        "wood",
        [
          [s * 0.5, 0.68, -0.1],
          [s * 0.5, 0.68, 0.1],
        ],
        0.018,
      );
    }
    k.rod(
      "pale",
      [
        [-0.5, 0.7, 0],
        [0, 0.655, 0],
        [0.5, 0.7, 0],
      ],
      0.007,
      4,
    );
    garment(k, -0.26, 0.67, { s: 0.8, cloth: "cloth", sleeves: 0.27 });
    garment(k, 0.08, 0.655, { s: 0.7, cloth: "weave", sleeves: 0.1 });
    for (const s of [0.3, 0.4])
      k.box("weave", s, 0.29, 0, 0.075, 0.38, 0.05, { in: 1.15 });
  },
  scarf(k) {
    k.rod(
      "wood",
      [
        [0, 0, 0],
        [0, 0.9, 0],
      ],
      0.03,
    );
    k.rod(
      "wood",
      [
        [-0.2, 0.74, 0],
        [0.2, 0.74, 0],
      ],
      0.022,
    );
    foot(k);
    k.loop("cloth", 0, 0.68, 0.02, 0.12, 0.05, { n: 12 });
    k.box("cloth", -0.07, 0.24, 0.07, 0.11, 0.4, 0.035);
    k.box("cloth", 0.09, 0.34, 0.075, 0.11, 0.3, 0.035);
    for (const [x, y] of [
      [-0.07, 0.24],
      [0.09, 0.34],
    ])
      for (let i = 0; i < 2; i++)
        k.box("pale", x, y + 0.05 + i * 0.08, 0.077, 0.112, 0.032, 0.036);
    k.ball("weave", 0, 0.9, 0, 0.11, { tall: 0.8 });
  },
  dress(k) {
    foot(k, 0.26, 0.26);
    k.rod(
      "metal",
      [
        [0, 0, 0],
        [0, 0.5, 0],
      ],
      0.018,
    );
    k.turn(
      "cloth",
      0,
      0.22,
      0,
      [
        [0.29, 0],
        [0.23, 0.16],
        [0.1, 0.37],
        [0.125, 0.52],
        [0.1, 0.6],
      ],
      12,
      0.8,
    );
    k.turn("pale", 0, 0.82, 0, [
      [0.05, 0],
      [0.045, 0.1],
      [0.02, 0.13],
    ]);
    k.turn(
      "brass",
      0,
      0.585,
      0,
      [
        [0.106, 0],
        [0.106, 0.03],
      ],
      12,
      0.8,
    );
  },
  boots(k) {
    k.box("plank", 0, 0, 0, 0.92, 0.06, 0.6);
    for (const [x, z, r] of [
      [-0.2, 0, 0.12],
      [0.2, 0.04, -0.2],
    ])
      k.put(x, 0.06, z, { ry: r }, () => {
        k.box("dark", 0, 0, 0.06, 0.2, 0.05, 0.42);
        k.box("cloth", 0, 0.05, 0.12, 0.19, 0.15, 0.28, { in: 0.8 });
        k.box("cloth", 0, 0.05, -0.06, 0.19, 0.44, 0.2, { in: 0.92 });
        k.box("pale", 0, 0.46, -0.06, 0.2, 0.07, 0.21);
      });
  },
  hat(k) {
    foot(k);
    k.rod(
      "wood",
      [
        [0, 0.04, 0],
        [0, 0.52, 0],
      ],
      0.03,
    );
    k.turn(
      "weave",
      0,
      0.5,
      0,
      [
        [0.34, 0],
        [0.33, 0.035],
        [0.19, 0.05],
        [0.17, 0.26],
        [0.12, 0.3],
      ],
      14,
    );
    k.turn(
      "dark",
      0,
      0.555,
      0,
      [
        [0.196, 0],
        [0.19, 0.055],
      ],
      14,
    );
  },
  umbrella(k) {
    // Open and set down, its handle on the ground.
    const n = 8;
    k.turn(
      ["cloth", "cloth", "cloth"],
      0,
      0.58,
      0,
      [
        [0.5, 0],
        [0.4, 0.16],
        [0.2, 0.28],
        [0.015, 0.33],
      ],
      n,
    );
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      k.rod(
        "dark",
        [
          [Math.cos(a) * 0.5, 0.585, Math.sin(a) * 0.5],
          [Math.cos(a) * 0.4, 0.75, Math.sin(a) * 0.4],
          [0, 0.92, 0],
        ],
        0.008,
        4,
      );
    }
    k.rod(
      "metal",
      [
        [0, 0.1, 0],
        [0, 0.97, 0],
      ],
      0.014,
    );
    k.rod(
      "wood",
      [
        [0, 0.2, 0],
        [0, 0.06, 0],
        [0.045, 0.015, 0],
        [0.1, 0.05, 0],
      ],
      0.022,
    );
  },
  curtain(k) {
    // A small stage arch with drawn curtains.
    k.box("wood", 0, 0, 0, 1, 0.1, 0.42);
    for (const s of [-1, 1]) {
      k.box("brass", s * 0.46, 0.1, 0, 0.08, 0.68, 0.12);
      for (let i = 0; i < 3; i++)
        k.turn(
          "cloth",
          s * (0.37 - i * 0.085),
          0.1,
          0.02 * (i % 2),
          [
            [0.055 - i * 0.004, 0],
            [0.034, 0.26],
            [0.05, 0.62],
          ],
          7,
        );
    }
    k.box("brass", 0, 0.76, 0, 1, 0.09, 0.14);
    k.box("cloth", 0, 0.68, 0.04, 0.84, 0.09, 0.05);
  },
  // Metal and small treasures, made large in brass
  ring(k) {
    foot(k, 0.4, 0.3);
    k.loop("brass", 0, 0.42, 0, 0.32, 0.045, { n: 20, m: 6 });
    k.turn(
      "glass",
      0,
      0.76,
      0,
      [
        [0.01, 0],
        [0.13, 0.13],
        [0.08, 0.2],
      ],
      6,
    );
  },
  chain(k) {
    // Bollards with a chain between them.
    for (const x of [-0.42, 0, 0.42]) {
      k.turn(
        "dark",
        x,
        0,
        0,
        [
          [0.085, 0],
          [0.06, 0.06],
          [0.055, 0.38],
          [0.08, 0.41],
          [0.03, 0.5],
        ],
        8,
      );
    }
    for (const x of [-0.42, 0])
      for (let i = 1; i < 7; i++) {
        const u = i / 7,
          y = 0.38 - 0.18 * Math.sin(u * PI);
        k.put(
          x + u * 0.42,
          y,
          0,
          { ry: i % 2 ? 0.5 : 1.2, rz: (u - 0.5) * 1.2 },
          () => k.loop("brass", 0, 0, 0, 0.042, 0.013, { n: 8, m: 4 }),
        );
      }
  },
  crown(k) {
    k.box("stone", 0, 0, 0, 0.5, 0.34, 0.5, { in: 0.84 });
    k.box("cloth", 0, 0.34, 0, 0.44, 0.07, 0.44, { in: 0.9 });
    k.turn(
      "brass",
      0,
      0.41,
      0,
      [
        [0.2, 0],
        [0.21, 0.11],
      ],
      14,
    );
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU,
        x = Math.cos(a) * 0.21,
        z = Math.sin(a) * 0.21;
      k.turn(
        "brass",
        x,
        0.5,
        z,
        [
          [0.055, 0],
          [0.012, 0.19],
        ],
        5,
      );
      k.ball("glass", x, 0.71, z, 0.028, { n: 5 });
    }
  },
  trophy(k) {
    k.box("dark", 0, 0, 0, 0.4, 0.16, 0.4, { in: 0.86 });
    k.turn(
      "brass",
      0,
      0.16,
      0,
      [
        [0.14, 0],
        [0.05, 0.08],
        [0.045, 0.24],
        [0.17, 0.36],
        [0.24, 0.68],
        [0.21, 0.68],
      ],
      12,
    );
    for (const s of [-1, 1])
      k.loop("brass", s * 0.23, 0.66, 0, 0.11, 0.022, {
        n: 10,
        from: s > 0 ? -PI * 0.6 : PI * 0.4,
        to: s > 0 ? PI * 0.6 : PI * 1.6,
      });
  },
  key(k) {
    foot(k, 0.34, 0.24);
    k.loop("brass", 0, 0.8, 0, 0.13, 0.036, { n: 14 });
    k.rod(
      "brass",
      [
        [0, 0.68, 0],
        [0, 0.05, 0],
      ],
      0.036,
    );
    k.box("brass", 0.085, 0.12, 0, 0.13, 0.06, 0.05);
    k.box("brass", 0.07, 0.24, 0, 0.1, 0.055, 0.05);
    k.turn(
      "brass",
      0,
      0.62,
      0,
      [
        [0.06, 0],
        [0.06, 0.05],
      ],
      8,
    );
  },
  sword(k) {
    k.turn(
      "stone",
      0,
      0,
      0,
      [
        [0.34, 0],
        [0.3, 0.14],
        [0.17, 0.25],
      ],
      7,
    );
    k.box("metal", 0, 0.2, 0, 0.1, 0.44, 0.028);
    k.box("brass", 0, 0.64, 0, 0.32, 0.05, 0.06);
    k.rod(
      "dark",
      [
        [0, 0.69, 0],
        [0, 0.88, 0],
      ],
      0.028,
    );
    k.ball("brass", 0, 0.92, 0, 0.045, { n: 6 });
  },
  // Papers, letters, books
  letters(k) {
    k.box("wood", 0, 0, 0, 0.9, 0.07, 0.62);
    [
      [-0.12, 0.05, 0.3],
      [0.14, -0.06, -0.25],
      [0, 0.05, 0.1],
    ].forEach(([x, z, r], i) =>
      k.put(x, 0.07 + i * 0.035, z, { ry: r }, () =>
        k.box("pale", 0, 0, 0, 0.46, 0.03, 0.3),
      ),
    );
    // One envelope stands, its flap folded and sealed.
    k.put(0, 0.16, -0.02, { rx: -0.22 }, () => {
      k.box("pale", 0, 0, 0, 0.56, 0.38, 0.035);
      k.cut(
        "plank",
        [
          [-0.28, 0.38],
          [0, 0.16],
          [0.28, 0.38],
        ],
        0.025,
        0.014,
      );
      k.turn(
        "cloth",
        0,
        0.145,
        0.03,
        [
          [0.036, 0],
          [0.036, 0.04],
        ],
        8,
      );
    });
  },
  openbook(k) {
    k.box("wood", 0, 0, 0, 0.5, 0.06, 0.36);
    k.rod(
      "wood",
      [
        [0, 0.05, 0],
        [0, 0.34, 0],
      ],
      0.04,
    );
    k.put(0, 0.36, 0, { rx: 0.55 }, () => {
      for (const s of [-1, 1])
        k.put(0, 0, 0, { rz: s * 0.17 }, () => {
          k.box("cloth", s * 0.23, -0.03, 0, 0.45, 0.025, 0.56);
          k.box("pale", s * 0.22, -0.005, 0, 0.42, 0.055, 0.52);
          for (let i = 0; i < 5; i++)
            k.box("stone", s * 0.22, 0.05, -0.18 + i * 0.085, 0.3, 0.004, 0.02);
        });
    });
  },
  signpost(k) {
    foot(k, 0.24, 0.24);
    k.rod(
      "wood",
      [
        [0, 0, 0],
        [0, 1, 0],
      ],
      0.034,
    );
    [
      [0.84, 1, "plank"],
      [0.66, -1, "weave"],
      [0.48, 1, "cloth"],
    ].forEach(([y, s, role]) =>
      k.cut(
        role,
        [
          [-0.1 * s, y - 0.06],
          [0.28 * s, y - 0.06],
          [0.37 * s, y],
          [0.28 * s, y + 0.06],
          [-0.1 * s, y + 0.06],
        ],
        0.045,
        0.03,
      ),
    );
  },
  // Rooms
  window(k) {
    // A piece of wall with a lit window and a sill.
    k.box("stone", 0, 0, 0, 0.8, 0.14, 0.12);
    k.box("stone", 0, 0.82, 0, 0.8, 0.16, 0.12);
    for (const s of [-1, 1]) k.box("stone", s * 0.35, 0.14, 0, 0.1, 0.68, 0.12);
    for (const [x, y] of [
      [-0.15, 0.15],
      [0.15, 0.15],
      [-0.15, 0.5],
      [0.15, 0.5],
    ])
      k.box("glow", x, y, 0, 0.27, 0.31, 0.02);
    k.box("pale", 0, 0.14, 0.02, 0.03, 0.68, 0.05);
    k.box("pale", 0, 0.465, 0.02, 0.6, 0.03, 0.05);
    k.box("plank", 0, 0.12, 0.09, 0.72, 0.035, 0.14);
    for (const x of [-0.2, 0.2]) {
      k.turn(
        "cloth",
        x,
        0.155,
        0.1,
        [
          [0.035, 0],
          [0.05, 0.07],
        ],
        7,
      );
      k.ball("leaf", x, 0.27, 0.1, 0.06, { n: 6 });
    }
  },
  door(k) {
    // It stands a little open and light falls out.
    k.box("stone", 0, 0, 0.05, 0.7, 0.06, 0.4);
    for (const s of [-1, 1]) k.box("wood", s * 0.27, 0.06, 0, 0.08, 0.84, 0.13);
    k.box("wood", 0, 0.88, 0, 0.66, 0.09, 0.15);
    k.box("glow", 0, 0.06, -0.03, 0.46, 0.82, 0.02);
    k.put(-0.23, 0.06, 0.02, { ry: -0.95 }, () => {
      k.box("cloth", 0.22, 0, 0, 0.44, 0.81, 0.04);
      k.box("dark", 0.22, 0.12, 0.022, 0.3, 0.26, 0.012);
      k.box("dark", 0.22, 0.46, 0.022, 0.3, 0.26, 0.012);
      k.ball("brass", 0.4, 0.42, 0.05, 0.03, { n: 6 });
    });
  },
  ladder(k) {
    for (const s of [-1, 1])
      k.rod(
        "wood",
        [
          [s * 0.17, 0, 0.18],
          [s * 0.13, 1, -0.12],
        ],
        0.024,
      );
    for (let i = 1; i < 8; i++) {
      const u = i / 8;
      k.rod(
        "plank",
        [
          [-0.17 + 0.04 * u, u, 0.18 - 0.3 * u],
          [0.17 - 0.04 * u, u, 0.18 - 0.3 * u],
        ],
        0.018,
      );
    }
    for (const s of [-1, 1])
      k.rod(
        "wood",
        [
          [s * 0.13, 1, -0.12],
          [s * 0.18, 0, -0.34],
        ],
        0.02,
      );
  },
  cage(k) {
    k.box("stone", 0, 0, 0, 0.8, 0.07, 0.6);
    k.box("dark", 0, 0.86, 0, 0.8, 0.07, 0.6);
    for (let i = 0; i < 6; i++)
      for (const z of [-0.26, 0.26])
        k.rod(
          "metal",
          [
            [-0.35 + i * 0.14, 0.07, z],
            [-0.35 + i * 0.14, 0.86, z],
          ],
          0.017,
          5,
        );
    for (const s of [-1, 1])
      for (const z of [-0.09, 0.09])
        k.rod(
          "metal",
          [
            [s * 0.35, 0.07, z],
            [s * 0.35, 0.86, z],
          ],
          0.017,
          5,
        );
    k.box("brass", 0.07, 0.38, 0.28, 0.12, 0.13, 0.05);
  },
  grave(k) {
    k.box("leaf", 0, 0, 0.12, 0.74, 0.05, 0.74, { in: 0.92 });
    k.box("stone", 0, 0.03, -0.12, 0.56, 0.1, 0.2);
    k.cut(
      "stone",
      [[-0.22, 0.13], [0.22, 0.13], ...arc(0, 0.56, 0.22, 0, PI, 8)],
      -0.12,
      0.12,
    );
    k.box("dark", 0, 0.44, -0.055, 0.045, 0.22, 0.01);
    k.box("dark", 0, 0.55, -0.055, 0.15, 0.04, 0.01);
    k.ball("cloth", 0.17, 0.12, 0.12, 0.05, { n: 6 });
    k.ball("pale", 0.09, 0.11, 0.18, 0.045, { n: 6 });
  },
  cradle(k) {
    for (const z of [-0.22, 0.22])
      k.loop("wood", 0, 0.46, z, 0.44, 0.026, {
        from: -PI * 0.8,
        to: -PI * 0.2,
        n: 8,
      });
    k.box("plank", 0, 0.12, 0, 0.5, 0.32, 0.56, { in: 1.25, deep: 1.1 });
    k.box("pale", 0, 0.42, 0, 0.56, 0.08, 0.54);
    k.box("weave", 0, 0.47, 0.1, 0.58, 0.05, 0.36);
    k.cut(
      "plank",
      [[-0.31, 0.44], [0.31, 0.44], ...arc(0, 0.6, 0.28, 0, PI, 7)],
      -0.3,
      0.05,
    );
  },
  frame(k) {
    // A picture on an easel.
    for (const s of [-1, 1])
      k.rod(
        "wood",
        [
          [s * 0.3, 0, 0.1],
          [s * 0.05, 1, -0.06],
        ],
        0.022,
      );
    k.rod(
      "wood",
      [
        [0, 0, -0.34],
        [0, 0.9, -0.06],
      ],
      0.02,
    );
    k.box("wood", 0, 0.24, 0.08, 0.56, 0.04, 0.08);
    k.put(0, 0.28, 0.06, { rx: -0.14 }, () => {
      k.box("brass", 0, 0, 0, 0.62, 0.5, 0.045);
      k.box("weave", 0, 0.05, 0.024, 0.5, 0.4, 0.01);
      k.cut(
        "leaf",
        [
          [-0.25, 0.05],
          [0.25, 0.05],
          [0.25, 0.14],
          [0.08, 0.25],
          [-0.06, 0.15],
          [-0.25, 0.2],
        ],
        0.034,
        0.008,
      );
      k.turn(
        "glow",
        0.11,
        0.35,
        0.025,
        [
          [0.001, 0],
          [0.001, 0.001],
        ],
        5,
      );
      k.put(0.12, 0.35, 0.03, { rx: PI / 2 }, () =>
        k.turn(
          "pale",
          0,
          0,
          0,
          [
            [0.045, 0],
            [0.045, 0.012],
          ],
          9,
        ),
      );
    });
  },
  // Machines of sound
  mic(k) {
    k.turn(
      "dark",
      0,
      0,
      0,
      [
        [0.2, 0],
        [0.19, 0.04],
        [0.03, 0.06],
      ],
      12,
    );
    k.rod(
      "metal",
      [
        [0, 0.05, 0],
        [0, 0.72, 0],
      ],
      0.018,
    );
    k.put(0, 0.72, 0, { rx: 0.5 }, () => {
      k.turn(
        "dark",
        0,
        0,
        0,
        [
          [0.03, 0],
          [0.05, 0.16],
        ],
        8,
      );
      k.turn(
        "brass",
        0,
        0.15,
        0,
        [
          [0.07, 0],
          [0.07, 0.03],
        ],
        10,
      );
      k.ball("metal", 0, 0.24, 0, 0.085);
    });
  },
  guitar(k) {
    for (const s of [-1, 1])
      k.rod(
        "dark",
        [
          [s * 0.2, 0, 0.16],
          [s * 0.1, 0.1, 0.08],
          [0, 0.34, -0.1],
          [0, 0, -0.26],
        ],
        0.016,
        5,
      );
    k.put(0, 0.05, 0.02, { rx: -0.16 }, () => fiddle(k, 0.145));
  },
  violin(k) {
    foot(k, 0.34, 0.3);
    k.rod(
      "dark",
      [
        [0, 0.04, -0.1],
        [0, 0.44, -0.09],
      ],
      0.018,
    );
    k.put(0, 0.08, 0, { rx: -0.1, s: 0.92 }, () => fiddle(k, 0.165));
    k.rod(
      "plank",
      [
        [0.2, 0.05, 0.12],
        [0.34, 0.86, -0.02],
      ],
      0.011,
      4,
    );
  },
  piano(k) {
    k.cut(
      "dark",
      [
        [-0.44, 0.32],
        [0.44, 0.32],
        [0.44, 0.44],
        [-0.44, 0.44],
      ],
      0.26,
      0.1,
    );
    // Body seen from above, laid flat.
    k.put(0, 0.32, -0.02, { rx: PI / 2 }, () =>
      k.cut(
        "dark",
        [
          [-0.44, 0.22],
          [0.44, 0.22],
          [0.44, 0.02],
          [0.24, -0.16],
          [0.12, -0.44],
          [-0.12, -0.5],
          [-0.38, -0.42],
          [-0.44, -0.2],
        ],
        0.0,
        0.17,
      ),
    );
    k.put(0, 0.42, -0.02, { rz: 0.0 }, () => {
      k.put(-0.44, 0, 0, { rz: 0.62 }, () =>
        k.put(0.44, 0, 0, { rx: PI / 2 }, () =>
          k.cut(
            "wood",
            [
              [-0.44, 0.1],
              [0.4, 0.1],
              [0.4, 0.0],
              [0.22, -0.16],
              [0.1, -0.44],
              [-0.12, -0.5],
              [-0.38, -0.42],
              [-0.44, -0.2],
            ],
            0,
            0.02,
          ),
        ),
      );
    });
    k.box("pale", 0, 0.36, 0.33, 0.8, 0.04, 0.13);
    for (let i = 0; i < 10; i++)
      k.box("dark", -0.36 + i * 0.08, 0.4, 0.31, 0.03, 0.02, 0.08);
    for (const [x, z] of [
      [-0.36, 0.2],
      [0.36, 0.2],
      [-0.1, -0.38],
    ])
      k.turn(
        "dark",
        x,
        0,
        z,
        [
          [0.03, 0],
          [0.045, 0.26],
        ],
        7,
      );
    k.box("cloth", 0, 0.18, 0.56, 0.36, 0.06, 0.16);
    for (const s of [-1, 1]) k.box("dark", s * 0.14, 0, 0.56, 0.03, 0.18, 0.12);
  },
  drums(k) {
    k.put(0, 0.27, 0.02, { rx: PI / 2 }, () => {
      k.turn(
        ["brass", "cloth", "brass"],
        0,
        -0.17,
        0,
        [
          [0.27, 0],
          [0.27, 0.04],
          [0.27, 0.3],
          [0.27, 0.34],
        ],
        16,
      );
      k.turn(
        "pale",
        0,
        0.171,
        0,
        [
          [0.24, 0],
          [0.24, 0.006],
        ],
        16,
      );
    });
    for (const [x, y, z, r, h] of [
      [-0.2, 0.52, -0.02, 0.13, 0.15],
      [0.17, 0.52, -0.02, 0.14, 0.17],
      [0.44, 0.16, 0.06, 0.16, 0.24],
      [-0.42, 0.28, 0.08, 0.14, 0.11],
    ]) {
      k.turn(
        ["cloth", "brass"],
        x,
        y,
        z,
        [
          [r, 0],
          [r, h * 0.85],
          [r * 1.03, h],
        ],
        12,
      );
      k.turn(
        "pale",
        x,
        y + h,
        z,
        [
          [r * 0.95, 0],
          [r * 0.95, 0.008],
        ],
        12,
      );
      if (y < 0.4)
        k.rod(
          "metal",
          [
            [x, 0, z],
            [x, y, z],
          ],
          0.018,
          5,
        );
    }
    for (const [x, z, y] of [
      [-0.5, -0.18, 0.88],
      [0.52, -0.16, 0.94],
    ]) {
      k.rod(
        "metal",
        [
          [x, 0, z],
          [x, y, z],
        ],
        0.013,
        5,
      );
      k.put(x, y, z, { rz: x < 0 ? -0.2 : 0.2, rx: 0.15 }, () =>
        k.turn(
          "brass",
          0,
          0,
          0,
          [
            [0.18, 0],
            [0.03, 0.03],
          ],
          14,
        ),
      );
    }
  },
  gramophone(k) {
    k.box("wood", 0, 0, 0, 0.56, 0.2, 0.52);
    k.turn(
      "dark",
      0,
      0.2,
      0.02,
      [
        [0.23, 0],
        [0.23, 0.025],
      ],
      18,
    );
    k.turn(
      "cloth",
      0,
      0.226,
      0.02,
      [
        [0.07, 0],
        [0.07, 0.008],
      ],
      10,
    );
    k.rod(
      "brass",
      [
        [0.2, 0.2, -0.2],
        [0.2, 0.4, -0.2],
        [0.12, 0.48, -0.16],
      ],
      0.022,
    );
    k.put(0.12, 0.46, -0.16, { rx: 0.7, rz: 0.35 }, () =>
      k.turn(
        "brass",
        0,
        0,
        0,
        [
          [0.03, 0],
          [0.05, 0.14],
          [0.13, 0.3],
          [0.3, 0.44],
          [0.28, 0.44],
          [0.1, 0.27],
          [0.02, 0.1],
        ],
        12,
      ),
    );
  },
  headset(k) {
    foot(k, 0.4, 0.34);
    k.rod(
      "wood",
      [
        [0, 0, 0],
        [0, 0.78, 0],
      ],
      0.035,
    );
    k.loop("dark", 0, 0.5, 0, 0.32, 0.035, { from: -0.1, to: PI + 0.1, n: 14 });
    for (const s of [-1, 1])
      k.put(s * 0.31, 0.4, 0, { rz: PI / 2 }, () =>
        k.turn(
          ["dark", "cloth"],
          0,
          -0.06,
          0,
          [
            [0.13, 0],
            [0.15, 0.07],
            [0.13, 0.12],
          ],
          12,
        ),
      );
  },
  // Things that travel
  plane(k) {
    // On a stand, like a model of one.
    foot(k, 0.34, 0.3);
    k.rod(
      "metal",
      [
        [0, 0.04, 0],
        [0, 0.42, 0],
      ],
      0.02,
    );
    k.put(0, 0.5, 0, { rz: 0.2 }, () => {
      k.put(0, 0, 0, { rz: -PI / 2 }, () =>
        k.turn(
          "pale",
          0,
          -0.5,
          0,
          [
            [0.02, 0],
            [0.06, 0.1],
            [0.085, 0.4],
            [0.085, 0.8],
            [0.05, 0.95],
            [0.01, 1],
          ],
          10,
        ),
      );
      k.put(0, -0.02, 0, { rx: PI / 2 }, () => {
        k.cut(
          "cloth",
          [
            [0.1, 0],
            [-0.12, -0.52],
            [-0.2, -0.52],
            [-0.1, 0],
            [-0.2, 0.52],
            [-0.12, 0.52],
          ],
          0,
          0.022,
        );
        k.cut(
          "cloth",
          [
            [-0.38, 0],
            [-0.47, -0.2],
            [-0.52, -0.2],
            [-0.48, 0],
            [-0.52, 0.2],
            [-0.47, 0.2],
          ],
          0,
          0.02,
        );
      });
      k.cut(
        "weave",
        [
          [-0.36, 0.05],
          [-0.5, 0.26],
          [-0.55, 0.26],
          [-0.49, 0.03],
        ],
        0,
        0.022,
      );
    });
  },
  bus(k) {
    k.box("cloth", 0, 0.1, 0, 1, 0.34, 0.32, { in: 0.98 });
    for (const z of [-0.158, 0.158])
      for (let i = 0; i < 5; i++)
        k.box("glow", -0.36 + i * 0.18, 0.26, z, 0.14, 0.12, 0.012);
    k.box("pale", 0, 0.44, 0, 0.97, 0.035, 0.3);
    k.box("glow", 0.496, 0.24, 0, 0.012, 0.15, 0.26);
    for (const x of [-0.3, 0.3])
      for (const z of [-0.14, 0.14]) wheel(k, x, 0.09, z, 0.09);
  },
  bike(k) {
    for (const x of [-0.3, 0.3]) {
      k.loop("dark", x, 0.22, 0, 0.2, 0.022, { n: 18 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI;
        k.rod(
          "metal",
          [
            [x - Math.cos(a) * 0.2, 0.22 - Math.sin(a) * 0.2, 0],
            [x + Math.cos(a) * 0.2, 0.22 + Math.sin(a) * 0.2, 0],
          ],
          0.005,
          4,
        );
      }
    }
    const f = (a, b) => k.rod("cloth", [a, b], 0.02);
    f([-0.3, 0.22, 0], [-0.1, 0.5, 0]);
    f([-0.3, 0.22, 0], [0.0, 0.22, 0]);
    f([0, 0.22, 0], [-0.11, 0.55, 0]);
    f([0, 0.22, 0], [0.2, 0.52, 0]);
    f([-0.1, 0.5, 0], [0.2, 0.52, 0]);
    f([0.18, 0.6, 0], [0.3, 0.22, 0]);
    k.box("dark", -0.12, 0.55, 0, 0.17, 0.035, 0.07);
    k.rod(
      "metal",
      [
        [0.18, 0.6, -0.14],
        [0.18, 0.64, 0],
        [0.18, 0.6, 0.14],
      ],
      0.015,
      5,
    );
    k.rod(
      "metal",
      [
        [-0.05, 0.22, 0.02],
        [-0.02, 0, 0.12],
      ],
      0.012,
      4,
    );
  },
  suitcase(k) {
    k.box("wood", 0, 0.03, 0, 0.7, 0.46, 0.24);
    for (const x of [-0.2, 0.2])
      k.box("dark", x, 0.028, 0, 0.055, 0.466, 0.247);
    k.box("brass", 0, 0.34, 0.12, 0.1, 0.06, 0.02);
    k.loop("dark", 0, 0.49, 0, 0.09, 0.018, { from: 0, to: PI, n: 7 });
    k.put(0.02, 0.6, 0, {}, () => {});
    k.box("weave", 0.36, 0, 0.18, 0.4, 0.28, 0.2);
    k.loop("dark", 0.36, 0.28, 0.18, 0.06, 0.014, { from: 0, to: PI, n: 6 });
  },
  balloonship(k) {
    // A hot air balloon, held by a rope.
    const n = 12;
    k.turn(
      ["cloth", "cloth", "pale", "cloth", "weave", "cloth"],
      0,
      0.36,
      0,
      [
        [0.07, 0],
        [0.17, 0.12],
        [0.27, 0.27],
        [0.29, 0.4],
        [0.2, 0.56],
        [0.06, 0.63],
        [0.01, 0.64],
      ],
      n,
    );
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      k.rod(
        "pale",
        [
          [Math.cos(a) * 0.07, 0.37, Math.sin(a) * 0.07],
          [Math.cos(a) * 0.06, 0.22, Math.sin(a) * 0.06],
        ],
        0.006,
        4,
      );
    }
    k.box("plank", 0, 0.1, 0, 0.14, 0.13, 0.14, { in: 1.12 });
    k.box("glow", 0, 0.3, 0, 0.03, 0.04, 0.03);
    k.rod(
      "pale",
      [
        [0, 0.1, 0],
        [0.1, 0, 0.05],
      ],
      0.006,
      4,
    );
    k.box("stone", 0.1, 0, 0.05, 0.08, 0.04, 0.08);
  },
  // Outside
  balloons(k) {
    k.box("wood", 0, 0, 0, 0.2, 0.1, 0.2);
    [
      [-0.2, 0.68, 0, "cloth"],
      [0.02, 0.82, -0.05, "weave"],
      [0.22, 0.66, 0.03, "brass"],
      [-0.03, 0.6, 0.12, "pale"],
    ].forEach(([x, y, z, role]) => {
      k.ball(role, x, y, z, 0.13, { tall: 1.2, n: 9 });
      k.rod(
        "pale",
        [
          [x, y - 0.15, z],
          [0, 0.1, 0],
        ],
        0.005,
        4,
      );
    });
  },
  kite(k) {
    k.box("stone", 0, 0, 0, 0.16, 0.06, 0.16);
    k.rod(
      "wood",
      [
        [0, 0.04, 0],
        [0.12, 0.6, 0],
      ],
      0.014,
      5,
    );
    k.put(0.14, 0.66, 0, { rz: -0.35, rx: -0.3 }, () => {
      k.cut(
        "cloth",
        [
          [0, 0.32],
          [-0.2, 0],
          [0, -0.26],
        ],
        0,
        0.014,
      );
      k.cut(
        "weave",
        [
          [0, 0.32],
          [0, -0.26],
          [0.2, 0],
        ],
        0,
        0.014,
      );
      for (let i = 1; i < 4; i++)
        k.cut(
          "pale",
          [
            [-0.05 + 0.04 * i, -0.28 - i * 0.08],
            [0.05 + 0.04 * i, -0.25 - i * 0.08],
            [0.04 * i, -0.3 - i * 0.08],
          ],
          0,
          0.012,
        );
    });
  },
  gift(k) {
    k.box("cloth", -0.1, 0, 0, 0.5, 0.4, 0.46);
    k.box("cloth", -0.1, 0.4, 0, 0.55, 0.09, 0.51);
    k.box("pale", -0.1, 0.0, 0, 0.09, 0.494, 0.514);
    k.box("pale", -0.1, 0.0, 0, 0.554, 0.494, 0.08);
    for (const s of [-1, 1])
      k.put(-0.1, 0.5, 0, { rz: s * 0.7 }, () =>
        k.loop("pale", 0, 0.1, 0, 0.09, 0.025, { n: 8, tall: 1 }),
      );
    k.box("weave", 0.32, 0, 0.12, 0.28, 0.24, 0.28);
    k.box("brass", 0.32, 0, 0.12, 0.05, 0.245, 0.285);
  },
  lantern(k) {
    k.box("dark", 0, 0, 0, 0.42, 0.06, 0.42);
    k.box("glow", 0, 0.08, 0, 0.26, 0.42, 0.26);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        k.rod(
          "dark",
          [
            [x * 0.17, 0.05, z * 0.17],
            [x * 0.17, 0.54, z * 0.17],
          ],
          0.02,
          4,
        );
    k.turn(
      "dark",
      0,
      0.53,
      0,
      [
        [0.29, 0],
        [0.12, 0.15],
        [0.1, 0.22],
      ],
      4,
    );
    k.loop("metal", 0, 0.8, 0, 0.09, 0.016, { n: 10 });
  },
  streetlight(k) {
    k.turn(
      "dark",
      0,
      0,
      0,
      [
        [0.09, 0],
        [0.04, 0.07],
        [0.028, 0.7],
      ],
      8,
    );
    k.turn(
      "glow",
      0,
      0.72,
      0,
      [
        [0.05, 0],
        [0.085, 0.14],
      ],
      6,
    );
    k.turn(
      "dark",
      0,
      0.86,
      0,
      [
        [0.12, 0],
        [0.02, 0.09],
        [0.01, 0.13],
      ],
      6,
    );
  },
  bulb(k) {
    foot(k, 0.36, 0.36);
    k.turn(
      "metal",
      0,
      0.05,
      0,
      [
        [0.11, 0],
        [0.1, 0.18],
      ],
      10,
    );
    k.turn(
      "glow",
      0,
      0.23,
      0,
      [
        [0.09, 0],
        [0.2, 0.2],
        [0.23, 0.36],
        [0.17, 0.52],
        [0.02, 0.6],
      ],
      12,
    );
  },
  billboard(k) {
    for (const s of [-1, 1])
      k.rod(
        "dark",
        [
          [s * 0.3, 0, 0],
          [s * 0.3, 0.42, 0],
        ],
        0.025,
      );
    k.box("dark", 0, 0.4, 0, 1, 0.5, 0.07);
    for (const [x, y, w, h] of [
      [-0.24, 0.62, 0.36, 0.2],
      [-0.24, 0.47, 0.36, 0.08],
      [0.22, 0.47, 0.38, 0.35],
    ])
      k.box("glow", x, y, 0.036, w, h, 0.012);
    k.box("metal", 0, 0.9, 0.05, 1, 0.025, 0.06);
  },
  irontower(k) {
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        k.rod(
          "metal",
          [
            [x * 0.24, 0, z * 0.24],
            [x * 0.12, 0.3, z * 0.12],
            [x * 0.05, 0.62, z * 0.05],
            [0, 0.96, 0],
          ],
          [0.03, 0.022, 0.018, 0.008],
          4,
        );
    for (const [y, w] of [
      [0.28, 0.32],
      [0.56, 0.18],
    ])
      k.box("dark", 0, y, 0, w, 0.03, w);
    for (const s of [-1, 1]) {
      k.loop("metal", 0, 0, s * 0.235, 0.19, 0.014, {
        from: 0,
        to: PI,
        n: 9,
        m: 4,
      });
      for (const [y0, y1, a, b] of [
        [0.3, 0.45, 0.115, 0.08],
        [0.45, 0.6, 0.085, 0.055],
      ])
        for (const f of [-1, 1])
          k.rod(
            "metal",
            [
              [f * a, y0, s * a],
              [-f * b, y1, s * b],
            ],
            0.01,
            4,
          );
    }
    k.rod(
      "metal",
      [
        [0, 0.92, 0],
        [0, 1.04, 0],
      ],
      0.008,
      4,
    );
  },
  ferris(k) {
    for (const s of [-1, 1])
      for (const z of [-0.09, 0.09])
        k.rod(
          "metal",
          [
            [s * 0.26, 0, z * 1.6],
            [0, 0.54, z],
          ],
          0.02,
          5,
        );
    for (const z of [-0.06, 0.06])
      k.loop("pale", 0, 0.54, z, 0.4, 0.014, { n: 20, m: 4 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU,
        x = Math.cos(a) * 0.4,
        y = 0.54 + Math.sin(a) * 0.4;
      k.rod(
        "metal",
        [
          [0, 0.54, 0],
          [x, y, 0],
        ],
        0.009,
        4,
      );
      k.box(
        ["cloth", "weave", "brass"][i % 3],
        x,
        y - 0.1,
        0,
        0.09,
        0.07,
        0.13,
      );
      k.box("glow", x, y - 0.012, 0, 0.022, 0.022, 0.15);
    }
    k.put(0, 0.54, 0, { rx: PI / 2 }, () =>
      k.turn(
        "brass",
        0,
        -0.1,
        0,
        [
          [0.05, 0],
          [0.05, 0.2],
        ],
        9,
      ),
    );
    k.box("wood", 0, 0, 0, 0.5, 0.05, 0.44);
  },
  // ---- Landmarks
  skyrocket(k) {
    k.turn(
      ["dark", "pale", "pale", "cloth", "pale", "cloth"],
      0,
      0.12,
      0,
      [
        [0.09, 0],
        [0.13, 0.05],
        [0.17, 0.24],
        [0.165, 0.44],
        [0.15, 0.52],
        [0.11, 0.66],
        [0.002, 0.88],
      ],
      12,
    );
    for (let i = 0; i < 4; i++)
      k.put(0, 0, 0, { ry: (i * PI) / 2 + PI / 4 }, () =>
        k.cut(
          "cloth",
          [
            [0.12, 0.2],
            [0.34, 0],
            [0.34, 0.16],
            [0.155, 0.44],
          ],
          0,
          0.03,
        ),
      );
    for (const a of [0, 1])
      k.put(0, 0.5, 0, { ry: a * PI }, () => {
        k.ball("brass", 0, 0, 0.14, 0.066, { flat: 0.5 });
        k.ball("glow", 0, 0, 0.155, 0.05, { flat: 0.6 });
      });
  },
  joystick(k) {
    k.box("dark", 0, 0, 0, 0.66, 0.16, 0.56, { in: 0.9, top: "weave" });
    k.turn("dark", 0, 0.16, 0, [
      [0.15, 0],
      [0.09, 0.07],
    ]);
    k.rod(
      "metal",
      [
        [0, 0.2, 0],
        [0.06, 0.72, 0],
      ],
      0.045,
      8,
    );
    k.ball("cloth", 0.07, 0.82, 0, 0.17, { n: 12 });
    for (const [x, own] of [
      [-0.2, "glow"],
      [0.22, "brass"],
    ])
      k.turn(own, x, 0.16, 0.16, [
        [0.055, 0],
        [0.05, 0.035],
      ]);
  },
  archway(k) {
    for (const s of [-1, 1]) {
      k.box("stone", s * 0.36, 0, 0, 0.22, 0.09, 0.3, { in: 0.9 });
      k.box("pale", s * 0.36, 0.09, 0, 0.15, 0.44, 0.21, { in: 0.94 });
      k.box("stone", s * 0.36, 0.52, 0, 0.2, 0.05, 0.26);
    }
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * PI;
      k.put(Math.cos(a) * 0.355, 0.57 + Math.sin(a) * 0.33, 0, { rz: a }, () =>
        k.box(i % 2 ? "stone" : "pale", 0, -0.066, 0, 0.15, 0.132, 0.21),
      );
    }
    k.box("stone", 0, 0.84, 0, 0.12, 0.17, 0.27, { in: 1.15 });
  },
  blossomtree(k) {
    k.rod(
      "wood",
      [
        [0.04, 0, 0],
        [-0.03, 0.2, 0],
        [0.03, 0.4, 0.01],
        [0, 0.6, 0],
      ],
      [0.075, 0.055, 0.045, 0.03],
    );
    for (const [x, y, z] of [
      [-0.26, 0.54, 0.06],
      [0.28, 0.56, -0.02],
      [0.1, 0.6, 0.2],
    ])
      k.rod(
        "wood",
        [
          [0, 0.34, 0],
          [x * 0.6, 0.46, z * 0.6],
          [x, y, z],
        ],
        [0.035, 0.026, 0.018],
      );
    for (const [x, y, z, r] of [
      [0, 0.8, 0, 0.21],
      [-0.27, 0.64, 0.05, 0.18],
      [0.29, 0.66, -0.02, 0.18],
      [0.1, 0.63, 0.2, 0.15],
      [-0.1, 0.65, -0.2, 0.16],
      [0.17, 0.82, 0.04, 0.15],
      [-0.17, 0.8, 0.06, 0.15],
    ])
      k.ball("bloom", x, y, z, r, { n: 9, tall: 0.8 });
  },
  beacon(k) {
    k.turn(
      "stone",
      0,
      0,
      0,
      [
        [0.26, 0],
        [0.2, 0.08],
      ],
      9,
    );
    k.turn(
      ["pale", "cloth", "pale", "cloth"],
      0,
      0.08,
      0,
      [
        [0.15, 0],
        [0.135, 0.16],
        [0.12, 0.32],
        [0.105, 0.48],
        [0.092, 0.62],
      ],
      12,
    );
    k.turn(
      "dark",
      0,
      0.7,
      0,
      [
        [0.14, 0],
        [0.14, 0.03],
      ],
      12,
    );
    k.turn(
      "glow",
      0,
      0.73,
      0,
      [
        [0.07, 0],
        [0.07, 0.12],
      ],
      10,
    );
    k.turn(
      "dark",
      0,
      0.85,
      0,
      [
        [0.11, 0],
        [0.01, 0.12],
      ],
      10,
    );
  },
  globe(k) {
    k.turn(
      "wood",
      0,
      0,
      0,
      [
        [0.2, 0],
        [0.18, 0.05],
        [0.05, 0.08],
        [0.04, 0.24],
      ],
      10,
    );
    k.loop("brass", 0, 0.58, 0, 0.36, 0.02, {
      from: -PI * 0.56,
      to: PI * 0.44,
      n: 14,
    });
    k.ball("weave", 0, 0.58, 0, 0.31, { n: 14 });
    for (const [a, y, r] of [
      [0.4, 0.66, 0.15],
      [1.6, 0.5, 0.13],
      [2.6, 0.7, 0.12],
      [4.2, 0.6, 0.16],
    ])
      k.ball("leaf", Math.cos(a) * 0.2, y, Math.sin(a) * 0.2, r, { n: 7 });
  },
  telescope(k) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5;
      k.rod(
        "wood",
        [
          [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3],
          [0, 0.54, 0],
        ],
        0.022,
        5,
      );
    }
    k.put(0, 0.58, 0, { rz: -0.95 }, () => {
      k.turn(
        ["brass", "dark", "brass", "dark", "brass"],
        0,
        -0.36,
        0,
        [
          [0.045, 0],
          [0.045, 0.12],
          [0.06, 0.13],
          [0.06, 0.42],
          [0.085, 0.44],
          [0.085, 0.8],
        ],
        10,
      );
    });
  },
  camera(k) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5;
      k.rod(
        "wood",
        [
          [Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28],
          [0, 0.56, 0],
        ],
        0.02,
        5,
      );
    }
    k.box("dark", 0, 0.55, 0, 0.42, 0.3, 0.2);
    k.box("wood", 0, 0.61, 0.002, 0.424, 0.13, 0.204);
    k.put(0, 0.7, 0.1, { rx: PI / 2 }, () => {
      k.turn(
        ["metal", "dark"],
        0,
        0,
        0,
        [
          [0.11, 0],
          [0.11, 0.09],
          [0.095, 0.15],
        ],
        12,
      );
      k.turn(
        "glass",
        0,
        0.15,
        0,
        [
          [0.07, 0],
          [0.02, 0.02],
        ],
        10,
      );
    });
    k.box("metal", -0.11, 0.85, 0, 0.12, 0.05, 0.1);
    k.box("glow", 0.12, 0.85, 0.02, 0.12, 0.07, 0.08);
  },
  phone(k) {
    // A telephone box with a light in it.
    k.box("dark", 0, 0, 0, 0.44, 0.05, 0.44);
    k.box("cloth", 0, 0.88, 0, 0.46, 0.09, 0.46, { in: 0.9 });
    k.box("pale", 0, 0.83, 0, 0.44, 0.05, 0.44);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        k.box("cloth", x * 0.18, 0.05, z * 0.18, 0.055, 0.8, 0.055);
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) {
        k.box("cloth", 0, 0.05 + i * 0.2, s * 0.18, 0.32, 0.03, 0.04);
        k.box("cloth", s * 0.18, 0.05 + i * 0.2, 0, 0.04, 0.03, 0.32);
      }
    k.box("glow", 0, 0.08, 0, 0.3, 0.74, 0.3);
    k.box("dark", 0.0, 0.36, 0.155, 0.13, 0.2, 0.02);
  },
  bottles(k) {
    k.box("plank", 0, 0, 0, 0.8, 0.08, 0.44);
    for (const [x, z, s, role] of [
      [-0.2, 0, 1, "leaf"],
      [0.06, -0.05, 0.86, "cloth"],
    ])
      k.put(x, 0.08, z, { s }, () => {
        k.turn(
          role,
          0,
          0,
          0,
          [
            [0.115, 0],
            [0.12, 0.42],
            [0.045, 0.58],
            [0.04, 0.8],
            [0.05, 0.82],
          ],
          10,
        );
        k.turn(
          "pale",
          0,
          0.14,
          0,
          [
            [0.123, 0],
            [0.123, 0.18],
          ],
          10,
        );
      });
    k.turn(
      "glass",
      0.28,
      0.08,
      0.06,
      [
        [0.08, 0],
        [0.012, 0.025],
        [0.012, 0.16],
        [0.085, 0.24],
        [0.075, 0.38],
      ],
      9,
    );
  },
  jars(k) {
    k.box("plank", 0, 0, 0, 0.86, 0.08, 0.4);
    [
      [-0.26, "cloth"],
      [0, "brass"],
      [0.26, "weave"],
    ].forEach(([x, role], i) => {
      k.turn(
        "glass",
        x,
        0.08,
        0,
        [
          [0.11, 0],
          [0.12, 0.05],
        ],
        9,
      );
      k.turn(
        role,
        x,
        0.12,
        0,
        [
          [0.115, 0],
          [0.12, 0.2 + 0.05 * i],
          [0.09, 0.26 + 0.05 * i],
        ],
        9,
      );
      k.turn(
        "dark",
        x,
        0.38 + 0.05 * i,
        0,
        [
          [0.085, 0],
          [0.085, 0.05],
        ],
        9,
      );
    });
  },
  fruit(k) {
    // A crate of fruit under a small awning.
    k.box("plank", 0, 0, 0, 0.8, 0.26, 0.42);
    for (let i = 0; i < 8; i++)
      k.ball(
        i % 3 ? "cloth" : "brass",
        -0.27 + (i % 4) * 0.18,
        0.3 + 0.02 * (i % 2),
        i < 4 ? -0.09 : 0.09,
        0.09,
        { n: 7 },
      );
    for (const s of [-1, 1])
      k.rod(
        "wood",
        [
          [s * 0.38, 0, -0.2],
          [s * 0.38, 0.78, -0.2],
        ],
        0.02,
        5,
      );
    for (let i = 0; i < 6; i++)
      k.put(-0.4 + i * 0.16, 0.76, -0.2, { rx: 0.5 }, () =>
        k.box(i % 2 ? "pale" : "cloth", 0, 0, 0.24, 0.16, 0.02, 0.5),
      );
  },
  birdpost(k) {
    k.rod(
      "wood",
      [
        [0, 0, 0],
        [0, 0.6, 0],
      ],
      0.04,
    );
    k.rod(
      "wood",
      [
        [-0.34, 0.52, 0],
        [0.34, 0.52, 0],
      ],
      0.024,
    );
    for (const [x, y, s, r] of [
      [-0.2, 0.54, 1, 0.4],
      [0.2, 0.54, 0.9, -2.6],
      [0, 0.6, 1.1, 0],
    ])
      k.put(x, y, 0, { ry: r, s }, () => {
        k.put(0, 0.1, 0, { rz: 0.5 }, () =>
          k.ball("dark", 0, 0, 0, 0.075, { tall: 1.5, n: 7 }),
        );
        k.ball("dark", -0.07, 0.21, 0, 0.05, { n: 7 });
        k.turn(
          "brass",
          -0.12,
          0.2,
          0,
          [
            [0.012, 0],
            [0.012, 0.02],
          ],
          4,
        );
        k.cut(
          "dark",
          [
            [0.05, 0.04],
            [0.2, -0.04],
            [0.18, -0.07],
            [0.03, 0],
          ],
          0,
          0.05,
        );
      });
  },
  hive(k) {
    for (const x of [-0.18, 0.18])
      for (const z of [-0.12, 0.12]) k.box("wood", x, 0, z, 0.04, 0.24, 0.04);
    k.box("plank", 0, 0.22, 0, 0.5, 0.04, 0.4);
    k.turn(
      "brass",
      0,
      0.26,
      0,
      [
        [0.2, 0],
        [0.24, 0.1],
        [0.21, 0.2],
        [0.23, 0.22],
        [0.17, 0.34],
        [0.18, 0.36],
        [0.06, 0.5],
      ],
      12,
    );
    k.box("dark", 0, 0.3, 0.215, 0.07, 0.06, 0.04);
  },
  gears(k) {
    foot(k, 0.7, 0.3);
    for (const [x, y, r, role, n] of [
      [-0.14, 0.44, 0.3, "metal", 10],
      [0.26, 0.62, 0.2, "brass", 8],
      [0.24, 0.22, 0.16, "dark", 7],
    ]) {
      k.put(x, y, 0, { rx: PI / 2 }, () => {
        k.turn(
          role,
          0,
          -0.05,
          0,
          [
            [r * 0.82, 0],
            [r * 0.82, 0.1],
          ],
          14,
        );
        k.turn(
          "dark",
          0,
          -0.06,
          0,
          [
            [r * 0.25, 0],
            [r * 0.25, 0.12],
          ],
          8,
        );
        for (let i = 0; i < n; i++)
          k.put(0, -0.05, 0, { ry: (i / n) * TAU }, () =>
            k.box(role, r * 0.88, 0, 0, r * 0.28, 0.1, r * 0.26),
          );
      });
    }
    for (const [x, y] of [
      [-0.14, 0.44],
      [0.26, 0.62],
    ])
      k.rod(
        "metal",
        [
          [x, 0, -0.08],
          [x, y, -0.08],
        ],
        0.025,
        5,
      );
  },
  cauldron(k) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.3;
      k.rod(
        "wood",
        [
          [Math.cos(a) * 0.4, 0.03, Math.sin(a) * 0.4],
          [0, 0.05, 0],
        ],
        0.04,
        5,
      );
    }
    k.box("glow", 0, 0.04, 0, 0.14, 0.07, 0.14, { in: 0.4 });
    k.turn(
      "dark",
      0,
      0.16,
      0,
      [
        [0.12, 0],
        [0.3, 0.12],
        [0.32, 0.28],
        [0.25, 0.42],
        [0.29, 0.46],
      ],
      12,
    );
    k.turn(
      "leaf",
      0,
      0.57,
      0,
      [
        [0.24, 0],
        [0.24, 0.02],
      ],
      12,
    );
  },
  altar(k) {
    k.box("stone", 0, 0, 0, 0.8, 0.12, 0.5);
    k.box("stone", 0, 0.12, 0, 0.56, 0.26, 0.32);
    k.box("cloth", 0, 0.37, 0, 0.24, 0.022, 0.36);
    for (const [x, h] of [
      [-0.21, 0.2],
      [0.21, 0.24],
      [-0.1, 0.13],
      [0.11, 0.15],
    ]) {
      k.turn(
        "pale",
        x,
        0.38,
        0,
        [
          [0.03, 0],
          [0.03, h],
        ],
        7,
      );
      k.turn(
        "glow",
        x,
        0.385 + h,
        0,
        [
          [0.017, 0],
          [0.002, 0.06],
        ],
        5,
      );
    }
  },
  weddingarch(k) {
    k.loop("pale", 0, 0.46, 0, 0.34, 0.03, { from: 0, to: PI, n: 12 });
    for (const s of [-1, 1])
      k.rod(
        "pale",
        [
          [s * 0.34, 0, 0],
          [s * 0.34, 0.46, 0],
        ],
        0.03,
      );
    for (let i = 0; i < 13; i++) {
      const a = (i / 12) * PI;
      k.ball(
        i % 3 ? "leaf" : "cloth",
        Math.cos(a) * 0.34,
        0.46 + Math.sin(a) * 0.34,
        0.02 * (i % 2),
        0.065,
        { n: 6 },
      );
    }
    for (const s of [-1, 1]) k.ball("leaf", s * 0.34, 0.07, 0, 0.1, { n: 7 });
    k.box("stone", 0, 0, 0, 0.6, 0.04, 0.4);
  },
  snowstack(k) {
    // Rolled snow with a scarf and a hat, and no face.
    k.ball("pale", 0, 0.22, 0, 0.27, { tall: 0.85, n: 12 });
    k.ball("pale", 0, 0.54, 0, 0.19, { n: 11 });
    k.ball("pale", 0, 0.79, 0, 0.135, { n: 10 });
    k.turn(
      "cloth",
      0,
      0.65,
      0,
      [
        [0.14, 0],
        [0.15, 0.05],
      ],
      10,
    );
    k.box("cloth", 0.09, 0.46, 0.14, 0.07, 0.2, 0.03);
    k.turn(
      "dark",
      0,
      0.88,
      0,
      [
        [0.17, 0],
        [0.17, 0.02],
        [0.1, 0.025],
        [0.1, 0.16],
      ],
      10,
    );
    for (const s of [-1, 1])
      k.rod(
        "wood",
        [
          [s * 0.16, 0.58, 0],
          [s * 0.42, 0.72, 0.02],
        ],
        0.014,
        4,
      );
  },
  sunflowers(k) {
    k.box("wood", 0, 0, 0, 0.6, 0.12, 0.3);
    for (const [x, h, r] of [
      [-0.18, 0.66, 0.15],
      [0.06, 0.86, 0.17],
      [0.24, 0.55, 0.13],
    ]) {
      k.rod(
        "leaf",
        [
          [x, 0.1, 0],
          [x * 1.1, h, 0],
        ],
        0.018,
        5,
      );
      k.put(x, h * 0.5, 0.02, { rz: 0.7 }, () =>
        k.ball("leaf", 0.08, 0, 0, 0.08, { tall: 0.35, n: 6 }),
      );
      k.put(x * 1.1, h, 0.03, { rx: 1.25 }, () => {
        k.turn(
          "brass",
          0,
          0,
          0,
          [
            [r, 0],
            [r * 0.9, 0.025],
          ],
          11,
        );
        k.turn(
          "wood",
          0,
          0.02,
          0,
          [
            [r * 0.5, 0],
            [r * 0.4, 0.03],
          ],
          9,
        );
      });
    }
  },
  rosebush(k) {
    k.turn(
      "stone",
      0,
      0,
      0,
      [
        [0.2, 0],
        [0.26, 0.22],
      ],
      9,
    );
    for (const [x, z, h, r] of [
      [0, 0, 0.78, 0.12],
      [-0.17, 0.05, 0.58, 0.1],
      [0.18, 0.04, 0.62, 0.1],
      [0.05, 0.14, 0.44, 0.09],
    ]) {
      k.rod(
        "leaf",
        [
          [x * 0.3, 0.2, z * 0.3],
          [x, h, z],
        ],
        0.018,
        5,
      );
      k.turn(
        "cloth",
        x,
        h - 0.02,
        z,
        [
          [0.03, 0],
          [r, 0.07],
          [r * 0.85, 0.15],
          [r * 0.3, 0.13],
        ],
        7,
      );
    }
    for (const [x, y] of [
      [-0.1, 0.32],
      [0.12, 0.35],
      [0, 0.45],
    ])
      k.ball("leaf", x, y, 0.02, 0.09, { tall: 0.5, n: 6 });
  },
  sprout(k) {
    k.turn(
      ["cloth", "cloth"],
      0,
      0,
      0,
      [
        [0.18, 0],
        [0.24, 0.3],
        [0.25, 0.34],
      ],
      10,
    );
    k.turn(
      "wood",
      0,
      0.32,
      0,
      [
        [0.22, 0],
        [0.22, 0.02],
      ],
      10,
    );
    k.rod(
      "leaf",
      [
        [0, 0.32, 0],
        [0.02, 0.6, 0],
        [0, 0.78, 0],
      ],
      0.024,
      5,
    );
    for (const [s, y] of [
      [-1, 0.62],
      [1, 0.74],
    ])
      k.put(0, y, 0, { rz: s * 0.6 }, () =>
        k.ball("leaf", s * 0.14, 0, 0, 0.13, { tall: 0.3, n: 7 }),
      );
  },
  tornbanner(k) {
    for (const s of [-1, 1])
      k.rod(
        "wood",
        [
          [s * 0.42, 0, 0],
          [s * 0.42, 0.86, 0],
        ],
        0.026,
      );
    k.cut(
      "cloth",
      [
        [-0.42, 0.44],
        [-0.25, 0.4],
        [-0.1, 0.46],
        [0.06, 0.38],
        [0.2, 0.47],
        [0.42, 0.42],
        [0.42, 0.82],
        [-0.42, 0.82],
      ],
      0,
      0.02,
    );
    k.box("pale", 0, 0.58, 0.012, 0.5, 0.1, 0.01);
  },
  slot(k) {
    k.box("cloth", 0, 0, 0, 0.56, 0.42, 0.42);
    k.box("cloth", 0, 0.42, -0.04, 0.56, 0.42, 0.34, { in: 0.96 });
    k.box("pale", 0, 0.5, 0.128, 0.44, 0.2, 0.02);
    for (const x of [-0.14, 0, 0.14])
      k.box("glow", x, 0.53, 0.14, 0.11, 0.14, 0.01);
    k.turn(
      "brass",
      0,
      0.84,
      -0.04,
      [
        [0.2, 0],
        [0.12, 0.1],
      ],
      10,
    );
    k.rod(
      "metal",
      [
        [0.3, 0.4, 0],
        [0.37, 0.42, 0],
        [0.37, 0.66, 0],
      ],
      0.02,
      5,
    );
    k.ball("brass", 0.37, 0.69, 0, 0.045, { n: 7 });
    k.box("dark", 0, 0.2, 0.21, 0.34, 0.1, 0.02);
  },
  cards(k) {
    foot(k, 0.5, 0.34);
    [
      [-0.24, 0.35],
      [0, 0],
      [0.24, -0.35],
    ].forEach(([x, r], i) =>
      k.put(x * 0.5, 0.06, -0.03 + i * 0.03, { rz: r }, () => {
        k.box("pale", 0, 0, 0, 0.34, 0.52, 0.022);
        k.cut(
          i === 1 ? "cloth" : "dark",
          [
            [0, 0.16],
            [0.08, 0.27],
            [0, 0.38],
            [-0.08, 0.27],
          ],
          0.014,
          0.012,
        );
      }),
    );
  },
  puzzle(k) {
    const knob = arc(0.42, 0.21, 0.07, -PI * 0.7, PI * 0.7, 7),
      top = arc(0.21, 0.42, 0.07, -PI * 0.2, PI * 1.2, 7);
    const shape = [
      [0, 0],
      [0.42, 0],
      [0.42, 0.14],
      ...knob,
      [0.42, 0.28],
      [0.42, 0.42],
      [0.28, 0.42],
      ...top,
      [0.14, 0.42],
      [0, 0.42],
    ];
    k.box("stone", 0, 0, 0, 0.9, 0.05, 0.36);
    k.put(-0.4, 0.05, 0, {}, () => k.cut("weave", shape, 0, 0.1));
    k.put(0.18, 0.05, 0.02, { rz: 0.24 }, () => k.cut("brass", shape, 0, 0.1));
  },
  hourglass2(k) {
    for (const y of [0, 0.88])
      k.turn(
        "wood",
        0,
        y,
        0,
        [
          [0.27, 0],
          [0.27, 0.07],
        ],
        10,
      );
    k.turn(
      ["glass", "brass", "brass", "glass", "brass", "glass"],
      0,
      0.07,
      0,
      [
        [0.2, 0],
        [0.21, 0.02],
        [0.17, 0.2],
        [0.025, 0.4],
        [0.12, 0.56],
        [0.18, 0.62],
        [0.2, 0.81],
      ],
      12,
    );
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      k.rod(
        "wood",
        [
          [Math.cos(a) * 0.24, 0.05, Math.sin(a) * 0.24],
          [Math.cos(a) * 0.24, 0.9, Math.sin(a) * 0.24],
        ],
        0.02,
        5,
      );
    }
  },
  bowl(k) {
    k.turn(
      "wood",
      0,
      0,
      0,
      [
        [0.36, 0],
        [0.36, 0.05],
      ],
      14,
    );
    k.turn(
      "cloth",
      0,
      0.05,
      0,
      [
        [0.17, 0],
        [0.2, 0.05],
        [0.4, 0.36],
        [0.42, 0.4],
      ],
      16,
    );
    k.turn(
      "brass",
      0,
      0.41,
      0,
      [
        [0.38, 0],
        [0.36, 0.03],
      ],
      16,
    );
    k.put(0.06, 0.44, -0.06, { rx: 0.2, rz: -0.9 }, () => {
      for (const s of [-1, 1])
        k.rod(
          "dark",
          [
            [s * 0.025, -0.2, 0],
            [s * 0.035, 0.62, 0],
          ],
          0.014,
          4,
        );
    });
    k.ball("pale", -0.14, 0.45, 0.08, 0.09, { tall: 0.6, n: 8 });
    k.ball("leaf", 0.12, 0.45, 0.14, 0.08, { tall: 0.4, n: 6 });
  },
  teapot(k) {
    k.box("plank", 0, 0, 0, 0.94, 0.05, 0.54);
    k.turn(
      "weave",
      -0.1,
      0.05,
      0,
      [
        [0.14, 0],
        [0.24, 0.13],
        [0.22, 0.28],
        [0.12, 0.37],
      ],
      12,
    );
    k.turn(
      "weave",
      -0.1,
      0.42,
      0,
      [
        [0.13, 0],
        [0.04, 0.05],
        [0.045, 0.09],
      ],
      10,
    );
    k.rod(
      "weave",
      [
        [-0.3, 0.18, 0],
        [-0.42, 0.24, 0],
        [-0.46, 0.36, 0],
      ],
      [0.05, 0.035, 0.025],
    );
    k.loop("dark", 0.14, 0.22, 0, 0.1, 0.022, {
      from: -PI / 2,
      to: PI / 2,
      n: 8,
    });
    for (const x of [0.36])
      k.turn(
        "pale",
        x,
        0.05,
        0.1,
        [
          [0.06, 0],
          [0.1, 0.13],
        ],
        9,
      );
  },
  disc2(k) {
    for (let i = 0; i < 4; i++)
      k.turn(
        i % 2 ? "glass" : "metal",
        0.02 * (i % 2),
        i * 0.035,
        0.02 * (i % 3),
        [
          [0.36, 0],
          [0.36, 0.024],
        ],
        18,
      );
    k.turn(
      "dark",
      0,
      0.14,
      0,
      [
        [0.07, 0],
        [0.07, 0.01],
      ],
      10,
    );
  },
  skullcandle(k) {
    k.box("wood", 0, 0, 0, 0.6, 0.06, 0.4);
    k.turn(
      "pale",
      0,
      0.06,
      0,
      [
        [0.17, 0],
        [0.15, 0.2],
        [0.17, 0.34],
        [0.13, 0.4],
      ],
      9,
    );
    k.turn(
      "glow",
      0,
      0.46,
      0,
      [
        [0.03, 0],
        [0.05, 0.05],
        [0.004, 0.16],
      ],
      6,
    );
    k.turn(
      "stone",
      0.21,
      0.06,
      0.08,
      [
        [0.09, 0],
        [0.09, 0.1],
      ],
      8,
    );
  },
  basket(k) {
    k.turn(
      "dark",
      0,
      0,
      0,
      [
        [0.2, 0],
        [0.18, 0.05],
      ],
      10,
    );
    k.ball("brass", 0, 0.4, 0, 0.37, { n: 14 });
    k.loop("dark", 0, 0.4, 0, 0.374, 0.012, { n: 20, m: 4 });
    k.put(0, 0.4, 0, { ry: PI / 2 }, () =>
      k.loop("dark", 0, 0, 0, 0.374, 0.012, { n: 20, m: 4 }),
    );
    k.put(0, 0.4, 0, { rx: PI / 2 }, () =>
      k.loop("dark", 0, 0, 0, 0.374, 0.012, { n: 20, m: 4 }),
    );
  },
  compass(k) {
    k.turn(
      "brass",
      0,
      0,
      0,
      [
        [0.4, 0],
        [0.42, 0.1],
        [0.37, 0.12],
      ],
      18,
    );
    k.turn(
      "pale",
      0,
      0.115,
      0,
      [
        [0.35, 0],
        [0.35, 0.01],
      ],
      18,
    );
    k.put(0, 0.14, 0, { ry: 0.7, rx: -PI / 2 }, () => {
      k.cut(
        "cloth",
        [
          [-0.05, 0],
          [0, 0.3],
          [0.05, 0],
        ],
        0,
        0.02,
      );
      k.cut(
        "dark",
        [
          [-0.05, 0],
          [0.05, 0],
          [0, -0.3],
        ],
        0,
        0.02,
      );
    });
    k.put(0, 0.1, -0.36, { rx: -1.9 }, () =>
      k.turn(
        "brass",
        0,
        0.36,
        0,
        [
          [0.36, 0],
          [0.34, 0.03],
        ],
        18,
      ),
    );
    k.loop("brass", 0, 0.05, 0.47, 0.06, 0.016, { n: 9 });
  },
  shellhorn(k) {
    // A sea shell: a cone wound up in steps, its mouth to the side.
    k.put(-0.05, 0.24, 0, { rz: 1.15 }, () => {
      k.turn(
        ["pale", "plank"],
        0,
        -0.34,
        0,
        [
          [0.05, 0],
          [0.2, 0.14],
          [0.23, 0.24],
          [0.17, 0.28],
          [0.18, 0.38],
          [0.12, 0.42],
          [0.125, 0.5],
          [0.07, 0.54],
          [0.07, 0.6],
          [0.01, 0.76],
        ],
        11,
      );
    });
    k.ball("cloth", 0.16, 0.14, 0.14, 0.12, { tall: 0.7, n: 8 });
  },
  tickets(k) {
    for (const [x, r, role] of [
      [-0.12, 0.3, "cloth"],
      [0.12, -0.25, "brass"],
    ])
      k.put(x, 0.2, 0, { rz: r, rx: -0.25 }, () => {
        k.box(role, 0, -0.16, 0, 0.62, 0.32, 0.02);
        k.box("pale", 0.02, -0.1, 0.012, 0.36, 0.2, 0.012);
        k.box("dark", -0.21, -0.16, 0.012, 0.012, 0.32, 0.012);
      });
  },
  map(k) {
    // Folded in four, half open.
    for (let i = 0; i < 4; i++)
      k.put(-0.36 + i * 0.24, 0.06, 0, { rz: i % 2 ? -0.3 : 0.3 }, () => {
        k.box("pale", 0, 0, 0, 0.25, 0.02, 0.66);
        k.box(
          i % 2 ? "leaf" : "weave",
          0.01,
          0.02,
          0.1 * (i - 1.5),
          0.17,
          0.006,
          0.26,
        );
      });
    k.rod(
      "cloth",
      [
        [-0.3, 0.12, 0.2],
        [0, 0.13, -0.05],
        [0.3, 0.12, 0.1],
      ],
      0.012,
      4,
    );
  },
  popcorn(k) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      k.put(0, 0, 0, { ry: a }, () =>
        k.put(0, 0, 0.21, { rx: 0.16 }, () =>
          k.box(i % 2 ? "pale" : "cloth", 0, 0, 0, 0.145, 0.56, 0.02, {
            in: 1.3,
          }),
        ),
      );
    }
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        r = 0.07 * Math.sqrt(i);
      k.ball("pale", Math.cos(a) * r, 0.6 - r * 0.25, Math.sin(a) * r, 0.09, {
        n: 5,
      });
    }
  },
  shades(k) {
    for (const s of [-1, 1]) {
      k.put(s * 0.25, 0.17, 0.1, {}, () =>
        k.cut(
          "dark",
          [
            [-0.2, 0.12],
            [-0.17, -0.1],
            [-0.05, -0.16],
            [0.08, -0.15],
            [0.18, -0.06],
            [0.2, 0.12],
          ],
          0,
          0.035,
        ),
      );
      k.rod(
        "brass",
        [
          [s * 0.46, 0.27, 0.1],
          [s * 0.45, 0.26, -0.3],
          [s * 0.44, 0.14, -0.46],
        ],
        0.018,
        5,
      );
    }
    k.rod(
      "brass",
      [
        [-0.46, 0.29, 0.1],
        [0.46, 0.29, 0.1],
      ],
      0.018,
      5,
    );
  },
  handset(k) {
    k.put(0, 0.02, 0.05, { rx: -0.42 }, () => {
      k.box("dark", 0, 0, 0, 0.46, 0.9, 0.07);
      k.box("glow", 0, 0.08, 0.037, 0.39, 0.75, 0.01);
      k.box("weave", 0, 0.5, 0.044, 0.29, 0.13, 0.008);
      k.box("pale", -0.05, 0.36, 0.044, 0.19, 0.08, 0.008);
    });
    k.box("wood", 0, 0, -0.14, 0.3, 0.32, 0.09, { in: 0.5 });
  },
  tissues(k) {
    k.box("weave", 0, 0, 0, 0.84, 0.34, 0.5);
    k.box("pale", 0, 0.12, 0, 0.845, 0.08, 0.505);
    k.turn(
      "pale",
      0,
      0.33,
      0,
      [
        [0.1, 0],
        [0.2, 0.17],
        [0.08, 0.28],
        [0.12, 0.4],
      ],
      5,
      0.5,
    );
  },
  fishbowl(k) {
    k.turn(
      "dark",
      0,
      0,
      0,
      [
        [0.26, 0],
        [0.28, 0.05],
      ],
      14,
    );
    k.turn(
      "glass",
      0,
      0.05,
      0,
      [
        [0.27, 0],
        [0.42, 0.22],
        [0.42, 0.38],
        [0.36, 0.5],
      ],
      14,
    );
    k.turn(
      "pale",
      0,
      0.55,
      0,
      [
        [0.38, 0],
        [0.38, 0.03],
        [0.34, 0.03],
      ],
      14,
    );
    k.put(0.04, 0.68, 0.02, { rz: 0.4 }, () => {
      k.ball("brass", 0, 0, 0, 0.13, { tall: 0.7, flat: 0.5, n: 8 });
      k.cut(
        "cloth",
        [
          [-0.1, 0],
          [-0.24, 0.1],
          [-0.24, -0.1],
        ],
        0,
        0.02,
      );
    });
  },
  card(k) {
    k.box("wood", 0, 0, 0, 0.6, 0.09, 0.22);
    k.put(0, 0.06, 0, { rx: -0.2, rz: 0.06 }, () => {
      k.box("weave", 0, 0, 0, 0.9, 0.56, 0.025);
      k.box("dark", 0, 0.4, 0.014, 0.9, 0.09, 0.006);
      k.box("brass", -0.28, 0.2, 0.014, 0.15, 0.11, 0.01);
    });
  },
  paints(k) {
    k.box("plank", 0, 0, 0, 0.94, 0.06, 0.4);
    [
      [-0.3, "cloth"],
      [-0.02, "weave"],
      [0.27, "brass"],
    ].forEach(([x, role]) => {
      k.turn(
        ["metal", role, "metal"],
        x,
        0.06,
        0,
        [
          [0.115, 0],
          [0.115, 0.03],
          [0.115, 0.42],
          [0.09, 0.47],
        ],
        10,
      );
      k.turn(
        role,
        x,
        0.53,
        0,
        [
          [0.035, 0],
          [0.035, 0.07],
        ],
        7,
      );
    });
  },
  wingframe(k) {
    // Two wooden wings on a stand, slats for feathers.
    foot(k, 0.3, 0.3);
    k.rod(
      "wood",
      [
        [0, 0, 0],
        [0, 0.6, 0],
      ],
      0.026,
    );
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        k.put(
          s * (0.05 + 0.32 * u),
          0.62 + 0.2 * Math.sin(u * 2.2),
          0,
          { rz: s * (0.12 + 0.35 * u) },
          () =>
            k.box(
              "pale",
              0,
              -0.42 + 0.17 * u,
              0,
              0.075,
              0.42 - 0.12 * u,
              0.02,
              { in: 1.1 },
            ),
        );
      }
    for (const s of [-1, 1])
      k.rod(
        "plank",
        [
          [0, 0.58, 0.02],
          [s * 0.2, 0.78, 0.02],
          [s * 0.42, 0.84, 0.02],
        ],
        0.022,
        5,
      );
  },
};
export const shapeNames = Object.keys(list);

// Made the first time they are asked for, longest side one, feet on the ground.
export function shape(name) {
  const was = modelOf(name);
  if (was) return was;
  const make = list[name];
  if (!make) return null;
  const k = bench();
  make(k);
  const lo = [9, 9, 9],
    hi = [-9, -9, -9];
  for (const p of k.pts)
    for (let j = 0; j < 3; j++) {
      lo[j] = Math.min(lo[j], p[j]);
      hi[j] = Math.max(hi[j], p[j]);
    }
  const s = 1 / Math.max(hi[0] - lo[0], hi[1], hi[2] - lo[2]),
    mid = (lo[0] + hi[0]) / 2,
    pose = new Float32Array(k.pts.length * 3);
  k.pts.forEach((p, i) => {
    pose[i * 3] = (p[0] - mid) * s;
    pose[i * 3 + 1] = p[1] * s;
    pose[i * 3 + 2] = p[2] * s;
  });
  return addModel(name, {
    pose,
    faces: Uint16Array.from(k.tris),
    paint: Uint8Array.from(k.paint),
    colors: names.map((n) => roles[n]),
    glass: names.map((n) => +(n === "glow")),
    lo: lo.map((v, j) => (v - (j ? 0 : mid)) * s),
    hi: hi.map((v, j) => (v - (j ? 0 : mid)) * s),
    made: true,
  });
}

// ---- What the materials are in this set
const parts = (h) =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
// Keeps the hue and lets no color be louder than the set allows.
function calm([r, g, b], cap) {
  const l = 0.3 * r + 0.59 * g + 0.11 * b,
    hi = Math.max(r, g, b),
    lo = Math.min(r, g, b),
    s = hi > 0.001 ? (hi - lo) / hi : 0,
    f = s > cap ? cap / s : 1;
  return [r, g, b].map((v) => clamp(l + (v - l) * f));
}
const skins = new Map();
// The colors of a model as this set would build it. Every material leans toward
// the set's own tones, and none is more colorful than the town around it.
export function skinOf(S, name, neg) {
  const m = shape(name) ?? modelOf(name);
  if (!m) return null;
  const { c, set, pick } = S,
    key = [name, set.name, c.key, neg ? 1 : 0].join("|");
  let skin = skins.get(key);
  if (skin) return skin;
  const grey = pick.grey ?? set.grey ?? 0,
    cap = neg ? 0.06 : (S.world?.spec.cap ?? 0.52) * (1 - 0.72 * grey),
    lean = {
      wood: [c.trim, 0.22],
      plank: [c.trim, 0.25],
      metal: [c.shelf, 0.25],
      dark: [c.wall, 0.35],
      pale: [c.cream ?? "#e6e0d4", 0.45],
      stone: [c.shelf, 0.3],
      cloth: [blend(c.a, "#7a3c38", 0.4), 0.55],
      weave: [blend(c.b, "#3d5866", 0.4), 0.5],
      leaf: [c.shelf, 0.12],
      brass: [c.warm, 0.35],
      glow: [c.glass, 0.6],
      glass: [c.b, 0.3],
      bloom: [c.shelf, 0.08],
    };
  const out = new Float32Array(m.colors.length);
  for (let i = 0; i < m.colors.length / 3; i++) {
    let own = [...m.colors.subarray(i * 3, i * 3 + 3)];
    if (m.made) {
      const [to, f] = lean[names[i]];
      own = parts(blend(roles[names[i]], to, f));
    } else {
      // A baked model keeps its own colors but moves toward the set's.
      const to = parts(c.shelf);
      own = own.map((v, j) => v + (to[j] - v) * 0.16);
    }
    out.set(calm(own, cap), i * 3);
  }
  skin = { id: key, colors: out };
  if (skins.size > 700) skins.clear();
  skins.set(key, skin);
  return skin;
}
