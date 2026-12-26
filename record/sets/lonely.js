// Lonely Room. A dark town, one lit window, one person in it. Somebody walks
// there through the whole song.
import {
  TAU,
  blend,
  box,
  clamp,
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
import { asphalt, dashes, ribbon, warmth } from "../lands.js";
import { bare, facade, lamp, part, person, smear } from "../pieces.js";
import { bench, disc, fence, line, shape, stand } from "../builds.js";

// Blocks with nobody home. Now and then a television flickers.
function block(S, o, p) {
  const { v, c, t } = S,
    h = p.h * p.rise;
  if (h < 0.004) return;
  const f = facade(c, {
    cols: 4,
    rows: 9,
    seed: 1 + Math.floor(o.r2 * 4),
    sign: 0,
    warm: 0.4,
    kind: "mute",
  });
  box(v, p, o.w, o.d, h, {
    tex: f.base,
    crop: clamp(h / 0.3),
    solid: false,
    top: dark(c.body, 0.2),
    edge: fade(c.line, 0.12),
  });
  box(v, { ...p, y: h }, o.w * 1.03, o.d * 1.03, 0.006, {
    color: c.see("#3c4a64"),
  });
  if (o.r3 > 0.86 && p.up > 0.8) {
    const on =
      (0.5 + 0.5 * hash(Math.floor(t * 9) + Math.floor(o.r1 * 99))) * S.lamps;
    box(
      v,
      { ...part(p, (o.r4 - 0.5) * o.w * 0.5, 0), y: h * (0.4 + 0.4 * o.r5) },
      0.012,
      o.d * 1.014,
      0.012,
      { color: blend("#10141f", "#8fb8ff", on), top: null },
    );
  }
}
export default {
  name: "Lonely Room",
  note: "a dark town, one window, one person",
  fits: "Sad",
  tags: { Emotional: 1.8, Chill: 0.8 },
  words:
    "alone lonely lost empty miss missing cry crying tears sad goodbye gone leave left broken heartbreak sorry silence quiet dark room window sleep",
  talk: [
    "empty",
    "still",
    "quiet",
    "window",
    "waiting",
    "blue",
    "nobody",
    "sorry",
    "late",
    "again",
    "light",
  ],
  hand: "walker",
  verbs: ["lights.dim", "shadow.follow", "window.wait"],
  hour: "Night",
  weather: "None",
  backdrops: ["City Window", "Bedroom Desk"],
  tones: {
    wall: "#10192c",
    shelf: "#2a3f63",
    trim: "#5d7da8",
    desk: "#080d18",
    a: "#5f8fd8",
    b: "#7fb0d8",
    warm: "#ffb866",
    glass: "#ffcf80",
    body: "#0c1220",
    line: "#cfdcf2",
    cream: "#ffe2ac",
  },
  way: { laps: 1.3, from: 0.82, to: 0.24, width: 0.095 },
  ground(g, R, c, words) {
    asphalt(g, R, c, words, { color: "#070b14", tone: "#5f7ba6", level: 0.3 });
    warmth(g, R, c.warm, 0.3, 0.55);
  },
  path(g, R, c, way) {
    ribbon(g, R, way, "#121a2a");
    for (const s of [-0.46, 0.46]) ribbon(g, R, way, "#3a4b68", 0.06, 0.9, s);
    dashes(g, R, way, "#5a6f92", 0, 0.006, 0.02, 0.05, 0.5);
  },
  plan({ row, scatter }) {
    const size = (q) => ({
      w: mix(0.075, 0.11, q()),
      d: mix(0.06, 0.08, q()),
      h: mix(0.12, 0.36, q()),
    });
    row("lamp", { side: -1, step: 0.36, away: 0.008, size0: 0.008, h: 0.085 });
    row("block", {
      side: 1,
      step: 0.165,
      away: 0.075,
      size0: 0.055,
      tall: true,
      each: size,
    });
    scatter("block", 7, {
      inner: 0.42,
      outer: 0.88,
      size0: 0.055,
      tall: true,
      each: size,
    });
    scatter("bare", 12, {
      inner: 0.32,
      outer: 0.92,
      size0: 0.022,
      each: (q) => ({ h: mix(0.1, 0.17, q()) }),
    });
    scatter("bench", 4, { inner: 0.32, outer: 0.88, size0: 0.035 });
    scatter("swing", 2, { inner: 0.4, outer: 0.85, size0: 0.05, near: 0.05 });
    scatter("fence", 7, {
      inner: 0.32,
      outer: 0.9,
      size0: 0.045,
      color: "#46536e",
    });
  },
  pieces: {
    block,
    lamp,
    bare,
    bench,
    fence,
    swing(S, o, p) {
      // An empty swing that still moves.
      const { v, c, t } = S,
        h = 0.085 * p.rise,
        tone = c.see("#6b7a96", 0.05);
      if (p.rise < 0.1) return;
      for (const s of [-0.045, 0.045])
        for (const q of [-0.018, 0.018])
          rod(v, [p.x + s, 0, p.z + q], [p.x + s, h, p.z], 0.004, tone);
      rod(v, [p.x - 0.045, h, p.z], [p.x + 0.045, h, p.z], 0.005, tone);
      for (const [j, u] of [-0.02, 0.02].entries()) {
        const a = Math.sin(t * 1.5 + j) * (j ? 0.12 : 0.4) * 0.05,
          q = [p.x + u + a, 0.022, p.z + a * 0.4];
        for (const w of [-0.006, 0.006])
          rod(
            v,
            [p.x + u + w, h, p.z],
            [q[0] + w, q[1], q[2]],
            0.0014,
            c.see("#a8b4cc"),
          );
        rod(
          v,
          [q[0] - 0.009, q[1], q[2]],
          [q[0] + 0.009, q[1], q[2]],
          0.004,
          c.see("#8a5a40", 0.1),
        );
      }
    },
  },
  under(S, o, p) {
    if (o.kind === "lamp" && p.rise > 0.5)
      smear(S, S.c.warm, p.x, p.z, 0.03, 0.12, 0.35 * S.lamps);
  },
  center(S, push) {
    const { v, c, g, t } = S,
      e = S.early(0.3, 1.2);
    if (e <= 0) return;
    // A single room, open to us like a doll's house.
    push(0.03, () => {
      const on = clamp(
          S.keep *
            (0.75 + 0.25 * S.voice + 0.15 * S.kick) *
            (1 - 0.35 * S.act("alone")),
        ),
        w = 0.2,
        d = 0.14,
        h = 0.135 * e;
      pool(v, c.warm, 0, 0.13, 0.34, 0.75 * on, 0);
      const wood = c.see("#5a4436", 0.1);
      box(v, { x: 0, z: 0, turn: 0 }, w, d, 0.012, {
        color: dark(wood, 0.3),
        top: blend(wood, c.warm, 0.3 * on),
      });
      // Back wall and one side, lit from inside.
      const at = (x, y, z) => [v.X(x), v.Y(y, z)],
        face = (pts, col) =>
          shape(
            g,
            col,
            pts.map((q) => at(...q)),
          );
      const back = blend(c.see("#3d4a66"), light(c.warm, 0.1), 0.62 * on);
      face(
        [
          [-w / 2, 0.012, -d / 2],
          [w / 2, 0.012, -d / 2],
          [w / 2, h, -d / 2],
          [-w / 2, h, -d / 2],
        ],
        back,
      );
      face(
        [
          [-w / 2, 0.012, -d / 2],
          [-w / 2, 0.012, d / 2],
          [-w / 2, h, d / 2],
          [-w / 2, h, -d / 2],
        ],
        dark(back, 0.3),
      );
      face(
        [
          [w / 2, 0.012, -d / 2],
          [w / 2, 0.012, d / 2],
          [w / 2, h, d / 2],
          [w / 2, h, -d / 2],
        ],
        dark(back, 0.42),
      );
      if (e < 0.9) return;
      // The window it all looks out of, with rain-blue outside.
      face(
        [
          [0.005, 0.06, -d / 2],
          [0.07, 0.06, -d / 2],
          [0.07, h * 0.86, -d / 2],
          [0.005, h * 0.86, -d / 2],
        ],
        blend("#0c1830", c.a, 0.35 + 0.2 * S.voice),
      );
      line(g, c.see("#e9dcc6", 0.3), Math.max(1, v.k * 0.004), [
        at(0.005, 0.06, -d / 2),
        at(0.07, 0.06, -d / 2),
        at(0.07, h * 0.86, -d / 2),
        at(0.005, h * 0.86, -d / 2),
        at(0.005, 0.06, -d / 2),
      ]);
      line(g, c.see("#e9dcc6", 0.3), Math.max(0.8, v.k * 0.003), [
        at(0.0375, 0.06, -d / 2),
        at(0.0375, h * 0.86, -d / 2),
      ]);
      // Bed, a lamp on the floor, a phone that does not ring.
      box(v, { x: -0.055, z: -0.01, y: 0.012, turn: 0 }, 0.068, 0.11, 0.022, {
        color: c.see("#33466e", 0.15 + 0.3 * on),
        top: blend("#40598c", c.warm, 0.25 * on),
      });
      box(v, { x: -0.055, z: -0.05, y: 0.034, turn: 0 }, 0.05, 0.024, 0.009, {
        color: blend("#c9c4c0", c.warm, 0.3 * on),
      });
      const lx = v.X(0.082),
        ly = v.Y(0.055, -0.05);
      rod(v, [0.082, 0.012, -0.05], [0.082, 0.05, -0.05], 0.003, "#2a2430");
      shape(g, light(c.warm, 0.4 * on), [
        [lx - v.k * 0.012, ly + v.k * 0.004],
        [lx + v.k * 0.012, ly + v.k * 0.004],
        [lx + v.k * 0.007, ly - v.k * 0.014],
        [lx - v.k * 0.007, ly - v.k * 0.014],
      ]);
      glow(g, c.warm, lx, ly, v.k * 0.16, v.k * 0.15, 0.9 * on);
      const up = S.arrived;
      person(S, mix(0.02, 0.06, ease(up)), mix(0.01, 0.055, ease(up)), {
        h: 0.078,
        y: 0.012,
        coat: "#b8c4dc",
        legs: "#2e3a58",
        hair: "#1c1418",
        sit: up < 0.4,
        face: 1,
        wave: up > 0.6 ? 0.7 : 0,
        lit: 0.55,
      });
      if (Math.floor(S.beat / 8) % 3 === 1)
        glow(
          g,
          "#9fd0ff",
          v.X(-0.02),
          v.Y(0.036, 0.02),
          v.k * 0.02,
          v.k * 0.016,
          0.9,
        );
    });
    void t;
  },
  live(S, push) {
    // One paper boat of light: a car far off, only once in a while.
    const { t, song, v } = S,
      every = song.beat * 32,
      u = ((t - song.opened) % every) / (every * 0.3);
    if (t < song.opened || u > 1) return;
    const a = -0.6 - u * 1.9,
      x = Math.cos(a) * 0.95,
      z = Math.sin(a) * 0.95;
    push(z, () => {
      pool(v, "#cfe0ff", x, z, 0.12, 0.45 * Math.sin(Math.PI * u) * S.lamps);
    });
  },
  hero(S, push, p) {
    const { v, c } = S,
      f = Math.cos(p.turn) >= 0 ? 1 : -1;
    push(p.z + 0.012, () => {
      pool(v, "#8fb0e8", p.x, p.z, 0.12, 0.45);
      // A long shadow walks ahead.
      flat(v, 0.001, 0, () => {
        v.g.fillStyle = "#000000";
        v.g.globalAlpha = 0.4;
        v.g.beginPath();
        v.g.ellipse(
          p.x + p.x * 0.09,
          p.z + p.z * 0.09,
          0.07,
          0.013,
          Math.atan2(p.z, p.x),
          0,
          TAU,
        );
        v.g.fill();
        v.g.globalAlpha = 1;
      });
      const rain =
        S.weather === "Rain" || S.weather === "Storm" || S.act("rain") > 0.3;
      person(S, p.x, p.z, {
        y: p.y,
        h: 0.1,
        coat: "#7d8fb4",
        legs: "#26304a",
        hair: "#17131c",
        umbrella: rain ? "#3f5a94" : undefined,
        walk: S.arrived < 0.5 ? 1 : 0,
        pace: 3 + 3.5 * S.speed,
        face: f,
        lean: 0.05,
        wave: S.arrived > 0.7 ? 0.6 : 0,
        lit: 0.6,
      });
    });
  },
  sky: {
    name: "a bare bulb",
    draw(S, x, z, y) {
      const { v, g, c, t } = S,
        r = 0.125 * v.k,
        X = v.X(x) + v.k * 0.004 * Math.sin(t * 1.1),
        Y = v.Y(y, z) - r * 1.7,
        dip = hash(Math.floor(t * 11)) > 0.965 ? 0.35 : 1,
        on = clamp((0.55 + 0.35 * S.voice + 0.25 * S.kick) * dip * S.moon);
      glow(g, c.warm, X, Y, r * 4.4, r * 4.4, 0.62 * on, 0);
      const m = g.createRadialGradient(X, Y, r * 0.05, X, Y, r * 1.05);
      m.addColorStop(0, blend("#5a4a3a", "#fffbe8", on));
      m.addColorStop(0.45, blend("#4a3c30", "#ffd68a", on));
      m.addColorStop(1, fade(blend("#3a3030", "#e8a050", on), 0.55));
      g.fillStyle = m;
      g.beginPath();
      g.arc(X, Y, r, Math.PI * 0.78, Math.PI * 0.22);
      g.quadraticCurveTo(
        X + r * 0.42,
        Y + r * 0.95,
        X + r * 0.36,
        Y + r * 1.24,
      );
      g.lineTo(X - r * 0.36, Y + r * 1.24);
      g.quadraticCurveTo(
        X - r * 0.42,
        Y + r * 0.95,
        X + Math.cos(Math.PI * 0.78) * r,
        Y + Math.sin(Math.PI * 0.78) * r,
      );
      g.fill();
      line(g, blend("#7a5a3a", "#ffffff", on), Math.max(1, r * 0.05), [
        [X - r * 0.18, Y + r * 1.1],
        [X - r * 0.26, Y + r * 0.02],
        [X - r * 0.12, Y - r * 0.2],
        [X, Y + r * 0.04],
        [X + r * 0.12, Y - r * 0.2],
        [X + r * 0.26, Y + r * 0.02],
        [X + r * 0.18, Y + r * 1.1],
      ]);
      disc(g, "#ffffff70", X - r * 0.42, Y - r * 0.42, r * 0.12, r * 0.2);
      g.fillStyle = "#6e7686";
      for (let j = 0; j < 3; j++)
        g.fillRect(
          X - r * (0.38 - 0.02 * j),
          Y + r * (1.24 + j * 0.16),
          r * (0.76 - 0.04 * j),
          r * 0.12,
        );
    },
  },
};
void [stand, tube];
