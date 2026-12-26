// Rainy Tokyo Street. Someone with a red umbrella walks between small lit shops
// while the loop line rattles by, on the way to a bowl of ramen.
import {
  TAU,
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
  wrap,
} from "../space.js";
import { asphalt, flecks, ribbon, rungs, warmth } from "../lands.js";
import { board, facade, part, person, puff, smear } from "../pieces.js";
import { disc, lantern, line, stall, train } from "../builds.js";

const names = [
  "BAR",
  "SUSHI",
  "OPEN",
  "CAFE",
  "SOBA",
  "2F",
  "KARAOKE",
  "MANGA",
  "TEA",
  "24H",
];
// Narrow houses with a lit shop at street level.
function shop(S, o, p) {
  const { v, c } = S,
    h = p.h * p.rise;
  if (h < 0.004) return;
  const on = clamp(S.lamps * (0.8 + 0.4 * o.r5)),
    f = facade(c, {
      cols: 3,
      rows: 7,
      seed: 2 + Math.floor(o.r2 * 4),
      sign: 0,
      warm: 0.8,
      kind: "low",
    }),
    street = Math.min(h * 0.45, 0.05),
    tone = c.see(
      ["#6a3a34", "#3d4a5e", "#5b5046", "#34504e"][Math.floor(o.r1 * 4)],
    );
  box(v, p, o.w, o.d, street, { color: tone, light: 0.2, top: null });
  box(v, part(p, 0, 0, street * 0.12), o.w * 0.84, o.d * 1.012, street * 0.66, {
    color: blend("#1a0f0a", light(c.warm, 0.25), on),
    light: 0.15,
    top: null,
  });
  box(v, { ...p, y: street }, o.w, o.d, h - street, {
    tex: f.base,
    crop: clamp((h - street) / 0.19),
    solid: false,
    top: dark(tone, 0.3),
    edge: fade(c.line, 0.25),
  });
  box(v, { ...p, y: street }, o.w, o.d, h - street, {
    tex: f.lit,
    texAlpha: on * 0.85,
    crop: clamp((h - street) / 0.19),
    solid: false,
    top: null,
  });
  // Cloth over the door.
  const s = Math.cos(p.turn) >= 0 ? 1 : -1;
  box(
    v,
    part(p, 0, s * (o.d / 2 + 0.008), street * 0.82),
    o.w * 1.04,
    0.02,
    0.008,
    { color: c.see(o.r3 < 0.5 ? "#c9352e" : "#24406e", 0.3) },
  );
  if (p.up > 0.7) {
    const q = part(p, o.w * 0.44, s * (o.d / 2 + 0.012), street * 0.5);
    lantern(S, q.x, q.z, q.y, 0.011, o.r4 < 0.7 ? "#ff5236" : "#ffd9a0", on);
    if (o.r4 > 0.46) {
      // Tall narrow sign, read downwards.
      const a = part(p, -o.w * 0.5, s * o.d * 0.5),
        X = v.X(a.x),
        Y = v.Y(h * 0.95, a.z),
        H = Math.min(0.13, h * 0.55) * v.k,
        W = 0.026 * v.k,
        col = [c.a, c.b, c.warm][Math.floor(o.r5 * 3)],
        g = v.g;
      g.fillStyle = blend("#120d14", col, 0.75 * on * (0.8 + 0.3 * S.kick));
      g.fillRect(X - W / 2, Y, W, H);
      g.fillStyle = "#fffdf6";
      for (let j = 0; j < 4; j++) {
        const y = Y + (H * (j + 0.2)) / 4,
          n = Math.floor(o.r2 * 99) + j * 7;
        for (let q0 = 0; q0 < 4; q0++)
          g.fillRect(
            X - W * 0.32 + (hash(n + q0) > 0.5 ? 0 : W * 0.22),
            y + (q0 * H) / 24,
            W * (0.3 + 0.32 * hash(n * 3 + q0)),
            Math.max(0.7, H / 60),
          );
        g.fillRect(X - W * 0.04, y, Math.max(0.7, W * 0.08), H / 6.2);
      }
      glow(g, col, X, Y + H / 2, W * 2.4, H * 0.8, 0.45 * on);
    }
    if (o.r1 > 0.78)
      board(
        S,
        p.x,
        p.z,
        h * 1.02,
        names[Math.floor(o.r2 * names.length)],
        o.r3 < 0.5 ? c.a : c.b,
        0.019,
        on,
      );
  }
}
function pole(S, o, p) {
  const { v, c } = S,
    h = 0.17 * p.rise,
    tone = c.see("#6b6672");
  rod(v, [p.x, 0, p.z], [p.x, h, p.z], 0.007, tone);
  rod(v, [p.x - 0.03, h * 0.93, p.z], [p.x + 0.03, h * 0.93, p.z], 0.004, tone);
  tube(v, p.x + 0.012, p.z, h * 0.72, 0.009, 0.022, tone);
  const next = S.plan.poles?.get(o);
  if (!next || p.rise < 0.95) return;
  const a = next.a + v.turn,
    x = Math.cos(a) * next.r,
    z = Math.sin(a) * next.r,
    g = v.g;
  g.strokeStyle = fade("#05050a", 0.85);
  g.lineWidth = Math.max(0.6, v.k * 0.0022);
  for (const d of [-0.028, 0.028]) {
    g.beginPath();
    g.moveTo(v.X(p.x + d), v.Y(h * 0.93, p.z));
    g.quadraticCurveTo(
      v.X((p.x + x) / 2 + d),
      v.Y(h * 0.66, (p.z + z) / 2),
      v.X(x + d),
      v.Y(0.158, z),
    );
    g.stroke();
  }
}
function vending(S, o, p) {
  const { v, c } = S,
    h = 0.06 * p.rise,
    tone = c.see(o.r1 < 0.5 ? "#d8332c" : "#2d6fd0", 0.3);
  if (p.rise < 0.1) return;
  box(v, p, 0.034, 0.028, h, { color: tone, top: light(tone, 0.2) });
  const s = Math.cos(p.turn) >= 0 ? 1 : -1;
  box(v, part(p, 0, s * 0.001, h * 0.42), 0.027, 0.029, h * 0.46, {
    color: blend("#141722", "#e9f6ff", clamp(S.lamps)),
    top: null,
  });
  pool(v, "#cfe8ff", p.x, p.z + 0.03, 0.08, 0.5 * S.lamps);
}
const loop = 0.925;
export default {
  name: "Rainy Tokyo Street",
  note: "a red umbrella, ramen steam and the loop line",
  fits: "Sad Chill Night",
  tags: {
    Chill: 1.2,
    Emotional: 1.2,
    Electronic: 0.7,
    Pop: 0.8,
    "Hip-Hop": 0.7,
  },
  words:
    "rain umbrella tokyo japan train station street puddle neon walk walking wait waiting raining alley noodle",
  talk: [
    "rain",
    "alley",
    "steam",
    "last",
    "train",
    "neon",
    "umbrella",
    "slow",
    "late",
    "warm",
    "bowl",
  ],
  hand: "walker",
  verbs: ["lanterns.light", "shops.open", "train.pass"],
  hour: "Night",
  weather: "Rain",
  backdrops: ["City Window", "Cafe Table"],
  tones: {
    wall: "#0d1c2c",
    shelf: "#2b5266",
    trim: "#7ea2ab",
    desk: "#0a131c",
    a: "#ff4a5e",
    b: "#3fd9c8",
    warm: "#ffa04a",
    glass: "#ffd894",
    body: "#0d1218",
    line: "#cfe6e8",
    cream: "#ff5a3c",
  },
  way: { laps: 1.6, from: 0.79, to: 0.24, width: 0.11 },
  ground(g, R, c, words) {
    asphalt(g, R, c, words, {
      color: "#05090d",
      tone: blend(c.b, "#7d93a6", 0.7),
      level: 0.42,
    });
    flecks(g, R, [c.a, c.warm, c.b, "#ffffff"], 900, 31, 0.0036, 0.35);
    warmth(g, R, c.warm, 0.24, 0.42);
  },
  path(g, R, c, way) {
    ribbon(g, R, way, "#10171f");
    ribbon(g, R, way, "#36444f", 0.09, 1, -0.46);
    ribbon(g, R, way, "#36444f", 0.09, 1, 0.46);
    // Crossings, and lamps mirrored in the wet street.
    rungs(
      g,
      R,
      way,
      "#dfe8ec",
      1.55,
      0.72,
      0.008,
      0.62,
      (j) => j % 62 < 10 && j % 2 === 0,
    );
    rungs(g, R, way, c.warm, 9, 0.7, 0.012, 0.35, (j) =>
      hash(j * 3) > 0.4 ? hash(j) : 0,
    );
    rungs(g, R, way, c.a, 13, 0.6, 0.01, 0.4, (j) =>
      hash(j * 5) > 0.5 ? hash(j * 7) : 0,
    );
    rungs(g, R, way, c.b, 15, 0.6, 0.008, 0.35, (j) =>
      hash(j * 11) > 0.5 ? 1 : 0,
    );
  },
  plan(kit) {
    const { row } = kit,
      size = (q) => ({
        w: mix(0.055, 0.078, q()),
        d: mix(0.05, 0.062, q()),
        h: mix(0.1, 0.26, q()),
      });
    row("stall", {
      side: -1,
      step: 0.36,
      away: 0.045,
      size0: 0.05,
      steam: true,
      text: "RAMEN",
      size: 0.85,
      turn: 0,
      from: 0.08,
      to: 0.7,
    });
    row("shop", {
      side: 1,
      step: 0.072,
      away: 0.042,
      size0: 0.036,
      tall: true,
      each: size,
    });
    row("shop", {
      side: -1,
      step: 0.076,
      away: 0.044,
      size0: 0.036,
      tall: true,
      to: 0.75,
      each: size,
    });
    row("vend", { side: 1, step: 0.31, away: 0.012, size0: 0.012 });
    row("pole", { side: -1, step: 0.21, away: 0.01, size0: 0.006 });
    const poles = kit.list.filter((o) => o.kind === "pole");
    kit.poles = new Map(poles.slice(0, -1).map((o, i) => [o, poles[i + 1]]));
    for (let j = 0; j < 22; j++)
      kit.add("pier", loop, (j / 22) * TAU, { at: 0.02 + (j / 22) * 0.2 });
  },
  pieces: {
    shop,
    stall,
    pole,
    vend: vending,
    pier(S, o, p) {
      const { v, c } = S;
      box(v, p, 0.02, 0.05, 0.085 * p.rise, {
        color: c.see("#59636e"),
        top: null,
      });
    },
  },
  under(S, o, p) {
    if (o.kind !== "shop" || p.rise < 0.4) return;
    smear(
      S,
      o.r3 < 0.5 ? S.c.warm : o.r3 < 0.75 ? S.c.a : S.c.b,
      p.x,
      p.z + 0.02,
      o.w * 1.1,
      0.16,
      0.6 * S.lamps,
    );
  },
  center(S, push) {
    const { v, c } = S,
      e = S.early(0.3, 1.1);
    if (e <= 0) return;
    const turn = 0.12;
    push(0.02, () => {
      pool(v, c.warm, 0, 0.09, 0.32, 0.6 * S.lamps, 0);
      stall(
        S,
        { size: 1.75, steam: true, color: "#c9352e", wall: "#6a4028", r1: 0.3 },
        { x: 0, z: 0, turn, rise: e },
      );
      board(
        S,
        0,
        0,
        0.17 * e,
        "RAMEN",
        "#ff5a3c",
        0.032,
        S.lamps * (0.8 + 0.3 * S.kick),
      );
      puff(S, -0.02, 0.03, 0.12, 1.2 * S.lamps, 0.6, "#fff0dc", 0.25);
    });
    push(0.12, () => {
      for (const [j, x] of [-0.07, 0.0].entries())
        person(S, x, 0.1, {
          h: 0.075,
          sit: true,
          coat: ["#3d6a8a", "#c9a23c"][j],
          face: -1,
        });
      if (S.s > 0.93)
        person(S, 0.1, 0.115, {
          h: 0.08,
          coat: "#e9e2d2",
          legs: "#2b3350",
          wave: S.arrived,
          face: -1,
          lit: 0.6,
        });
    });
  },
  live(S, push) {
    // The loop line, on its viaduct round the rim.
    const { v, c, song, t } = S,
      up = ease((t - song.opened) / (song.arrive - song.opened) / 0.22);
    if (up <= 0) return;
    const parts = 48,
      show = Math.floor(parts * up);
    for (let j = 0; j < show; j++) {
      const a = S.polar(loop, (j / parts) * TAU),
        b = S.polar(loop, ((j + 1) / parts) * TAU);
      push((a.z + b.z) / 2 - 0.004, () => {
        const y = 0.085;
        for (const [w, tone, d] of [
          [0.05, c.see("#4a535e"), 0],
          [0.02, c.see("#7d8792"), 0.006],
        ])
          rod(
            v,
            [a.x, y + d, a.z],
            [b.x, y + d, b.z],
            w *
              mix(
                0.6,
                1,
                Math.abs(Math.sin((a.turn + b.turn) / 2)) * 0.4 + 0.6,
              ),
            tone,
          );
      });
    }
    if (up < 1) return;
    const lead = S.beat * -0.052 - 0.6;
    train(
      S,
      (d) => ({
        ...S.polar(loop, lead + d * 3.35),
        y: 0.1,
        turn: S.polar(loop, lead + d * 3.35).turn + Math.PI,
      }),
      push,
      {
        cars: 5,
        color: "#dfe5ea",
        stripe: "#3fbf6a",
        long: 0.1,
        h: 0.042,
        wide: 0.04,
      },
    );
  },
  hero(S, push, p) {
    const { v, c } = S;
    push(p.z + 0.012, () => {
      pool(v, c.warm, p.x, p.z, 0.1, 0.4);
      // Their mirror image in the wet street.
      v.g.save();
      v.g.globalAlpha = 0.22;
      v.g.translate(0, 2 * v.Y(0, p.z));
      v.g.scale(1, -1);
      person(S, p.x, p.z, {
        h: 0.1,
        coat: "#e8d9a8",
        umbrella: "#e0322c",
        walk: 1,
        face: Math.cos(p.turn) >= 0 ? 1 : -1,
        pace: 4 + 5 * S.speed,
        lit: 0.6,
      });
      v.g.restore();
      person(S, p.x, p.z, {
        y: p.y,
        h: 0.1,
        coat: "#e8d9a8",
        legs: "#27304a",
        umbrella: "#e0322c",
        walk: S.arrived < 0.5 ? 1 : 0,
        face: Math.cos(p.turn) >= 0 ? 1 : -1,
        pace: 4 + 5 * S.speed,
        lit: 0.8,
      });
    });
  },
  sky: {
    name: "a paper lantern",
    draw(S, x, z, y) {
      const { v, g, c } = S,
        r = 0.15 * v.k,
        X = v.X(x),
        Y = v.Y(y, z) - r * 1.12,
        on = 0.8 + 0.25 * S.kick,
        tone = "#ff4a34";
      glow(g, tone, X, Y, r * 3, r * 3, 0.55 * on * S.moon, 0);
      const m = g.createRadialGradient(
        X,
        Y + r * 0.15,
        r * 0.1,
        X,
        Y,
        r * 1.15,
      );
      m.addColorStop(0, "#ffe2a4");
      m.addColorStop(0.45, "#ff7a48");
      m.addColorStop(1, "#a81e1c");
      g.fillStyle = m;
      g.beginPath();
      g.ellipse(X, Y, r, r * 1.08, 0, 0, TAU);
      g.fill();
      g.strokeStyle = "#7a1614a0";
      g.lineWidth = Math.max(0.8, r * 0.025);
      for (let j = -4; j < 5; j++) {
        const q = j / 5;
        g.beginPath();
        g.ellipse(
          X,
          Y + q * r * 1.05,
          r * Math.sqrt(1 - q * q),
          r * 0.13,
          0,
          0,
          Math.PI,
        );
        g.stroke();
      }
      g.fillStyle = "#1c1014";
      g.fillRect(X - r * 0.42, Y - r * 1.2, r * 0.84, r * 0.17);
      g.fillRect(X - r * 0.42, Y + r * 1.02, r * 0.84, r * 0.15);
      // One brushed sign on it.
      g.lineCap = "round";
      line(g, "#2a0d0c", r * 0.1, [
        [X - r * 0.3, Y - r * 0.38],
        [X + r * 0.3, Y - r * 0.42],
      ]);
      line(g, "#2a0d0c", r * 0.11, [
        [X, Y - r * 0.6],
        [X - r * 0.02, Y + r * 0.1],
        [X - r * 0.34, Y + r * 0.5],
      ]);
      line(g, "#2a0d0c", r * 0.1, [
        [X + r * 0.02, Y - r * 0.05],
        [X + r * 0.36, Y + r * 0.48],
      ]);
      g.lineCap = "butt";
      void [disc, wrap, c];
    },
  },
};
