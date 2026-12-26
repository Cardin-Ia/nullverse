// Festival. A lit up bus carries the band past tents and towers of speakers to
// the main stage, where everybody already waits with their hands up.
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
  light,
  mix,
  pool,
  rod,
  tube,
} from "../space.js";
import { asphalt, flecks, patches, ribbon, rungs } from "../lands.js";
import { board, dancer, part, person, wheels } from "../pieces.js";
import { disc, garland, line, shape, stall, tent } from "../builds.js";

export function rig(S, o, p) {
  // A stack of speakers whose cones move with the bass.
  const { v, c } = S,
    n = o.high ?? 3,
    w = 0.05,
    h = 0.046,
    f = Math.cos(p.turn) >= 0 ? 1 : -1;
  if (p.rise < 0.05) return;
  for (let j = 0; j < n; j++) {
    const up = clamp(p.rise * n - j);
    if (up <= 0) break;
    const y = j * h;
    box(v, { ...p, y }, w, 0.04, h * up, {
      color: c.see("#1d1828", 0.12),
      top: j === n - 1 ? c.see("#39304a", 0.1) : null,
      edge: fade(c.a, 0.35 * S.lamps),
    });
    const q = part(p, 0, f * 0.0205, y + (h * up) / 2),
      X = v.X(q.x),
      Y = v.Y(q.y, q.z),
      s =
        v.k *
        0.019 *
        (1 + 0.22 * S.bass) *
        Math.max(0.25, Math.abs(Math.cos(p.turn)));
    disc(v.g, "#08060e", X, Y, s, v.k * 0.019 * (1 + 0.22 * S.bass));
    disc(
      v.g,
      blend(c.a, "#2a2338", 1 - S.bass * 0.8),
      X,
      Y,
      s * 0.72,
      v.k * 0.0135,
    );
    disc(v.g, light(c.b, 0.3 * S.kick), X, Y, s * 0.26, v.k * 0.005);
  }
}
function truss(S, o, p) {
  const { v, c, t } = S,
    h = 0.22 * p.rise,
    tone = c.see("#8d88a6", 0.15);
  for (const d of [-0.01, 0.01])
    rod(v, [p.x + d, 0, p.z], [p.x + d, h, p.z], 0.004, tone);
  for (let j = 0; j < 7; j++)
    rod(
      v,
      [p.x - 0.01, (h * j) / 7, p.z],
      [p.x + 0.01, (h * (j + 1)) / 7, p.z],
      0.0025,
      tone,
    );
  if (p.rise < 0.9) return;
  // Its lamp sweeps with the bar.
  const a = Math.sin(S.beat * Math.PI * 0.25 + o.r1 * 9) * 0.9,
    X = v.X(p.x),
    Y = v.Y(h, p.z),
    col = [c.a, c.b, c.warm, c.line][Math.floor(o.r2 * 4)],
    on = S.lamps * (0.25 + 0.6 * S.kick + 0.4 * S.level),
    L = v.k * 0.55,
    g = v.g;
  g.save();
  g.globalCompositeOperation = "lighter";
  const m = g.createRadialGradient(X, Y, 0, X, Y, L);
  m.addColorStop(0, fade(col, 0.55 * clamp(on)));
  m.addColorStop(1, fade(col, 0));
  g.fillStyle = m;
  g.beginPath();
  g.moveTo(X, Y);
  g.lineTo(X + Math.sin(a - 0.12) * L, Y - Math.cos(a - 0.12) * L);
  g.lineTo(X + Math.sin(a + 0.12) * L, Y - Math.cos(a + 0.12) * L);
  g.fill();
  g.restore();
  glow(g, col, X, Y, v.k * 0.05, v.k * 0.05, on);
  void t;
}
// Everybody leaves the ground with the kick, some higher than others.
const leap = (S, k) =>
  S.kick * (0.35 + 0.8 * S.level) * (0.5 + 0.8 * k) +
  0.4 * S.arrived * Math.abs(Math.sin(S.beat * Math.PI + k * 3));
function crowd(S, o, p) {
  const n = 5;
  if (p.rise < 0.1) return;
  for (let j = 0; j < n; j++) {
    const a = (j / n) * TAU + o.r1 * 9,
      x = p.x + Math.cos(a) * 0.028,
      z = p.z + Math.sin(a) * 0.02,
      k = hash(j * 7 + Math.floor(o.r2 * 999));
    dancer(
      S,
      x,
      z,
      0.05 * p.rise * (0.9 + 0.2 * k),
      0.022 * leap(S, k),
      Math.floor(k * 97),
    );
  }
}
export default {
  name: "Festival",
  note: "a stage, lasers and a jumping crowd",
  fits: "Party Hype",
  tags: { Electronic: 1.6, Pop: 1, "Hip-Hop": 0.8, Rock: 0.7 },
  words:
    "party dance dancing crowd jump hands up drop bass club rave festival stage music dj tonight lights everybody loud",
  talk: [
    "drop",
    "bass",
    "hands",
    "louder",
    "again",
    "lights",
    "jump",
    "crowd",
    "strobe",
    "sub",
    "encore",
  ],
  hand: "bus",
  verbs: ["crowd.jump", "lasers.sweep", "subs.push"],
  hour: "Night",
  effects: ["Lasers"],
  backdrops: ["Studio Monitors", "Plain Gradient"],
  tones: {
    wall: "#240a4a",
    shelf: "#6a2ad0",
    trim: "#c58aff",
    desk: "#0c0518",
    a: "#ff2f9a",
    b: "#38f0ff",
    warm: "#ffd23a",
    glass: "#ffe88a",
    body: "#150c28",
    line: "#f0d8ff",
    cream: "#ffffff",
  },
  way: { laps: 1.4, from: 0.83, to: 0.33, width: 0.12 },
  ground(g, R, c, words) {
    const grass = blend("#3a2a6e", c.wall, 0.4);
    asphalt(g, R, c, words, {
      color: dark(grass, 0.35),
      tone: blend(c.trim, "#ffffff", 0.1),
      level: 0.42,
      under: (q) =>
        patches(
          q,
          R,
          [grass, blend(grass, c.a, 0.3), blend(grass, c.b, 0.2)],
          220,
          61,
          { alpha: 0.4 },
        ),
    });
    flecks(g, R, [c.a, c.b, c.warm, "#ffffff"], 1500, 19, 0.0055, 0.75);
  },
  path(g, R, c, way) {
    ribbon(g, R, way, "#140a26");
    // Floor lamps in every colour.
    [c.a, c.b, c.warm, c.trim].forEach((tone, i) =>
      rungs(g, R, way, tone, 2.2, 0.86, 0.02, 0.75, (j) =>
        j % 4 === i ? 1 : 0,
      ),
    );
    ribbon(g, R, way, "#140a26", 0.62, 0.78);
    for (const s of [-0.48, 0.48])
      ribbon(g, R, way, light(c.a, 0.3), 0.05, 1, s);
  },
  plan({ row, scatter }) {
    row("truss", { side: 1, step: 0.42, away: 0.03, size0: 0.02 });
    row("rig", {
      side: 1,
      step: 0.33,
      away: 0.05,
      size0: 0.032,
      each: (q) => ({ high: 2 + Math.floor(q() * 3) }),
    });
    row("tent", {
      side: 1,
      step: 0.24,
      away: 0.075,
      size0: 0.062,
      near: 0.05,
      each: (q) => ({
        size: mix(0.045, 0.062, q()),
        color: ["#ff2f9a", "#38c8ff", "#ffb02e", "#8a4aff"][
          Math.floor(q() * 4)
        ],
      }),
    });
    row("stall", {
      side: -1,
      step: 0.42,
      away: 0.05,
      size0: 0.055,
      to: 0.7,
      turn: 0,
      size: 0.8,
      color: "#ff2f9a",
      each: (q) => ({
        text: ["TACOS", "DRINKS", "MERCH", "PIZZA"][Math.floor(q() * 4)],
      }),
    });
    scatter("crowd", 46, { inner: 0.3, outer: 0.95, size0: 0.034, gap: 0.0 });
  },
  pieces: { truss, rig, tent, stall, crowd },
  center(S, push) {
    const { v, c, t, bands } = S,
      e = S.early(0.3, 1.2),
      g = v.g;
    if (e <= 0) return;
    const p = { x: 0, z: -0.03, turn: 0, rise: e, y: 0 };
    push(-0.03, () => {
      pool(v, c.a, 0, 0.1, 0.45, 0.6 * S.keep * (0.6 + 0.5 * S.kick), 0);
      box(v, p, 0.36, 0.15, 0.03, {
        color: c.see("#1c1530", 0.15),
        top: "#120c22",
        edge: fade(c.a, 0.9),
      });
      // The screen shows the song itself.
      const w = 0.3,
        h = 0.17 * e,
        X = v.X(-w / 2),
        Y = v.Y(0.05 + h, -0.09),
        W = w * v.k,
        H = Y - v.Y(0.05, -0.09);
      g.fillStyle = "#07040f";
      g.fillRect(X, Y, W, -H);
      const n = 24;
      for (let j = 0; j < n; j++) {
        const m =
          (bands?.[Math.floor((Math.abs(j - n / 2 + 0.5) / (n / 2)) * 28)] ??
            0.2) *
            0.9 +
          0.1 * Math.abs(Math.sin(t * 2 + j));
        const cells = Math.ceil(clamp(m) * 10);
        for (let i = 0; i < cells; i++) {
          g.fillStyle = fade(blend(c.b, c.a, i / 9), 0.95);
          g.fillRect(
            X + (j + 0.14) * (W / n),
            Y - H - ((i + 0.86) * -H) / 10 - 0,
            (W / n) * 0.74,
            (-H / 10) * 0.7,
          );
        }
      }
      glow(
        g,
        c.a,
        v.X(0),
        v.Y(0.05 + h / 2, -0.09),
        W * 0.9,
        -H * 1.1,
        0.4 * S.keep * (0.6 + 0.6 * S.kick),
        0,
      );
      // An arch of lamps over it.
      for (let j = 0; j <= 14; j++) {
        const a = Math.PI * (j / 14),
          x = Math.cos(a) * 0.19,
          y = 0.03 + Math.sin(a) * 0.27 * e,
          x1 = Math.cos(Math.PI * ((j + 1) / 14)) * 0.19,
          y1 = 0.03 + Math.sin(Math.PI * ((j + 1) / 14)) * 0.27 * e;
        if (j < 14)
          rod(v, [x, y, -0.07], [x1, y1, -0.07], 0.012, c.see("#4a4066", 0.2));
        const lit = (j + Math.floor(S.beat * 2)) % 3 === 0 ? 1 : 0.35;
        glow(
          g,
          [c.a, c.b, c.warm][j % 3],
          v.X(x),
          v.Y(y, -0.07),
          v.k * 0.04,
          v.k * 0.04,
          S.keep * lit,
        );
      }
      for (const s of [-1, 1])
        rig(S, { high: 4 }, { x: s * 0.215, z: 0.0, turn: 0, rise: e, y: 0 });
      // Whoever plays tonight.
      box(v, { x: 0, z: 0.0, turn: 0, y: 0.03 }, 0.09, 0.03, 0.028 * e, {
        color: c.see("#2a2044", 0.2),
        top: "#0c0818",
        edge: fade(c.b, 0.9),
      });
      person(S, 0, -0.02, {
        h: 0.085 * e,
        y: 0.03,
        coat: "#1a1626",
        hair: c.b,
        dance: S.kick * (0.4 + S.level),
        lit: 0.8,
      });
    });
    push(0.17, () => {
      for (let j = 0; j < 13; j++) {
        const k = hash(j * 5);
        dancer(
          S,
          -0.21 + j * 0.035,
          0.15 + 0.03 * k,
          0.05 * e,
          0.024 * leap(S, k),
          j,
        );
      }
    });
  },
  hero(S, push, p) {
    const { v, c } = S,
      hop = 0.007 * S.kick * S.go;
    push(p.z + 0.012, () => {
      const q0 = { ...p, y: p.y + 0.012 + hop },
        g = v.g;
      pool(v, c.a, p.x, p.z, 0.19, 0.8 * (0.7 + 0.4 * S.kick), 0);
      wheels(S, p, 0.115, 0.046, 0.015);
      box(v, q0, 0.145, 0.054, 0.05, {
        color: c.see("#ff2f9a", 0.55),
        top: c.see("#ffd8f0", 0.4),
        edge: fade("#ffffff", 0.5),
      });
      box(v, { ...q0, y: q0.y + 0.022 }, 0.146, 0.055, 0.017, {
        color: blend("#1c1430", c.glass, 0.95),
        top: null,
      });
      box(v, { ...q0, y: q0.y + 0.006 }, 0.146, 0.055, 0.006, {
        color: c.b,
        top: null,
      });
      for (const u of [-0.045, 0, 0.045]) {
        const a = part(p, u, 0, q0.y + 0.05);
        dancer(
          S,
          a.x,
          a.z,
          0.045,
          a.y + 0.014 * S.kick,
          Math.round((u + 0.045) / 0.045),
        );
      }
      const l = part(p, 0.078, 0);
      glow(
        g,
        "#fff3d0",
        v.X(l.x),
        v.Y(q0.y + 0.015, l.z),
        v.k * 0.08,
        v.k * 0.06,
        0.9 * S.go,
      );
      line(g, c.warm, Math.max(1, v.k * 0.004), [
        [v.X(part(p, -0.07, 0).x), v.Y(q0.y + 0.085, p.z)],
        [v.X(p.x), v.Y(q0.y + 0.1, p.z)],
        [v.X(part(p, 0.07, 0).x), v.Y(q0.y + 0.085, p.z)],
      ]);
    });
  },
  live(S, push) {
    // Strings of lamps between the lighting towers.
    const towers = S.plan.list.filter((o) => o.kind === "truss");
    for (let j = 0; j + 1 < towers.length; j++) {
      const a = S.polar(towers[j].r, towers[j].a),
        b = S.polar(towers[j + 1].r, towers[j + 1].a);
      if (S.s < towers[j + 1].s + 0.03) continue;
      push((a.z + b.z) / 2, () =>
        garland(S, a, b, 0.2, [S.c.warm, S.c.a, S.c.b], 0.05, 11),
      );
    }
  },
  sky: {
    name: "a mirror ball",
    draw(S, x, z, y) {
      const { v, g, c, t } = S,
        r = 0.158 * v.k * (1 + 0.04 * S.kick),
        X = v.X(x),
        Y = v.Y(y, z) - r;
      glow(g, "#ffffff", X, Y, r * 2.8, r * 2.8, 0.32 * S.moon, 0);
      // Rays off the glass.
      g.save();
      g.globalCompositeOperation = "lighter";
      for (let j = 0; j < 14; j++) {
        const a = (j / 14) * TAU + t * 0.25,
          L = r * (2.2 + 1.8 * hash(j * 3)) * (0.7 + 0.6 * S.kick);
        const m = g.createLinearGradient(
            X,
            Y,
            X + Math.cos(a) * L,
            Y + Math.sin(a) * L,
          ),
          col = [c.a, c.b, c.warm][j % 3];
        m.addColorStop(0, fade(col, 0.4 * S.moon));
        m.addColorStop(1, fade(col, 0));
        g.fillStyle = m;
        g.beginPath();
        g.moveTo(X, Y);
        g.lineTo(X + Math.cos(a - 0.05) * L, Y + Math.sin(a - 0.05) * L);
        g.lineTo(X + Math.cos(a + 0.05) * L, Y + Math.sin(a + 0.05) * L);
        g.fill();
      }
      g.restore();
      g.fillStyle = "#4b4668";
      g.beginPath();
      g.arc(X, Y, r, 0, TAU);
      g.fill();
      const rows = 11;
      for (let i = 0; i < rows; i++) {
        const lat = ((i + 0.5) / rows - 0.5) * Math.PI,
          n = Math.max(4, Math.round(Math.cos(lat) * 22));
        for (let j = 0; j < n; j++) {
          const lon = (((j / n) * TAU + t * 0.5) % TAU) - Math.PI;
          if (Math.abs(lon) > Math.PI / 2) continue;
          const f = Math.cos(lon),
            px = X + Math.sin(lon) * Math.cos(lat) * r,
            py = Y + Math.sin(lat) * r,
            k = hash(i * 31 + j * 7 + Math.floor(S.beat) * 3);
          g.fillStyle =
            k > 0.82
              ? "#ffffff"
              : k > 0.7
                ? light([c.a, c.b, c.warm][(i + j) % 3], 0.25)
                : blend(
                    "#8b87a8",
                    "#e6e6f6",
                    clamp(f * 0.6 + (0.5 - lat / 3) * 0.3 - k * 0.4),
                  );
          const w = (r * 0.27 * f * Math.cos(lat) * 11) / Math.max(9, n * 0.6);
          g.fillRect(px - w / 2, py - r * 0.115, w, r * 0.23);
        }
      }
      const m = g.createRadialGradient(
        X - r * 0.35,
        Y - r * 0.4,
        r * 0.1,
        X,
        Y,
        r,
      );
      m.addColorStop(0, "#ffffff50");
      m.addColorStop(0.6, "#00000000");
      m.addColorStop(1, "#0a042090");
      g.fillStyle = m;
      g.beginPath();
      g.arc(X, Y, r, 0, TAU);
      g.fill();
    },
  },
};
void [ball, ease, shape, tube];
