// Christmas Wonderland. A toy train brings presents round the record to the big
// tree. When it gets there every light on it comes on.
import {
  TAU,
  ball,
  blend,
  box,
  clamp,
  cone,
  dark,
  ease,
  fade,
  glow,
  hash,
  light,
  mix,
  pool,
  rod,
  tube,
} from "../space.js";
import { ribbon, rungs, warmth } from "../lands.js";
import { house, part, person, pine, puff } from "../pieces.js";
import { disc, garland, line, shape, snowman, stand } from "../builds.js";
import { skaters, snowfield, pond } from "./snow-village.js";
import village from "./snow-village.js";

const bright = ["#ff3b4a", "#ffd24a", "#4ad07a", "#4ab8ff", "#ff8ad0"];
function present(S, x, z, y, s, n, rise = 1) {
  const { v, c } = S,
    k = hash(n * 7),
    tone = c.see(
      ["#d8323c", "#2f8f55", "#2f6fd0", "#f2e8d8", "#8a4ac0"][
        Math.floor(hash(n * 3) * 5)
      ],
      0.35,
    ),
    band = c.see(
      ["#ffd24a", "#ffffff", "#ff5a6a"][Math.floor(hash(n * 11) * 3)],
      0.45,
    ),
    w = s * (0.8 + 0.5 * k),
    h = s * (0.6 + 0.6 * hash(n * 13)) * rise,
    p = { x, z, y, turn: k * 0.8 - 0.4 };
  box(v, p, w, w * 0.9, h, { color: tone, top: light(tone, 0.2) });
  box(v, p, w * 0.2, w * 0.92, h * 1.02, { color: band, top: band });
  disc(
    v.g,
    band,
    v.X(x) - w * 0.16 * v.k,
    v.Y(y + h, z) - w * 0.08 * v.k,
    w * 0.17 * v.k,
    w * 0.11 * v.k,
  );
  disc(
    v.g,
    band,
    v.X(x) + w * 0.16 * v.k,
    v.Y(y + h, z) - w * 0.08 * v.k,
    w * 0.17 * v.k,
    w * 0.11 * v.k,
  );
}
// Gingerbread, icing and gumdrops.
function ginger(S, o, p) {
  const { v, c } = S,
    s = o.size ?? 1,
    e = p.rise;
  if (e < 0.05) return;
  house(
    S,
    {
      size: s,
      w: 0.09,
      d: 0.075,
      h: 0.05,
      peak: 0.052,
      color: "#b56a32",
      roof: ["#e9e2ec", "#d8434f", "#8a4a2a"][Math.floor(o.r1 * 3)],
      r1: o.r2,
      chimney: true,
      snow: 0.4,
      style: "ginger",
    },
    p,
  );
  const n = 7,
    f = Math.cos(p.turn) >= 0 ? 1 : -1;
  for (let j = 0; j < n; j++) {
    const q = part(
        p,
        (j / (n - 1) - 0.5) * 0.098 * s,
        f * 0.044 * s,
        0.05 * s * e,
      ),
      tone = bright[j % 5];
    disc(v.g, light(tone, 0.15), v.X(q.x), v.Y(q.y, q.z), v.k * 0.006);
    glow(
      v.g,
      tone,
      v.X(q.x),
      v.Y(q.y, q.z),
      v.k * 0.022,
      v.k * 0.022,
      S.lamps * ((j + Math.floor(S.beat * 2)) % 2 ? 0.9 : 0.35),
    );
  }
  void c;
}
function cane(S, o, p) {
  const { c } = S;
  stand(S, p, 0.085 * (0.8 + 0.4 * o.r1), (g) => {
    const f = o.r2 > 0.5 ? 1 : -1,
      path = () => {
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -0.75);
        g.arc(
          f * 0.17,
          -0.75,
          0.17,
          f > 0 ? Math.PI : 0,
          f > 0 ? 0 : Math.PI,
          f < 0,
        );
        g.lineTo(f * 0.34, -0.66);
      };
    g.lineWidth = 0.12;
    g.strokeStyle = c.see("#fff6f2", 0.3);
    path();
    g.stroke();
    g.lineCap = "butt";
    g.setLineDash([0.09, 0.09]);
    g.strokeStyle = c.see("#e0283a", 0.4);
    path();
    g.stroke();
    g.setLineDash([]);
  });
}
function soldier(S, o, p) {
  const { c } = S,
    arm = 0.25 * Math.max(0, Math.sin(S.beat * Math.PI));
  stand(S, p, 0.075, (g) => {
    g.fillStyle = c.see("#22283a", 0.1);
    g.fillRect(-0.13, -0.38, 0.11, 0.38);
    g.fillRect(0.02, -0.38, 0.11, 0.38);
    g.fillStyle = c.see("#d2303a", 0.3);
    g.fillRect(-0.17, -0.7, 0.34, 0.34);
    line(g, c.see("#ffd24a", 0.4), 0.035, [
      [-0.15, -0.66],
      [0.15, -0.4],
    ]);
    line(g, c.see("#d2303a", 0.3), 0.08, [
      [0.18, -0.66],
      [0.26, -0.48 - arm],
    ]);
    line(g, c.see("#d2303a", 0.3), 0.08, [
      [-0.18, -0.66],
      [-0.24, -0.4],
    ]);
    disc(g, c.see("#f0c09a", 0.3), 0, -0.79, 0.11);
    g.fillStyle = "#15121c";
    g.fillRect(-0.12, -1.12, 0.24, 0.27);
    g.fillStyle = c.see("#ffd24a", 0.4);
    g.fillRect(-0.12, -0.9, 0.24, 0.035);
  });
}
function star(g, X, Y, r, tone, turn = 0) {
  g.fillStyle = tone;
  g.beginPath();
  for (let j = 0; j < 10; j++) {
    const a = -Math.PI / 2 + (j / 10) * TAU + turn,
      q = j % 2 ? r * 0.46 : r;
    g.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q);
  }
  g.closePath();
  g.fill();
}
export default {
  ...village,
  name: "Christmas Wonderland",
  note: "a toy train, gingerbread, and the big tree",
  fits: "",
  own: true,
  sure: "christmas xmas santa jingle mistletoe reindeer sleigh noel",
  tags: { Pop: 0.4, Chill: 0.4, Emotional: 0.3 },
  words:
    "christmas xmas santa jingle bells reindeer merry holiday mistletoe sleigh noel gift gifts present presents tree snowman carol holly december",
  talk: [
    "merry",
    "bright",
    "jingle",
    "cocoa",
    "bells",
    "snow",
    "gift",
    "star",
    "carol",
    "cozy",
    "north",
  ],
  hand: "train",
  verbs: ["lights.twinkle", "bells.ring", "gifts.stack"],
  hour: "Night",
  weather: "Snow",
  objects: ["Gift Boxes", "Candle"],
  backdrops: ["Fireplace", "City Window"],
  snowy: 0.85,
  tones: {
    wall: "#3a1220",
    shelf: "#7a2f38",
    trim: "#e8b45a",
    desk: "#1c0a12",
    a: "#ff4250",
    b: "#4fd08a",
    warm: "#ffc45a",
    glass: "#ffe39a",
    body: "#24121c",
    line: "#fff4e4",
    cream: "#ffe28a",
  },
  way: { laps: 1.45, from: 0.82, to: 0.32, width: 0.1 },
  ground(g, R, c, words) {
    snowfield(g, R, c, words, {
      color: blend("#eef2fb", "#4a5a8a", 0.36 * c.night),
    });
    warmth(g, R, c.warm, 0.36, 0.7);
  },
  path(g, R, c, way) {
    ribbon(g, R, way, blend("#a9b6d6", "#4a5a8a", 0.25), 0.8, 0.8);
    rungs(g, R, way, c.see("#8a5a38", 0.1), 1.9, 0.6, 0.0085, 1);
    for (const s of [-0.2, 0.2]) {
      ribbon(g, R, way, "#3a3040", 0.075, 1, s);
      ribbon(g, R, way, "#e9e4ee", 0.035, 1, s);
    }
  },
  plan({ row, scatter }) {
    row("ginger", { side: 1, step: 0.21, away: 0.055, size0: 0.058 });
    row("ginger", {
      side: -1,
      step: 0.3,
      away: 0.06,
      size0: 0.055,
      to: 0.62,
      size: 0.9,
    });
    row("cane", { side: 1, step: 0.105, away: 0.006, size0: 0.012 });
    row("lights", { side: -1, step: 0.17, away: 0.006, size0: 0.008 });
    scatter("pine", 26, {
      inner: 0.34,
      outer: 0.95,
      size0: 0.03,
      lights: true,
      each: (q) => ({ h: mix(0.1, 0.2, q()) }),
    });
    scatter("soldier", 14, { inner: 0.3, outer: 0.93, size0: 0.018 });
    scatter("snowman", 7, { inner: 0.32, outer: 0.92, size0: 0.026 });
    scatter("gifts", 20, { inner: 0.3, outer: 0.95, size0: 0.022 });
  },
  pieces: {
    ginger,
    cane,
    soldier,
    pine,
    snowman,
    gifts: (S, o, p) => {
      present(S, p.x, p.z, 0, 0.03, Math.floor(o.r1 * 999), p.rise);
      if (o.r2 > 0.5)
        present(
          S,
          p.x + 0.022,
          p.z + 0.012,
          0,
          0.02,
          Math.floor(o.r3 * 999),
          p.rise,
        );
    },
    lights(S, o, p) {
      const { v, c } = S;
      rod(
        v,
        [p.x, 0, p.z],
        [p.x, 0.085 * p.rise, p.z],
        0.004,
        c.see("#7a4a34"),
      );
    },
  },
  live(S, push) {
    skaters(S, push, 5);
    const posts = S.plan.list.filter((o) => o.kind === "lights");
    for (let j = 0; j + 1 < posts.length; j++) {
      if (S.s < posts[j + 1].s + 0.03) continue;
      const a = S.polar(posts[j].r, posts[j].a),
        b = S.polar(posts[j + 1].r, posts[j + 1].a);
      if (Math.hypot(a.x - b.x, a.z - b.z) > 0.26) continue;
      push((a.z + b.z) / 2, () => garland(S, a, b, 0.085, bright, 0.022, 7));
    }
    void pond;
  },
  center(S, push) {
    const { v, c, g, t } = S,
      e = S.early(0.3, 1.3);
    if (e <= 0) return;
    push(0.01, () => {
      const full = Math.max(S.arrived, 0.45 + 0.4 * S.level),
        on = clamp(S.keep * full),
        H = 0.44 * e;
      pool(v, c.warm, 0, 0.06, 0.42, 0.7 * on, 0);
      tube(v, 0, 0, 0, 0.022, 0.04, c.see("#5a3a28", 0.1), { top: null });
      const tone = c.see("#1f6a48", 0.22);
      for (let j = 0; j < 5; j++)
        cone(
          v,
          0,
          0,
          0.03 + H * 0.17 * j,
          0.15 * (1 - j * 0.17) * (0.4 + 0.6 * e),
          H * 0.32,
          light(tone, j * 0.035),
          { snow: 0.45 * S.cover },
        );
      // Lights wind up the tree in a spiral, and run with the beat.
      const n = 62;
      for (let j = 0; j < n; j++) {
        const u = j / n,
          a = u * TAU * 6 + v.turn,
          z = Math.sin(a);
        if (z < -0.12 || u > full * 1.05) continue;
        const r = 0.148 * (1 - u * 0.92),
          X = v.X(Math.cos(a) * r),
          Y = v.Y(0.05 + H * 0.93 * u, z * r),
          tint = bright[j % 5],
          lit = ((j + Math.floor(S.beat * 2)) % 3 ? 0.5 : 1) * on;
        disc(g, light(tint, 0.45 * lit), X, Y, v.k * 0.0058);
        glow(g, tint, X, Y, v.k * 0.032, v.k * 0.032, lit);
      }
      const X = v.X(0),
        Y = v.Y(0.06 + H, 0),
        big = 0.032 + 0.012 * S.arrived + 0.006 * S.kick;
      glow(
        g,
        "#ffe28a",
        X,
        Y,
        v.k * 0.24 * (0.5 + full),
        v.k * 0.24 * (0.5 + full),
        on,
      );
      star(g, X, Y, big * v.k, light("#ffd24a", 0.3 * on), 0.1 * Math.sin(t));
    });
    // The pile grows as the train goes round.
    const n = Math.round(4 + 16 * S.s + 5 * S.arrived);
    for (let j = 0; j < n; j++) {
      const a = j * 2.4 + v.turn,
        r = 0.135 + 0.05 * hash(j * 5),
        x = Math.cos(a) * r,
        z = Math.sin(a) * r * 0.95;
      push(z, () => present(S, x, z, 0, 0.034, j + 3));
    }
    if (S.s > 0.92)
      [
        [-0.17, 0.13, "#4a8fd0"],
        [0.18, 0.12, "#d8323c"],
        [0.05, 0.215, "#4fa36a"],
      ].forEach(([x, z, coat], j) =>
        push(z, () =>
          person(S, x, z, {
            h: j === 2 ? 0.055 : 0.078,
            coat,
            hat: ["#d8323c", "#ffffff", "#ffd24a"][j],
            wave: S.arrived,
            dance: S.arrived * S.kick,
            lit: 0.6,
          }),
        ),
      );
  },
  hero(S, push) {
    const { v, c } = S,
      gap = 0.0205;
    for (let j = 0; j < 4; j++) {
      const s = S.s - j * gap;
      if (s < 0) continue;
      const p = S.spot(s);
      push(p.z + 0.012, () => {
        const y =
            0.012 + 0.002 * Math.abs(Math.sin(S.beat * Math.PI + j)) * S.go,
          q = { ...p, y },
          f = Math.cos(p.turn) >= 0 ? 1 : -1;
        for (const u of j ? [-0.024, 0.024] : [-0.034, -0.008, 0.018]) {
          const w = part(p, u, f * 0.022);
          ball(
            v,
            w.x,
            w.z,
            0.011,
            0.011,
            c.see(j ? "#2a2430" : "#ffcf4a", 0.2),
          );
        }
        if (!j) {
          pool(v, c.warm, p.x, p.z, 0.16, 0.6 * S.go, 0);
          const red = c.see("#d8282f", 0.35);
          box(v, q, 0.1, 0.04, 0.014, {
            color: c.see("#23202e", 0.2),
            top: null,
          });
          box(v, { ...part(q, 0.012, 0), y: y + 0.014 }, 0.06, 0.032, 0.026, {
            color: red,
            top: light(red, 0.25),
          });
          box(v, { ...part(q, -0.034, 0), y: y + 0.014 }, 0.032, 0.042, 0.044, {
            color: c.see("#2f8f55", 0.35),
            top: c.see("#ffd24a", 0.4),
          });
          box(
            v,
            { ...part(q, -0.034, 0), y: y + 0.034 },
            0.018,
            0.0425,
            0.014,
            { color: light(c.glass, 0.2), top: null },
          );
          const stack = part(q, 0.03, 0);
          tube(
            v,
            stack.x,
            stack.z,
            y + 0.04,
            0.006,
            0.02,
            c.see("#23202e", 0.2),
            { r1: 0.01 },
          );
          puff(
            S,
            stack.x,
            stack.z,
            y + 0.064,
            1.1 * S.go,
            0.4,
            "#ffffff",
            0.14,
          );
          const l = part(q, 0.05, 0);
          glow(
            v.g,
            "#fff3d0",
            v.X(l.x),
            v.Y(y + 0.028, l.z),
            v.k * 0.09,
            v.k * 0.07,
            S.go,
          );
          return;
        }
        const tone = c.see(["#2f6fd0", "#2f8f55", "#d8323c"][j - 1], 0.35);
        box(v, q, 0.068, 0.04, 0.02, {
          color: tone,
          top: dark(tone, 0.5),
          edge: fade("#ffd24a", 0.8),
        });
        const left = 1 - S.arrived;
        if (left > 0.3)
          for (let i = 0; i < 2; i++) {
            const b = part(p, (i - 0.5) * 0.028, 0);
            present(S, b.x, b.z, y + 0.014, 0.026, j * 5 + i);
          }
      });
    }
  },
  sky: {
    name: "a golden star",
    draw(S, x, z, y) {
      const { v, g, c, t } = S,
        r = 0.185 * v.k * (1 + 0.04 * S.kick + 0.08 * S.arrived),
        X = v.X(x),
        Y = v.Y(y, z) - r * 0.86,
        w = 0.06 * Math.sin(t * 0.8);
      glow(g, "#ffcf5a", X, Y, r * 3, r * 3, 0.6 * S.moon, 0);
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * TAU + t * 0.1;
        line(g, fade("#ffe9a8", 0.4), Math.max(1, r * 0.02), [
          [X + Math.cos(a) * r * 1.1, Y + Math.sin(a) * r * 1.1],
          [
            X + Math.cos(a) * r * (1.35 + 0.35 * S.kick + 0.1 * (j % 2)),
            Y + Math.sin(a) * r * (1.35 + 0.35 * S.kick + 0.1 * (j % 2)),
          ],
        ]);
      }
      // Ten facets, light and dark in turn, make it look cut from metal.
      for (let j = 0; j < 10; j++) {
        const at = (i) => {
          const a = -Math.PI / 2 + (i / 10) * TAU + w,
            q = i % 2 ? r * 0.44 : r;
          return [X + Math.cos(a) * q, Y + Math.sin(a) * q];
        };
        shape(g, j % 2 ? "#ffd65a" : "#c98a1e", [[X, Y], at(j), at(j + 1)]);
      }
      glow(
        g,
        "#fff6d0",
        X - r * 0.15,
        Y - r * 0.2,
        r * 0.6,
        r * 0.6,
        0.5 + 0.4 * S.hat,
      );
      void c;
    },
  },
};
void [ease];
