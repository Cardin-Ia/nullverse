// Chill Lofi. A cat strolls along a rug between books, mugs and plants as big as
// houses, to the desk where someone in headphones is still up.
import {
  TAU,
  ball,
  blend,
  box,
  clamp,
  dark,
  ease,
  fade,
  glow,
  hash,
  keep,
  light,
  mix,
  pool,
  rod,
  surface,
  tube,
} from "../space.js";
import {
  asphalt,
  flecks,
  patches,
  ribbon,
  rungs,
  strew,
  warmth,
} from "../lands.js";
import { part, person, puff } from "../pieces.js";
import { beast, disc, line, shape, stand } from "../builds.js";

const covers = [
  "#d9a25c",
  "#7fa88f",
  "#c97b63",
  "#6b83a8",
  "#e9d3a8",
  "#8d6a94",
  "#4f7a78",
];
function books(S, o, p) {
  const { v, c } = S,
    n = 2 + Math.floor(o.r1 * 4);
  let y = 0;
  if (p.rise < 0.05) return;
  for (let j = 0; j < n; j++) {
    const k = hash(j * 7 + Math.floor(o.r2 * 999)),
      h = (0.018 + 0.014 * k) * clamp(p.rise * n - j),
      tone = c.see(
        covers[Math.floor(hash(j * 3 + Math.floor(o.r3 * 99)) * covers.length)],
        0.16,
      ),
      q = {
        ...p,
        y: y + 0.004 * S.kick * j * 0.4,
        turn: p.turn + (k - 0.5) * 0.7,
      };
    if (h <= 0) break;
    box(v, q, 0.1 + 0.018 * k, 0.072, h, {
      color: tone,
      top: light(tone, 0.14),
      edge: fade("#ffffff", 0.14),
    });
    box(
      v,
      { ...q, y: q.y + h * 0.16 },
      0.1 + 0.018 * k + 0.0015,
      0.062,
      h * 0.62,
      { color: c.see("#f2e6cc", 0.1), top: null },
    );
    y += h;
  }
  if (o.r4 > 0.6 && p.up > 0.8)
    mug(S, { r1: o.r5, r2: o.r1, size: 0.6 }, { ...p, y });
}
function mug(S, o, p) {
  const { v, c } = S,
    s = (o.size ?? 1) * 0.036,
    y = p.y ?? 0,
    tone = c.see(
      ["#efe0c6", "#c97b63", "#7fa88f", "#e0b05c"][Math.floor(o.r1 * 4)],
      0.16,
    ),
    h = s * 1.9 * p.rise;
  if (p.rise < 0.05) return;
  v.g.strokeStyle = dark(tone, 0.12);
  v.g.lineWidth = s * 0.34 * v.k;
  v.g.beginPath();
  v.g.ellipse(
    v.X(p.x + s * 1.02),
    v.Y(y + h * 0.5, p.z),
    s * 0.5 * v.k,
    h * 0.27 * v.k,
    0,
    0,
    TAU,
  );
  v.g.stroke();
  tube(v, p.x, p.z, y, s * 0.92, h, tone, { r1: s, top: dark(tone, 0.2) });
  disc(
    v.g,
    c.see("#5a3622", 0.2),
    v.X(p.x),
    v.Y(y + h * 0.97, p.z),
    s * 0.84 * v.k,
    s * 0.84 * v.k * v.sp,
  );
  puff(S, p.x, p.z, y + h, 0.8 * p.up, o.r2, "#fff2e0", 0.13);
}
function plant(S, o, p) {
  const { v, c, g } = S,
    e = p.rise,
    h = 0.05 * e;
  if (e < 0.05) return;
  const pot = c.see(
      ["#c97b63", "#e9d3a8", "#6b83a8"][Math.floor(o.r1 * 3)],
      0.1,
    ),
    leaf = c.see(["#5f9468", "#7fae78", "#4f8a74"][Math.floor(o.r2 * 3)], 0.1);
  tube(v, p.x, p.z, 0, 0.026, h * 0.8, pot, {
    r1: 0.034,
    top: c.see("#3a2a22"),
  });
  const X = v.X(p.x),
    Y = v.Y(h * 0.75, p.z),
    n = 11;
  for (let j = 0; j < n; j++) {
    const a =
        -Math.PI / 2 +
        ((j - (n - 1) / 2) / n) * 2.7 +
        0.05 * S.sway +
        0.03 * Math.sin(S.t * 0.9 + j),
      L = v.k * (0.075 + 0.05 * hash(j * 3 + Math.floor(o.r3 * 99))) * e;
    g.save();
    g.translate(X, Y);
    g.rotate(a);
    g.fillStyle = blend(leaf, j % 2 ? "#ffffff" : "#0a1a14", 0.14);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(L * 0.5, -L * 0.26, L, 0);
    g.quadraticCurveTo(L * 0.5, L * 0.26, 0, 0);
    g.fill();
    g.restore();
  }
}
function pencil(S, o, p) {
  const { v, c } = S,
    e = p.rise,
    r = 0.028;
  if (e < 0.05) return;
  tube(
    v,
    p.x,
    p.z,
    0,
    r,
    0.055 * e,
    c.see(covers[Math.floor(o.r1 * covers.length)], 0.12),
    { top: "#1a1418" },
  );
  for (let j = 0; j < 4; j++) {
    const a = (j - 1.5) * 0.16,
      h = (0.12 + 0.03 * hash(j)) * e,
      x = p.x + (j - 1.5) * 0.011,
      top = [x + a * h, h, p.z],
      tone = c.see(["#e8b53c", "#d8674f", "#5c9a8a", "#e9d3a8"][j], 0.15);
    rod(v, [x, 0.05 * e, p.z], top, 0.008, tone);
    rod(v, top, [x + a * (h + 0.016), h + 0.015, p.z], 0.004, "#f0d8b0");
  }
}
function tape(S, o, p) {
  // A cassette standing on its edge, reels turning.
  const { v, c, g, t } = S,
    e = p.rise;
  if (e < 0.05) return;
  const w = 0.095,
    h = 0.06 * e,
    tone = c.see(covers[Math.floor(o.r1 * covers.length)], 0.18),
    q = { ...p, turn: (o.r2 - 0.5) * 0.7 };
  box(v, q, w, 0.016, h, { color: tone, top: light(tone, 0.2) });
  g.save();
  g.translate(v.X(p.x), v.Y(h / 2, p.z + 0.008));
  g.scale(v.k * Math.cos(q.turn), v.k);
  g.fillStyle = c.see("#f4e8d0", 0.2);
  g.fillRect(-w * 0.41, -h * 0.4, w * 0.82, h * 0.62);
  g.fillStyle = tone;
  g.fillRect(-w * 0.41, -h * 0.26, w * 0.82, h * 0.05);
  g.fillStyle = "#241a22";
  g.beginPath();
  g.roundRect(-w * 0.3, -h * 0.13, w * 0.6, h * 0.27, h * 0.12);
  g.fill();
  for (const s of [-1, 1]) {
    disc(g, "#f4e8d0", s * w * 0.18, 0.0003, h * 0.1);
    for (let j = 0; j < 3; j++)
      line(g, "#241a22", h * 0.03, [
        [s * w * 0.18, 0],
        [
          s * w * 0.18 + Math.cos(t * 1.8 + j * 2.09) * h * 0.09,
          Math.sin(t * 1.8 + j * 2.09) * h * 0.09,
        ],
      ]);
  }
  g.restore();
}
function radio(S, o, p) {
  const { v, c, g, bands } = S,
    e = p.rise;
  if (e < 0.05) return;
  const h = 0.062 * e,
    tone = c.see("#a8623e", 0.15);
  box(v, { ...p, turn: 0.1 }, 0.12, 0.036, h, {
    color: tone,
    top: light(tone, 0.2),
    edge: fade("#ffe0b0", 0.4),
  });
  const X = v.X(p.x),
    Y = v.Y(h * 0.52, p.z + 0.018);
  for (const s of [-1, 1]) {
    disc(
      g,
      "#231a1c",
      X + s * v.k * 0.036,
      Y,
      v.k * 0.019 * (1 + 0.12 * S.bass),
    );
    disc(
      g,
      c.see("#c9a878", 0.1),
      X + s * v.k * 0.036,
      Y,
      v.k * 0.009 * (1 + 0.3 * S.bass),
    );
  }
  for (let j = 0; j < 6; j++) {
    const m = clamp((bands?.[3 + j * 4] ?? 0.3) * 0.9);
    g.fillStyle = c.warm;
    g.fillRect(
      X + (j - 2.7) * v.k * 0.0045,
      Y + v.k * 0.01,
      v.k * 0.0032,
      -v.k * 0.026 * m - 1,
    );
  }
  rod(
    v,
    [p.x + 0.04, h, p.z],
    [p.x + 0.085, h + 0.075 * e, p.z],
    0.0025,
    c.see("#d8d4de", 0.2),
  );
}
export default {
  name: "Chill Lofi",
  note: "a cat, giant books, someone still up in headphones",
  fits: "Chill",
  tags: { Chill: 2, Emotional: 0.8, "Hip-Hop": 0.6 },
  words:
    "chill lofi study relax easy slow lazy sleepy dream dreaming coffee tea cat book books cozy calm mellow vibe soft sunday morning homework",
  talk: [
    "mellow",
    "tape",
    "cat",
    "study",
    "steam",
    "loop",
    "sunday",
    "hum",
    "warm",
    "page",
    "slow",
  ],
  hand: "cat",
  verbs: ["tape.loop", "steam.rise", "pages.turn"],
  hour: "Night",
  weather: "Dust Motes",
  objects: ["Coffee Mug", "Headphones"],
  backdrops: ["Bedroom Desk", "Cafe Table"],
  tones: {
    wall: "#2a2140",
    shelf: "#7a5a6e",
    trim: "#d9a878",
    desk: "#191428",
    a: "#e8877a",
    b: "#7fc4b4",
    warm: "#ffb56a",
    glass: "#ffe0a4",
    body: "#221a30",
    line: "#ffeedd",
    cream: "#ffd9a8",
  },
  way: { laps: 1.35, from: 0.81, to: 0.28, width: 0.13 },
  ground(g, R, c, words) {
    // A wooden floor, boards bent round the record.
    const wood = blend("#b0703f", c.wall, 0.34);
    asphalt(g, R, c, words, {
      color: wood,
      tone: light(wood, 0.35),
      level: 0.4,
      under: (q) =>
        patches(q, R, [light(wood, 0.1), dark(wood, 0.16)], 200, 29, {
          alpha: 0.4,
        }),
    });
    for (let r = 0.12, j = 0; r < 0.97; r += 0.052, j++) {
      g.strokeStyle = dark(wood, 0.45);
      g.globalAlpha = 0.7;
      g.lineWidth = R * 0.0035;
      g.beginPath();
      g.arc(R, R, r * R, 0, TAU);
      g.stroke();
      for (let i = 0; i < 4 + r * 10; i++) {
        const a = hash(j * 31 + i * 7) * TAU;
        g.beginPath();
        g.moveTo(R + Math.cos(a) * r * R, R + Math.sin(a) * r * R);
        g.lineTo(
          R + Math.cos(a) * (r + 0.052) * R,
          R + Math.sin(a) * (r + 0.052) * R,
        );
        g.stroke();
      }
    }
    g.globalAlpha = 1;
    warmth(g, R, c.warm, 0.42, 0.6);
    flecks(g, R, [c.warm, "#ffffff"], 300, 5, 0.003, 0.4);
  },
  path(g, R, c, way) {
    // A long knitted rug with stripes and fringe.
    const a = c.see("#b8574e", 0.1),
      b = c.see("#e9cfa2", 0.08),
      d = c.see("#4f7a78", 0.08);
    rungs(g, R, way, b, 1.5, 1.08, 0.003, 0.7);
    ribbon(g, R, way, a, 0.96);
    ribbon(g, R, way, b, 0.8);
    ribbon(g, R, way, d, 0.68);
    ribbon(g, R, way, a, 0.42);
    rungs(g, R, way, b, 7, 0.2, 0.017, 0.95);
    for (const s of [-0.275, 0.275]) dashes2(g, R, way, b, s);
    strew(g, R, way, 2600, 17, (q, x, y, r) => {
      q.globalAlpha = 0.16;
      q.fillStyle = r() > 0.5 ? "#ffffff" : "#000000";
      q.fillRect(x, y, R * 0.004, R * 0.004);
    });
  },
  plan({ row, scatter }) {
    row("lampion", { side: 1, step: 0.62, away: 0.045, size0: 0.03 });
    row("books", { side: 1, step: 0.18, away: 0.06, size0: 0.058 });
    row("mug", { side: -1, step: 0.42, away: 0.05, size0: 0.045, to: 0.75 });
    row("radio", { side: 1, step: 0.9, away: 0.06, size0: 0.055, from: 0.2 });
    scatter("plant", 11, { inner: 0.34, outer: 0.92, size0: 0.042 });
    scatter("pencil", 5, { inner: 0.34, outer: 0.92, size0: 0.036 });
    scatter("tape", 9, { inner: 0.32, outer: 0.92, size0: 0.042 });
    scatter("books", 8, { inner: 0.34, outer: 0.9, size0: 0.052 });
    scatter("page", 16, { inner: 0.28, outer: 0.94, size0: 0.022, gap: 0 });
    scatter("yarn", 7, { inner: 0.3, outer: 0.94, size0: 0.02 });
  },
  pieces: {
    books,
    mug,
    plant,
    pencil,
    tape,
    radio,
    lampion(S, o, p) {
      const { v, c } = S,
        h = 0.15 * p.rise;
      rod(v, [p.x, 0, p.z], [p.x, h, p.z], 0.005, c.see("#5a4238", 0.1));
      tube(v, p.x, p.z, 0, 0.022, 0.006, c.see("#5a4238", 0.1));
      tube(
        v,
        p.x,
        p.z,
        h * 0.86,
        0.034,
        h * 0.32,
        blend("#8a6a50", light(c.warm, 0.35), S.lamps),
        { r1: 0.02, top: null },
      );
      glow(
        v.g,
        c.warm,
        v.X(p.x),
        v.Y(h, p.z),
        v.k * 0.13,
        v.k * 0.12,
        0.8 * S.lamps * (0.85 + 0.2 * S.kick),
      );
      pool(v, c.warm, p.x, p.z, 0.17, 0.5 * S.lamps, 0);
    },
    page(S, o, p) {
      const { v, c } = S;
      box(
        v,
        { ...p, turn: p.turn + o.r1 * 3 },
        0.034 * p.rise,
        0.044 * p.rise,
        0.0012,
        { color: c.see(o.r2 > 0.7 ? "#ffd9a0" : "#f4ead8", 0.1) },
      );
    },
    yarn(S, o, p) {
      const { v, c, g } = S,
        r = 0.019 * p.rise,
        tone = c.see(covers[Math.floor(o.r1 * covers.length)], 0.15);
      if (r < 0.003) return;
      ball(v, p.x, p.z, r, r, tone, { shade: 0.35 });
      g.strokeStyle = light(tone, 0.3);
      g.lineWidth = Math.max(0.6, v.k * 0.0016);
      for (let j = 0; j < 4; j++) {
        g.beginPath();
        g.ellipse(
          v.X(p.x),
          v.Y(r, p.z),
          r * v.k * 0.9,
          r * v.k * (0.2 + j * 0.2),
          0.6 + j * 0.3,
          0.3,
          2.9,
        );
        g.stroke();
      }
    },
  },
  center(S, push) {
    const { v, c, g, t } = S,
      e = S.early(0.3, 1.1);
    if (e <= 0) return;
    const on = clamp(S.keep * (0.9 + 0.12 * S.kick));
    push(0.0, () => {
      pool(v, c.warm, 0, 0.05, 0.42, 0.75 * on, 0);
      tube(v, 0, 0, 0, 0.2, 0.006, c.see("#4f7a78", 0.12), {
        top: c.see("#5f9088", 0.14),
      });
      // Corner of a room: a window with the night in it, shelves, a desk.
      const at = (x, y, z) => [v.X(x), v.Y(y, z)],
        face = (pts, col) =>
          shape(
            g,
            col,
            pts.map((q) => at(...q)),
          ),
        h = 0.2 * e,
        w = 0.17,
        z = -0.085,
        back = blend(c.see("#5a4668"), light(c.warm, 0.12), 0.42 * on);
      face(
        [
          [-w, 0, z],
          [w, 0, z],
          [w, h, z],
          [-w, h, z],
        ],
        back,
      );
      if (e < 0.9) return;
      const pane = keep("lofiwin" + c.key, () => {
        const q = surface(120, 96),
          k = q.getContext("2d"),
          m = k.createLinearGradient(0, 0, 0, 96);
        m.addColorStop(0, "#1b2148");
        m.addColorStop(1, "#7a5a8e");
        k.fillStyle = m;
        k.fillRect(0, 0, 120, 96);
        for (let j = 0; j < 12; j++) {
          k.fillStyle = "#14162c";
          const x = j * 11 - 4,
            y = 46 + 34 * hash(j * 3);
          k.fillRect(x, y, 10, 96);
          k.fillStyle = "#ffd58a";
          for (let i = 0; i < 6; i++)
            if (hash(j * 9 + i) > 0.55)
              k.fillRect(x + 2 + (i % 2) * 4, y + 5 + i * 5, 2, 2.5);
        }
        k.fillStyle = "#fff0cc";
        k.beginPath();
        k.arc(90, 20, 8, 0, TAU);
        k.fill();
        return q;
      });
      const [px, py] = at(-0.045, h * 0.88, z),
        [qx, qy] = at(0.105, h * 0.36, z);
      g.drawImage(pane, px, py, qx - px, qy - py);
      g.strokeStyle = c.see("#e8d3b0", 0.25);
      g.lineWidth = Math.max(1.2, v.k * 0.005);
      g.strokeRect(px, py, qx - px, qy - py);
      line(g, g.strokeStyle, g.lineWidth * 0.7, [
        [(px + qx) / 2, py],
        [(px + qx) / 2, qy],
      ]);
      for (let i = 0; i < 2; i++) {
        const y = h * (0.46 + i * 0.28);
        line(g, c.see("#8a5a3c", 0.2), Math.max(1.4, v.k * 0.006), [
          at(-w * 0.96, y, z),
          at(-0.062, y, z),
        ]);
        for (let j = 0; j < 9; j++) {
          const [X, Y] = at(-w * 0.93 + j * 0.0105, y, z),
            H = v.k * (0.026 + 0.012 * hash(j * 5 + i));
          g.fillStyle = c.see(covers[(j * 3 + i) % covers.length], 0.2);
          g.fillRect(X, Y - H, v.k * 0.009, H);
        }
      }
      // Fairy lights along the top.
      for (let j = 0; j < 15; j++) {
        const [X, Y] = at(
          -w + (j / 14) * 2 * w,
          h * (0.985 - 0.035 * Math.sin(((j % 5) / 5) * Math.PI)),
          z,
        );
        glow(
          g,
          c.warm,
          X,
          Y,
          v.k * 0.022,
          v.k * 0.022,
          on * ((j + Math.floor(S.beat)) % 2 ? 1 : 0.5),
        );
      }
      const wood = c.see("#9a6844", 0.2 + 0.2 * on);
      for (const x of [-0.07, 0.1])
        for (const q of [-0.03, 0.02])
          rod(v, [x, 0, q], [x, 0.052, q], 0.006, dark(wood, 0.3));
      box(v, { x: 0.015, z: -0.005, y: 0.05, turn: 0 }, 0.2, 0.07, 0.007, {
        color: wood,
        top: light(wood, 0.12),
      });
      box(v, { x: 0.03, z: -0.026, y: 0.062, turn: 0 }, 0.07, 0.006, 0.044, {
        color: "#2a2434",
        top: null,
      });
      const [sx, sy] = at(-0.002, 0.103, -0.023),
        [ex, ey] = at(0.062, 0.065, -0.023);
      g.fillStyle = blend("#1a2438", c.b, 0.55 * on);
      g.fillRect(sx, sy, ex - sx, ey - sy);
      for (let j = 0; j < 5; j++) {
        g.fillStyle = ["#ffffff", c.warm, c.a][j % 3];
        g.fillRect(
          sx + (ex - sx) * 0.1,
          sy + (ey - sy) * (0.16 + j * 0.16),
          (ex - sx) * (0.25 + 0.5 * hash(j + Math.floor(S.beat / 2))),
          Math.max(0.8, (ey - sy) * 0.06),
        );
      }
      mug(
        S,
        { size: 0.32, r1: 0.1, r2: 0.4 },
        { x: 0.09, z: 0.005, y: 0.057, rise: 1, up: 1 },
      );
      const [lx, ly] = at(-0.06, 0.115, -0.01);
      rod(v, [-0.07, 0.057, -0.015], [-0.06, 0.112, -0.01], 0.004, "#2a2430");
      shape(g, light(c.warm, 0.5 * on), [
        [lx - v.k * 0.017, ly + v.k * 0.012],
        [lx + v.k * 0.017, ly + v.k * 0.012],
        [lx + v.k * 0.008, ly - v.k * 0.008],
        [lx - v.k * 0.008, ly - v.k * 0.008],
      ]);
      glow(g, c.warm, lx, ly + v.k * 0.012, v.k * 0.15, v.k * 0.13, 0.85 * on);
    });
    push(0.05, () => {
      if (e < 0.9) return;
      // Head goes with the beat, cans on.
      const nod = 0.035 * Math.sin(S.beat * Math.PI) + 0.02 * S.kick;
      tube(v, 0.015, 0.048, 0, 0.022, 0.03, c.see("#b8574e", 0.2));
      person(S, 0.015, 0.05, {
        h: 0.105,
        y: 0.012,
        sit: true,
        coat: "#7fa88f",
        hair: "#3a241c",
        face: 1,
        lean: nod,
        wave: S.arrived > 0.6 ? 0.5 : 0,
        lit: 0.6,
      });
      const X = v.X(0.015 + nod * 0.09),
        Y = v.Y(0.012 + 0.078, 0.05);
      g.strokeStyle = c.a;
      g.lineWidth = Math.max(1.4, v.k * 0.006);
      g.beginPath();
      g.arc(X, Y, v.k * 0.0165, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
      for (const s of [-1, 1])
        disc(
          g,
          c.a,
          X + s * v.k * 0.0165,
          Y + v.k * 0.001,
          v.k * 0.0052,
          v.k * 0.0085,
        );
    });
    void t;
  },
  hero(S, push, p) {
    const { v, c } = S,
      home = S.arrived;
    push(p.z + 0.012, () => {
      pool(v, c.warm, p.x, p.z, 0.13, 0.5);
      beast(S, p, {
        kind: "cat",
        size: 0.085,
        color: "#f0a050",
        walk: home < 0.5,
        pace: 4 + 4.5 * S.speed,
        lit: 0.55,
      });
      if (home > 0.5) {
        // Purring.
        for (let j = 0; j < 3; j++) {
          const u = (S.t * 0.4 + j / 3) % 1;
          v.g.globalAlpha = Math.sin(Math.PI * u) * home;
          v.g.fillStyle = c.a;
          v.g.font = `700 ${v.k * 0.03}px "Space Grotesk"`;
          v.g.fillText(
            "♥",
            v.X(p.x + 0.02 + 0.01 * Math.sin(u * 6 + j)),
            v.Y(0.1 + 0.08 * u, p.z),
          );
        }
        v.g.globalAlpha = 1;
      }
    });
  },
  sky: {
    name: "a paper lamp",
    draw(S, x, z, y) {
      const { v, g, c } = S,
        r = 0.158 * v.k,
        X = v.X(x),
        Y = v.Y(y, z) - r,
        on = 0.82 + 0.2 * S.kick + 0.1 * S.voice;
      glow(g, c.warm, X, Y, r * 3.6, r * 3.6, 0.6 * S.moon * on, 0);
      const m = g.createRadialGradient(X, Y + r * 0.1, r * 0.1, X, Y, r * 1.05);
      m.addColorStop(0, "#fffaf0");
      m.addColorStop(0.55, "#ffe2b0");
      m.addColorStop(1, "#d89a62");
      g.fillStyle = m;
      g.beginPath();
      g.arc(X, Y, r, 0, TAU);
      g.fill();
      g.strokeStyle = "#a8683c80";
      g.lineWidth = Math.max(0.7, r * 0.018);
      for (let j = -6; j < 7; j++) {
        const q = j / 7 + 0.02 * Math.sin(j * 5);
        g.beginPath();
        g.ellipse(
          X,
          Y + q * r,
          r * Math.sqrt(Math.max(0, 1 - q * q)),
          r * 0.09,
          0.03 * Math.sin(j * 3),
          0,
          Math.PI,
        );
        g.stroke();
      }
      g.fillStyle = "#6a4632";
      g.fillRect(X - r * 0.2, Y - r * 1.05, r * 0.4, r * 0.08);
    },
  },
};
function dashes2(g, R, way, color, off) {
  ribbon(g, R, way, color, 0.035, 0.9, off);
}
void [ease, mix, part, stand];
