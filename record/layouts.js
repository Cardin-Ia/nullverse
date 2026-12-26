// The plan of every set: where the land lies, how the way runs through it, what
// stands large and alone, and where the words may build. All places are x, y in
// record radii: x to the right, y toward us, the record's middle at 0, 0.
import { TAU, blend, clamp, dark, hash, light, mix } from "./space.js";
import { spiral, trail } from "./way.js";
import { flecks, patches } from "./lands.js";
import { ringDash } from "./vinyl.js";

const arc = (x, y, rx, ry, from, to, n = 24) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
  });
const PI = Math.PI;
const inside = (line, x, y) => {
  let on = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [a, b] = line[i],
      [c, d] = line[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) on = !on;
  }
  return on;
};
// The part of the record behind the line y, its front edge bent by some amount.
const behind = (y, bend = 0) => {
  const r = 0.985,
    a = Math.asin(y / r),
    x = Math.cos(a) * r;
  return [
    ...arc(0, 0, r, r, a, -PI - a, 34),
    ...Array.from({ length: 13 }, (_, i) => {
      const u = (i + 1) / 14;
      return [mix(-x, x, u), y + bend * Math.sin(u * PI)];
    }),
  ];
};
const spread = (r, x0, x1, y0, y1) => [mix(x0, x1, r()), mix(y0, y1, r())];

// ---- Painting from above. g works in record radii here.
const over = (g, R, paint) => {
  g.save();
  g.translate(R, R);
  g.scale(R, R);
  g.beginPath();
  g.arc(0, 0, 1, 0, TAU);
  g.clip();
  paint();
  g.restore();
};
const area = (g, line, color, a = 1) => {
  g.globalAlpha = a;
  g.fillStyle = color;
  g.beginPath();
  for (const [x, y] of line) g.lineTo(x, y);
  g.closePath();
  g.fill();
  g.globalAlpha = 1;
};
const stroke = (g, line, color, width, a = 1, dash = []) => {
  g.globalAlpha = a;
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineJoin = "round";
  g.setLineDash(dash);
  g.beginPath();
  for (const [x, y] of line) g.lineTo(x, y);
  g.stroke();
  g.setLineDash([]);
  g.globalAlpha = 1;
};
const waves = (g, tone, seed, n = 90) => {
  for (let j = 0; j < n; j++) {
    const x = hash(j * 3 + seed) * 2 - 1,
      y = hash(j * 7 + seed) * 2 - 1,
      w = 0.03 + 0.06 * hash(j * 5);
    stroke(
      g,
      [
        [x - w, y],
        [x - w * 0.3, y - 0.007],
        [x + w * 0.3, y + 0.006],
        [x + w, y],
      ],
      tone,
      0.005,
      0.25 + 0.4 * hash(j),
    );
  }
};

// ---- The ways to lay out a record. route: points, or none for the old spiral.
// tall, mid, small and crowd each offer a place for one more thing. raise: ground
// that is lifted. plots: where words build. face: which way fronts look.
const coastline = (y) =>
  0.2 - 0.17 * Math.sin(y * 2.6 + 0.5) + 0.05 * Math.sin(y * 9);
const isles = [
  [-0.5, -0.46, 0.38, 0.33],
  [0.52, -0.52, 0.31, 0.27],
  [0.5, 0.2, 0.3, 0.24],
  [-0.52, 0.42, 0.3, 0.24],
];
const isleAt = (r, i, f = 0.86) => {
  const [x, y, a, b] = isles[i],
    w = r() * TAU,
    d = Math.sqrt(r()) * f;
  return [x + Math.cos(w) * a * d, y + Math.sin(w) * b * d];
};
const rough = (x, y, a, b, seed) =>
  Array.from({ length: 40 }, (_, i) => {
    const w = (i / 40) * TAU,
      f = 1 + 0.07 * Math.sin(w * 3 + seed) + 0.05 * Math.sin(w * 7 + seed * 2);
    return [x + Math.cos(w) * a * f, y + Math.sin(w) * b * f];
  });
const cliff = (side) => {
  const line = [];
  for (let i = 0; i <= 20; i++) {
    const y = -0.88 + (i / 20) * 1.42;
    line.push([
      side * (0.44 + 0.07 * Math.sin(y * 6 + side) + 0.05 * Math.sin(y * 13)),
      y,
    ]);
  }
  const a0 = Math.atan2(line.at(-1)[1], Math.abs(line.at(-1)[0]) + 0.35),
    a1 = -Math.acos(clamp(Math.abs(line[0][0]) / 0.985));
  return [
    ...line,
    ...Array.from({ length: 16 }, (_, i) => {
      const a = mix(a0, a1, i / 15);
      return [side * Math.cos(a) * 0.985, Math.sin(a) * 0.985];
    }),
  ];
};
const kinds = {
  // The old round, and the only one that turns all the way.
  rings: {
    turns: true,
    plots: [
      [-0.5, 0.34],
      [0.5, 0.4],
      [0, 0.62],
      [-0.6, -0.3],
      [0.35, -0.6],
    ],
  },
  // Streets around a square in the middle.
  blocks: {
    route: [
      [-0.88, -0.43],
      [-0.3, -0.44],
      [0.44, -0.44],
      [0.44, 0],
      [0.44, 0.45],
      [-0.1, 0.45],
      [-0.45, 0.45],
      [-0.45, 0.66],
      [-0.4, 0.86],
    ],
    soft: 2,
    tall: (r, i) =>
      i % 5 < 3
        ? spread(r, -0.75, 0.75, -0.92, -0.58)
        : [(i % 2 ? 1 : -1) * mix(0.62, 0.92, r()), mix(-0.55, 0.3, r())],
    mid: (r, i) =>
      i % 3
        ? [(i % 2 ? 1 : -1) * mix(0.58, 0.9, r()), mix(-0.6, 0.6, r())]
        : spread(r, -0.6, 0.6, -0.9, -0.56),
    small: (r) => {
      const u = r() * 2.4 - 1.2,
        s = r() < 0.5 ? 0.33 : 0.56;
      return r() < 0.5
        ? [u * s, (r() < 0.4 ? -1 : 1) * s]
        : [(r() < 0.5 ? -1 : 1) * s, u * s];
    },
    crowd: (r) => {
      const a = r() * TAU;
      return [Math.cos(a) * 0.29, Math.sin(a) * 0.27];
    },
    plots: [
      [-0.2, 0.68],
      [-0.7, 0.42],
      [0.16, 0.68],
      [0.72, 0.22],
      [-0.7, -0.1],
    ],
    paint(g, p) {
      // Paved blocks and, between them, the streets of the way.
      for (const x of [-1, 0, 1])
        for (const y of [-1, 0, 1]) {
          const w = x ? 0.62 : 0.68,
            h = y ? 0.62 : 0.68;
          g.fillStyle = x || y ? p.alt : p.court;
          g.fillRect(
            x * 0.85 - w / 2 + 0.02,
            y * 0.86 - h / 2 + 0.02,
            w - 0.04,
            h - 0.04,
          );
          g.strokeStyle = p.edge;
          g.globalAlpha = 0.55;
          g.lineWidth = 0.012;
          g.strokeRect(
            x * 0.85 - w / 2 + 0.02,
            y * 0.86 - h / 2 + 0.02,
            w - 0.04,
            h - 0.04,
          );
          g.globalAlpha = 1;
        }
      // The lines of the court.
      g.strokeStyle = p.line;
      g.lineWidth = 0.01;
      g.globalAlpha = 0.8;
      g.strokeRect(-0.26, -0.26, 0.52, 0.52);
      g.beginPath();
      g.moveTo(-0.26, 0);
      g.lineTo(0.26, 0);
      g.moveTo(0.08, 0);
      g.arc(0, 0, 0.08, 0, TAU);
      g.stroke();
      g.globalAlpha = 1;
    },
  },
  // Land on the left, the open sea on the right.
  coast: {
    wet: (x, y) => x > coastline(y) + 0.04,
    route: [
      [-0.72, -0.56],
      [-0.4, -0.7],
      [-0.12, -0.5],
      [-0.42, -0.24],
      [-0.72, -0.02],
      [-0.4, 0.14],
      [-0.06, 0.12],
      [-0.12, 0.4],
      [-0.5, 0.48],
      [-0.3, 0.76],
      [0.02, 0.74],
    ],
    tall: (r) => spread(r, -0.95, -0.2, -0.95, -0.5),
    mid: (r) => spread(r, -0.95, 0, -0.85, 0.65),
    small: (r) => spread(r, -0.95, 0.05, -0.85, 0.9),
    sea: (r) => spread(r, 0.3, 0.95, -0.8, 0.75),
    plots: [
      [-0.72, 0.28],
      [-0.2, 0.3],
      [-0.66, 0.62],
      [-0.1, -0.2],
      [-0.1, 0.58],
    ],
    paint(g, p) {
      const shore = (d) => [
        ...Array.from({ length: 41 }, (_, i) => {
          const y = -1 + i / 20;
          return [coastline(y) + d, y];
        }),
        [1.1, 1],
        [1.1, -1],
      ];
      area(g, shore(-0.05), p.wet);
      area(g, shore(0), p.shallow);
      area(g, shore(0.09), p.sea);
      g.save();
      g.beginPath();
      for (const [x, y] of shore(0.1)) g.lineTo(x, y);
      g.clip();
      waves(g, p.foam, 5);
      g.restore();
      for (const [d, a] of [
        [0, 0.95],
        [0.045, 0.5],
        [0.1, 0.35],
      ])
        stroke(g, shore(d).slice(0, 41), p.foam, 0.012, a);
      // A headland out in the water carries the light.
      area(g, rough(0.56, -0.34, 0.23, 0.2, 2), p.foam, 0.8);
      area(g, rough(0.56, -0.35, 0.21, 0.18, 2), p.alt);
    },
  },
  // Water everywhere and land only here and there.
  islands: {
    wet: (x, y) =>
      !isles.some(
        ([a, b, c, d]) => ((x - a) / c) ** 2 + ((y - b) / d) ** 2 < 1.1,
      ),
    route: [
      [0.08, -0.9],
      [0.06, -0.5],
      [0.1, -0.2],
      [-0.2, -0.02],
      [-0.7, -0.02],
      [-0.86, 0.08],
      [-0.6, 0.12],
      [-0.1, 0.12],
      [0.04, 0.4],
      [0.1, 0.62],
      [0.45, 0.62],
      [0.62, 0.6],
    ],
    tall: (r, i) => isleAt(r, i % 2, 0.7),
    mid: (r, i) => isleAt(r, i % 4),
    small: (r, i) => isleAt(r, (i * 3) % 4, 0.95),
    sea: (r) => spread(r, -0.9, 0.9, -0.85, 0.85),
    raise: (o) =>
      isles.map(([x, y, a, b], i) => ({
        h: o.lift ?? 0.045,
        line: rough(x, y, a, b, i),
      })),
    plots: [
      [-0.5, 0.42],
      [0.5, 0.2],
      [-0.2, 0.68],
      [-0.42, -0.4],
      [0.24, 0.84],
    ],
    paint(g, p) {
      g.fillStyle = p.sea;
      g.fillRect(-1, -1, 2, 2);
      waves(g, p.foam, 3, 130);
      isles.forEach(([x, y, a, b], i) => {
        area(g, rough(x, y, a * 1.3, b * 1.3, i), p.shallow, 0.5);
        area(g, rough(x, y, a * 1.12, b * 1.12, i), p.foam, 0.6);
        area(g, rough(x, y, a, b, i), p.land);
        area(g, rough(x, y, a * 0.82, b * 0.82, i), p.alt);
      });
    },
  },
  // Two walls of rock with the way winding between them.
  canyon: {
    route: [
      [0.04, -0.93],
      [-0.2, -0.68],
      [0.22, -0.4],
      [-0.22, -0.12],
      [0.24, 0.14],
      [-0.26, 0.38],
      [0.2, 0.6],
      [-0.1, 0.86],
    ],
    tall: (r, i) => [
      (i % 2 ? 1 : -1) * mix(0.58, 0.9, r()),
      mix(-0.75, 0.1, r()),
    ],
    mid: (r, i) => [
      (i % 2 ? 1 : -1) * mix(0.56, 0.92, r()),
      mix(-0.7, 0.5, r()),
    ],
    small: (r) => spread(r, -0.9, 0.9, -0.85, 0.92),
    raise: (o) =>
      [-1, 1].map((s) => ({ h: o.lift ?? 0.17, line: cliff(s), layers: 3 })),
    plots: [
      [-0.55, 0.7],
      [0.5, 0.74],
      [0.08, 0.36],
      [-0.68, 0.36],
      [0.7, 0.34],
    ],
    paint(g, p) {
      for (const s of [-1, 1]) {
        area(g, cliff(s), p.alt);
        stroke(g, cliff(s).slice(0, 21), p.edge, 0.03, 0.5);
      }
    },
  },
  // A wall of towers at the back and open ground before it.
  skyline: {
    route: [
      [-0.82, -0.12],
      [-0.3, -0.18],
      [0.5, -0.18],
      [0.8, -0.04],
      [0.72, 0.2],
      [0.2, 0.28],
      [-0.6, 0.26],
      [-0.82, 0.4],
      [-0.6, 0.62],
      [-0.1, 0.62],
      [0.42, 0.66],
    ],
    tall: (r, i) => {
      const y = -0.86 + 0.17 * (i % 3) + 0.05 * r();
      return [mix(-0.95, 0.95, r()) * Math.sqrt(1 - y * y), y];
    },
    mid: (r, i) =>
      i % 2 ? spread(r, -0.9, 0.9, -0.42, -0.3) : spread(r, -0.95, 0.9, 0, 0.9),
    small: (r) => spread(r, -0.95, 0.95, -0.3, 0.95),
    crowd: (r) => spread(r, -0.7, 0.8, -0.05, 0.9),
    plots: [
      [-0.32, 0.46],
      [0.3, 0.44],
      [0.3, 0.82],
      [-0.72, 0.44],
      [-0.1, 0.84],
    ],
    paint(g, p) {
      area(g, behind(-0.3), p.alt);
      stroke(
        g,
        [
          [-1, -0.3],
          [1, -0.3],
        ],
        p.edge,
        0.02,
        0.8,
      );
      // Cross streets between the towers.
      for (const x of [-0.6, -0.2, 0.2, 0.6])
        stroke(
          g,
          [
            [x, -1],
            [x, -0.3],
          ],
          p.land,
          0.05,
          0.8,
        );
      g.globalAlpha = 0.3;
      g.strokeStyle = p.line;
      g.lineWidth = 0.006;
      for (let i = -9; i < 10; i++)
        for (const y of [0.05, 0.46]) {
          g.beginPath();
          g.moveTo(i * 0.1, y - 0.06);
          g.lineTo(i * 0.1 + 0.03, y + 0.06);
          g.stroke();
        }
      g.globalAlpha = 1;
    },
  },
  // Steps up the hill, each with its own row.
  terraces: {
    route: [
      [0.36, -0.82],
      [-0.1, -0.86],
      [-0.52, -0.66],
      [-0.5, -0.48],
      [0, -0.44],
      [0.66, -0.4],
      [0.76, -0.2],
      [0.3, -0.06],
      [-0.6, -0.08],
      [-0.82, 0.12],
      [-0.6, 0.34],
      [0.2, 0.34],
      [0.66, 0.44],
      [0.4, 0.68],
      [-0.2, 0.7],
    ],
    tall: (r, i) => {
      const y = [-0.74, -0.64, -0.3][i % 3] - 0.04 * r();
      return [mix(-0.92, 0.92, r()) * Math.sqrt(1 - y * y), y];
    },
    mid: (r, i) => {
      const y = [-0.62, -0.26, 0.14, 0.52][i % 4] + 0.05 * r();
      return [mix(-0.94, 0.94, r()) * Math.sqrt(1 - y * y), y];
    },
    small: (r, i) => {
      const y = [-0.56, -0.22, 0.17, 0.5, 0.85][i % 5] + 0.04 * r();
      return [mix(-0.94, 0.94, r()) * Math.sqrt(1 - y * y), y];
    },
    raise: () => [
      { h: 0.075, line: behind(0.2, 0.05), layers: 1 },
      { h: 0.16, line: behind(-0.18, 0.05), layers: 1 },
      { h: 0.26, line: behind(-0.55, 0.05), layers: 1 },
    ],
    plots: [
      [-0.2, 0.5],
      [0.36, 0.5],
      [-0.62, 0.6],
      [0.1, 0.14],
      [-0.2, -0.24],
    ],
    paint(g, p) {
      for (const [y, tone] of [
        [0.2, p.alt],
        [-0.18, p.land],
        [-0.55, p.alt],
      ]) {
        area(g, behind(y, 0.05), tone);
        stroke(g, behind(y, 0.05).slice(-13), p.edge, 0.022, 0.75);
      }
    },
  },
  // One enormous thing, and room to look at it.
  landmark: {
    route: [
      [-0.7, -0.56],
      [-0.84, -0.2],
      [-0.74, 0.2],
      [-0.4, 0.5],
      [0, 0.6],
      [0.42, 0.5],
      [0.74, 0.2],
      [0.82, -0.14],
      [0.6, -0.14],
      [0.42, 0.1],
      [0.1, 0.27],
      [-0.24, 0.24],
    ],
    tall: (r, i) => {
      const a = -PI / 2 + (i % 2 ? 1 : -1) * mix(0.35, 1.25, r());
      return [Math.cos(a) * 0.86, Math.sin(a) * 0.86];
    },
    mid: (r, i) => {
      const a = PI / 2 + (i % 2 ? 1 : -1) * mix(0.35, 2.7, r());
      return [Math.cos(a) * 0.87, Math.sin(a) * 0.87];
    },
    small: (r, i) => {
      const a = r() * TAU,
        d = i % 4 ? 0.9 : 0.4;
      return [Math.cos(a) * d, Math.sin(a) * d];
    },
    crowd: (r) => {
      const a = mix(0.1, PI - 0.1, r());
      return [Math.cos(a) * 0.4, Math.sin(a) * 0.38 - 0.02];
    },
    plots: [
      [-0.28, 0.4],
      [0.46, 0.18],
      [0.24, 0.8],
      [-0.5, 0.72],
      [0.56, -0.06],
    ],
    paint(g, p) {
      g.fillStyle = p.alt;
      g.beginPath();
      g.ellipse(0, -0.16, 0.6, 0.55, 0, 0, TAU);
      g.fill();
      // Paving that points at it.
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * TAU;
        stroke(
          g,
          [
            [Math.cos(a) * 0.26, -0.34 + Math.sin(a) * 0.2],
            [Math.cos(a) * 0.58, -0.16 + Math.sin(a) * 0.53],
          ],
          p.edge,
          0.008,
          0.4,
        );
      }
      for (const f of [0.45, 0.72, 1])
        stroke(
          g,
          arc(0, -0.16 - 0.1 * (1 - f), 0.6 * f, 0.55 * f, 0, TAU, 60),
          p.edge,
          0.012,
          0.5,
        );
    },
  },
  // A stage at the back and rows bending round it.
  stage: {
    route: [
      [-0.86, 0.02],
      [-0.78, 0.36],
      [-0.4, 0.66],
      [0.1, 0.76],
      [0.6, 0.54],
      [0.8, 0.14],
      [0.6, 0],
      [0.42, 0.24],
      [0, 0.4],
      [-0.4, 0.22],
      [-0.36, 0.02],
      [-0.1, 0.02],
    ],
    tall: (r, i) => [
      (i % 2 ? 1 : -1) * mix(0.66, 0.9, r()),
      mix(-0.62, -0.2, r()),
    ],
    mid: (r, i) =>
      i % 2
        ? [(i % 4 > 1 ? 1 : -1) * mix(0.6, 0.94, r()), mix(-0.5, 0.05, r())]
        : (() => {
            const a = mix(0.1, PI - 0.1, r());
            return [Math.cos(a) * 0.9, Math.sin(a) * 0.9];
          })(),
    small: (r) => {
      const a = mix(-0.2, PI + 0.2, r());
      return [Math.cos(a) * 0.92, Math.sin(a) * 0.9];
    },
    crowd: (r, i) => {
      const a = mix(0.25, PI - 0.25, r()),
        d = [0.42, 0.56, 0.72, 1.06][i % 4];
      return [Math.cos(a) * d * 1.05, -0.36 + Math.sin(a) * d];
    },
    raise: () => [
      {
        h: 0.075,
        line: [
          [-0.52, -0.74],
          [0.52, -0.74],
          [0.52, -0.38],
          [-0.52, -0.38],
        ],
        layers: 1,
      },
    ],
    plots: [
      [-0.62, 0.3],
      [0.62, 0.22],
      [0.14, 0.57],
      [-0.26, 0.56],
      [0.02, 0.22],
    ],
    paint(g, p) {
      for (let j = 5; j > 0; j--) {
        area(
          g,
          [
            ...arc(
              0,
              -0.36,
              0.26 + 0.25 * j,
              0.24 + 0.24 * j,
              -0.1,
              PI + 0.1,
              40,
            ),
          ],
          j % 2 ? p.alt : p.land,
        );
        stroke(
          g,
          arc(0, -0.36, 0.26 + 0.25 * j, 0.24 + 0.24 * j, -0.1, PI + 0.1, 40),
          p.edge,
          0.01,
          0.5,
        );
      }
      area(
        g,
        [
          [-0.52, -0.74],
          [0.52, -0.74],
          [0.52, -0.38],
          [-0.52, -0.38],
        ],
        p.court,
      );
    },
  },
  // The corner of a room, with two of its walls.
  room: {
    route: [
      [-0.62, 0.12],
      [-0.34, -0.12],
      [0, -0.3],
      [0.34, -0.12],
      [0.56, 0.12],
      [0.2, 0.3],
      [-0.3, 0.26],
      [-0.46, 0.46],
      [-0.1, 0.62],
      [0.34, 0.56],
    ],
    walls: [
      [-0.95, -0.14, 0, -0.94],
      [0, -0.94, 0.95, -0.14],
    ],
    tall: (r, i) => {
      const u = mix(0.12, 0.9, r()),
        s = i % 2 ? 1 : -1;
      return [s * u * 0.84, -0.8 + u * 0.7];
    },
    mid: (r, i) => {
      const u = mix(0.25, 1, r()),
        s = i % 2 ? 1 : -1;
      return i % 3
        ? [s * u * 0.8, -0.68 + u * 0.68]
        : [s * mix(0.6, 0.88, r()), mix(0.1, 0.5, r())];
    },
    small: (r) => spread(r, -0.85, 0.85, -0.4, 0.88),
    plots: [
      [-0.66, 0.36],
      [0.62, 0.36],
      [0.06, 0.12],
      [-0.12, 0.44],
      [0.14, 0.82],
    ],
    paint(g, p) {
      // Boards, and a rug under the middle.
      g.save();
      g.beginPath();
      for (const [x, y] of [
        [-0.95, -0.14],
        [0, -0.94],
        [0.95, -0.14],
        ...arc(0, 0, 0.94, 0.94, 0, PI),
      ])
        g.lineTo(x, y);
      g.clip();
      g.fillStyle = p.alt;
      g.fillRect(-1, -1, 2, 2);
      g.rotate(PI / 4.6);
      for (let i = -14; i < 15; i++) {
        g.globalAlpha = 0.16 + 0.2 * hash(i * 3);
        g.fillStyle = i % 2 ? p.edge : p.land;
        g.fillRect(-1.5, i * 0.1, 3, 0.094);
      }
      g.restore();
      g.globalAlpha = 1;
      for (const [f, tone] of [
        [1, p.court],
        [0.86, p.line],
        [0.8, p.court],
        [0.4, p.line],
        [0.36, p.court],
      ])
        area(g, arc(0.02, 0.16, 0.5 * f, 0.33 * f, 0, TAU, 50), tone, 0.75);
    },
  },
  // One street from the back to the front, houses close on both sides.
  corridor: {
    route: [
      [0.02, -0.95],
      [0.13, -0.72],
      [-0.12, -0.44],
      [0.13, -0.14],
      [-0.13, 0.16],
      [0.13, 0.46],
      [-0.06, 0.72],
      [0, 0.93],
    ],
    tall: (r, i) => {
      const y = mix(-0.84, 0.3, r());
      return [(i % 2 ? 1 : -1) * mix(0.46, 0.8, r()), y];
    },
    mid: (r, i) => [
      (i % 2 ? 1 : -1) * mix(0.36, 0.5, r()),
      mix(-0.8, 0.62, r()),
    ],
    small: (r, i) => [
      (i % 2 ? 1 : -1) * mix(0.25, 0.34, r()),
      mix(-0.9, 0.85, r()),
    ],
    raise: () =>
      [-1, 1].map((s) => {
        const y = Math.sqrt(0.985 ** 2 - 0.26 ** 2),
          a = Math.atan2(y, 0.26);
        return {
          h: 0.045,
          layers: 1,
          line: Array.from({ length: 30 }, (_, i) => {
            const b = mix(a, -a, i / 29);
            return [s * Math.cos(b) * 0.985, Math.sin(b) * 0.985];
          }),
        };
      }),
    face: (x) => (x < 0 ? 0 : PI),
    plots: [
      [-0.42, 0.7],
      [0.42, 0.68],
      [-0.66, 0.46],
      [0.66, 0.42],
    ],
    paint(g, p) {
      for (const s of [-1, 1]) {
        g.fillStyle = p.alt;
        g.fillRect(s > 0 ? 0.26 : -1, -1, 0.74, 2);
        g.fillStyle = p.edge;
        g.globalAlpha = 0.8;
        g.fillRect(s * 0.27 - 0.012, -1, 0.024, 2);
        g.globalAlpha = 0.25;
        for (let i = -10; i < 10; i++)
          g.fillRect(s > 0 ? 0.28 : -1, i * 0.1, 0.72, 0.008);
        g.globalAlpha = 1;
      }
      for (const y of [-0.55, 0.3])
        for (let i = 0; i < 6; i++) {
          g.fillStyle = p.line;
          g.globalAlpha = 0.6;
          g.fillRect(-0.21 + i * 0.075, y, 0.04, 0.11);
          g.globalAlpha = 1;
        }
    },
  },
};
export const layoutNames = Object.keys(kinds);

// ---- What each set makes of its plan.
// land, alt, court, edge, line, sea...: the ground. heroes: name:size@x,y^turn,
// the one or two things seen first. center: where the old centerpiece moves, and
// how large. keep: how many of its first pieces stay, and how much larger.
const plans = {
  "Night Drive": {
    kind: "skyline",
    ground: "#1a1526 #241c36 #2a2140 #6d5a92 #ffc27a",
    heroes: "sky-b:.98@-.16,-.62 billboard:.5@.5,-.02^70",
    center: [-0.42, 0.06, 1.15],
    keep: { tower: [26, 1.5] },
  },
  "Neon Cyberpunk": {
    kind: "skyline",
    ground: "#0d1220 #141b30 #1a2340 #2c8f96 #ff3fa8",
    heroes: "sky-d:1.05@.2,-.66 sky-a:.8@-.36,-.56 billboard:.44@-.4,.06^105",
    center: [0.28, 0.06, 0.9],
    keep: { slab: [18, 1.45], holo: [3, 1.5], pylon: [4, 1.5] },
  },
  "Rainy Tokyo Street": {
    kind: "corridor",
    ground: "#15161d #23222b #2a2832 #5b5563 #e8e0d0",
    heroes: "shrine:.62@0,-.8 billboard:.46@-.62,-.1^20",
    center: [0.62, 0.02, 1],
    keep: { stall: [4, 1.4], shop: [14, 1.5], vend: [2, 2], pole: [6, 1.4] },
  },
  "Snow Village": {
    kind: "terraces",
    ground: "#c3cfde #dbe4ee #cfd9e6 #8da0b8 #ffffff",
    heroes: "church:.62@.05,-.7 windmill:.46@-.62,-.28",
    center: [0.42, 0.14, 1],
    keep: {
      cabin: [7, 1.35],
      pine: [13, 1.4],
      snowman: [2, 1.6],
      fence: [3, 1.3],
    },
  },
  Ocean: {
    kind: "islands",
    ground: "#c8b48a #5f7d56 #6d8a60 #3f6a72 #e6f4f4",
    water: "#1c5968 #2f8390 #a9dfe0",
    heroes: "beacon:.78@-.48,-.5 ship:.5@.42,.56^150",
    center: null,
    keep: { stack: [3, 1.4], buoy: [5, 1.5], sail: [3, 1.6] },
  },
  Space: {
    kind: "rings",
    heroes: "skyrocket:.72@.5,.14",
    center: [0, 0, 1.6],
    keep: { world: [12, 1.5], stone: [12, 1.6], beacon: [4, 1.5] },
  },
  "Forest Campfire": {
    kind: "rings",
    heroes: "big-tree:.68@-.36,.36",
    center: [0, 0, 1.4],
    keep: {
      pine: [34, 1.45],
      tent: [3, 1.5],
      mushroom: [6, 1.8],
      rock: [5, 1.4],
      deer: [2, 1.6],
    },
  },
  "Desert Highway": {
    kind: "canyon",
    ground: "#b8764a #c98a58 #d09a66 #7c4428 #f5d9a0",
    heroes: "rock-spire:.62@-.68,-.32 water-tower:.56@.7,-.36",
    center: [0.56, 0.42, 0.85],
    keep: { mesa: [4, 1.6], cactus: [9, 1.6], gas: [1, 1.2], rock: [4, 1.3] },
  },
  Festival: {
    kind: "stage",
    ground: "#1a1330 #251a42 #35214e #7a4fc0 #ff7ad0",
    heroes: "ferris:.72@-.62,-.5",
    center: [0, -0.54, 2.3],
    keep: { rig: [4, 1.5], tent: [4, 1.4], stall: [3, 1.4] },
  },
  "Court and Block": {
    kind: "blocks",
    ground: "#3a3236 #5d4c48 #b06038 #8d7468 #f6e6d0",
    heroes: "block-g:.74@-.36,-.74 water-tower:.62@.5,-.72",
    center: [0, 0.02, 1.25],
    keep: {
      stoop: [14, 1.5],
      hoop: [1, 1.4],
      fence: [4, 1.4],
      lamp: [6, 1.6],
      kid: [4, 1.6],
    },
  },
  "Sakura Garden": {
    kind: "terraces",
    ground: "#8d9c80 #a3af8c #97a585 #6c7566 #f7d9e2",
    heroes: "blossomtree:.78@-.3,-.76 shrine:.5@.46,-.62",
    center: [-0.36, 0.13, 1.1],
    keep: {
      torii: [2, 1.6],
      blossom: [18, 1.35],
      toro: [4, 1.6],
      bench: [2, 1.4],
    },
  },
  Carnival: {
    kind: "rings",
    heroes: "ferris:.82@-.44,-.2 balloonship:.52@.56,-.1",
    center: [0, 0, 1.35],
    keep: {
      tent: [6, 1.4],
      stall: [5, 1.4],
      balloons: [4, 1.6],
      guest: [6, 1.5],
    },
  },
  "Haunted Night": {
    kind: "landmark",
    ground: "#23292c #2f363a #394145 #56636a #b9c4b0",
    heroes: "castle:.95@0,-.42^90@night bare-tree:.5@-.52,-.5",
    center: null,
    keep: {
      crooked: [6, 1.4],
      bare: [6, 1.5],
      grave: [10, 1.6],
      lamp: [4, 1.5],
    },
  },
  "Summer Beach": {
    kind: "coast",
    ground: "#e6cc92 #d9b87a #dcc088 #a8885a #ffffff",
    water: "#2f9fb8 #62c6d0 #e9fbff",
    heroes: "palm:.74@-.24,-.62 beacon:.52@.56,-.38",
    center: [-0.7, -0.3, 1.05],
    keep: {
      shack: [3, 1.4],
      palm: [8, 1.5],
      tower: [1, 1.4],
      parasol: [6, 1.4],
      guest: [3, 1.6],
    },
  },
  "Retro Arcade": {
    kind: "landmark",
    ground: "#160f2c #21163f #2c1c52 #5b3fa0 #ffe14a",
    heroes: "joystick:.56@-.58,-.42",
    center: [0, -0.36, 2.35],
    keep: { cabinet: [22, 1.6], blocks: [4, 1.5], kid: [4, 1.6] },
    huge: 0.72,
  },
  "Lonely Room": {
    kind: "room",
    ground: "#191d28 #2b2c34 #333d50 #4a4c58 #8d9cb8",
    wall: "#2f3747 #394356 #a9c4e0",
    heroes: "window:.66@-.42,-.52^40 floor-lamp:.5@.6,-.32",
    center: null,
    keep: {},
  },
  "Christmas Wonderland": {
    kind: "landmark",
    ground: "#c9d2e2 #dfe5ef #d6dcea #94a3bf #ffffff",
    heroes: "pine-b:1.1@0,-.4 church:.5@-.62,-.42",
    center: null,
    keep: {
      ginger: [8, 1.35],
      cane: [6, 1.6],
      lights: [8, 1.4],
      pine: [8, 1.4],
      soldier: [3, 1.6],
      snowman: [2, 1.5],
      gifts: [8, 1.7],
    },
  },
  "Chill Lofi": {
    kind: "room",
    ground: "#2a2028 #5b4436 #3f5c5a #3b2a26 #d9a86a",
    wall: "#4a3c4a #57475a #ffcf8a",
    heroes: "window:.62@.4,-.54^140 bookcase:.52@-.44,-.5^40",
    center: null,
    keep: { lampion: [3, 1.4], plant: [3, 1.6], books: [4, 1.2] },
  },
  "Overcast Coast": {
    kind: "coast",
    ground: "#5f5a48 #746c56 #6a6450 #34332c #eef2f0",
    water: "#16323e #2f5c68 #dfeaec",
    heroes: "beacon:.86@.56,-.38 church:.46@-.6,-.72",
    center: null,
  },
  "Autumn Town": {
    kind: "blocks",
    ground: "#4a3a2c #6d5a38 #7d6a40 #94764c #f3d9a4",
    heroes: "big-tree:.72@0,-.04^90@fall church:.62@-.5,-.72",
    center: null,
  },
  "Rooftop Summer Night": {
    kind: "skyline",
    ground: "#2b2436 #1c1830 #3a3048 #6d5d8c #ffd0a0",
    heroes: "sky-c:.95@.3,-.64 palm:.5@-.62,.03",
    center: [0.16, 0.05, 1.3],
  },
  "Underwater City": {
    kind: "terraces",
    ground: "#1f5a5c #2c6e6c #276562 #174445 #bfe8d8",
    heroes: "castle:.72@.02,-.74^90@sea archway:.52@.6,-.3",
    center: null,
  },
  "Drive-In Cinema": {
    kind: "stage",
    ground: "#221c2a #2d2536 #2a2233 #665a70 #f0d8a8",
    heroes: "water-tower:.6@.72,-.44",
    center: [0, -0.5, 2.5],
    huge: 0.62,
  },
  "Skate Park": {
    kind: "blocks",
    ground: "#8d8a88 #a39e98 #b7b0a6 #6f6a68 #f7f2e6",
    heroes: "shop-f:.62@.42,-.74 palm:.62@-.62,-.62",
    center: [0, 0, 1.45],
  },
  "Mountain Cabin Storm": {
    kind: "canyon",
    ground: "#2f3a36 #3c4842 #46524a #1f2826 #a9bcb8",
    heroes: "mountain:.8@-.52,-.66 mountain:.66@.6,-.62",
    center: [-0.62, 0.3, 1],
    lift: 0.14,
  },
  "Subway Late Night": {
    kind: "corridor",
    ground: "#14191c #30403f #2b3836 #6f8f84 #ffd98a",
    heroes: "clock:.66@.4,-.5 archway:.62@0,-.84",
    center: [-0.62, 0, 1.15],
  },
  "Y2K Bedroom": {
    kind: "room",
    ground: "#6f5a9a #a98cc8 #e58ac0 #7d64a8 #bdf0ff",
    wall: "#b79ad8 #c8aee6 #8ff0ff",
    heroes: "bunk:.62@-.44,-.48^45 window:.56@.42,-.54^140",
    center: null,
  },
  "Cathedral of Light": {
    kind: "landmark",
    ground: "#262a44 #343a5c #40466c #7f86b8 #ffe9b8",
    heroes: "church:1.12@0,-.42 obelisk:.5@.56,-.46",
    center: null,
  },
  "Wasteland Embers": {
    kind: "canyon",
    ground: "#2a1a14 #3b241a #452a1e #140c0a #ff7a3a",
    heroes: "chimney:.6@-.68,-.36 ruin:.62@.66,-.34",
    center: [0.02, 0.02, 0],
    lift: 0.13,
  },
  "Cloud Kingdom": {
    kind: "islands",
    ground: "#e6ddf4 #f6f0fc #d9e8c8 #b7a6dc #ffffff",
    water: "#9aa6e0 #c3c8f2 #ffffff",
    heroes: "castle:.86@-.46,-.5 watchtower:.5@.56,-.56",
    center: null,
    lift: 0.1,
  },
  "Jersey Club Block Party": {
    kind: "blocks",
    ground: "#2c2024 #4a3230 #6d2f48 #8a5a4c #ffc86a",
    heroes: "shop-f:.76@.38,-.76 speaker:.6@-.2,-.2 speaker:.6@.2,-.2",
    center: [0, 0.04, 0.9],
  },
  "House Warehouse Rave": {
    kind: "stage",
    ground: "#111426 #191d38 #20264a #3fbfb0 #6aa8ff",
    heroes: "speaker:.7@-.42,-.56 speaker:.7@.42,-.56",
    center: [0, -0.54, 1.7],
  },
  "Emo Basement Show": {
    kind: "stage",
    ground: "#1a1012 #281618 #3a1a1e #6a3036 #e8c8b8",
    heroes: "speaker:.62@-.4,-.6 speaker:.62@.4,-.6 drums:.32@0,-.62",
    center: [0, -0.5, 1.2],
  },
  "Anime Rooftop Sunset": {
    kind: "skyline",
    ground: "#b08a92 #8d6a80 #c49aa0 #74566e #fff0dc",
    heroes: "roof-tank:.6@-.56,-.36 sky-e:.84@.24,-.68",
    center: [0.1, 0.06, 1.1],
  },
};
const wetThings =
  /^(ship|rowboat|canoe|docks|boat-rack|freighter|fish|jelly|lily|buoy|sail|stack|surfer|island)$/;

const made = new Map();
export function layoutOf(set, seed = 0) {
  const name = set.name + "|" + (seed % 2),
    was = made.get(name);
  if (was) return was;
  const own = plans[set.name],
    kind = kinds[own.kind],
    flip = !kind.turns && own.kind !== "coast" && seed % 2 ? -1 : 1;
  const lay = {
    ...kind,
    name,
    set: set.name,
    kind: own.kind,
    turns: !!kind.turns,
    huge: own.huge ?? 0,
    keep: own.keep ?? null,
    flip,
  };
  const turned = (line) =>
    flip < 0 ? line.map(([x, y]) => [-x, y]).reverse() : line;
  lay.way = kind.route
    ? trail(flip < 0 ? kind.route.map(([x, y]) => [-x, y]) : kind.route, {
        width: Math.max(0.115, set.way.width),
        soft: kind.soft ?? 3,
      })
    : spiral(set.way);
  lay.raise = (kind.raise?.(own) ?? []).map((q) => ({
    ...q,
    line: turned(q.line),
  }));
  lay.plots = kind.plots.map(([x, y]) => [x * flip, y]);
  if (own.center === null) lay.center = null;
  else {
    const [x, y, s] = own.center;
    lay.center = s ? { x: x * flip, y, s } : null;
  }
  lay.heroes = own.heroes.split(" ").map((s) => {
    const [, n, size, x, y, a, dye] =
      /^([\w-]+):([\d.]+)@([-\d.]+),([-\d.]+)(?:\^([-\d.]+))?(?:@(\w+))?$/.exec(
        s,
      );
    const look = a === undefined ? 90 : +a;
    return {
      name: n,
      size: +size,
      x: +x * flip,
      y: +y,
      look: ((flip < 0 ? 180 - look : look) * PI) / 180,
      dye,
    };
  });
  for (const k of ["tall", "mid", "small", "crowd", "sea"])
    if (kind[k])
      lay[k] = (r, i) => {
        const [x, y] = kind[k](r, i);
        return [x * flip, y];
      };
  lay.isWet = (x, y) => !!kind.wet?.(x * flip, y);
  lay.wants = (n) => wetThings.test(n);
  // How high the ground is.
  lay.high = (x, y) => {
    let h = 0;
    for (const q of lay.raise) if (q.h > h && inside(q.line, x, y)) h = q.h;
    return h;
  };
  const face = kind.face;
  lay.face = face && ((x, y) => (flip < 0 ? PI - face(-x, y) : face(x, y)));
  if (own.ground) {
    const [land, alt, court, edge, line] = own.ground.split(" "),
      [sea, shallow, foam] = (own.water ?? "#234 #345 #456").split(" ");
    lay.tones = (c) => {
      // Another hour or another palette reaches the ground too.
      const lean = (h) => {
        const a = blend(h, c.shelf, 0.16);
        return c.night > 0.8 ? a : light(a, 0.04 * (1 - c.night));
      };
      return {
        land: lean(land),
        alt: lean(alt),
        court: lean(court),
        edge: lean(edge),
        line,
        sea: lean(sea),
        shallow: lean(shallow),
        foam,
        wet: dark(lean(land), 0.28),
      };
    };
    if (own.wall) lay.wall = own.wall.split(" ");
    lay.paint = (g, R, c) => {
      const p = lay.tones(c);
      g.fillStyle = p.land;
      g.beginPath();
      g.arc(R, R, R, 0, TAU);
      g.fill();
      patches(g, R, [p.alt, p.land, dark(p.land, 0.16)], 70, 7, { alpha: 0.4 });
      over(g, R, () => {
        g.scale(flip, 1);
        kind.paint(g, p);
      });
      flecks(g, R, [p.edge, p.line], 240, 11, 0.004, 0.35);
      // It is still a record.
      ringDash(g, R, {
        from: 0.05,
        to: 0.985,
        step: 0.022,
        width: Math.max(0.8, R * 0.003),
        ink: (r, a, n) => [light(p.edge, 0.3), 0.05 + 0.16 * hash(n) ** 2],
      });
    };
  }
  made.set(name, lay);
  return lay;
}
export const plansOf = plans;
