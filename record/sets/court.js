// Court and Block. Someone dribbles through the neighbourhood, past stoops and
// painted walls, to the hoop in the middle. The last shot goes in.
import {
  TAU,
  ball,
  blend,
  box,
  clamp,
  dark,
  ease,
  fade,
  flat,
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
import { asphalt, dashes, flecks, ribbon, rungs, warmth } from "../lands.js";
import { facade, lamp, part, person, tree } from "../pieces.js";
import { bench, disc, fence, line, shape } from "../builds.js";
import { rig } from "./festival.js";

const tags = [
  "DUNK",
  "3PT",
  "MVP",
  "BLOCK",
  "HOOP",
  "FLOW",
  "BEAT",
  "CREW",
  "KING",
  "CITY",
];
// Spray paint across a wall, made once per tag.
function mural(c, n) {
  return keep("mural" + c.key + n, () => {
    const q = surface(128, 96),
      g = q.getContext("2d"),
      word = tags[n % tags.length],
      tones = [c.a, c.b, c.warm, "#ffffff"];
    g.fillStyle = dark(tones[n % 3], 0.35);
    g.fillRect(0, 0, 128, 96);
    for (let j = 0; j < 26; j++) {
      g.globalAlpha = 0.5;
      disc(
        g,
        tones[(j + n) % 4],
        hash(j * 3 + n) * 128,
        hash(j * 7 + n) * 96,
        3 + 15 * hash(j * 11),
      );
    }
    g.globalAlpha = 1;
    g.font = '700 46px "Space Grotesk"';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.save();
    g.translate(64, 50);
    g.rotate(-0.12);
    g.scale(Math.min(1, 116 / g.measureText(word).width), 1.25);
    g.lineJoin = "round";
    g.lineWidth = 13;
    g.strokeStyle = "#120c18";
    g.strokeText(word, 0, 0);
    g.lineWidth = 6;
    g.strokeStyle = "#ffffff";
    g.strokeText(word, 0, 0);
    g.fillStyle = tones[(n + 1) % 3];
    g.fillText(word, 0, 0);
    g.restore();
    g.fillStyle = tones[(n + 1) % 3];
    for (let j = 0; j < 7; j++)
      g.fillRect(20 + j * 14, 66, 2.4, 6 + 18 * hash(j + n));
    return q;
  });
}
// A brownstone with a stoop, a fire escape and a painted wall.
function stoop(S, o, p) {
  const { v, c } = S,
    h = p.h * p.rise;
  if (h < 0.004) return;
  const tone = c.see(
      ["#8a4434", "#a0623e", "#6f3a3e", "#7d5a4a"][Math.floor(o.r1 * 4)],
      0.06,
    ),
    on = clamp(S.lamps * (0.75 + 0.4 * o.r5)),
    f = Math.cos(p.turn) >= 0 ? 1 : -1,
    brick = keep("brick" + tone, () => {
      const q = surface(96, 144),
        g = q.getContext("2d");
      g.fillStyle = tone;
      g.fillRect(0, 0, 96, 144);
      for (let y = 0; y < 144; y += 4)
        for (let x = -8; x < 96; x += 10) {
          g.fillStyle = blend(
            tone,
            hash(x * 3 + y * 17) > 0.5 ? "#ffffff" : "#000000",
            0.05 + 0.1 * hash(x + y * 31),
          );
          g.fillRect(x + (y % 8 ? 5 : 0), y, 9.3, 3.3);
        }
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 3; i++) {
          g.fillStyle = light(tone, 0.35);
          g.fillRect(11 + i * 28, 13 + j * 26, 18, 17);
          g.fillStyle = "#15101a";
          g.fillRect(13 + i * 28, 15 + j * 26, 14, 13);
        }
      return q;
    }),
    lit = keep("brickl" + c.glass + Math.floor(o.r2 * 5), () => {
      const q = surface(96, 144),
        g = q.getContext("2d");
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 3; i++) {
          if (hash(i * 7 + j * 13 + Math.floor(o.r2 * 5) * 5) < 0.35) continue;
          g.fillStyle = blend(c.glass, c.warm, hash(i + j * 5));
          g.fillRect(13 + i * 28, 15 + j * 26, 14, 13);
        }
      return q;
    }),
    crop = clamp(h / 0.2);
  box(v, p, o.w, o.d, h, {
    tex: brick,
    crop,
    color: tone,
    top: dark(tone, 0.4),
    edge: fade(c.line, 0.2),
  });
  box(v, p, o.w, o.d, h, {
    tex: lit,
    texAlpha: on,
    crop,
    solid: false,
    top: null,
  });
  box(v, { ...p, y: h }, o.w * 1.05, o.d * 1.06, 0.007, {
    color: light(tone, 0.25),
  });
  if (p.up > 0.7) {
    for (let j = 0; j < 3; j++)
      box(
        v,
        part(p, o.w * 0.22, f * (o.d / 2 + 0.006 + 0.005 * j)),
        0.02,
        0.011 + 0.01 * j,
        0.015 - 0.005 * j,
        { color: light(tone, 0.4) },
      );
    if (o.r3 > 0.45)
      box(
        v,
        part(p, -o.w * 0.18, 0, 0.004),
        o.w * 0.56,
        o.d * 1.015,
        Math.min(h * 0.4, 0.052),
        { tex: mural(c, Math.floor(o.r4 * 10)), solid: false, top: null },
      );
    if (o.r5 > 0.6) {
      const q = part(p, -o.w * 0.2, 0, h + 0.007);
      tube(v, q.x, q.z, q.y, 0.014, 0.024, c.see("#6e5444"), { top: null });
      tube(v, q.x, q.z, q.y + 0.024, 0.017, 0.012, c.see("#4e3c36"), {
        r1: 0.002,
      });
    }
  }
}
export function hoop(S, o, p) {
  const { v, c } = S,
    s = (o.size ?? 1) * p.rise,
    h = 0.13 * s,
    g = v.g;
  if (p.rise < 0.05) return;
  const f = Math.sin(p.turn) >= 0 ? 1 : -1;
  rod(v, [p.x, 0, p.z], [p.x, h, p.z], 0.007 * s, c.see("#8a8fa6", 0.15));
  rod(
    v,
    [p.x, h, p.z],
    [p.x, h * 1.12, p.z + f * 0.02 * s],
    0.006 * s,
    c.see("#8a8fa6", 0.15),
  );
  const X = v.X(p.x),
    Y = v.Y(h * 1.12, p.z + f * 0.02 * s),
    w = v.k * 0.075 * s,
    q = v.k * 0.05 * s;
  g.fillStyle = c.see("#f5f5fa", 0.5);
  g.fillRect(X - w / 2, Y - q * 0.75, w, q);
  g.strokeStyle = c.a;
  g.lineWidth = Math.max(1, w * 0.05);
  g.strokeRect(X - w / 2, Y - q * 0.75, w, q);
  g.strokeRect(X - w * 0.18, Y - q * 0.3, w * 0.36, q * 0.42);
  const ry = Y + q * 0.2;
  g.strokeStyle = "#ff6a2a";
  g.lineWidth = Math.max(1.2, w * 0.07);
  g.beginPath();
  g.ellipse(X, ry, w * 0.23, w * 0.1, 0, 0, TAU);
  g.stroke();
  g.strokeStyle = "#ffffffc0";
  g.lineWidth = Math.max(0.6, w * 0.018);
  const swish = (o.swish ?? 0) * w * 0.14;
  for (let j = 0; j < 7; j++) {
    const u = j / 6 - 0.5;
    g.beginPath();
    g.moveTo(X + u * w * 0.44, ry + w * 0.06);
    g.quadraticCurveTo(
      X + u * w * 0.24 + swish,
      ry + w * 0.22,
      X + u * w * 0.26,
      ry + w * 0.36 + swish,
    );
    g.stroke();
    g.beginPath();
    g.moveTo(X + u * w * 0.44, ry + w * 0.06);
    g.lineTo(
      X + clamp(0.5 + u + 0.17) * w * 0.3 - w * 0.15,
      ry + w * 0.36 + swish,
    );
    g.stroke();
  }
  return { X, Y: ry, w };
}
export function orange(g, c, X, Y, r, turn = 0) {
  const m = g.createRadialGradient(
    X - r * 0.35,
    Y - r * 0.4,
    r * 0.1,
    X,
    Y,
    r * 1.05,
  );
  m.addColorStop(0, "#ffb163");
  m.addColorStop(0.55, "#ee7426");
  m.addColorStop(1, "#8f3410");
  g.fillStyle = m;
  g.beginPath();
  g.arc(X, Y, r, 0, TAU);
  g.fill();
  if (r < 3) return;
  g.save();
  g.translate(X, Y);
  g.rotate(turn);
  g.strokeStyle = "#3a1608";
  g.lineWidth = Math.max(0.8, r * 0.055);
  g.beginPath();
  g.moveTo(-r, 0);
  g.lineTo(r, 0);
  g.moveTo(0, -r);
  g.lineTo(0, r);
  g.stroke();
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(
      s * r * 1.28,
      0,
      r * 0.92,
      s > 0 ? Math.PI * 0.74 : -Math.PI * 0.26,
      s > 0 ? Math.PI * 1.26 : Math.PI * 0.26,
    );
    g.stroke();
  }
  g.restore();
}
export default {
  name: "Court and Block",
  note: "a dribble through the block to the last shot",
  fits: "Hype",
  tags: { "Hip-Hop": 1.7, Pop: 0.6, Electronic: 0.5 },
  words:
    "ball basketball court hoop game win block street city money hustle king team crew graffiti hood player shot score",
  talk: [
    "shot",
    "block",
    "crew",
    "bounce",
    "flow",
    "street",
    "hustle",
    "net",
    "clock",
    "game",
    "loud",
  ],
  hand: "player",
  verbs: ["crowd.shout", "ball.bounce", "walls.paint"],
  hour: "Sunset",
  backdrops: ["Dorm Desk", "Rooftop"],
  tones: {
    wall: "#2a1f4a",
    shelf: "#6a4a9a",
    trim: "#ff9a5a",
    desk: "#140f24",
    a: "#ff5a36",
    b: "#2fd0ff",
    warm: "#ffc23a",
    glass: "#ffdf8a",
    body: "#1a1424",
    line: "#fff0dc",
    cream: "#ff8a2e",
  },
  way: { laps: 1.35, from: 0.84, to: 0.31, width: 0.12 },
  ground(g, R, c, words) {
    const floor = blend("#39415e", c.wall, 0.4);
    asphalt(g, R, c, words, {
      color: floor,
      tone: light(floor, 0.4),
      level: 0.4,
    });
    // Colour blocks and the painted court in the middle.
    g.save();
    g.translate(R, R);
    const court = R * 0.27;
    g.fillStyle = blend(c.b, c.wall, 0.35);
    g.beginPath();
    g.arc(0, 0, court, 0, TAU);
    g.fill();
    g.fillStyle = blend("#d9622e", c.wall, 0.12);
    g.beginPath();
    g.arc(0, 0, court * 0.86, 0, TAU);
    g.fill();
    g.fillStyle = blend(c.b, c.wall, 0.3);
    g.fillRect(-court * 0.27, -court * 0.86, court * 0.54, court * 0.7);
    g.strokeStyle = "#fff6ea";
    g.lineWidth = R * 0.007;
    g.strokeRect(-court * 0.27, -court * 0.86, court * 0.54, court * 0.7);
    for (const r of [court, court * 0.86]) {
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.stroke();
    }
    g.beginPath();
    g.arc(0, -court * 0.16, court * 0.27, 0, Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(0, -court * 0.62, court * 0.78, 0.1, Math.PI - 0.1);
    g.stroke();
    g.restore();
    flecks(g, R, ["#ffffff", c.a, c.b], 700, 9, 0.004, 0.35);
    warmth(g, R, c.warm, 0.3, 0.25);
  },
  path(g, R, c, way) {
    ribbon(g, R, way, blend("#cfc7c0", c.wall, 0.55), 1.1);
    ribbon(g, R, way, blend("#23202e", c.wall, 0.2), 0.84);
    dashes(g, R, way, "#ffffff", 0, 0.012, 0.035, 0.03, 0.8);
    rungs(g, R, way, "#ffffff", 1.6, 0.7, 0.01, 0.75, (j) =>
      j % 58 < 10 && j % 2 === 0 ? 1 : 0,
    );
    rungs(g, R, way, c.a, 21, 0.5, 0.06, 0.22, (j) => hash(j));
  },
  plan({ row, scatter }) {
    const size = (q) => ({
      w: mix(0.066, 0.086, q()),
      d: mix(0.052, 0.064, q()),
      h: mix(0.13, 0.26, q()),
    });
    row("rig", {
      side: -1,
      step: 0.55,
      away: 0.045,
      size0: 0.032,
      high: 2,
      to: 0.8,
    });
    row("stoop", {
      side: 1,
      step: 0.084,
      away: 0.05,
      size0: 0.042,
      tall: true,
      each: size,
    });
    row("hoop", {
      side: -1,
      step: 0.62,
      away: 0.05,
      size0: 0.03,
      from: 0.1,
      to: 0.7,
      size: 0.75,
    });
    row("stoop", {
      side: -1,
      step: 0.092,
      away: 0.052,
      size0: 0.042,
      tall: true,
      to: 0.66,
      each: (q) => ({ ...size(q), h: mix(0.1, 0.17, q()) }),
    });
    row("lamp", { side: 1, step: 0.24, away: 0.004, size0: 0.004, h: 0.075 });
    row("tree", {
      side: 1,
      step: 0.31,
      away: 0.008,
      size0: 0.012,
      h: 0.075,
      color: "#6a8a3c",
    });
    row("fence", {
      side: -1,
      step: 0.13,
      away: 0.05,
      size0: 0.04,
      from: 0.62,
      w: 0.09,
      h: 0.045,
      posts: 6,
      color: "#8f94ad",
    });
    scatter("kid", 16, { inner: 0.3, outer: 0.93, size0: 0.016 });
  },
  pieces: {
    stoop,
    rig,
    lamp,
    tree,
    fence,
    bench,
    hoop,
    kid(S, o, p) {
      person(S, p.x, p.z, {
        h: 0.062 * p.rise,
        coat: [S.c.a, S.c.b, S.c.warm, "#f2efe8", "#4a4a60"][
          Math.floor(o.r1 * 5)
        ],
        hat: o.r2 > 0.6 ? S.c.b : undefined,
        dance: o.r3 > 0.4 ? S.kick * 0.8 : 0,
        face: o.r4 > 0.5 ? 1 : -1,
        lit: 0.35,
      });
    },
  },
  center(S, push) {
    const { v, c, t, song } = S,
      e = S.early(0.3, 1.1),
      g = v.g;
    if (e <= 0) return;
    // The board, and the ball going in at the very end.
    const swish =
      S.arrived *
      Math.max(0, Math.sin(clamp((t - song.arrive - 0.95) / 0.7) * Math.PI));
    push(-0.17, () => {
      pool(v, "#fff0d0", 0, 0.02, 0.34, 0.45 * S.keep, 0);
      for (const s of [-1, 1]) {
        rod(
          v,
          [s * 0.2, 0, -0.17],
          [s * 0.2, 0.25 * e, -0.17],
          0.006,
          c.see("#8a8fa6", 0.1),
        );
        const X = v.X(s * 0.2),
          Y = v.Y(0.255 * e, -0.17);
        g.fillStyle = light(c.warm, 0.6);
        for (let j = -1; j < 2; j++)
          g.fillRect(
            X + j * v.k * 0.014 - v.k * 0.005,
            Y - v.k * 0.006,
            v.k * 0.01,
            v.k * 0.012,
          );
        glow(
          g,
          "#fff0c8",
          X,
          Y,
          v.k * 0.16,
          v.k * 0.12,
          0.8 * S.keep * (0.7 + 0.4 * S.kick),
        );
      }
      hoop(S, { size: 1.5, swish }, { x: 0, z: -0.17, turn: 1.2, rise: e });
    });
    // Friends along the line.
    const fans = [
      [-0.21, 0.05, c.b],
      [-0.17, 0.12, "#f4efe6"],
      [0.2, 0.08, c.warm],
      [0.15, 0.15, c.a],
    ];
    fans.forEach(([x, z, coat], j) =>
      push(z, () =>
        person(S, x, z, {
          h: 0.078 * e,
          coat,
          hat: j % 2 ? c.a : undefined,
          dance: Math.max(S.arrived, S.kick * S.level),
          wave: S.arrived,
          face: x > 0 ? -1 : 1,
          lit: 0.5,
        }),
      ),
    );
  },
  hero(S, push, p) {
    const { v, c, t, song, beat } = S,
      f = Math.cos(p.turn) >= 0 ? 1 : -1,
      going = S.arrived < 0.02,
      s = 0.105;
    push(p.z + 0.012, () => {
      pool(v, c.warm, p.x, p.z, 0.12, 0.45);
      const jump = going
        ? 0
        : 0.035 * Math.sin(clamp((t - song.arrive) / 0.8) * Math.PI);
      person(S, p.x, p.z, {
        h: s,
        y: p.y + jump,
        coat: "#ff5a36",
        legs: "#f4efe6",
        hair: "#1a1214",
        walk: going ? 1 : 0,
        pace: 5 + 6 * S.speed,
        face: f,
        wave: going ? 0 : 1,
        lit: 0.7,
      });
    });
    if (going) {
      // One bounce for each beat, at the hand on the beat.
      const u = beat - Math.floor(beat),
        y =
          0.012 +
          0.048 *
            (1 - (2 * Math.abs(u - 0.5)) ** 2 > 0
              ? 1 - Math.sin(u * Math.PI)
              : 0);
      push(p.z + 0.02, () => {
        disc(
          v.g,
          "#00000080",
          v.X(p.x + f * 0.042),
          v.Y(0, p.z),
          v.k * 0.013,
          v.k * 0.007,
        );
        orange(
          v.g,
          c,
          v.X(p.x + f * 0.042),
          v.Y(p.y + y, p.z),
          v.k * 0.0145,
          t * 4,
        );
      });
    } else {
      const u = clamp((t - song.arrive - 0.25) / 0.85),
        fall = clamp((t - song.arrive - 1.1) / 0.45),
        x = mix(p.x, 0, u),
        z = mix(p.z, -0.13, u),
        y =
          u < 1
            ? mix(0.1, 0.24, u) + 0.24 * Math.sin(u * Math.PI)
            : mix(0.24, 0.015, fall ** 2) +
              0.03 *
                Math.abs(Math.sin(clamp((t - song.arrive - 1.55) / 1.6) * 9)) *
                (1 - clamp((t - song.arrive - 1.55) / 1.6));
      push(0.3, () =>
        orange(v.g, c, v.X(x), v.Y(y, z), v.k * 0.017, t * 7 * (1 - fall)),
      );
    }
  },
  sky: {
    name: "a ball that spins",
    draw(S, x, z, y) {
      const { v, g, c, t } = S,
        r = 0.158 * v.k * (1 + 0.03 * S.kick),
        X = v.X(x),
        Y =
          v.Y(y, z) -
          r +
          0.012 * v.k * -Math.abs(Math.sin(S.beat * Math.PI)) * (0.4 + S.level);
      glow(g, "#ff8a3a", X, Y, r * 3, r * 3, 0.5 * S.moon, 0);
      const m = g.createRadialGradient(
        X - r * 0.35,
        Y - r * 0.4,
        r * 0.1,
        X,
        Y,
        r * 1.05,
      );
      m.addColorStop(0, "#ffbf78");
      m.addColorStop(0.55, "#ef7a2a");
      m.addColorStop(1, "#7f2c10");
      g.fillStyle = m;
      g.beginPath();
      g.arc(X, Y, r, 0, TAU);
      g.fill();
      // Seams slide round as it turns.
      g.save();
      g.beginPath();
      g.arc(X, Y, r, 0, TAU);
      g.clip();
      g.strokeStyle = "#33140a";
      g.lineWidth = r * 0.05;
      for (let j = 0; j < 4; j++) {
        const w = Math.cos(t * 0.6 + (j * Math.PI) / 4);
        g.beginPath();
        g.ellipse(
          X,
          Y,
          Math.abs(w) * r,
          r,
          0.2,
          w > 0 ? -Math.PI / 2 : Math.PI / 2,
          w > 0 ? Math.PI / 2 : Math.PI * 1.5,
        );
        g.stroke();
      }
      g.beginPath();
      g.ellipse(X, Y, r, r * 0.16, 0.2, 0, Math.PI);
      g.stroke();
      g.fillStyle = "#33140a50";
      for (let j = 0; j < 120; j++)
        g.fillRect(
          X + (hash(j) - 0.5) * 2 * r,
          Y + (hash(j * 3) - 0.5) * 2 * r,
          r * 0.022,
          r * 0.022,
        );
      g.restore();
    },
  },
};
void [ball, ease, facade, flat, line, shape];
