// Desert Highway. A motorcycle, one black road, motel signs that buzz awake,
// and a diner that never closes.
import {
  TAU,
  ball,
  blend,
  box,
  clamp,
  cone,
  dark,
  fade,
  glow,
  hash,
  light,
  mix,
  poly,
  pool,
  rod,
  tube,
} from "../space.js";
import { asphalt, flecks, patches, dashes, ribbon, warmth } from "../lands.js";
import { board, cactus, part, person, puff, rock } from "../pieces.js";
import { biker, disc, line, shape, stand } from "../builds.js";
import { sun } from "../sky.js";

function motel(S, o, p) {
  const { v, c } = S,
    s = o.size ?? 1,
    w = 0.13 * s,
    d = 0.055 * s,
    h = 0.04 * s * p.rise,
    on = S.lamps;
  if (p.rise < 0.05) return;
  const tone = c.see(
      ["#e0a58a", "#7fb7b0", "#d9c08a"][Math.floor(o.r1 * 3)],
      0.1,
    ),
    f = Math.cos(p.turn) >= 0 ? 1 : -1;
  box(v, p, w, d, h, { color: tone, top: dark(tone, 0.25) });
  for (let j = 0; j < 4; j++) {
    const q = part(p, (j - 1.5) * w * 0.235, 0, 0);
    box(v, { ...q, y: h * 0.06 }, w * 0.06, d * 1.012, h * 0.66, {
      color: c.see(["#c2503f", "#3a6f8a"][j % 2], 0.2),
      top: null,
    });
    box(
      v,
      { ...part(p, (j - 1.5) * w * 0.235 + w * 0.085, 0), y: h * 0.3 },
      w * 0.075,
      d * 1.012,
      h * 0.4,
      {
        color: blend(
          "#1c1a24",
          c.glass,
          on * (hash(j * 3 + Math.floor(o.r2 * 99)) > 0.3 ? 1 : 0.1),
        ),
        top: null,
      },
    );
  }
  box(v, part(p, 0, f * d * 0.66, h), w * 1.04, d * 0.36, h * 0.09, {
    color: c.see("#f3e9d6", 0.15),
  });
  for (let j = 0; j < 5; j++) {
    const q = part(p, (j - 2) * w * 0.25, f * d * 0.8);
    rod(v, [q.x, 0, q.z], [q.x, h, q.z], 0.003, c.see("#f3e9d6", 0.1));
  }
  pool(v, c.glass, p.x, p.z + 0.04, 0.12 * s, 0.4 * on);
  marquee(
    S,
    part(p, -w * 0.72, f * d * 0.4),
    o.text ?? ["MOTEL", "VACANCY", "INN", "POOL"][Math.floor(o.r3 * 4)],
    o,
    0.13 * s * p.rise,
  );
}
// A tall roadside sign with an arrow of bulbs.
function marquee(S, q, text, o, h) {
  const { v, c, t } = S,
    on =
      S.lamps *
      (0.75 + 0.35 * S.kick) *
      (o.r4 > 0.8 ? 0.35 + 0.65 * S.blink(o.r5) : 1),
    a = o.r5 < 0.5 ? c.a : c.b;
  rod(v, [q.x, 0, q.z], [q.x, h, q.z], 0.006, c.see("#6d5a60"));
  if (h < 0.06) return;
  board(S, q.x, q.z, h * 0.82, text, a, 0.024, on);
  const g = v.g;
  for (let j = 0; j < 9; j++) {
    const b = (j / 9) * Math.PI * 1.25 + 2.7,
      X = v.X(q.x) + Math.cos(b) * v.k * 0.036,
      Y = v.Y(h * 1.12, q.z) + Math.sin(b) * v.k * 0.03,
      lit = (j + Math.floor(t * 6)) % 3 ? 0.35 : 1;
    disc(g, light(c.warm, 0.4 * lit), X, Y, v.k * 0.0045);
    glow(g, c.warm, X, Y, v.k * 0.02, v.k * 0.02, on * lit);
  }
}
function mesa(S, o, p) {
  const { v, c } = S,
    r = o.size * 1.05,
    h = o.h * p.rise;
  if (h < 0.004) return;
  const tone = c.see(
    ["#b5583a", "#a34a38", "#c26a42"][Math.floor(o.r1 * 3)],
    0.02,
  );
  let y = 0,
    q = r;
  for (let j = 0; j < 4; j++) {
    const hh = h * [0.3, 0.26, 0.24, 0.2][j],
      n = q * [0.8, 0.94, 0.9, 0.97][j];
    tube(
      v,
      p.x,
      p.z,
      y,
      q,
      hh,
      blend(tone, j % 2 ? "#e8a878" : "#5e2430", 0.28),
      { r1: n, top: j === 3 ? light(tone, 0.22) : null, shine: 0.1 },
    );
    y += hh;
    q = n;
  }
}
function gas(S, o, p) {
  const { v, c } = S,
    f = Math.cos(p.turn) >= 0 ? 1 : -1,
    e = p.rise,
    on = S.lamps;
  if (e < 0.05) return;
  box(v, part(p, 0.045, 0), 0.05, 0.05, 0.042 * e, {
    color: c.see("#e8dfd0", 0.1),
    top: c.see("#b8433a", 0.1),
  });
  box(v, part(p, 0.045, 0, 0.012 * e), 0.034, 0.051, 0.02 * e, {
    color: blend("#1c1a24", c.glass, on),
    top: null,
  });
  for (const u of [-0.06, -0.012]) {
    const q = part(p, u, f * 0.0);
    box(v, q, 0.012, 0.01, 0.025 * e, {
      color: c.see("#d1382f", 0.3),
      top: light("#d1382f", 0.4),
    });
    glow(
      v.g,
      c.warm,
      v.X(q.x),
      v.Y(0.03 * e, q.z),
      v.k * 0.02,
      v.k * 0.02,
      0.6 * on,
    );
  }
  for (const [u, w] of [
    [-0.075, -0.02],
    [0.005, -0.02],
    [-0.075, 0.02],
    [0.005, 0.02],
  ]) {
    const q = part(p, u, w);
    rod(v, [q.x, 0, q.z], [q.x, 0.055 * e, q.z], 0.004, c.see("#d9d4cc"));
  }
  box(v, part(p, -0.035, 0, 0.055 * e), 0.105, 0.06, 0.012, {
    color: c.see("#f4eee2", 0.3),
    top: c.see("#c9473c", 0.15),
  });
  pool(
    v,
    "#fff0c8",
    part(p, -0.035, 0).x,
    part(p, -0.035, 0).z,
    0.11,
    0.7 * on,
  );
  board(S, p.x, p.z, 0.075 * e, "GAS", c.b, 0.022, on);
}
function tumble(S, push) {
  const { t, v, c } = S;
  if (S.s < 0.04) return;
  for (let j = 0; j < 5; j++) {
    const u = (t * (0.035 + 0.02 * hash(j)) + hash(j * 3)) % 1,
      x = mix(-0.95, 0.95, u),
      z = mix(-0.4, 0.75, hash(j * 7)) + 0.05 * Math.sin(u * 9);
    if (Math.hypot(x, z) > 0.93) continue;
    const y = 0.012 + 0.022 * Math.abs(Math.sin(t * 3 + j));
    push(z, () => {
      const g = v.g,
        X = v.X(x),
        Y = v.Y(y, z),
        r = v.k * 0.017;
      g.strokeStyle = c.see("#a07a4a", 0.1);
      g.lineWidth = Math.max(0.7, v.k * 0.002);
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.ellipse(X, Y, r, r * (0.3 + 0.14 * i), t * 4 + i * 1.1, 0, TAU);
        g.stroke();
      }
    });
  }
}
export default {
  name: "Desert Highway",
  note: "a motorcycle, cacti and buzzing motel signs",
  fits: "Hard Night",
  tags: { Rock: 1.5, Pop: 0.7, "Hip-Hop": 0.5, Emotional: 0.6 },
  words:
    "desert highway motorcycle ride sand dust sun heat motel west cowboy gun engine freedom run road miles burn dry thunder rock",
  talk: [
    "dust",
    "west",
    "chrome",
    "miles",
    "heat",
    "motel",
    "engine",
    "sun",
    "bone",
    "wire",
    "diner",
  ],
  hand: "rider",
  verbs: ["signs.buzz", "dust.rise", "throttle.open"],
  hour: "Sunset",
  weather: "Dust Motes",
  backdrops: ["Record Shop", "Plain Gradient"],
  tones: {
    wall: "#5a2146",
    shelf: "#b04a55",
    trim: "#ffae72",
    desk: "#1f0d18",
    a: "#ff4d6d",
    b: "#38e0c8",
    warm: "#ffb03a",
    glass: "#ffe08a",
    body: "#2a1420",
    line: "#ffe6c8",
    cream: "#ffd070",
  },
  way: { laps: 1.45, from: 0.83, to: 0.26, width: 0.115 },
  ground(g, R, c, words) {
    const sand = blend("#e0995c", c.wall, 0.12 + 0.5 * c.night);
    asphalt(g, R, c, words, {
      color: sand,
      tone: blend("#8a4a32", c.wall, 0.25),
      level: 0.5,
      loud: 0.8,
      under(q) {
        patches(
          q,
          R,
          [light(sand, 0.22), dark(sand, 0.2), blend(sand, "#c2583f", 0.45)],
          320,
          23,
          { alpha: 0.36 },
        );
      },
    });
    // Wind lines in the sand.
    g.lineWidth = R * 0.0035;
    for (let j = 0; j < 150; j++) {
      const r = R * (0.15 + 0.82 * hash(j * 3)),
        a = hash(j * 7) * TAU;
      g.globalAlpha = 0.3 + 0.3 * hash(j);
      g.strokeStyle = j % 2 ? light(sand, 0.4) : dark(sand, 0.35);
      g.beginPath();
      for (let i = 0; i <= 12; i++) {
        const b = a + (i / 12) * (0.15 + 0.3 * hash(j * 5));
        g.lineTo(
          R + Math.cos(b) * (r + R * 0.008 * Math.sin(i * 1.1)),
          R + Math.sin(b) * (r + R * 0.008 * Math.sin(i * 1.1)),
        );
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    flecks(g, R, ["#fff0cc", "#7a3a2c"], 900, 3, 0.0035, 0.5);
    warmth(g, R, c.warm, 0.25, 0.5);
  },
  path(g, R, c, way) {
    ribbon(g, R, way, blend("#b9794a", c.wall, 0.3), 1.2, 0.8);
    ribbon(g, R, way, "#1d161e");
    for (const s of [-0.43, 0.43]) ribbon(g, R, way, "#f3e6d0", 0.035, 0.75, s);
    dashes(g, R, way, "#ffc63a", 0, 0.008, 0.045, 0.028);
  },
  plan({ row, scatter }) {
    row("motel", { side: 1, step: 0.52, away: 0.07, size0: 0.078 });
    row("gas", {
      side: -1,
      step: 0.72,
      away: 0.07,
      size0: 0.085,
      from: 0.06,
      to: 0.8,
    });
    scatter("mesa", 7, {
      inner: 0.5,
      outer: 0.88,
      size0: 0.075,
      each: (q) => ({ size: mix(0.055, 0.085, q()), h: mix(0.1, 0.27, q()) }),
    });
    row("cactus", {
      side: 1,
      step: 0.13,
      away: 0.035,
      size0: 0.022,
      each: (q) => ({ h: mix(0.07, 0.14, q()) }),
    });
    scatter("cactus", 22, {
      inner: 0.28,
      outer: 0.94,
      size0: 0.022,
      each: (q) => ({ h: mix(0.05, 0.13, q()) }),
    });
    scatter("rock", 18, {
      inner: 0.28,
      outer: 0.94,
      size0: 0.02,
      each: (q) => ({ size: mix(0.015, 0.035, q()), color: "#a65a40" }),
    });
    row("wire", { side: -1, step: 0.2, away: 0.012, size0: 0.006 });
  },
  pieces: {
    motel,
    gas,
    mesa,
    cactus,
    rock,
    wire(S, o, p) {
      const { v, c } = S,
        h = 0.11 * p.rise,
        tone = c.see("#5d4038");
      rod(v, [p.x, 0, p.z], [p.x, h, p.z], 0.006, tone);
      rod(
        v,
        [p.x - 0.024, h * 0.9, p.z],
        [p.x + 0.024, h * 0.9, p.z],
        0.004,
        tone,
      );
    },
  },
  center(S, push) {
    const { v, c } = S,
      e = S.early(0.3, 1.1);
    if (e <= 0) return;
    const p = { x: 0, z: 0, turn: 0.22, rise: e, y: 0 },
      on = S.keep,
      h = 0.062 * e;
    push(0.03, () => {
      pool(v, c.a, 0, 0.1, 0.36, 0.5 * on, 0);
      // A long chrome diner, rounded, with a line of windows.
      box(v, p, 0.27, 0.11, h, {
        color: c.see("#cfd6de", 0.25),
        top: c.see("#8f98a6", 0.1),
      });
      box(v, { ...p, y: h * 0.12 }, 0.272, 0.112, h * 0.12, {
        color: c.see("#d8332f", 0.5),
        top: null,
      });
      for (let j = 0; j < 7; j++)
        box(v, part(p, (j - 3) * 0.037, 0, h * 0.36), 0.029, 0.112, h * 0.4, {
          color: blend("#1c2230", light(c.glass, 0.2), on),
          top: null,
        });
      box(v, { ...p, y: h }, 0.285, 0.122, 0.012, {
        color: blend(c.a, "#ffffff", 0.25 + 0.4 * S.kick),
        top: c.see("#d9dfe6", 0.2),
      });
      for (const s of [-1, 1]) {
        const a = part(p, -0.142, s * 0.062, h + 0.006),
          b = part(p, 0.142, s * 0.062, h + 0.006);
        if (a.z + b.z > 0)
          glow(
            v.g,
            c.a,
            (v.X(a.x) + v.X(b.x)) / 2,
            (v.Y(a.y, a.z) + v.Y(b.y, b.z)) / 2,
            v.k * 0.2,
            v.k * 0.035,
            on,
          );
      }
      board(
        S,
        0,
        0,
        h + 0.045,
        "DINER",
        c.a,
        0.042,
        on * (0.8 + 0.35 * S.kick),
      );
      puff(S, 0.09, -0.03, h + 0.02, 0.7 * e, 0.7, "#ffe6d8", 0.2);
      marquee(S, { x: -0.19, z: 0.03 }, "OPEN", { r4: 0, r5: 0.9 }, 0.17 * e);
    });
    push(0.13, () => {
      if (S.s > 0.93)
        person(S, 0.06, 0.125, {
          h: 0.08,
          coat: "#ffffff",
          legs: "#c74a5a",
          hair: "#c2602c",
          wave: S.arrived,
          face: -1,
          lit: 0.6,
        });
    });
  },
  live: tumble,
  hero(S, push, p) {
    const { v, c, t } = S;
    push(p.z - 0.004, () => {
      // Dust hangs where the back wheel was.
      for (let j = 1; j < 9; j++) {
        const s = S.s - j * 0.0035 * (0.5 + S.speed);
        if (s < 0) break;
        const q = S.spot(s);
        v.g.globalAlpha = 0.28 * (1 - j / 9) * S.go;
        disc(
          v.g,
          c.see("#e9b98a", 0.1),
          v.X(q.x),
          v.Y(0.008 + j * 0.003, q.z),
          v.k * (0.008 + 0.005 * j),
          v.k * (0.005 + 0.003 * j),
        );
      }
      v.g.globalAlpha = 1;
    });
    push(p.z + 0.012, () => {
      const f = part(p, 0.19, 0);
      pool(v, "#fff0c0", f.x, f.z, 0.15, 0.7 * S.go * (0.8 + 0.4 * S.kick));
      biker(S, p, {
        motor: true,
        size: 0.115,
        color: c.see("#e03a34", 0.4),
        coat: "#2a2430",
        legs: "#3a4a6a",
      });
      const q = part(p, 0.045, 0);
      glow(
        v.g,
        "#fff6d8",
        v.X(q.x),
        v.Y(p.y + 0.052, q.z),
        v.k * 0.07,
        v.k * 0.06,
        S.go,
      );
    });
  },
  sky: {
    name: "a setting sun in bars",
    draw: (S, x, z, y) => sun(S, x, z, y, 0.175, { bars: true }),
  },
};
void [ball, clamp, cone, fade, poly, shape, stand, line];
