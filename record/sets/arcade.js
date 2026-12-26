// Retro Arcade. A little ship eats a trail of coins between cabinets and blocks,
// up to the biggest cabinet of all. Reaching it is a high score.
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
  keep,
  light,
  mix,
  pool,
  rod,
  surface,
  tube,
} from "../space.js";
import { asphalt, ribbon, rungs } from "../lands.js";
import { board, dancer, part, person } from "../pieces.js";
import { disc, stand } from "../builds.js";

// Small pictures from rows of characters. A letter picks a color, a dot is empty.
const art = {
  ship: [
    "....a....",
    "....a....",
    "...awa...",
    "...aba...",
    "..aabaa..",
    ".aaabaaa.",
    "aawaaawaa",
    "aa.www.aa",
    "r..r.r..r",
  ],
  bug: [
    "..a...a..",
    "...a.a...",
    "..aaaaa..",
    ".aawawaa.",
    "aaaaaaaaa",
    "a.aaaaa.a",
    "a.a...a.a",
    "...aa.aa.",
  ],
  squid: [
    "...aa...",
    "..aaaa..",
    ".aaaaaa.",
    "aawaawaa",
    "aaaaaaaa",
    "..a..a..",
    ".a.aa.a.",
    "a.a..a.a",
  ],
  ghost: [
    "..aaaa..",
    ".aaaaaa.",
    "awwawwaa",
    "awkawkaa",
    "aaaaaaaa",
    "aaaaaaaa",
    "aaaaaaaa",
    "a.aa.aa.",
  ],
  coin: [
    "..aaaa..",
    ".awwaaa.",
    "awaaaada",
    "awaaaada",
    "awaaaada",
    "awaaaada",
    ".aaaada.",
    "..aaaa..",
  ],
  heart: [
    ".aa.aa.",
    "awaaaaa",
    "awaaaaa",
    "aaaaaaa",
    ".aaaaa.",
    "..aaa..",
    "...a...",
  ],
  cherry: [
    "....gg..",
    "...g.g..",
    "..g..g..",
    ".aa..aa.",
    "awaaawaa",
    "aaaaaaaa",
    ".aa..aa.",
  ],
};
function sprite(name, tones, key) {
  return keep("px" + name + key, () => {
    const rows = art[name],
      q = surface(rows[0].length, rows.length),
      g = q.getContext("2d");
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === ".") return;
        g.fillStyle =
          {
            a: tones[0],
            b: tones[1],
            w: "#ffffff",
            r: "#ff8a2e",
            k: "#141030",
            g: "#58d86a",
            d: dark(tones[0], 0.35),
          }[ch] ?? tones[0];
        g.fillRect(x, y, 1, 1);
      }),
    );
    return q;
  });
}
function pixel(g, img, x, y, h) {
  const w = (h * img.width) / img.height;
  g.save();
  g.imageSmoothingEnabled = false;
  g.drawImage(img, x - w / 2, y - h, w, h);
  g.restore();
}
function cabinet(S, o, p) {
  const { v, c, t } = S,
    s = o.size ?? 1,
    w = 0.046 * s,
    d = 0.05 * s,
    h = 0.115 * s * p.rise,
    f = Math.cos(p.turn) >= 0 ? 1 : -1,
    tone = [c.a, c.b, c.warm, "#8a5cff", "#58d86a"][Math.floor(o.r1 * 5)],
    on = S.lamps * (0.8 + 0.35 * S.kick);
  if (p.rise < 0.05) return;
  const body = c.see(dark(tone, 0.35), 0.3);
  const side = keep("cab" + body, () => {
    const q = surface(48, 110),
      g = q.getContext("2d");
    g.fillStyle = body;
    g.fillRect(0, 0, 48, 110);
    g.fillStyle = light(tone, 0.25);
    for (let j = 0; j < 5; j++) g.fillRect(0, 60 + j * 9, 48, 3.5);
    return q;
  });
  const screen = keep("scr" + tone + Math.floor(o.r2 * 4), () => {
    const q = surface(48, 110),
      g = q.getContext("2d");
    g.fillStyle = "#07060f";
    g.fillRect(5, 24, 38, 34);
    g.imageSmoothingEnabled = false;
    const img = sprite(
      ["bug", "squid", "ghost", "cherry"][Math.floor(o.r2 * 4)],
      [tone, "#fff"],
      tone,
    );
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 2; i++)
        g.drawImage(img, 8 + j * 12, 28 + i * 11, 9, 8);
    g.fillStyle = "#ffffff";
    g.fillRect(21, 52, 6, 3);
    g.fillStyle = light(tone, 0.2);
    g.fillRect(2, 5, 44, 14);
    g.fillStyle = "#ffffff";
    for (let j = 0; j < 5; j++) g.fillRect(8 + j * 7, 9, 4.6, 6);
    for (let j = 0; j < 4; j++) {
      g.fillStyle = ["#ff4a4a", "#ffd23a", "#4ad8ff", "#58d86a"][j];
      g.fillRect(9 + j * 8.5, 63, 4, 4);
    }
    return q;
  });
  box(v, p, w, d, h, {
    tex: side,
    color: body,
    top: dark(body, 0.2),
    edge: fade(tone, 0.5),
  });
  if (on > 0.05) {
    box(v, p, w, d * 1.01, h, {
      tex: screen,
      texAlpha: clamp(on),
      solid: false,
      top: null,
      side: null,
    });
    pool(v, tone, p.x, p.z + 0.04 * f, 0.1 * s, 0.6 * on);
  }
  const q = part(p, 0, f * d * 0.62, h * 0.4);
  box(v, { ...q, turn: p.turn }, w, d * 0.34, h * 0.06, {
    color: body,
    top: light(body, 0.2),
  });
  rod(
    v,
    [q.x - 0.006, q.y + h * 0.05, q.z],
    [q.x - 0.006 + 0.004 * Math.sin(t * 5 + o.r3 * 9), q.y + h * 0.16, q.z],
    0.003,
    "#d8d4e4",
  );
}
function stick(S, o, p) {
  const { v, c, t } = S,
    s = p.rise,
    a = 0.5 * Math.sin(S.beat * Math.PI * 0.5 + o.r1 * 9);
  if (s < 0.05) return;
  box(v, p, 0.075, 0.06, 0.02, {
    color: c.see("#2c2a48", 0.2),
    top: c.see("#454270", 0.2),
  });
  const top = [p.x + a * 0.03, 0.02 + 0.075 * s, p.z];
  rod(v, [p.x, 0.02, p.z], top, 0.009, c.see("#c9c6dc", 0.25));
  const X = v.X(top[0]),
    Y = v.Y(top[1], top[2]),
    tone = o.r2 < 0.5 ? c.a : c.warm;
  disc(v.g, tone, X, Y, v.k * 0.02);
  disc(v.g, "#ffffff90", X - v.k * 0.006, Y - v.k * 0.007, v.k * 0.006);
  glow(
    v.g,
    tone,
    X,
    Y,
    v.k * 0.05,
    v.k * 0.05,
    0.5 * S.lamps * (0.6 + 0.6 * S.kick),
  );
  void t;
}
// Blocks stacked like the game with falling pieces.
function blocks(S, o, p) {
  const { v, c } = S,
    s = 0.024;
  if (p.rise < 0.05) return;
  const cells = [
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [1, 1],
    ],
    [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 0],
    ],
    [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
    ],
  ][Math.floor(o.r1 * 4)];
  const tone = c.see(
    [c.a, c.b, c.warm, "#8a5cff", "#58d86a"][Math.floor(o.r2 * 5)],
    0.4,
  );
  for (const [x, y] of [...cells].sort((a, b) => a[1] - b[1])) {
    const drop = (1 - clamp(p.rise * 1.6 - y * 0.25)) * 0.2;
    box(
      v,
      { ...part(p, (x - 1) * s, 0), y: y * s + drop + 0.005 * S.kick * y },
      s * 0.95,
      s * 0.95,
      s * 0.95,
      { color: tone, top: light(tone, 0.4), edge: fade("#ffffff", 0.35) },
    );
  }
}
export default {
  name: "Retro Arcade",
  note: "a pixel ship, coins on the groove, a high score",
  fits: "Party Hype",
  tags: { Electronic: 1.3, Pop: 0.8, "Hip-Hop": 0.6, Rock: 0.6 },
  words:
    "game play player level arcade pixel score win lose coin retro eighties boss life lives extra start joystick video quarter",
  talk: [
    "insert",
    "coin",
    "ready",
    "player",
    "one",
    "level",
    "bonus",
    "combo",
    "pixel",
    "up",
    "score",
  ],
  hand: "ship",
  verbs: ["coins.drop", "cabinets.boot", "score.add"],
  hour: "Night",
  backdrops: ["Arcade Hall", "Studio Monitors"],
  tones: {
    wall: "#120a3a",
    shelf: "#3b2aa8",
    trim: "#58d8ff",
    desk: "#0a0620",
    a: "#ff3d8b",
    b: "#35e0ff",
    warm: "#ffd23a",
    glass: "#fff2a0",
    body: "#120c28",
    line: "#e6f4ff",
    cream: "#ffe46a",
  },
  way: { laps: 1.6, from: 0.83, to: 0.29, width: 0.105 },
  ground(g, R, c, words) {
    asphalt(g, R, c, words, {
      color: "#0b0826",
      tone: light(c.shelf, 0.35),
      level: 0.28,
    });
    // The carpet every arcade had.
    for (let j = 0; j < 420; j++) {
      const a = hash(j * 3) * TAU,
        r = Math.sqrt(hash(j * 7)) * 0.96 * R,
        x = R + Math.cos(a) * r,
        y = R + Math.sin(a) * r,
        s = R * (0.012 + 0.022 * hash(j * 11)),
        tone = [c.a, c.b, c.warm, "#8a5cff", "#58d86a"][j % 5];
      g.save();
      g.translate(x, y);
      g.rotate(hash(j * 13) * TAU);
      g.globalAlpha = 0.62;
      g.strokeStyle = g.fillStyle = blend(tone, "#0b0826", 0.2);
      g.lineWidth = s * 0.22;
      g.beginPath();
      if (j % 4 === 0) {
        g.arc(0, 0, s * 0.55, 0, TAU);
        g.stroke();
      } else if (j % 4 === 1) {
        g.moveTo(-s, 0);
        g.lineTo(-s * 0.4, s * 0.5);
        g.lineTo(s * 0.2, -s * 0.4);
        g.lineTo(s, s * 0.2);
        g.stroke();
      } else if (j % 4 === 2) {
        g.moveTo(0, -s * 0.7);
        g.lineTo(s * 0.7, s * 0.5);
        g.lineTo(-s * 0.7, s * 0.5);
        g.closePath();
        g.fill();
      } else {
        g.arc(-s * 0.4, 0, s * 0.4, Math.PI, 0);
        g.arc(s * 0.4, 0, s * 0.4, Math.PI, 0, true);
        g.stroke();
      }
      g.restore();
    }
    g.globalAlpha = 1;
  },
  path(g, R, c, way) {
    ribbon(g, R, way, "#050414");
    rungs(g, R, way, blend(c.shelf, "#050414", 0.45), 5, 0.88, 0.0035, 0.9);
    for (const s of [-0.47, 0.47]) {
      ribbon(g, R, way, c.b, 0.12, 0.3, s);
      ribbon(g, R, way, light(c.b, 0.25), 0.05, 1, s);
    }
  },
  plan({ row, scatter }) {
    row("cabinet", {
      side: 1,
      step: 0.098,
      away: 0.042,
      size0: 0.036,
      each: (q) => ({ size: mix(0.95, 1.2, q()) }),
    });
    row("cabinet", {
      side: -1,
      step: 0.15,
      away: 0.045,
      size0: 0.036,
      to: 0.72,
    });
    scatter("stick", 5, { inner: 0.33, outer: 0.9, size0: 0.05, turn: 0.2 });
    scatter("blocks", 22, { inner: 0.29, outer: 0.93, size0: 0.036 });
    scatter("bug", 18, { inner: 0.3, outer: 0.93, size0: 0.022 });
    scatter("kid", 14, { inner: 0.28, outer: 0.93, size0: 0.014 });
  },
  pieces: {
    cabinet,
    stick,
    blocks,
    bug(S, o, p) {
      // Invaders step sideways on the beat.
      const { v, c } = S,
        tone = [c.a, c.b, "#58d86a", "#8a5cff"][Math.floor(o.r1 * 4)],
        step = ((Math.floor(S.beat) + Math.floor(o.r2 * 4)) % 4) - 1.5,
        x = p.x + step * 0.007,
        y = 0.03 + 0.05 * o.r3 + 0.012 * S.kick;
      pool(v, tone, x, p.z, 0.05, 0.4 * S.lamps);
      pixel(
        v.g,
        sprite(
          ["bug", "squid", "ghost"][Math.floor(o.r4 * 3)],
          [tone, "#fff"],
          tone,
        ),
        v.X(x),
        v.Y(y, p.z),
        v.k * 0.036 * p.rise,
      );
    },
    kid: (S, o, p) =>
      dancer(
        S,
        p.x,
        p.z,
        0.052 * p.rise,
        0.014 * S.kick * o.r2,
        Math.floor(o.r1 * 60),
      ),
  },
  live(S, push) {
    // Coins lie on the way ahead. They are gone once the ship has passed.
    const { v, c, t, way, song } = S,
      n = Math.round(way.length / 0.062),
      coin = sprite("coin", [c.warm, "#fff"], c.warm),
      shown = ease((t - song.opened) / 1.6);
    for (let j = 0; j < n; j++) {
      const s = (j + 0.5) / n;
      if (s < S.s - 0.004 || j / n > shown) continue;
      const p = S.spot(s),
        near0 = clamp(1 - (s - S.s) * 26),
        y = 0.014 + 0.006 * Math.sin(t * 3 + j * 0.7) + 0.05 * near0 ** 3,
        spin = Math.abs(Math.cos(t * 2.4 + j * 0.5));
      push(p.z + 0.002, () => {
        const g = v.g,
          h = v.k * 0.021;
        g.save();
        g.imageSmoothingEnabled = false;
        g.drawImage(
          coin,
          v.X(p.x) - (h * mix(0.2, 1, spin)) / 2,
          v.Y(y, p.z) - h,
          h * mix(0.2, 1, spin),
          h,
        );
        g.restore();
        if (j % 3 === 0)
          glow(
            g,
            c.warm,
            v.X(p.x),
            v.Y(y + 0.01, p.z),
            h * 1.3,
            h * 1.3,
            0.5 * (0.5 + 0.6 * S.hat),
          );
      });
    }
  },
  center(S, push) {
    const { v, c, t, g } = S,
      e = S.early(0.3, 1.2);
    if (e <= 0) return;
    push(0.02, () => {
      const p = { x: 0, z: 0, turn: 0, y: 0 },
        on = S.keep * (0.85 + 0.25 * S.kick),
        h = 0.33 * e;
      pool(v, c.a, 0, 0.1, 0.4, 0.6 * on, 0);
      box(v, p, 0.2, 0.15, h * 0.42, {
        color: c.see("#4a28a8", 0.4),
        top: c.see("#2c1a5e", 0.2),
        edge: fade(c.a, 0.8),
      });
      box(v, { ...p, z: -0.03, y: h * 0.42 }, 0.2, 0.09, h * 0.42, {
        color: "#150d30",
        top: null,
        edge: fade(c.a, 0.8),
      });
      box(v, { ...p, z: -0.012, y: h * 0.84 }, 0.21, 0.125, h * 0.16, {
        color: blend("#2a0f2c", c.a, on),
        top: c.see("#5a2ab0", 0.3),
        edge: fade("#ffffff", 0.6),
      });
      const X = v.X(-0.088),
        W = v.X(0.088) - X,
        Y = v.Y(h * 0.82, 0.016),
        H = v.Y(h * 0.44, 0.016) - Y;
      if (H > 4) {
        g.fillStyle = "#04030c";
        g.fillRect(X, Y, W, H);
        g.save();
        g.beginPath();
        g.rect(X, Y, W, H);
        g.clip();
        // The game on it is this song.
        const n = Math.floor(S.s * 99999);
        g.fillStyle = "#ffffff";
        g.font = `700 ${H * 0.15}px "IBM Plex Mono"`;
        g.textAlign = "center";
        g.fillText(
          S.arrived > 0.2
            ? Math.floor(t * 3) % 2
              ? "HIGH SCORE"
              : ""
            : String(n).padStart(6, "0"),
          X + W / 2,
          Y + H * 0.19,
        );
        for (let j = 0; j < 10; j++) {
          const gone = S.s * 11 > j;
          if (gone && !(S.arrived > 0.2)) continue;
          pixel(
            g,
            sprite(
              ["bug", "squid"][j % 2],
              [[c.b, "#58d86a", c.a][j % 3], "#fff"],
              j % 3,
            ),
            X +
              W * (0.16 + (j % 5) * 0.17) +
              ((Math.floor(S.beat) % 4) - 1.5) * W * 0.02,
            Y + H * (0.42 + Math.floor(j / 5) * 0.2),
            H * 0.15,
          );
        }
        pixel(
          g,
          sprite("ship", [c.warm, c.a], "hero"),
          X + W * (0.5 + 0.32 * Math.sin(t * 1.3)),
          Y + H * 0.96,
          H * 0.17,
        );
        g.fillStyle = "#ffffff";
        g.fillRect(
          X + W * (0.5 + 0.32 * Math.sin(t * 1.3)) - W * 0.008,
          Y + H * (0.76 - ((S.beat * 1) % 1) * 0.5),
          W * 0.016,
          H * 0.07,
        );
        g.globalAlpha = 0.2;
        g.fillStyle = "#000000";
        for (let y = 0; y < H; y += 3) g.fillRect(X, Y + y, W, 1);
        g.restore();
        glow(g, c.b, X + W / 2, Y + H / 2, W * 0.9, H * 1.1, 0.35 * on, 0);
      }
      board(
        S,
        0,
        0.052,
        h * 0.875,
        S.arrived > 0.2 ? "YOU WIN" : "NULLVERSE",
        "#ffffff",
        0.026,
        on,
        false,
      );
      // Stick and buttons.
      const deck = v.Y(h * 0.42, 0.045);
      rod(
        v,
        [-0.05, h * 0.42, 0.045],
        [-0.05 + 0.012 * Math.sin(t * 6), h * 0.42 + 0.03, 0.045],
        0.007,
        "#e8e4f4",
      );
      disc(
        g,
        c.a,
        v.X(-0.05 + 0.012 * Math.sin(t * 6)),
        v.Y(h * 0.42 + 0.034, 0.045),
        v.k * 0.011,
      );
      for (let j = 0; j < 4; j++)
        disc(
          g,
          [c.warm, c.b, c.a, "#58d86a"][j],
          v.X(0.01 + j * 0.024),
          deck - v.k * 0.004 * (j % 2),
          v.k * 0.008,
          v.k * 0.0055,
        );
    });
    push(
      0.14,
      () =>
        S.s > 0.93 &&
        [-0.07, 0.075].forEach((x, j) =>
          person(S, x, 0.135, {
            h: 0.075,
            coat: [c.b, c.warm][j],
            hat: j ? c.a : undefined,
            wave: S.arrived,
            dance: S.arrived * S.kick,
            lit: 0.7,
          }),
        ),
    );
  },
  hero(S, push, p) {
    const { v, c, t } = S,
      g = v.g,
      y = p.y + 0.03 + 0.006 * Math.sin(t * 3);
    push(p.z + 0.012, () => {
      pool(v, c.b, p.x, p.z, 0.13, 0.7 * (0.8 + 0.3 * S.kick));
      const X = v.X(p.x),
        Y = v.Y(y, p.z),
        h = v.k * 0.095,
        // It turns in steps of 45 degrees, like it would have.
        a = Math.round(p.turn / (Math.PI / 4)) * (Math.PI / 4);
      g.save();
      g.translate(X, Y - h * 0.4);
      g.scale(1, 0.86);
      g.rotate(a + Math.PI / 2);
      g.imageSmoothingEnabled = false;
      const img = sprite("ship", [c.warm, c.a], "hero"),
        f = Math.floor(t * 14) % 3;
      for (let j = 0; j < 2 + f + Math.round(2 * S.speed); j++) {
        g.fillStyle = ["#ffffff", c.warm, "#ff8a2e", c.a, c.a, c.a][j] ?? c.a;
        g.globalAlpha = S.go;
        const s = h * (0.24 - j * 0.03);
        g.fillRect(-s / 2, h * (0.5 + j * 0.11), s, h * 0.1);
      }
      g.globalAlpha = 1;
      g.drawImage(img, -h / 2, -h / 2, h, h);
      g.restore();
      glow(g, c.warm, X, Y - h * 0.4, h * 1.1, h * 1.1, 0.35 + 0.3 * S.kick);
    });
  },
  sky: {
    name: "a moon made of pixels",
    draw(S, x, z, y) {
      const { v, g, c, t } = S,
        r = 0.158 * v.k * (1 + 0.03 * S.kick),
        n = 17,
        s = (2 * r) / n,
        X = v.X(x) - r,
        Y = v.Y(y, z) - 2 * r;
      glow(g, c.cream, X + r, Y + r, r * 3, r * 3, 0.42 * S.moon, 0);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const dx = i - (n - 1) / 2,
            dy = j - (n - 1) / 2,
            d = Math.hypot(dx, dy);
          if (d > n / 2) continue;
          const roll = i + Math.floor(t * 0.8),
            k = hash(Math.floor(roll / 2) * 17 + Math.floor(j / 2) * 131),
            edge = dx - dy * 0.4;
          let tone =
            edge > n * 0.33
              ? dark(c.cream, 0.42)
              : edge > n * 0.18
                ? dark(c.cream, 0.2)
                : c.cream;
          if (k > 0.82) tone = dark(tone, 0.24);
          if (k < 0.05) tone = "#ffffff";
          g.fillStyle = tone;
          g.fillRect(X + i * s, Y + j * s, s + 0.6, s + 0.6);
        }
    },
  },
};
void [flat, stand, tube];
