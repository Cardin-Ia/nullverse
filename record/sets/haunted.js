// Haunted Night. A small ghost with a lantern drifts past crooked houses and
// graves to the mansion, where every window wakes at once.
import {
  TAU,
  blend,
  box,
  clamp,
  cone,
  dark,
  ease,
  fade,
  flat,
  glow,
  hash,
  light,
  mix,
  pool,
  rod,
  tube,
} from "../space.js";
import { asphalt, flecks, patches, ribbon, strew } from "../lands.js";
import { bare, facade, lamp, part, puff } from "../pieces.js";
import { disc, fence, hip, line, pumpkin, shape, stand } from "../builds.js";

function crooked(S, o, p) {
  const { v, c } = S,
    s = o.size ?? 1,
    w = 0.062 * s,
    d = 0.054 * s,
    n = 2 + Math.floor(o.r1 * 2),
    tone = c.see(["#4a3c5e", "#3e4a58", "#544256"][Math.floor(o.r2 * 3)], 0.06),
    on =
      clamp(S.lamps * (0.35 + 0.8 * S.voice + 0.5 * S.kick)) *
      (hash(Math.floor(S.t * 7) + Math.floor(o.r3 * 99)) > 0.12 ? 1 : 0.25);
  let y = 0,
    dx = 0;
  if (p.rise < 0.05) return;
  // Each floor leans a little further than the one below.
  for (let j = 0; j < n; j++) {
    const h = 0.045 * s * clamp(p.rise * n - j),
      q = { ...part(p, dx, 0), y, turn: p.turn + (o.r4 - 0.5) * 0.2 * j };
    box(v, q, w * (1 + 0.12 * j), d * (1 + 0.1 * j), h, {
      color: tone,
      top: dark(tone, 0.4),
    });
    for (const u of [-0.2, 0.22])
      box(
        v,
        { ...part(q, u * w, 0), y: y + h * 0.3 },
        w * 0.17,
        d * (1 + 0.1 * j) * 1.012,
        h * 0.44,
        { color: blend("#120c18", c.glass, on), top: null },
      );
    y += h;
    dx += (o.r5 - 0.5) * 0.02 * s;
  }
  const q = { ...part(p, dx, 0), y: 0 };
  hip(S, q, w * 1.5, d * 1.6, y, 0.075 * s * p.rise, c.see("#2c2238", 0.05), {
    lift: 0.0,
  });
  if (o.r5 > 0.5)
    box(
      v,
      { ...part(q, w * 0.35, 0), y },
      0.012 * s,
      0.012 * s,
      0.05 * s * p.rise,
      { color: dark(tone, 0.3) },
    );
  glow(
    v.g,
    c.glass,
    v.X(p.x),
    v.Y(y * 0.5, p.z),
    v.k * 0.06,
    v.k * 0.05,
    0.35 * on,
  );
}
function grave(S, o, p) {
  const { c, v } = S,
    stone = c.see(o.r1 < 0.5 ? "#8d93a6" : "#767c92", 0.08);
  if (p.rise < 0.05) return;
  stand(S, p, 0.045 * (0.8 + 0.5 * o.r2), (g) => {
    g.rotate((o.r3 - 0.5) * 0.4);
    if (o.r4 < 0.28) {
      line(g, stone, 0.2, [
        [0, 0],
        [0, -1.05],
      ]);
      line(g, stone, 0.18, [
        [-0.36, -0.72],
        [0.36, -0.72],
      ]);
      return;
    }
    g.fillStyle = dark(stone, 0.35);
    g.beginPath();
    g.moveTo(-0.26, 0);
    g.lineTo(-0.26, -0.6);
    g.arc(0.06, -0.6, 0.32, Math.PI, 0);
    g.lineTo(0.38, 0);
    g.fill();
    g.fillStyle = stone;
    g.beginPath();
    g.moveTo(-0.34, 0);
    g.lineTo(-0.34, -0.58);
    g.arc(-0.02, -0.58, 0.32, Math.PI, 0);
    g.lineTo(0.3, 0);
    g.fill();
    g.fillStyle = dark(stone, 0.5);
    g.font = '700 0.24px "Space Grotesk"';
    g.fillRect(-0.18, -0.66, 0.32, 0.035);
    g.fillRect(-0.18, -0.55, 0.32, 0.035);
    g.fillRect(-0.12, -0.44, 0.2, 0.035);
  });
  void v;
}
export function ghost(S, x, z, y, h, o = {}) {
  const { v, c, t } = S;
  stand(
    S,
    { x, z, y, rise: 1 },
    h,
    (g) => {
      const w = t * 4 + (o.seed ?? 0);
      g.globalAlpha = o.alpha ?? 0.94;
      g.fillStyle = o.color ?? "#f2f0ff";
      g.beginPath();
      g.moveTo(-0.36, 0.02 + 0.04 * Math.sin(w));
      g.bezierCurveTo(-0.44, -0.6, -0.36, -1, 0, -1);
      g.bezierCurveTo(
        0.36,
        -1,
        0.44,
        -0.6,
        0.36,
        0.02 + 0.04 * Math.sin(w + 2),
      );
      for (let j = 3; j >= 0; j--)
        g.quadraticCurveTo(
          -0.36 + (j + 0.5) * 0.18,
          -0.16 + 0.05 * Math.sin(w + j),
          -0.36 + j * 0.18,
          0.02 + 0.05 * Math.sin(w + j * 1.7),
        );
      g.fill();
      const f = o.face ?? 1;
      g.fillStyle = "#1a1230";
      for (const e of [-0.02, 0.2]) {
        g.beginPath();
        g.ellipse(f * e, -0.68, 0.055, 0.09, 0, 0, TAU);
        g.fill();
      }
      g.beginPath();
      g.ellipse(f * 0.09, -0.47, 0.055, 0.03 + 0.07 * S.voice, 0, 0, TAU);
      g.fill();
      g.globalAlpha = 1;
    },
    undefined,
  );
  void c;
}
function bats(S, push) {
  const { t, v, c } = S;
  if (S.s < 0.08) return;
  for (let j = 0; j < 11; j++) {
    const a = t * (0.35 + 0.25 * hash(j)) * (j % 2 ? 1 : -1) + j * 1.7,
      r = 0.25 + 0.6 * hash(j * 3),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r * 0.8 - 0.1,
      y = 0.3 + 0.28 * hash(j * 7) + 0.02 * Math.sin(t * 3 + j);
    push(z + 0.25, () => {
      const X = v.X(x),
        Y = v.Y(y, z),
        s = v.k * 0.026,
        f = Math.sin(t * 15 + j * 2) * 0.7;
      v.g.fillStyle = dark(c.wall, 0.75);
      v.g.beginPath();
      v.g.moveTo(X, Y - s * 0.12);
      v.g.quadraticCurveTo(X - s * 0.5, Y - s * (0.4 + f), X - s, Y - s * f);
      v.g.quadraticCurveTo(
        X - s * 0.6,
        Y + s * 0.05 - s * f * 0.4,
        X,
        Y + s * 0.24,
      );
      v.g.quadraticCurveTo(
        X + s * 0.6,
        Y + s * 0.05 - s * f * 0.4,
        X + s,
        Y - s * f,
      );
      v.g.quadraticCurveTo(X + s * 0.5, Y - s * (0.4 + f), X, Y - s * 0.12);
      v.g.fill();
    });
  }
}
export default {
  name: "Haunted Night",
  note: "a small ghost, crooked houses, a full house at the end",
  fits: "Hard",
  own: true,
  sure: "halloween witch witches haunted zombie vampire",
  tags: { Rock: 1.3, Electronic: 0.8, "Hip-Hop": 0.8, Emotional: 0.6 },
  words:
    "ghost haunted dark monster scream fear afraid scary devil demon hell dead death die blood witch grave bones shadow shadows nightmare evil",
  talk: [
    "boo",
    "creak",
    "mist",
    "bone",
    "midnight",
    "howl",
    "candle",
    "raven",
    "hollow",
    "whisper",
    "gone",
  ],
  hand: "ghost",
  verbs: ["windows.wake", "doors.creak", "mist.crawl"],
  hour: "Night",
  weather: "Fog",
  backdrops: ["Record Shelf", "Bedroom Desk"],
  tones: {
    wall: "#131334",
    shelf: "#3f3a7a",
    trim: "#8f7ad0",
    desk: "#0a0c16",
    a: "#ff7a1e",
    b: "#7dff9a",
    warm: "#ff9a2e",
    glass: "#ffc04a",
    body: "#15131f",
    line: "#dfe6d8",
    cream: "#ffb347",
  },
  way: { laps: 1.6, from: 0.83, to: 0.27, width: 0.095, wave: 0.016 },
  ground(g, R, c, words) {
    const moor = blend("#3f6a4a", c.wall, 0.42);
    asphalt(g, R, c, words, {
      color: dark(moor, 0.3),
      tone: blend(c.b, moor, 0.45),
      level: 0.4,
      under: (q) =>
        patches(
          q,
          R,
          [moor, dark(moor, 0.5), blend(moor, "#5a3f6e", 0.45)],
          280,
          83,
          { alpha: 0.5 },
        ),
    });
    flecks(g, R, ["#a05a24", "#7a4a2a", "#5a6a4a"], 1000, 41, 0.006, 0.6);
  },
  path(g, R, c, way) {
    const stone = c.see("#8a86a0", 0.05);
    ribbon(g, R, way, dark(stone, 0.68), 1);
    strew(g, R, way, 1100, 7, (q, x, y, r) => {
      q.globalAlpha = 0.5 + 0.5 * r();
      q.fillStyle = blend(stone, r() > 0.5 ? "#000000" : "#ffffff", 0.22 * r());
      q.beginPath();
      q.ellipse(
        x,
        y,
        R * 0.0125 * (0.6 + r() * 0.6),
        R * 0.009 * (0.6 + r() * 0.6),
        r() * 3,
        0,
        TAU,
      );
      q.fill();
    });
  },
  plan({ row, scatter }) {
    const tree = (q) => ({ h: mix(0.13, 0.25, q()) });
    row("crooked", {
      side: 1,
      step: 0.19,
      away: 0.055,
      size0: 0.05,
      each: (q) => ({ size: mix(0.9, 1.25, q()) }),
    });
    row("crooked", { side: -1, step: 0.3, away: 0.06, size0: 0.05, to: 0.75 });
    row("fence", {
      side: -1,
      step: 0.105,
      away: 0.012,
      size0: 0.03,
      w: 0.09,
      h: 0.04,
      posts: 5,
      color: "#4a4660",
    });
    scatter("bare", 22, { inner: 0.28, outer: 0.94, size0: 0.028, each: tree });
    scatter("grave", 46, { inner: 0.26, outer: 0.94, size0: 0.018 });
    scatter("pumpkin", 17, {
      inner: 0.25,
      outer: 0.94,
      size0: 0.02,
      each: (q) => ({ size: mix(0.018, 0.03, q()) }),
    });
    scatter("lamp", 6, { inner: 0.3, outer: 0.9, size0: 0.01, h: 0.075 });
  },
  pieces: { crooked, fence, bare, grave, pumpkin, lamp },
  base(S) {
    // Mist crawls in the grooves.
    const { v, g, t } = S;
    flat(v, 0.002, v.turn * 0.5, () => {
      for (let j = 0; j < 16; j++) {
        const a = j * 2.4 + t * 0.06 * (1 + hash(j)),
          r = 0.25 + 0.65 * hash(j * 3);
        glow(
          g,
          S.c.b,
          Math.cos(a) * r,
          Math.sin(a) * r,
          0.22,
          0.09,
          0.13 * S.open * (0.6 + 0.6 * S.bass),
          0,
        );
      }
    });
  },
  live: bats,
  center(S, push) {
    const { v, c, t } = S,
      e = S.early(0.3, 1.3);
    if (e <= 0) return;
    push(0.0, () => {
      const turn = 0.32,
        tone = c.see("#4b3d62", 0.1),
        slate = c.see("#251d33", 0.05),
        wake = Math.max(S.arrived, S.act("home"), S.drop * 0.8),
        on = clamp(S.keep * (0.3 + 0.35 * S.voice + 0.3 * S.kick) + wake);
      pool(v, c.a, 0, 0.1, 0.34, 0.5 * on, 0);
      // Mansion: a hall, two towers and a crown.
      const hall = { x: 0, z: 0, turn, y: 0 };
      tube(v, 0, 0, 0, 0.19, 0.012, c.see("#3e4a44"), {
        r1: 0.17,
        top: c.see("#4a5a48"),
      });
      const win = (p, w, d, h, cols, rows) => {
        for (let i = 0; i < cols; i++)
          for (let j = 0; j < rows; j++) {
            const lit =
              on *
              (hash(i * 7 + j * 13) > 0.3 - wake ? 1 : 0.12) *
              (hash(Math.floor(t * 6) + i + j * 3) > 0.08 ? 1 : 0.3);
            box(
              v,
              {
                ...part(p, ((i + 0.5) / cols - 0.5) * w * 0.86, 0),
                y: (p.y ?? 0) + h * (0.16 + (0.8 * j) / rows),
              },
              (w / cols) * 0.36,
              d * 1.01,
              (h / rows) * 0.46,
              { color: blend("#0f0a18", c.glass, clamp(lit)), top: null },
            );
          }
      };
      box(v, { ...hall, y: 0.012 }, 0.17, 0.1, 0.09 * e, {
        color: tone,
        top: null,
      });
      win({ ...hall, y: 0.012 }, 0.17, 0.1, 0.09 * e, 5, 2);
      hip(S, hall, 0.19, 0.125, 0.012 + 0.09 * e, 0.05 * e, slate, {
        top: 0.5,
      });
      for (const [u, w, h] of [
        [-0.085, 0.052, 0.15],
        [0.082, 0.058, 0.19],
      ]) {
        const q = { ...part(hall, u, 0.02), y: 0.012 };
        box(v, q, w, w, h * e, { color: tone, top: null });
        win(q, w, w, h * e, 1, 4);
        hip(
          S,
          { ...q, y: 0 },
          w * 1.35,
          w * 1.35,
          0.012 + h * e,
          0.095 * e,
          slate,
        );
      }
      box(v, part(hall, 0, 0.004, 0.012), 0.026, 0.1, 0.046 * e, {
        color: blend("#0d0815", c.warm, wake),
        top: null,
      });
      puff(S, 0, 0, 0.17, 0.5 * e, 0.2, c.b, 0.2);
    });
    for (let j = 0; j < 3; j++) {
      // The others come out to say hello.
      const a = 1.2 + j * 0.5,
        up = Math.max(S.arrived, 0.45 * S.drop);
      push(
        0.17 + j * 0.01,
        () =>
          up > 0.02 &&
          ghost(
            S,
            -0.12 + j * 0.12,
            0.16,
            0.02 + 0.04 * up + 0.01 * Math.sin(t * 2.4 + j),
            0.075 * ease(up),
            { seed: j * 3, alpha: 0.75 * up, face: j ? -1 : 1 },
          ),
      );
      void a;
    }
  },
  hero(S, push, p) {
    const { v, c, t } = S,
      f = Math.cos(p.turn) >= 0 ? 1 : -1,
      y = p.y + 0.02 + 0.008 * Math.sin(t * 2.6);
    push(p.z + 0.012, () => {
      pool(v, c.warm, p.x + f * 0.04, p.z, 0.24, 0.8 * (0.8 + 0.3 * S.kick), 0);
      glow(
        v.g,
        "#cfd6ff",
        v.X(p.x),
        v.Y(y + 0.05, p.z),
        v.k * 0.12,
        v.k * 0.11,
        0.4,
      );
      for (let j = 3; j > 0; j--) {
        const q = S.spot(clamp(S.s - 0.006 * j * (0.6 + S.speed)));
        ghost(S, q.x, q.z, y, 0.105 - j * 0.012, {
          alpha: 0.12 * (4 - j) * 0.6 * S.go,
          face: f,
        });
      }
      ghost(S, p.x, p.z, y, 0.11, { face: f });
      const X = p.x + f * 0.05,
        q = y + 0.03 + 0.003 * Math.sin(t * 5);
      rod(
        v,
        [p.x + f * 0.02, y + 0.055, p.z],
        [X, q + 0.02, p.z],
        0.004,
        c.see("#6a5a4a", 0.4),
      );
      disc(v.g, "#fff1c0", v.X(X), v.Y(q, p.z), v.k * 0.009, v.k * 0.012);
      glow(v.g, c.warm, v.X(X), v.Y(q, p.z), v.k * 0.13, v.k * 0.13, 1);
    });
  },
  sky: {
    name: "a pumpkin moon",
    draw(S, x, z, y) {
      const { v, g, c, t } = S,
        r = 0.162 * v.k * (1 + 0.03 * S.kick),
        X = v.X(x),
        Y = v.Y(y, z) - r * 0.94,
        on =
          clamp(0.55 + 0.35 * S.voice + 0.35 * S.kick) *
          (0.9 + 0.1 * Math.sin(t * 9));
      glow(g, "#ff8a1e", X, Y, r * 3.2, r * 3.2, 0.5 * S.moon * on + 0.1, 0);
      for (const [d, w] of [
        [-0.62, 0.42],
        [0.62, 0.42],
        [-0.34, 0.5],
        [0.34, 0.5],
        [0, 0.46],
      ]) {
        const m = g.createRadialGradient(
          X + d * r - r * 0.1,
          Y - r * 0.4,
          r * 0.05,
          X + d * r,
          Y,
          r,
        );
        m.addColorStop(0, "#ffb45a");
        m.addColorStop(0.6, "#e8741c");
        m.addColorStop(1, "#83300c");
        g.fillStyle = m;
        g.beginPath();
        g.ellipse(
          X + d * r,
          Y,
          w * r,
          r * (0.94 - Math.abs(d) * 0.16),
          0,
          0,
          TAU,
        );
        g.fill();
      }
      if (!S.live) {
        const lit = blend("#5a2406", "#fff0a0", on);
        const P = (pts) =>
          shape(
            g,
            lit,
            pts.map(([a, b]) => [X + a * r, Y + b * r]),
          );
        P([
          [-0.6, -0.12],
          [-0.18, -0.12],
          [-0.42, -0.48],
        ]);
        P([
          [0.6, -0.12],
          [0.18, -0.12],
          [0.42, -0.48],
        ]);
        P([
          [-0.08, 0.1],
          [0.08, 0.1],
          [0, -0.06],
        ]);
        P([
          [-0.68, 0.2],
          [-0.42, 0.3],
          [-0.3, 0.2],
          [-0.14, 0.34],
          [0, 0.24],
          [0.14, 0.34],
          [0.3, 0.2],
          [0.42, 0.3],
          [0.68, 0.2],
          [0.4, 0.62],
          [0.24, 0.52],
          [0.1, 0.66],
          [-0.1, 0.66],
          [-0.24, 0.52],
          [-0.4, 0.62],
        ]);
      }
      glow(g, "#ffd05a", X, Y + r * 0.1, r * 1.1, r * 0.9, 0.5 * on);
      g.strokeStyle = "#4f6a34";
      g.lineWidth = r * 0.17;
      g.beginPath();
      g.moveTo(X, Y - r * 0.85);
      g.quadraticCurveTo(X + r * 0.02, Y - r * 1.12, X + r * 0.2, Y - r * 1.2);
      g.stroke();
      void c;
    },
  },
};
void [cone, facade, fade, light];
