// Changes of the whole scene. A sung word can call one (the library says which),
// and most effects in the menu are one of these left running. Every show takes
// the scene, how strong it is from 0 to 1, and o: { neg: the line said no, n:
// how often it was called before, u: seconds since it began }.
//   behind: on the wall · base: on the vinyl · among: with the town (gets push)
//   front: over the town · over: over the whole picture
import {
  TAU,
  blend,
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
  settle,
  soft,
  stream,
  surface,
  keep,
  tube,
  wrap,
} from "./space.js";
import { actor, model, people, puffs, shadow } from "./cast.js";
import { skinOf } from "./shapes.js";
import { beside } from "./way.js";
import { flame } from "./effects.js";
import { burst } from "./weathering.js";
import { moon as drawMoon, sun as drawSun } from "./sky.js";
import { heart } from "./effects.js";

const add = (g, f) => {
  g.save();
  g.globalCompositeOperation = "screen";
  f();
  g.restore();
};
// All flashing shares one slow clock: two in a second at the most, all together.
export const spark = (S, some = 0.5, seed = 0) => {
  const n = Math.floor(S.t * 1.6),
    u = S.t * 1.6 - n;
  return hash(n * 7 + seed) < some ? Math.exp(-u * 6) : 0;
};
const grey = "#9aa3ad";
const tone = (S, color, o) => (o?.neg ? blend(color, grey, 0.8) : color);
// What covers the whole picture is only noted here. live.js lays all of it down
// together, because every full pass costs as much as a small town.
// A wash of color over everything.
function wash(S, color, a, mode = "tint") {
  a = clamp(a);
  if (mode === "saturation") S.drained = 1 - (1 - S.drained) * (1 - a);
  else if (mode === "dark") S.veil.push({ color, a });
  else S.tints.push([color, a * 0.6]);
}
// Darkens or colors everything but one round place.
function edge(S, color, a, x = S.v.X(0), y = S.v.Y(0, 0), r0 = 0.5, r1 = 1.7) {
  S.veil.push({ color, a: clamp(a), x, y, r0: r0 * S.v.k, r1: r1 * S.v.k });
}
// Light without edges is drawn small and comes with the glow.
const mist = (S, f) => S.mist.push(f);
// How much of any haze a set takes: one that is grey already needs little.
const thin = (S) => S.set?.haze ?? 1;
const speck = (S, color, x, y, r, a) => glow(S.g, color, x, y, r, r, a);
const paper = (S, x, y, s, turn, color, k = 0.7) => {
  const { g } = S;
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(1, k);
  g.fillStyle = color;
  g.fillRect(-s / 2, -s / 2, s, s);
  g.restore();
};
// Things that drift down over the picture and turn as they go.
function rainOf(S, a, n, speed, draw, seed = 0) {
  const { W, H, t } = S;
  for (let j = 0; j < n * (S.lean ? 0.6 : 1); j++) {
    const u = wrap(
        t * speed * (0.7 + 0.6 * hash(j * 3 + seed)) + hash(j * 7 + seed),
        1,
      ),
      x =
        W *
        (hash(j * 11 + seed) +
          0.05 * Math.sin(t * 1.3 + j) +
          S.gust * 0.12 * u),
      y = H * (-0.08 + 1.16 * u);
    draw(x, y, j, u, Math.min(1, a * Math.min(1, u * 8, (1 - u) * 8)));
  }
}
function riseOf(S, a, n, speed, draw, seed = 0) {
  const { v, t } = S;
  for (let j = 0; j < n * (S.lean ? 0.6 : 1); j++) {
    const u = wrap(
        t * speed * (0.7 + 0.6 * hash(j * 3 + seed)) + hash(j * 7 + seed),
        1,
      ),
      r = Math.sqrt(hash(j * 13 + seed)) * 1.05,
      b = hash(j * 17 + seed) * TAU,
      x = Math.cos(b) * r + 0.05 * Math.sin(t * 0.9 + j),
      z = Math.sin(b) * r;
    draw(v.X(x), v.Y(1.15 * u, z), j, u, a * Math.sin(Math.PI * u), z);
  }
}
// Small drawn things in the tones of the set: a leaf, a note, a banknote, a coin,
// a pair of wings. All of them are cut from flat paper, like the town.
const leafAt = (S, x, y, s, turn, wide, color) => {
  const { g } = S;
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(wide, 1);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, -s * 0.5);
  g.quadraticCurveTo(s * 0.42, -s * 0.08, 0, s * 0.42);
  g.quadraticCurveTo(-s * 0.42, -s * 0.08, 0, -s * 0.5);
  g.fill();
  g.fillStyle = "#00000030";
  g.beginPath();
  g.moveTo(0, -s * 0.5);
  g.quadraticCurveTo(s * 0.42, -s * 0.08, 0, s * 0.42);
  g.fill();
  g.restore();
};
const noteAt = (S, x, y, s, two, color) => {
  const { g } = S;
  g.save();
  g.translate(x, y);
  g.fillStyle = g.strokeStyle = color;
  g.lineWidth = s * 0.09;
  const head = (a, b) => {
    g.beginPath();
    g.ellipse(a * s, b * s, s * 0.17, s * 0.12, -0.35, 0, TAU);
    g.fill();
    g.beginPath();
    g.moveTo((a + 0.14) * s, b * s);
    g.lineTo((a + 0.14) * s, (b - 0.62) * s);
    g.stroke();
  };
  if (two) {
    head(-0.28, 0.34);
    head(0.18, 0.26);
    g.lineWidth = s * 0.16;
    g.beginPath();
    g.moveTo(-0.18 * s, -0.22 * s);
    g.lineTo(0.36 * s, -0.31 * s);
    g.stroke();
  } else {
    head(-0.06, 0.32);
    g.beginPath();
    g.moveTo(0.08 * s, -0.28 * s);
    g.quadraticCurveTo(0.36 * s, -0.16 * s, 0.26 * s, 0.08 * s);
    g.stroke();
  }
  g.restore();
};
const billAt = (S, x, y, s, turn, high, color) => {
  const { g } = S;
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(1, high);
  g.fillStyle = color;
  g.fillRect(-s * 0.5, -s * 0.24, s, s * 0.48);
  g.fillStyle = dark(color, 0.28);
  g.fillRect(-s * 0.43, -s * 0.18, s * 0.86, s * 0.36);
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(0, 0, s * 0.13, s * 0.13, 0, 0, TAU);
  g.fill();
  g.restore();
};
const wingsAt = (S, x, y, s, turn, open, color) => {
  const { g } = S;
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  for (const m of [-1, 1]) {
    g.save();
    g.scale(m * open, 1);
    g.fillStyle = m < 0 ? color : dark(color, 0.2);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(s * 0.5, -s * 0.46);
    g.lineTo(s * 0.54, -s * 0.04);
    g.lineTo(s * 0.12, s * 0.06);
    g.lineTo(s * 0.36, s * 0.38);
    g.lineTo(s * 0.06, s * 0.3);
    g.fill();
    g.restore();
  }
  g.fillStyle = dark(color, 0.7);
  g.fillRect(-s * 0.03, -s * 0.22, s * 0.06, s * 0.5);
  g.restore();
};
// Lightning from one point to another.
export function bolt(g, x0, y0, x1, y1, seed, wide, color, forks = 2) {
  const N = 11,
    L = Math.hypot(x1 - x0, y1 - y0),
    pts = [];
  for (let j = 0; j <= N; j++) {
    const u = j / N,
      off = (hash(seed * 31 + j * 7) - 0.5) * L * 0.2 * Math.sin(Math.PI * u);
    pts.push([
      mix(x0, x1, u) - ((y1 - y0) / L) * off,
      mix(y0, y1, u) + ((x1 - x0) / L) * off,
    ]);
  }
  for (const [w, c, a] of [
    [wide * 5, color, 0.22],
    [wide * 2, color, 0.6],
    [wide * 0.8, "#ffffff", 1],
  ]) {
    g.globalAlpha *= a;
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineJoin = "round";
    g.beginPath();
    pts.forEach((p) => g.lineTo(...p));
    g.stroke();
    g.globalAlpha /= a;
  }
  for (let f = 0; f < forks; f++) {
    const p = pts[3 + f * 3],
      a = Math.atan2(y1 - y0, x1 - x0) + (hash(seed + f) - 0.5) * 2;
    bolt(
      g,
      p[0],
      p[1],
      p[0] + Math.cos(a) * L * 0.3,
      p[1] + Math.sin(a) * L * 0.3,
      seed + f * 3 + 1,
      wide * 0.5,
      color,
      0,
    );
  }
}
const ringAt = (g, r, w) => {
  g.lineWidth = w;
  g.beginPath();
  g.arc(0, 0, Math.max(0.001, r), 0, TAU);
  g.stroke();
};
function bird(g, x, y, s, f) {
  g.beginPath();
  g.moveTo(x - s, y - f * s);
  g.quadraticCurveTo(x - s * 0.4, y - s * 0.35 - f * s * 0.3, x, y);
  g.quadraticCurveTo(x + s * 0.4, y - s * 0.35 - f * s * 0.3, x + s, y - f * s);
  g.stroke();
}
// A cloud at a place in the town.
const cloudAt = (S, x, y, z, size, a, seed) =>
  puffs(S, { x, y, z }, size, seed, clamp(a));
// Low mist: soft and flat.
function bank(S, x, y, w, color, a, seed) {
  const { g } = S,
    s = soft(color);
  g.globalAlpha = clamp(a);
  for (let j = 0; j < 7; j++) {
    const r = w * (0.24 + 0.16 * hash(j * 3 + seed)),
      px = x + w * (j / 6 - 0.5) * 0.8,
      py = y - w * 0.12 * Math.sin((Math.PI * j) / 6) * (0.6 + hash(j + seed));
    g.drawImage(s, px - r, py - r * 0.75, r * 2, r * 1.5);
  }
  g.globalAlpha = 1;
}
// The picture so far, copied once for shows that move pieces of it about.
let copy;
function twin(canvas) {
  const { width: w, height: h } = canvas;
  if (copy?.width !== w || copy.height !== h) copy = surface(w, h);
  const g = copy.getContext("2d");
  g.globalCompositeOperation = "copy";
  g.drawImage(canvas, 0, 0);
  return copy;
}
// The same crystals on a round sheet of ice.
const rime = () =>
  keep("rime", () => {
    const q = surface(700, 700),
      g = q.getContext("2d");
    g.beginPath();
    g.arc(350, 350, 346, 0, TAU);
    g.clip();
    g.fillStyle = "#3c4650";
    g.fillRect(0, 0, 700, 700);
    g.drawImage(crystals(), 0, 0, 700, 700);
    return q;
  });
const crystals = () =>
  keep("frost-edge", () => {
    const q = surface(512, 512),
      g = q.getContext("2d"),
      r = stream(4);
    g.strokeStyle = "#ffffff";
    g.lineCap = "round";
    const grow = (x, y, a, l, w, n) => {
      if (n < 0 || l < 2) return;
      const X = x + Math.cos(a) * l,
        Y = y + Math.sin(a) * l;
      g.globalAlpha = 0.25 + 0.16 * n;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(X, Y);
      g.stroke();
      for (let j = 1; j < 5; j++)
        for (const s of [-1, 1])
          grow(
            mix(x, X, j / 5),
            mix(y, Y, j / 5),
            a + s * 1.05,
            l * 0.34 * (1 - j / 7),
            w * 0.6,
            n - 1,
          );
    };
    for (let j = 0; j < 64; j++) {
      const side = j % 4,
        u = r() * 512,
        a = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][side] + (r() - 0.5) * 1.3,
        [x, y] = [
          [u, 0],
          [512, u],
          [u, 512],
          [0, u],
        ][side];
      grow(x, y, a, 50 + 75 * r(), 2.2, 2);
    }
    return q;
  });
// One knock on a pane, off to a side: a few shards, no two alike, with gaps
// between them. Each is a corner at the knock and two uneven far ends.
const shards = (seed) =>
  keep("shards" + seed, () => {
    const r = stream(seed * 31 + 5);
    let b = r() * TAU;
    return Array.from({ length: 6 }, () => {
      const wide = 0.28 + 0.5 * r(),
        s = {
          b,
          wide,
          near: 0.03 + 0.1 * r(),
          far: 0.45 + 0.55 * r(),
          skew: 0.45 + 0.4 * r(),
          slip: 0.5 + 0.5 * r(),
          lit: r(),
        };
      b += wide + 0.12 + 0.62 * r();
      return s;
    });
  });
// Where a sung or chosen crack is in its short life.
const cracked = 1.15;

export const shows = {
  // ---- Worn and touched
  knit: {
    base(S, a, o) {
      // The rim of the land is knitted, stitch by stitch, from the back to us.
      const { v, c, g } = S,
        up = ease(Math.min(1, o.u / 1.6)),
        rows = 4 + Math.min(2, o.n),
        base = tone(S, blend(blend(c.a, c.shelf, 0.35), "#8a7a70", 0.4), o),
        other = tone(S, blend(c.cream ?? "#f0e8da", c.shelf, 0.2), o),
        n = 84;
      flat(v, 0.003, v.turn, () => {
        g.lineCap = "round";
        g.lineJoin = "round";
        g.globalAlpha = 0.9 * a;
        for (let j = 0; j < rows; j++) {
          const R = 0.965 - j * 0.036,
            w = (R * TAU) / n;
          for (const under of [true, false]) {
            g.strokeStyle = under
              ? dark(j % 3 === 1 ? other : base, 0.4)
              : j % 3 === 1
                ? other
                : base;
            g.lineWidth = under ? 0.026 : 0.017;
            g.beginPath();
            for (let i = 0; i < n * up; i++) {
              const b = -Math.PI / 2 + (i % 2 ? 1 : -1) * (i / 2) * (TAU / n),
                at = (d, r) => [Math.cos(b + d) * r, Math.sin(b + d) * r];
              g.moveTo(...at(-0.4 * (w / R), R + 0.015));
              g.lineTo(...at(0, R - 0.013));
              g.lineTo(...at(0.4 * (w / R), R + 0.015));
            }
            g.stroke();
          }
        }
        g.lineCap = "butt";
        g.lineJoin = "miter";
        g.globalAlpha = 1;
      });
    },
  },
  hands: {
    base(S, a, o) {
      // Two pools of warm light come together around the traveller.
      const { v, c, hero, t } = S,
        come = ease(Math.min(1, o.u / 1.1)) * a,
        color = tone(S, c.warm, o);
      for (const s of [-1, 1])
        pool(
          v,
          color,
          hero.x + s * mix(0.75, 0.14 + 0.02 * Math.sin(t * 1.5), come),
          hero.z,
          0.34,
          0.62 * a,
          0,
        );
    },
    among(S, push, a, o) {
      // And people near the way reach up.
      const n = o.party ? 9 : 4,
        { hero } = S;
      for (let j = 0; j < n; j++) {
        const side = j % 2 ? 1 : -1,
          r = 0.24 + 0.075 * Math.floor(j / 2),
          p = {
            x: hero.x + side * r,
            z: hero.z + 0.03 - 0.05 * (j % 3),
            y:
              0.03 * Math.abs(Math.sin((S.beat + j * 0.3) * Math.PI)) * S.level,
            turn: Math.PI / 2 - side * 0.7,
          };
        if (Math.hypot(p.x, p.z) > 0.9) continue;
        push(p.z, () => {
          const size = 0.17 * settle(clamp((o.u - j * 0.07) / 0.5)) * a;
          if (size < 0.03) return;
          shadow(S, p, size * 0.34, size * 0.4, 0.5 * a);
          actor(S, people[(j * 5 + 1) % 12], p, {
            size,
            act: o.party || j % 3 ? "cheer" : "wave",
            u: S.beat / 2 + j * 0.23,
          });
        });
      }
    },
  },
  ripple: {
    base(S, a, o) {
      const { g, v, c } = S;
      flat(v, 0.003, 0, () => {
        g.globalCompositeOperation = "screen";
        for (let j = 0; j < 5; j++) {
          const u = wrap(S.t * 0.5 + j / 5, 1);
          g.globalAlpha = a * (1 - u) * 0.8;
          g.strokeStyle = tone(S, j % 2 ? c.a : c.warm, o);
          ringAt(g, 0.08 + u * 0.9, 0.018 * (1 - u) + 0.004);
        }
      });
    },
  },
  kiss: {
    base(S, a, o) {
      // Two rings of light widen until they are one.
      const { g, v, c } = S,
        near = 0.3 * (1 - ease(Math.min(1, o.u / 1.6)));
      flat(v, 0.003, 0, () => {
        g.globalCompositeOperation = "screen";
        for (const s of [-1, 1])
          for (let j = 0; j < 3; j++) {
            const u = wrap(o.u * 0.4 + j / 3, 1);
            g.globalAlpha = 0.8 * a * (1 - u);
            g.strokeStyle = tone(S, s < 0 ? c.a : c.warm, o);
            g.lineWidth = 0.014 * (1 - u) + 0.003;
            g.beginPath();
            g.arc(s * near, 0.1, 0.06 + 0.5 * u, 0, TAU);
            g.stroke();
          }
      });
    },
    front(S, a, o) {
      const { g, c } = S;
      riseOf(S, a, 14, 0.2, (x, y, j, u, b) => {
        g.globalAlpha = clamp(b);
        leafAt(
          S,
          x,
          y,
          S.v.k * (0.03 + 0.02 * hash(j)),
          S.t * (0.6 + hash(j)) + j,
          Math.cos(S.t * 1.6 + j),
          tone(S, j % 3 ? c.a : light(c.a, 0.4), o),
        );
      });
      g.globalAlpha = 1;
    },
  },
  shiver: {
    base(S, a) {
      // Goosebumps run over the grooves in waves.
      const { g, v, t } = S;
      flat(v, 0.002, v.turn, () => {
        for (let j = 0; j < (S.lean ? 220 : 420); j++) {
          const r = Math.sqrt(hash(j * 3)) * 0.97,
            b = hash(j * 7) * TAU,
            w = Math.max(0, Math.sin(r * 9 - t * 5)) ** 2 * a;
          if (w < 0.05) continue;
          g.globalAlpha = w * 0.9;
          g.fillStyle = "#e4f1ff";
          g.beginPath();
          g.arc(Math.cos(b) * r, Math.sin(b) * r, 0.0085 * w + 0.002, 0, TAU);
          g.fill();
        }
      });
    },
    over(S, a) {
      edge(S, "#bcdcff", 0.32 * a);
    },
  },
  breath: {
    front(S, a) {
      // Breath in cold air, one cloud with every bar.
      const { g, v, hero, t } = S;
      for (let j = 0; j < 14; j++) {
        const u = wrap(t * 0.34 + (j % 7) * 0.03 + Math.floor(j / 7) * 0.5, 1),
          x = v.X(hero.x) + v.k * (0.08 + 0.42 * u + 0.05 * hash(j)),
          y = v.Y(0.17 + 0.22 * u + 0.04 * hash(j * 3), hero.z),
          r = v.k * (0.03 + 0.19 * u);
        g.globalAlpha =
          a * 0.34 * thin(S) * Math.sin(Math.PI * Math.min(1, u * 1.15));
        g.drawImage(soft("#eef6ff"), x - r, y - r, r * 2, r * 2);
      }
      g.globalAlpha = 1;
    },
    over(S, a) {
      // Fogged glass, wiped by nothing but time.
      const { W, H, t } = S,
        q = a * thin(S) * (0.5 + 0.5 * Math.sin(t * 1.1));
      mist(S, () => {
        const { g } = S;
        for (let j = 0; j < 8; j++) {
          const r = Math.max(W, H) * 0.2;
          g.globalAlpha = 0.13 * q;
          g.drawImage(
            soft("#dfeaf5"),
            W * (j / 7) - r,
            H * (0.86 + 0.08 * hash(j)) - r,
            r * 2,
            r * 1.6,
          );
        }
        g.globalAlpha = 1;
      });
    },
  },
  eyes: {
    behind(S, a, o) {
      // Two searchlights open behind the town and follow the traveller.
      const { g, v, c, t, hero } = S,
        open = ease(Math.min(1, o.u / 0.6)) * a;
      add(g, () => {
        for (const s of [-1, 1]) {
          const x = v.X(s * 0.72),
            y = v.Y(0.1, -1.05),
            lean = (hero.x - s * 0.72) * 0.35 + 0.12 * Math.sin(t * 0.6 + s),
            l = 1.7 * v.k,
            m = g.createLinearGradient(x, y, x + lean * l, y - l),
            color = tone(S, c.glass, o);
          m.addColorStop(0, fade(color, 0.42 * open));
          m.addColorStop(1, fade(color, 0));
          g.fillStyle = m;
          g.beginPath();
          g.moveTo(x - 0.02 * v.k, y);
          g.lineTo(x + (lean - 0.17) * l, y - l);
          g.lineTo(x + (lean + 0.17) * l, y - l);
          g.lineTo(x + 0.02 * v.k, y);
          g.fill();
        }
      });
    },
    base(S, a, o) {
      const { v, c, hero } = S,
        near = 0.4 * (1 - ease(Math.min(1, o.u / 0.9)));
      for (const s of [-1, 1])
        pool(
          v,
          tone(S, c.glass, o),
          hero.x + s * (near + 0.09),
          hero.z,
          0.26,
          0.6 * a,
          0,
        );
    },
  },
  tears: {
    front(S, a, o) {
      const { g, v, t } = S;
      for (let j = 0; j < 9; j++) {
        const u = wrap(t * 0.55 + hash(j * 3), 1),
          x = -0.8 + 1.6 * hash(j * 7),
          z = -0.5 + 1.1 * hash(j * 11),
          X = v.X(x),
          Y = v.Y(1.5 * (1 - u ** 1.7), z),
          s = v.k * 0.05;
        if (u < 0.93) {
          // Heavy drops, long and thin, caught by the lamp on one side.
          for (const [w, own, q] of [
            [0.3, tone(S, blend(S.c.b, "#9fc4dc", 0.6), o), 0.55],
            [0.1, "#ffffff", 0.8],
          ]) {
            g.globalAlpha = a * q;
            g.strokeStyle = own;
            g.lineWidth = s * w;
            g.lineCap = "round";
            g.beginPath();
            g.moveTo(X, Y - s * (1 + 2.4 * u));
            g.lineTo(X, Y);
            g.stroke();
          }
          g.lineCap = "butt";
        } else
          flat(v, 0.002, 0, () => {
            const q = (u - 0.93) / 0.07;
            g.globalAlpha = a * (1 - q);
            g.strokeStyle = "#d8f0ff";
            for (const w of [0.18, 0.1]) {
              g.lineWidth = 0.012;
              g.beginPath();
              g.arc(x, z, w * q + 0.01, 0, TAU);
              g.stroke();
            }
          });
      }
      g.globalAlpha = 1;
    },
    over: (S, a) => wash(S, "#4a6fa8", 0.3 * a),
  },
  heartbeat: {
    base(S, a, o) {
      const { g, v, c } = S,
        color = tone(S, c.a, o),
        p = wrap(S.beat, 2),
        thump =
          Math.exp(-p * 5) +
          0.6 * Math.exp(-Math.max(0, p - 0.38) * 6) * (p > 0.38 ? 1 : 0);
      flat(v, 0.004, 0, () => {
        g.globalCompositeOperation = "screen";
        g.strokeStyle = color;
        // A pulse line runs round the rim.
        for (const w of [0.03, 0.01]) {
          g.lineWidth = w;
          g.globalAlpha = a * (w > 0.02 ? 0.35 : 1);
          g.beginPath();
          for (let j = 0; j <= 240; j++) {
            const b = (j / 240) * TAU,
              q = wrap((j / 240) * 6 - S.beat * 0.25, 1),
              h =
                q < 0.06
                  ? 0.03 * Math.sin((q / 0.06) * Math.PI)
                  : q < 0.1
                    ? -0.05 * Math.sin(((q - 0.06) / 0.04) * Math.PI)
                    : q < 0.15
                      ? 0.13 * Math.sin(((q - 0.1) / 0.05) * Math.PI)
                      : 0,
              r = 0.86 + h * (0.5 + thump);
            g.lineTo(Math.cos(b) * r, Math.sin(b) * r);
          }
          g.stroke();
        }
      });
      pool(
        v,
        color,
        0,
        0.05,
        0.75 * (0.75 + 0.25 * thump),
        0.75 * a * (0.3 + 0.7 * thump),
        0,
      );
    },
  },
  // ---- Weather and water
  tide: {
    base(S, a, o) {
      // Sand and tide wash over half the vinyl. A line that says no gets a grey,
      // cold shore instead of a sunny one.
      const { g, v, t } = S,
        cold = o.neg || (S.pick.grey ?? 0) > 0.25,
        // By night it lies in the same dark as the rest of the set.
        dusk = blend("#141a38", S.c.wall, 0.4),
        dim = (all) => all.map((x) => blend(x, dusk, 0.66 * S.c.night)),
        sand = dim(cold ? ["#8f8f88", "#6f7270"] : ["#f3d79a", "#d9a860"]),
        sea = dim(
          cold
            ? ["#6d8791", "#435c68", "#2c414c"]
            : ["#5fe0d8", "#22a6c4", "#1572a8"],
        ),
        come = ease(Math.min(1, o.u / 1.2)) * a,
        far = mix(-1.15, -0.02 + 0.05 * Math.sin(t * 0.9), come);
      flat(v, 0.003, 0, () => {
        g.save();
        g.beginPath();
        g.arc(0, 0, 0.99, 0, TAU);
        g.clip();
        const shore = (off, amp) => {
          g.beginPath();
          g.moveTo(-1.1, 1.1);
          for (let j = 0; j <= 40; j++) {
            const y = 1.1 - (j / 40) * 2.2;
            g.lineTo(
              far +
                off +
                amp *
                  (0.05 * Math.sin(y * 6 + t * 0.8) +
                    0.03 * Math.sin(y * 13 - t * 1.3)),
              y,
            );
          }
          g.lineTo(-1.1, -1.1);
          g.closePath();
        };
        // Wet sand, dry sand, then three depths of water.
        shore(0.34, 0.5);
        const m = g.createLinearGradient(far, 0, far + 0.34, 0);
        m.addColorStop(0, sand[1]);
        m.addColorStop(1, sand[0]);
        g.globalAlpha = 0.93 * a;
        g.fillStyle = m;
        g.fill();
        [0, -0.16, -0.4].forEach((off, i) => {
          shore(off + 0.05 * Math.sin(t * 1.1 + i), 1);
          g.globalAlpha = (i ? 0.7 : 0.94) * a;
          g.fillStyle = sea[i];
          g.fill();
        });
        g.strokeStyle = "#ffffff";
        for (const [off, w, al] of [
          [0, 0.024, 0.95],
          [-0.05, 0.01, 0.6],
          [-0.2, 0.007, 0.45],
          [-0.42, 0.006, 0.35],
        ]) {
          shore(off + 0.05 * Math.sin(t * 1.1 + (off < -0.1 ? 1 : 0)), 1);
          g.globalAlpha = al * a * (1 - 0.45 * S.c.night);
          g.lineWidth = w;
          g.stroke();
        }
        g.restore();
      });
      g.globalAlpha = 1;
    },
    among(S, push, a, o) {
      const n = 3 + Math.min(3, o.n);
      for (let j = 0; j < n; j++) {
        const x = 0.24 + 0.11 * (j % 3),
          z = -0.32 + 0.33 * j;
        if (Math.hypot(x, z) > 0.9) continue;
        push(z, () =>
          model(
            S,
            j % 2 ? "parasol" : "rock-a",
            { x: x - 0.1, z, y: 0, turn: j },
            {
              size:
                (j % 2 ? 0.2 : 0.1) *
                settle(clamp((o.u - 0.5 - j * 0.15) / 0.6)) *
                a,
              dye: o.neg ? "#7d858c" : undefined,
            },
          ),
        );
      }
    },
  },
  flood: {
    among(S, push, a, o) {
      // Water climbs over the town and light plays under it.
      const { g, v, t, c } = S,
        h =
          0.07 * ease(Math.min(1, o.u / 2)) * a * (1 + 0.15 * Math.min(3, o.n));
      push(0.95, () => {
        const deep = tone(S, blend(c.b, "#1a5f9a", 0.6), o);
        flat(v, h, 0, () => {
          g.globalAlpha = 0.34 * a;
          const m = g.createRadialGradient(0.1, -0.3, 0.05, 0, 0, 1);
          m.addColorStop(0, fade(light(deep, 0.35), 0.35));
          m.addColorStop(1, deep);
          g.fillStyle = m;
          g.beginPath();
          for (let j = 0; j <= 80; j++) {
            const b = (j / 80) * TAU,
              r = 0.985 + 0.008 * Math.sin(b * 9 + t * 2);
            g.lineTo(Math.cos(b) * r, Math.sin(b) * r);
          }
          g.fill();
          g.globalCompositeOperation = "screen";
          g.strokeStyle = "#dffcff";
          // Foam where the water meets the rim.
          g.globalAlpha = 0.55 * a;
          g.lineWidth = 0.014;
          g.stroke();
          for (let j = 0; j < 34; j++) {
            const r = 0.1 + 0.86 * hash(j * 3),
              b = hash(j * 7) * TAU + 0.15 * Math.sin(t * 0.6 + j);
            g.globalAlpha = 0.24 * a * (1 + Math.sin(t * 1.7 + j * 2.1));
            g.lineWidth = 0.009;
            g.beginPath();
            g.arc(0.05 * Math.sin(t * 0.5 + j), 0, r, b, b + 0.35);
            g.stroke();
          }
        });
        g.globalAlpha = 1;
      });
    },
  },
  water: {
    // Reflections of water on everything.
    front(S, a) {
      const { g, v, t, c } = S;
      add(g, () => {
        for (let j = 0; j < 44; j++) {
          const y = v.Y(0, -1 + (2 * j) / 44),
            w = v.k * (0.25 + 0.4 * hash(j)),
            x =
              v.X(-0.9 + 1.8 * hash(j * 7)) + 0.1 * v.k * Math.sin(t * 0.8 + j);
          g.globalAlpha = a * 0.5 * (0.5 + 0.5 * Math.sin(t * 2.2 + j * 1.7));
          g.strokeStyle = light(c.b, 0.55);
          g.lineWidth = v.k * 0.013;
          g.beginPath();
          for (let i = 0; i <= 8; i++)
            g.lineTo(
              x + (i / 8 - 0.5) * w,
              y + v.k * 0.012 * Math.sin(i * 1.5 + t * 3 + j),
            );
          g.stroke();
        }
      });
    },
  },
  sand: {
    base(S, a) {
      const { g, v, t } = S;
      flat(v, 0.002, 0, () => {
        g.save();
        g.beginPath();
        g.arc(0, 0, 0.99, 0, TAU);
        g.clip();
        for (let j = 0; j < 26; j++) {
          const y = -1 + (2 * j) / 26,
            x = 0.35 * Math.sin(j * 2 + t * 0.15);
          g.globalAlpha = 0.5 * a * (0.5 + 0.5 * hash(j));
          g.fillStyle = j % 2 ? "#e8c486" : "#c99a5a";
          g.beginPath();
          g.ellipse(x, y, 0.75, 0.05 + 0.03 * hash(j * 3), 0.1, 0, TAU);
          g.fill();
        }
        g.restore();
      });
    },
    over(S, a) {
      const { g, W, H, t } = S;
      g.strokeStyle = "#f2d9a4";
      for (let j = 0; j < 60; j++) {
        const u = wrap(t * (0.5 + 0.5 * hash(j)) + hash(j * 3), 1);
        g.globalAlpha = 0.45 * a * Math.sin(Math.PI * u);
        g.lineWidth = 1 + 2 * hash(j * 7);
        const x = W * (u * 1.3 - 0.15),
          y = H * hash(j * 11) + 20 * Math.sin(u * 6 + j);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + W * 0.07, y - W * 0.008);
        g.stroke();
      }
      g.globalAlpha = 1;
    },
  },
  rain: {
    front(S, a, o) {
      // Its own cloud, over the middle, where no sky can rain.
      const { g, v, t } = S,
        y = v.Y(1.02, -0.2),
        x = v.X(0);
      for (let j = 0; j < 70 * a; j++) {
        const u = wrap(t * 1.9 + hash(j * 3), 1),
          px = x + (hash(j * 7) - 0.5) * 1.05 * v.k,
          z = (hash(j * 11) - 0.5) * 0.8,
          y0 = mix(y, v.Y(0, z), u);
        g.globalAlpha = 0.7 * a;
        g.strokeStyle = "#cfe6ff";
        g.lineWidth = Math.max(1, v.k * 0.0045);
        g.beginPath();
        g.moveTo(px, y0);
        g.lineTo(px - v.k * 0.008, y0 + v.k * 0.07);
        g.stroke();
      }
      const pop = settle(clamp(o.u / 0.6));
      cloudAt(S, -0.27, 0.98, -0.25, 0.46 * pop, a, 1);
      cloudAt(S, 0.27, 1.0, -0.25, 0.42 * pop, a, 2);
      cloudAt(S, 0, 0.93, -0.15, 0.56 * pop, a, 3);
    },
  },
  storm: {
    front(S, a, o) {
      const { v } = S;
      shows.rain.front(S, a, o);
      cloudAt(S, -0.8, 1.1, -0.4, 0.5, a, 1);
      cloudAt(S, 0.8, 1.14, -0.4, 0.5, a, 4);
      const q = spark(S, 0.6, 3) * a;
      if (q > 0.05)
        add(S.g, () => {
          S.g.globalAlpha = q;
          const n = Math.floor(S.t * 1.6);
          bolt(
            S.g,
            v.X(0.5 * (hash(n) - 0.5)),
            v.Y(1, -0.2),
            v.X(1.2 * (hash(n * 3) - 0.5)),
            v.Y(0, 0.1),
            n,
            v.k * 0.008,
            "#b8ccff",
          );
        });
    },
    over: (S, a) => wash(S, "#0a0e1e", 0.36 * a, "dark"),
  },
  bolt: {
    front(S, a, o) {
      // Arcs jump along the grooves.
      const { g, v, c } = S,
        n = Math.floor(S.t * 1.6),
        q = (0.3 + 0.7 * spark(S, 0.85, 1)) * a;
      add(g, () => {
        for (let j = 0; j < 4 + Math.min(3, o.n); j++) {
          const r = 0.3 + 0.16 * j,
            b = hash(n * 5 + j) * TAU,
            e = b + 0.7 + 0.8 * hash(n + j * 3);
          g.globalAlpha = q * (0.5 + 0.5 * hash(Math.floor(S.t * 12) + j));
          bolt(
            g,
            v.X(Math.cos(b) * r),
            v.Y(0.02, Math.sin(b) * r),
            v.X(Math.cos(e) * r),
            v.Y(0.02, Math.sin(e) * r),
            n * 3 + j,
            v.k * 0.006,
            j % 2 ? c.b : "#9fb8ff",
            1,
          );
        }
        const hit = spark(S, 0.55, 9) * a;
        if (hit > 0.06) {
          g.globalAlpha = hit;
          bolt(
            g,
            v.X(0.4 * (hash(n * 7) - 0.5)),
            v.Y(1.7, -0.3),
            v.X(0),
            v.Y(0.2, 0),
            n + 40,
            v.k * 0.011,
            "#b9c8ff",
          );
          glow(
            g,
            "#dfe8ff",
            v.X(0),
            v.Y(0.1, 0),
            v.k * 0.6,
            v.k * 0.45,
            hit * 0.8,
          );
        }
      });
    },
  },
  snow: {
    over(S, a) {
      const { g } = S;
      g.fillStyle = "#ffffff";
      rainOf(S, a, 130, 0.11, (x, y, j, u, b) => {
        g.globalAlpha = b * 0.9;
        g.beginPath();
        g.arc(x, y, S.layout.k * (0.004 + 0.008 * hash(j * 5)), 0, TAU);
        g.fill();
      });
      g.globalAlpha = 1;
      edge(S, "#dcebff", 0.22 * a);
    },
  },
  frost: {
    base(S, a) {
      const { g, v } = S;
      flat(v, 0.002, v.turn, () => {
        g.globalAlpha = 0.5 * a;
        g.globalCompositeOperation = "screen";
        g.drawImage(rime(), -1, -1, 2, 2);
      });
    },
    over(S, a) {
      // Ice creeps in from the edges of the picture.
      const { g, W, H } = S,
        m = mix(0.36, 0, ease(a));
      g.save();
      g.globalAlpha = 0.6 * a;
      g.globalCompositeOperation = "screen";
      g.drawImage(crystals(), -W * m, -H * m, W * (1 + 2 * m), H * (1 + 2 * m));
      g.restore();
      edge(S, "#cfe6ff", 0.34 * a, W / 2, H / 2, 0.8, 1.9);
      wash(S, "#9cc8f0", 0.1 * a);
    },
  },
  wind: {
    over(S, a, o) {
      const { g, W, H, t, c } = S;
      g.lineCap = "round";
      g.strokeStyle = tone(S, light(c.line ?? "#ffffff", 0.4), o);
      for (let j = 0; j < 26; j++) {
        const u = wrap(t * (0.55 + 0.4 * hash(j)) + hash(j * 3), 1),
          x = W * (u * 1.6 - 0.4),
          y = H * (0.08 + 0.74 * hash(j * 7)),
          l = W * (0.16 + 0.2 * hash(j * 11)),
          curl = S.layout.k * 0.05;
        g.globalAlpha = 0.6 * a * Math.sin(Math.PI * u);
        g.lineWidth = S.layout.k * (0.004 + 0.005 * hash(j));
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + l * 0.4, y - curl, x + l * 0.7, y + curl, x + l, y);
        if (j % 3 === 0)
          g.arc(
            x + l,
            y - curl * 0.6,
            curl * 0.6,
            Math.PI / 2,
            -Math.PI * 0.8,
            true,
          );
        g.stroke();
      }
      g.globalAlpha = 1;
      g.lineCap = "butt";
      rainOf(S, a, 14, 0.2, (x, y, j, u, b) =>
        paper(
          S,
          wrap(x + W * u * 0.9, W),
          y,
          S.layout.k * 0.022,
          t * 3 + j,
          fade(["#d9a24a", "#8fae5a", "#c9603a"][j % 3], b),
        ),
      );
    },
  },
  clouds: {
    front(S, a, o) {
      const { t } = S;
      for (let j = 0; j < 7 + Math.min(3, o.n); j++) {
        const x =
            wrap(t * 0.035 * (1 + 0.5 * hash(j)) + hash(j * 3), 1) * 3 - 1.5,
          z = -1 + 0.3 * hash(j * 7);
        cloudAt(
          S,
          x,
          0.62 + 0.45 * hash(j * 11),
          z,
          0.26 + 0.2 * hash(j),
          0.85 * a * Math.min(1, (1.5 - Math.abs(x)) * 3),
          j,
        );
      }
    },
  },
  fog: {
    front(S, a) {
      const { v, t } = S;
      mist(S, () => {
        for (let j = 0; j < 9; j++) {
          const x =
            wrap(t * 0.03 * (j % 2 ? 1 : -1) + hash(j * 3), 1) * 3.2 - 1.6;
          bank(
            S,
            v.X(x),
            v.Y(0.06, -0.9 + 0.22 * j),
            v.k * 1.25,
            blend(S.c.air ?? "#ccd4e0", "#dfe6ee", 0.6),
            0.42 * a * thin(S) * Math.min(1, (1.6 - Math.abs(x)) * 2),
            j * 3,
          );
        }
      });
    },
  },
  smoke: {
    front(S, a) {
      mist(S, () => {
        riseOf(S, a, 40, 0.12, (x, y, j, u, b) => {
          const r = S.v.k * (0.08 + 0.2 * u);
          S.g.globalAlpha = 0.3 * b;
          S.g.drawImage(
            soft(j % 3 ? "#8d8a99" : blend(S.c.a, "#8d8a99", 0.5)),
            x - r,
            y - r,
            r * 2,
            r * 2,
          );
        });
        S.g.globalAlpha = 1;
      });
    },
  },
  steam: {
    front(S, a) {
      const { g, v, t } = S;
      for (let j = 0; j < 26; j++) {
        const u = wrap(t * 0.2 + hash(j), 1),
          x =
            (Math.floor(hash(j * 7) * 4) - 1.5) * 0.3 +
            0.07 * Math.sin(t + u * 6 + j),
          r = v.k * (0.03 + 0.1 * u);
        g.globalAlpha = 0.34 * a * Math.sin(Math.PI * u);
        g.drawImage(
          soft("#ffffff"),
          v.X(x) - r,
          v.Y(0.1 + 0.8 * u, 0) - r,
          r * 2,
          r * 2,
        );
      }
      g.globalAlpha = 1;
    },
  },
  // ---- Fire and light
  fire: {
    among(S, push, a, o) {
      // A ring of fire around the record. "No fire" leaves only smoke.
      const n = 26,
        { v } = S;
      if (o.neg) return void push(0.9, () => shows.smoke.front(S, a));
      for (let j = 0; j < n; j++) {
        const b = (j / n) * TAU + v.turn,
          x = Math.cos(b) * 0.94,
          z = Math.sin(b) * 0.94,
          on = settle(clamp((o.u - (j / n) * 0.6) / 0.4)) * a;
        push(z, () =>
          flame(
            S,
            x,
            z,
            0,
            (z > 0.4 ? 0.055 : 0.085) * (1 + 0.5 * S.bass + 0.1 * o.n) * on,
            on,
            j,
          ),
        );
      }
      push(0.02, () => {
        flame(S, 0, 0.12, 0.05, 0.16 * a * (1 + 0.4 * S.kick), a, 91);
        pool(v, "#ff7a2a", 0, 0, 1.1, 0.7 * a, 0);
      });
    },
    over: (S, a, o) => !o.neg && wash(S, "#ff6a1e", 0.3 * a),
  },
  embers: {
    over(S, a) {
      const { g } = S;
      add(g, () =>
        riseOf(S, a, 90, 0.26, (x, y, j, u, b) => {
          speck(
            S,
            j % 3 ? "#ff8a3a" : "#ffd27a",
            x + S.v.k * 0.06 * Math.sin(u * 9 + j),
            y,
            S.v.k * (0.026 + 0.03 * hash(j)),
            b,
          );
        }),
      );
    },
  },
  boom: {
    over(S, a, o) {
      const { v, c, g } = S,
        u = Math.min(1, o.u / 1.6);
      burst(
        S,
        v.X(0),
        v.Y(0.45, -0.1),
        v.k * 0.95,
        u,
        [c.a, c.warm, c.b, "#ffffff"],
        7,
        a,
      );
      burst(
        S,
        v.X(-0.5),
        v.Y(0.7, -0.4),
        v.k * 0.5,
        clamp(u * 1.3 - 0.15),
        [c.b, c.warm],
        9,
        a,
      );
      burst(
        S,
        v.X(0.55),
        v.Y(0.65, -0.4),
        v.k * 0.5,
        clamp(u * 1.3 - 0.25),
        [c.a, c.warm],
        12,
        a,
      );
      add(g, () =>
        glow(
          g,
          "#fff1c4",
          v.X(0),
          v.Y(0.2, 0),
          v.k * (0.3 + u),
          v.k * (0.25 + 0.8 * u),
          Math.exp(-o.u * 3) * a,
          0,
        ),
      );
    },
    base(S, a, o) {
      const { g, v, c } = S;
      flat(v, 0.004, 0, () => {
        g.globalCompositeOperation = "screen";
        for (let j = 0; j < 3; j++) {
          const u = clamp(o.u / 1.1 - j * 0.12);
          g.globalAlpha = a * (1 - u);
          g.strokeStyle = [c.a, c.warm, "#ffffff"][j];
          ringAt(g, u * 1.02, 0.05 * (1 - u) + 0.004);
        }
      });
    },
  },
  rings: {
    base(S, a, o) {
      const { g, v, c } = S,
        // Fast songs get a ring on every other beat, to stay easy on the eyes.
        beat = S.beat / (S.song.beat < 0.35 ? 2 : 1);
      flat(v, 0.004, 0, () => {
        g.globalCompositeOperation = "screen";
        const now = Math.floor(beat);
        for (let j = 0; j < 4; j++) {
          const u = (beat - now + j) / 4;
          g.globalAlpha = a * (1 - u) ** 1.4;
          g.strokeStyle = tone(S, [c.a, c.b, c.warm][(now - j + 99) % 3], o);
          ringAt(g, 0.12 + 0.88 * u ** 0.8, 0.045 * (1 - u) + 0.006);
        }
      });
    },
  },
  hit: {
    front(S, a, o) {
      const { g, v, c } = S,
        q = Math.exp(-o.u * 2.2) * a,
        X = v.X(0),
        Y = v.Y(0.3, 0),
        R = v.k * (0.34 + 0.3 * ease(Math.min(1, o.u * 5)));
      g.save();
      g.translate(X, Y);
      g.rotate(0.2);
      for (const [r, color] of [
        [1.12, "#1a1016"],
        [1, tone(S, c.warm, o)],
        [0.68, "#ffffff"],
      ]) {
        g.globalAlpha = q;
        g.fillStyle = color;
        g.beginPath();
        for (let j = 0; j < 26; j++) {
          const d = R * r * (j % 2 ? 0.55 : 0.85 + 0.3 * hash(j));
          g.lineTo(Math.cos((j / 26) * TAU) * d, Math.sin((j / 26) * TAU) * d);
        }
        g.fill();
      }
      g.restore();
      g.globalAlpha = 1;
    },
  },
  sun: {
    behind(S, a, o) {
      const { v } = S,
        up = ease(Math.min(1, o.u / 1.2));
      if (o.neg || S.pick.grey > 0.35)
        return void drawMoon(S, 0.05, -1.3, mix(0.1, 0.85, up) * a, 0.3, {
          color: "#c9d0d6",
          halo: "#9aa6b0",
          craters: 0,
        });
      drawSun(S, 0.05, -1.3, mix(-0.1, 0.8, up) * a, 0.34 * a);
      void v;
    },
    over(S, a, o) {
      if (o.neg || S.pick.grey > 0.35) return;
      wash(S, "#ffc46b", 0.42 * a);
      shows.rays.over(S, a * 0.6, o);
    },
  },
  rays: {
    over(S, a) {
      const { g, v, t, H } = S,
        X = v.X(0.05),
        Y = v.Y(1.0, -1.3);
      add(g, () => {
        for (let j = 0; j < 9; j++) {
          const b = Math.PI / 2 + (j - 4) * 0.24 + 0.06 * Math.sin(t * 0.4 + j),
            l = H * 1.1,
            m = g.createLinearGradient(
              X,
              Y,
              X + Math.cos(b) * l,
              Y + Math.sin(b) * l,
            );
          m.addColorStop(0, fade("#ffe2a4", 0.34 * a));
          m.addColorStop(0.7, fade("#ffe2a4", 0));
          g.fillStyle = m;
          g.beginPath();
          g.moveTo(X, Y);
          g.lineTo(X + Math.cos(b - 0.05) * l, Y + Math.sin(b - 0.05) * l);
          g.lineTo(X + Math.cos(b + 0.05) * l, Y + Math.sin(b + 0.05) * l);
          g.fill();
        }
      });
    },
  },
  sunset: {
    behind(S, a, o) {
      const { g, W, v } = S,
        y = v.Y(-0.1, -1.15),
        m = g.createLinearGradient(0, 0, 0, y);
      if (o.neg) return;
      m.addColorStop(0, "#4a2a7a");
      m.addColorStop(0.5, "#e0567a");
      m.addColorStop(1, "#ffc06a");
      g.globalAlpha = 0.82 * a;
      g.fillStyle = m;
      g.fillRect(-W * 0.1, -y, W * 1.2, y * 2);
      g.globalAlpha = 1;
      drawSun(S, 0, -1.3, mix(0.65, 0.1, clamp(o.u / 5)), 0.4 * a);
    },
    over: (S, a) => wash(S, "#ff8a5a", 0.32 * a),
  },
  moon: {
    behind(S, a, o) {
      drawMoon(
        S,
        -0.05,
        -1.3,
        mix(0, 0.72, settle(Math.min(1, o.u / 1.1))) * a,
        0.4 * a,
        { color: tone(S, "#fdf3d4", o) },
      );
    },
    over: (S, a) => wash(S, "#5a6ad8", 0.2 * a),
  },
  night: {
    behind(S, a) {
      const { g, W, v } = S,
        y = v.Y(-0.1, -1.15);
      g.globalAlpha = 0.7 * a;
      g.fillStyle = "#070a22";
      g.fillRect(-W * 0.1, -y, W * 1.2, y * 2);
      g.globalAlpha = 1;
      shows.stars.behind(S, a);
    },
    over: (S, a) => wash(S, "#1a2468", 0.3 * a),
  },
  stars: {
    behind(S, a) {
      const { g, W, v, t } = S,
        H = v.Y(-0.1, -1.15);
      add(g, () => {
        for (let j = 0; j < 90; j++) {
          const q = a * (0.4 + 0.6 * Math.sin(t * (1 + hash(j)) + j) ** 2),
            r = v.k * (0.012 + 0.03 * hash(j * 3) ** 3);
          speck(
            S,
            j % 4 ? "#ffffff" : S.c.b,
            W * hash(j * 7),
            H * hash(j * 11),
            r,
            q,
          );
        }
      });
    },
    front(S, a) {
      // And some come down among the houses.
      const { v } = S;
      riseOf(S, a, 18, 0.09, (x, y, j, u, b) =>
        speck(
          S,
          j % 3 ? "#ffffff" : S.c.warm,
          x,
          y,
          v.k * (0.03 + 0.03 * hash(j)),
          b,
        ),
      );
    },
  },
  comet: {
    over(S, a, o) {
      const { g, W, H, t, c } = S;
      add(g, () => {
        for (let j = 0; j < 3; j++) {
          const n = Math.floor(t * 0.45 + j / 3),
            u = wrap(t * 0.45 + j / 3, 1) * 1.9;
          if (u > 1) continue;
          const x0 = W * (0.75 + 0.5 * hash(n * 7 + j)),
            y0 = -H * 0.05,
            x1 = W * (0.05 + 0.5 * hash(n * 3 + j)),
            y1 = H * 0.5,
            x = mix(x0, x1, u),
            y = mix(y0, y1, u),
            q = a * Math.sin(Math.PI * Math.min(1, u * 1.05));
          for (let i = 0; i < 16; i++) {
            const b = i / 16;
            glow(
              g,
              i < 4 ? "#ffffff" : tone(S, j % 2 ? c.b : c.warm, o),
              mix(x, x0, b * 0.34),
              mix(y, y0, b * 0.34),
              S.v.k * 0.07 * (1 - b),
              S.v.k * 0.07 * (1 - b),
              q * (1 - b) * 0.9,
            );
          }
        }
      });
    },
  },
  rainbow: {
    behind(S, a, o) {
      const { g, v } = S,
        X = v.X(0),
        Y = v.Y(-0.1, -1.1),
        end = Math.PI * (1 + ease(Math.min(1, o.u / 1.4)));
      [
        "#ff5a5a",
        "#ff9f43",
        "#ffe066",
        "#5fdc7a",
        "#4fb4ff",
        "#9a7bff",
      ].forEach((q, j) => {
        g.globalAlpha = 0.75 * a;
        g.strokeStyle = tone(S, q, o);
        g.lineWidth = v.k * 0.062;
        g.beginPath();
        g.arc(X, Y, v.k * (1.28 - j * 0.06), Math.PI, end);
        g.stroke();
      });
      g.globalAlpha = 1;
    },
  },
  halo: {
    among(S, push, a, o) {
      push(0.03, () => {
        const { g, v, t } = S,
          X = v.X(0),
          Y = v.Y(0.62 + 0.02 * Math.sin(t), 0),
          r = 0.24 * v.k * settle(Math.min(1, o.u / 0.8));
        add(g, () => {
          for (const [w, al] of [
            [0.09, 0.25],
            [0.045, 0.5],
            [0.018, 1],
          ]) {
            g.globalAlpha = al * a;
            g.strokeStyle = w < 0.02 ? "#ffffff" : tone(S, "#ffd86a", o);
            g.lineWidth = w * v.k;
            g.beginPath();
            g.ellipse(X, Y, r, r * v.sp, 0, 0, TAU);
            g.stroke();
          }
          const m = g.createLinearGradient(0, Y, 0, v.Y(0, 0.2));
          m.addColorStop(0, fade("#fff0c0", 0.5 * a));
          m.addColorStop(1, fade("#fff0c0", 0));
          g.globalAlpha = 1;
          g.fillStyle = m;
          g.beginPath();
          g.moveTo(X - r, Y);
          g.lineTo(X + r, Y);
          g.lineTo(X + r * 2, v.Y(0, 0.2));
          g.lineTo(X - r * 2, v.Y(0, 0.2));
          g.fill();
        });
      });
    },
  },
  beams: {
    behind(S, a) {
      const { g, v, c } = S;
      add(g, () => {
        for (let j = 0; j < 8; j++) {
          const X = v.X(-1.1 + j * 0.31),
            Y = v.Y(0, -1.15),
            b = -Math.PI / 2 + 0.5 * Math.sin(S.beat * 0.39 + j * 0.9),
            l = 2.1 * v.k,
            m = g.createLinearGradient(
              X,
              Y,
              X + Math.cos(b) * l,
              Y + Math.sin(b) * l,
            );
          m.addColorStop(
            0,
            fade([c.a, c.b, c.warm][j % 3], 0.62 * a * (0.6 + 0.4 * S.kick)),
          );
          m.addColorStop(1, fade(c.a, 0));
          g.fillStyle = m;
          g.beginPath();
          g.moveTo(X, Y);
          g.lineTo(X + Math.cos(b - 0.07) * l, Y + Math.sin(b - 0.07) * l);
          g.lineTo(X + Math.cos(b + 0.07) * l, Y + Math.sin(b + 0.07) * l);
          g.fill();
        }
      });
    },
  },
  headlights: {
    front(S, a) {
      if (!S.traveller?.lights) return;
      const { g, v, hero } = S,
        q = Math.cos(hero.turn),
        w = Math.sin(hero.turn);
      add(g, () => {
        for (const s of [-1, 1]) {
          const X = v.X(hero.x + q * 0.09 - w * 0.03 * s),
            Y = v.Y(0.04, hero.z + w * 0.09 + q * 0.03 * s),
            b = Math.atan2(w * v.sp, q) + s * 0.1,
            l = v.k * 1.0,
            m = g.createLinearGradient(
              X,
              Y,
              X + Math.cos(b) * l,
              Y + Math.sin(b) * l,
            );
          m.addColorStop(0, fade("#fff2cc", 0.75 * a));
          m.addColorStop(1, fade("#fff2cc", 0));
          g.fillStyle = m;
          g.beginPath();
          g.moveTo(X, Y);
          g.lineTo(X + Math.cos(b - 0.17) * l, Y + Math.sin(b - 0.17) * l);
          g.lineTo(X + Math.cos(b + 0.17) * l, Y + Math.sin(b + 0.17) * l);
          g.fill();
          glow(g, "#ffffff", X, Y, v.k * 0.13, v.k * 0.13, a);
        }
      });
    },
  },
  lamps: {
    front(S, a, o) {
      // Paper lanterns let go, all at once.
      const { v } = S;
      riseOf(S, a, 22 + 5 * Math.min(4, o.n), 0.075, (x, y, j, u, b) => {
        const s = v.k * (0.07 + 0.06 * hash(j * 3));
        glow(S.g, "#ffb04a", x, y, s * 1.5, s * 1.5, 0.75 * b, 0);
        S.g.save();
        S.g.globalAlpha = clamp(b * 1.3);
        S.g.fillStyle = o.neg
          ? "#8a8f98"
          : blend("#ff9a3c", "#ffe0a0", 0.3 + 0.4 * hash(j * 5));
        S.g.beginPath();
        S.g.moveTo(x - s * 0.34, y - s * 0.42);
        S.g.lineTo(x + s * 0.34, y - s * 0.42);
        S.g.lineTo(x + s * 0.24, y + s * 0.42);
        S.g.lineTo(x - s * 0.24, y + s * 0.42);
        S.g.fill();
        S.g.fillStyle = "#fff4cc";
        S.g.globalAlpha *= 0.8;
        S.g.fillRect(x - s * 0.13, y + s * 0.02, s * 0.26, s * 0.36);
        S.g.restore();
      });
    },
    base: (S, a) => pool(S.v, S.c.warm, 0, 0, 1.1, 0.5 * a, 0),
  },
  warm: {
    over: (S, a, o) => (
      wash(S, o.neg ? "#8a9ab0" : "#ffb45a", 0.45 * a),
      S.pick.grey < 0.4 && !o.neg && shows.leaks.over(S, a * 0.5)
    ),
    base: (S, a, o) => pool(S.v, tone(S, "#ffb45a", o), 0, 0, 1.1, 0.7 * a, 0),
  },
  leaks: {
    over(S, a) {
      const { W, H, t, c } = S;
      mist(S, () => {
        const { g } = S;
        for (let j = 0; j < 3; j++) {
          const x = W * (j === 1 ? 1.02 : -0.02),
            y = H * (0.2 + 0.3 * j + 0.1 * Math.sin(t * 0.4 + j * 2)),
            r = W * (0.55 + 0.12 * Math.sin(t * 0.7 + j));
          glow(
            g,
            ["#ff7a3a", c.a, "#ffc45a"][j],
            x,
            y,
            r,
            r * 1.3,
            0.75 * a * (0.7 + 0.3 * Math.sin(t * 0.9 + j * 3)),
            0,
          );
        }
      });
    },
  },
  shine: {
    over(S, a) {
      // A lens flare slides across from the brightest corner.
      const { g, W, H, t, c, v } = S,
        x = W * (0.5 + 0.38 * Math.sin(t * 0.32)),
        y = v.Y(1.05, -1);
      add(g, () => {
        glow(g, "#ffffff", x, y, v.k * 0.3, v.k * 0.3, 0.8 * a);
        glow(g, c.b, x, y, W * 0.9, v.k * 0.035, 0.9 * a, 0);
        for (let j = 1; j < 7; j++) {
          const f = j * 0.27,
            r = v.k * (0.05 + 0.09 * hash(j * 3));
          g.globalAlpha = 0.22 * a;
          g.fillStyle = [c.a, c.warm, c.b][j % 3];
          g.beginPath();
          g.arc(mix(x, W - x, f), mix(y, H * 0.8, f), r, 0, TAU);
          g.fill();
        }
      });
    },
  },
  glitter: {
    front(S, a, o) {
      const { v, t, c } = S;
      for (let j = 0; j < 54; j++) {
        const r = Math.sqrt(hash(j * 3)) * 0.95,
          b = hash(j * 7) * TAU + v.turn,
          x = v.X(Math.cos(b) * r),
          y = v.Y(0.04 + 0.5 * hash(j * 11), Math.sin(b) * r),
          q = Math.max(0, Math.sin(t * (2 + 2 * hash(j)) + j * 2)) ** 6 * a,
          s = v.k * (0.02 + 0.05 * hash(j * 13));
        if (q < 0.04) continue;
        S.g.save();
        S.g.globalCompositeOperation = "screen";
        S.g.globalAlpha = q;
        S.g.fillStyle = tone(S, j % 3 ? "#ffffff" : c.warm, o);
        S.g.beginPath();
        for (let i = 0; i < 8; i++)
          S.g.lineTo(
            x + Math.cos((i * TAU) / 8) * s * (i % 2 ? 0.14 : 1),
            y + Math.sin((i * TAU) / 8) * s * (i % 2 ? 0.14 : 1),
          );
        S.g.fill();
        S.g.restore();
      }
    },
  },
  neon: {
    among(S, push, a, o) {
      const { v, c, g } = S;
      for (let half = 0; half < 2; half++)
        push(half ? 0.9 : -0.9, () =>
          add(g, () => {
            [0.99, 0.72, 0.45].forEach((r, i) => {
              for (const [w, al] of [
                [0.05, 0.2],
                [0.016, 0.8],
                [0.006, 1],
              ]) {
                g.globalAlpha = al * a * (0.65 + 0.35 * S.kick);
                g.strokeStyle =
                  w < 0.01 ? "#ffffff" : tone(S, [c.a, c.b, c.warm][i], o);
                g.lineWidth = w * v.k;
                g.beginPath();
                g.ellipse(
                  v.X(0),
                  v.Y(
                    0.12 + 0.2 * (2 - i) * 0.5 + 0.02 * Math.sin(S.beat + i),
                    0,
                  ),
                  r * v.k,
                  r * v.k * v.sp,
                  0,
                  half ? 0 : Math.PI,
                  half ? Math.PI : TAU,
                );
                g.stroke();
              }
            });
          }),
        );
    },
  },
  neontrails: {
    front(S, a) {
      const { g, v, c, t } = S;
      add(g, () => {
        for (let j = 0; j < 6; j++) {
          const dir = j % 2 ? 1 : -1,
            r = 0.4 + 0.1 * j,
            lead = t * dir * (0.5 + 0.12 * j) + j * 1.1;
          for (let i = 0; i < 20; i++) {
            const b = lead - dir * i * 0.045,
              q = 1 - i / 20;
            g.globalAlpha = a * q * 0.9;
            g.strokeStyle = i < 2 ? "#ffffff" : [c.a, c.b, c.warm][j % 3];
            g.lineWidth = v.k * 0.014 * q + 1;
            g.beginPath();
            const h = 0.12 + 0.06 * j + 0.05 * Math.sin(b * 3);
            g.moveTo(v.X(Math.cos(b) * r), v.Y(h, Math.sin(b) * r));
            g.lineTo(
              v.X(Math.cos(b - dir * 0.05) * r),
              v.Y(h, Math.sin(b - dir * 0.05) * r),
            );
            g.stroke();
          }
        }
      });
    },
  },
  aurora: {
    behind(S, a) {
      mist(S, () => ribbons(S, a));
    },
    over(S, a) {
      ribbons(S, a * 0.35);
    },
  },
  disco: {
    behind(S, a, o) {
      const { v, g, c } = S,
        y = mix(2.4, 1.22, settle(Math.min(1, o.u / 0.9))),
        X = v.X(0),
        Y = v.Y(y, -0.6),
        R = v.k * 0.19;
      g.globalAlpha = a;
      g.strokeStyle = "#c8c8dc";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(X, Y - v.k * 2);
      g.lineTo(X, Y);
      g.stroke();
      glow(g, c.b, X, Y, R * 3, R * 3, 0.5 * a, 0);
      for (let j = 0; j < 9; j++) {
        const la = ((j + 0.5) / 9 - 0.5) * Math.PI;
        for (let i = 0; i < 18; i++) {
          const lo = wrap((i / 18) * TAU + S.t * 0.7, TAU) - Math.PI;
          if (Math.abs(lo) > 1.45) continue;
          const f = hash(i * 7 + j * 13 + Math.floor(S.beat));
          g.fillStyle =
            f > 0.8
              ? "#ffffff"
              : blend("#8a8ab0", [c.a, c.b, c.warm][(i + j) % 3], f);
          g.fillRect(
            X + Math.sin(lo) * Math.cos(la) * R - R * 0.13,
            Y + Math.sin(la) * R - R * 0.14,
            R * 0.25 * Math.cos(lo) + 1,
            R * 0.27,
          );
        }
      }
      g.globalAlpha = 1;
    },
    front(S, a, o) {
      const { v, c, g } = S;
      add(g, () => {
        for (let j = 0; j < 44; j++) {
          const b = hash(j * 3) * TAU + S.t * 0.35,
            r = 0.2 + 1.0 * hash(j * 7);
          speck(
            S,
            tone(S, [c.a, c.b, c.warm, "#ffffff"][j % 4], o),
            v.X(Math.cos(b) * r),
            v.Y(0.05 + 0.3 * hash(j), Math.sin(b) * r),
            v.k * 0.045,
            a * (0.5 + 0.5 * S.kick),
          );
        }
      });
    },
  },
  // ---- Things that fly, fall and grow
  bloom: {
    among(S, push, a, o) {
      const n = 20 + 6 * Math.min(4, o.n),
        list = ["flower-r", "flower-p", "flower-y"];
      for (let j = 0; j < n; j++) {
        const r = 0.3 + 0.62 * Math.sqrt(hash(j * 3)),
          p = S.polar(r, hash(j * 7) * TAU),
          q = settle(clamp((o.u - r * 1.1) / 0.5)) * a,
          name = list[j % 3];
        if (q < 0.03) continue;
        push(p.z, () =>
          model(S, name, p, {
            size: (0.08 + 0.05 * hash(j)) * q,
            skin: skinOf(S, name, o.neg),
            lean: (o.neg ? 0.5 : 0) + 0.08 * Math.sin(S.t * 1.6 + j),
            high: 1 + 0.12 * S.kick,
          }),
        );
      }
    },
  },
  butterflies: {
    front(S, a, o) {
      const { g, v, t, c } = S;
      g.globalAlpha = a;
      for (let j = 0; j < 14 + 3 * Math.min(4, o.n); j++) {
        const b = t * (0.25 + 0.2 * hash(j)) + j * 2.1,
          r = 0.35 + 0.55 * hash(j * 3);
        wingsAt(
          S,
          v.X(Math.cos(b) * r),
          v.Y(
            0.3 + 0.3 * hash(j * 5) + 0.07 * Math.sin(t * 2.4 + j),
            Math.sin(b) * r * 0.8,
          ),
          v.k * (0.055 + 0.03 * hash(j * 7)),
          0.4 * Math.sin(b),
          0.3 + 0.7 * Math.abs(Math.sin(t * 7 + j)),
          tone(
            S,
            blend([c.a, c.b, c.warm][j % 3], c.cream ?? "#efe6d8", 0.35),
            o,
          ),
        );
      }
      g.globalAlpha = 1;
    },
  },
  birds: {
    over(S, a, o) {
      const { g, W, H, t, v } = S;
      g.strokeStyle = S.c.night > 0.5 ? "#e8ecf6" : "#1c2028";
      g.lineCap = "round";
      for (let j = 0; j < 17 + 4 * Math.min(4, o.n); j++) {
        const u = wrap(t * 0.11 + hash(j) * 0.35, 1),
          x = W * (u * 1.5 - 0.25),
          y =
            H * (0.34 - 0.24 * u + 0.12 * hash(j * 7)) +
            10 * Math.sin(t * 2 + j),
          s = v.k * (0.035 + 0.03 * hash(j * 5));
        g.globalAlpha = a * Math.min(1, u * 5, (1 - u) * 5);
        g.lineWidth = s * 0.2;
        bird(g, x, y, s, Math.sin(t * 8 + j));
      }
      g.lineCap = "butt";
      g.globalAlpha = 1;
    },
  },
  balloons: {
    front(S, a, o) {
      riseOf(S, a, 18 + 5 * Math.min(4, o.n), 0.1, (x, y, j, u, b) => {
        const s = S.v.k * (0.1 + 0.06 * hash(j));
        S.g.globalAlpha = 0.6 * b;
        S.g.strokeStyle = "#ffffff";
        S.g.lineWidth = 1;
        S.g.beginPath();
        S.g.moveTo(x, y + s * 0.4);
        S.g.quadraticCurveTo(x + s * 0.15, y + s * 0.8, x, y + s * 1.2);
        S.g.stroke();
        const color = tone(
            S,
            [S.c.a, S.c.b, S.c.warm, "#ff6a6a", "#6ab8ff"][j % 5],
            o,
          ),
          m = S.g.createRadialGradient(
            x - s * 0.13,
            y - s * 0.16,
            s * 0.04,
            x,
            y,
            s * 0.46,
          );
        m.addColorStop(0, light(color, 0.7));
        m.addColorStop(1, color);
        S.g.globalAlpha = clamp(b * 1.5);
        S.g.fillStyle = m;
        S.g.beginPath();
        S.g.ellipse(x, y, s * 0.36, s * 0.44, 0, 0, TAU);
        S.g.fill();
      });
      S.g.globalAlpha = 1;
    },
  },
  bubbles: {
    front(S, a) {
      const { g, c } = S;
      riseOf(S, a, 34, 0.13, (x, y, j, u, b) => {
        const r = S.v.k * (0.015 + 0.045 * hash(j * 3));
        g.globalAlpha = clamp(b);
        g.strokeStyle = light(j % 2 ? c.a : c.b, 0.6);
        g.lineWidth = Math.max(1, r * 0.1);
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.stroke();
        g.fillStyle = "#ffffff";
        g.globalAlpha = 0.7 * b;
        g.beginPath();
        g.arc(x - r * 0.35, y - r * 0.35, r * 0.2, 0, TAU);
        g.fill();
      });
      g.globalAlpha = 1;
    },
  },
  fireflies: {
    front(S, a) {
      const { v, t } = S;
      add(S.g, () => {
        for (let j = 0; j < 60; j++) {
          const b = hash(j * 3) * TAU + 0.3 * Math.sin(t * 0.3 + j),
            r = 0.95 * Math.sqrt(hash(j * 7)),
            q = a * Math.max(0, Math.sin(t * (0.8 + hash(j)) + j * 3));
          speck(
            S,
            "#d8ff7a",
            v.X(Math.cos(b) * r + 0.03 * Math.sin(t * 0.9 + j)),
            v.Y(
              0.08 + 0.35 * hash(j * 11) + 0.03 * Math.sin(t * 1.3 + j),
              Math.sin(b) * r,
            ),
            v.k * 0.075,
            q,
          );
        }
      });
    },
  },
  leaves: {
    over(S, a, o) {
      const { c } = S;
      rainOf(S, a, 46, 0.13, (x, y, j, u, b) => {
        S.g.globalAlpha = b;
        leafAt(
          S,
          x + S.W * 0.06 * Math.sin(u * 7 + j),
          y,
          S.layout.k * (0.045 + 0.04 * hash(j)),
          S.t * (1 + hash(j)) + j,
          Math.cos(S.t * 2 + j),
          tone(
            S,
            blend(["#b0602c", "#8f3f28", "#b98a3c"][j % 3], c.warm, 0.25),
            o,
          ),
        );
      });
      S.g.globalAlpha = 1;
    },
  },
  money: {
    over(S, a, o) {
      const { g, c } = S;
      rainOf(S, a, 30 + 8 * Math.min(4, o.n), 0.17, (x, y, j, u, b) => {
        g.globalAlpha = b;
        const s = S.layout.k * (0.08 + 0.04 * hash(j)),
          flip = 0.35 + 0.65 * Math.abs(Math.cos(S.t * 2.6 + j));
        if (j % 4)
          billAt(
            S,
            x,
            y,
            s,
            S.t * 1.4 + j * 2,
            flip,
            tone(S, blend("#8fa184", c.cream ?? "#e0dcc8", 0.3), o),
          );
        else {
          g.fillStyle = tone(S, blend("#b8924e", c.warm, 0.4), o);
          g.beginPath();
          g.ellipse(x, y, s * 0.3, s * 0.3 * flip, S.t + j, 0, TAU);
          g.fill();
        }
      });
      g.globalAlpha = 1;
    },
  },
  confetti: {
    over(S, a, o) {
      const { c } = S,
        q = [c.a, c.b, c.warm, "#ffffff", "#7ae08a"];
      rainOf(S, a, 110, 0.2, (x, y, j, u, b) => {
        S.g.globalAlpha = b;
        paper(
          S,
          x,
          y,
          S.layout.k * (0.014 + 0.014 * hash(j)),
          S.t * 3 + j,
          tone(S, q[j % 5], o),
          Math.abs(Math.cos(S.t * 5 + j)) + 0.1,
        );
      });
      S.g.globalAlpha = 1;
    },
  },
  photos: {
    among(S, push, a, o) {
      // A few small prints flutter down, land in the town and lie there. They
      // are made of the colors of the set and stand behind what is before them.
      const { v, c, hero, g } = S,
        round = 11,
        faded = o.neg ? 0.8 : 0;
      for (let j = 0; j < 3 + Math.min(1, o.n); j++) {
        const q = o.loop ? S.t / round + j / 3 : (o.u - j * 0.4) / round,
          n = Math.floor(q),
          age = (q - n) * round;
        if (q < 0) continue;
        const seed = j * 13 + n * 29 + o.n * 7,
          r = 0.4 + 0.4 * hash(seed),
          p = S.polar(r, hash(seed * 3 + 1) * TAU);
        // The traveller is never covered.
        if (Math.hypot(p.x - hero.x, p.z - hero.z) < 0.22) continue;
        const fall = clamp(age / 2.6),
          up = 0.62 * (1 - fall) ** 1.25,
          loose = clamp((1 - fall) * 4),
          sway = Math.sin(age * 2.7 + j * 2) * loose,
          x = p.x + 0.07 * sway,
          z = p.z,
          ground = S.lift(p),
          show =
            a * ease(clamp(age / 0.5)) * (1 - ease(clamp((age - 9) / 1.6))),
          turn = hash(seed * 5) * TAU + 0.5 * sway,
          tip = 0.5 * loose * Math.cos(age * 2.7 + j * 2),
          s = 0.05 + 0.014 * hash(seed * 7),
          dim = 0.12 + 0.3 * c.night + 0.12 * loose * (0.5 + 0.5 * sway);
        if (show < 0.02) continue;
        const lit = (color) => dark(blend(color, grey, faded), dim),
          // One side and the other, in the room, then as they are seen.
          side = [Math.cos(turn), 0.5 * tip, Math.sin(turn)],
          down = [-Math.sin(turn), -tip, Math.cos(turn)];
        push(z, () => {
          const X = v.X(x),
            Y = v.Y(ground, z);
          g.save();
          g.fillStyle = "#04040c";
          g.globalAlpha = show * (0.42 - 0.3 * clamp(up * 1.8));
          g.beginPath();
          g.ellipse(
            X + v.k * (0.012 + up * 0.12),
            Y + v.k * 0.006,
            v.k * s * (1.1 + up),
            v.k * s * (1.1 + up) * v.sp,
            0,
            0,
            TAU,
          );
          g.fill();
          g.globalAlpha = show * 0.94;
          const X0 = v.X(x),
            Y0 = v.Y(ground + up + 0.004, z),
            to = (d) => [
              v.X(x + d[0] * s) - X0,
              v.Y(ground + up + 0.004 + d[1] * s, z + d[2] * s) - Y0,
            ];
          g.transform(...to(side), ...to(down), X0, Y0);
          g.fillStyle = lit(blend(c.cream ?? "#e8e0d2", c.shelf, 0.28));
          g.fillRect(-0.86, -1, 1.72, 2);
          // This place, small: its sky, its ground, one light.
          g.fillStyle = lit(blend(c.wall, c.a, 0.3));
          g.fillRect(-0.7, -0.84, 1.4, 0.8);
          g.fillStyle = lit(blend(c.shelf, "#10131a", 0.35));
          g.fillRect(-0.7, -0.04, 1.4, 0.54);
          g.fillStyle = lit(blend(c.warm, c.wall, 0.35));
          g.beginPath();
          g.arc(0.28, -0.3, 0.17, 0, TAU);
          g.fill();
          g.restore();
        });
      }
    },
  },
  paper: {
    over(S, a) {
      const { g, W, H, t, layout } = S;
      for (let j = 0; j < 8; j++) {
        const u = wrap(t * (0.13 + 0.05 * hash(j)) + hash(j * 3), 1),
          x = W * (u * 1.4 - 0.2),
          y = H * (0.2 + 0.4 * hash(j * 7)) - H * 0.12 * Math.sin(u * 5 + j),
          s = layout.k * (0.07 + 0.05 * hash(j * 5));
        g.save();
        g.translate(x, y);
        g.rotate(-0.25 * Math.cos(u * 5 + j));
        g.globalAlpha = a * Math.min(1, u * 6, (1 - u) * 6);
        g.fillStyle = "#ffffff";
        g.beginPath();
        g.moveTo(s, 0);
        g.lineTo(-s, -s * 0.55);
        g.lineTo(-s * 0.55, 0);
        g.fill();
        g.fillStyle = "#b9c4dc";
        g.beginPath();
        g.moveTo(s, 0);
        g.lineTo(-s * 0.55, 0);
        g.lineTo(-s * 0.7, s * 0.42);
        g.fill();
        g.strokeStyle = "#ffffff70";
        g.setLineDash([s * 0.14, s * 0.2]);
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(-s, 0);
        g.quadraticCurveTo(-s * 2.4, s * 0.5, -s * 4, 0);
        g.stroke();
        g.setLineDash([]);
        g.restore();
      }
    },
  },
  notes: {
    front(S, a, o) {
      riseOf(S, a, 22 + 5 * Math.min(4, o.n), 0.15, (x, y, j, u, b) => {
        S.g.globalAlpha = clamp(b * 1.2);
        noteAt(
          S,
          x,
          y,
          S.v.k * (0.06 + 0.045 * hash(j)),
          j % 2,
          tone(S, light([S.c.a, S.c.b, S.c.warm][j % 3], 0.3), o),
        );
      });
    },
  },
  steps: {
    base(S, a) {
      const { g, v } = S,
        n = 26,
        at = Math.floor(S.t * 3.2);
      flat(v, 0.003, v.turn, () => {
        for (let j = 0; j < n; j++) {
          const i = at - j,
            s = clamp(S.s + 0.012 - (at - i) * 0.007),
            p = S.way.at(s);
          if (s <= 0) continue;
          const side = i % 2 ? 1 : -1;
          g.save();
          g.translate(...beside(p, side * 0.024));
          g.rotate(p.dir);
          g.globalAlpha = a * (1 - j / n);
          g.fillStyle = "#fff3cf";
          g.beginPath();
          g.ellipse(0.008, 0, 0.022, 0.012, 0, 0, TAU);
          g.ellipse(-0.024, 0, 0.011, 0.009, 0, 0, TAU);
          g.fill();
          g.restore();
        }
      });
    },
  },
  road: {
    base(S, a) {
      const { g, v, c } = S,
        pts = S.way.points,
        n = pts.length - 1;
      flat(v, 0.003, v.turn, () => {
        g.globalCompositeOperation = "screen";
        g.lineCap = "round";
        for (let j = 0; j < 24; j++) {
          const u = wrap(j / 24 + S.t * 0.06, 1),
            i = Math.floor(u * n);
          g.globalAlpha = a;
          g.strokeStyle = j % 2 ? c.warm : "#ffffff";
          g.lineWidth = 0.016;
          g.beginPath();
          for (let q = i; q < Math.min(n, i + n / 60); q += 2)
            g.lineTo(
              Math.cos(pts[q].a) * pts[q].r,
              Math.sin(pts[q].a) * pts[q].r,
            );
          g.stroke();
        }
      });
    },
  },
  city: {
    behind(S, a, o) {
      // A skyline grows behind the record.
      const { v, t } = S,
        list = [
          "sky-a",
          "sky-c",
          "sky-b",
          "sky-e",
          "sky-d",
          "sky-a",
          "sky-e",
          "sky-c",
          "sky-b",
        ];
      list.forEach((n, j) => {
        const q =
          settle(clamp((o.u - 0.09 * j) / 0.7)) * a * (o.loop ? 0.62 : 0.8);
        if (q < 0.03) return;
        const b = -Math.PI / 2 + (j - 4) * 0.27;
        model(
          S,
          n,
          {
            x: Math.cos(b) * 1.22,
            z: Math.sin(b) * 1.02 - 0.12,
            y: -0.24,
            turn: Math.PI / 2,
          },
          {
            size: (0.95 + 0.25 * hash(j)) * q,
            up: 0.55 + 0.45 * q,
            lit: o.neg ? 0 : 1,
            seed: j,
            lamp: 0.8 + 0.3 * S.kick,
          },
        );
      });
      void [t, v];
    },
  },
  silhouettes: {
    front(S, a) {
      // The front row, black against the light.
      const { g, W, layout, v } = S,
        floor = layout.panel && !layout.panel.float ? layout.panel.y : S.H,
        n = 11;
      g.fillStyle = "#050409";
      g.strokeStyle = "#050409";
      for (let j = 0; j < n; j++) {
        const x = (W * (j + 0.5)) / n,
          jump =
            Math.abs(Math.sin((S.beat + hash(j) * 0.4) * Math.PI)) *
            v.k *
            0.035 *
            (0.3 + S.level),
          h = v.k * (0.23 + 0.07 * hash(j * 3)),
          y = floor - h * a - jump * a,
          r = v.k * 0.062;
        g.globalAlpha = clamp(a * 1.3) * 0.94;
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.fill();
        g.beginPath();
        g.ellipse(x, y + r * 2.9, r * 2, r * 2, 0, 0, TAU);
        g.fill();
        g.fillRect(x - r * 2, y + r * 2.9, r * 4, h * 2);
        if (j % 3 !== 1) {
          g.lineCap = "round";
          g.lineWidth = r * 0.62;
          const s = j % 2 ? 1 : -1,
            sway = 0.25 * Math.sin(S.beat * Math.PI * 0.5 + j);
          g.beginPath();
          g.moveTo(x + s * r * 1.5, y + r * 2.2);
          g.lineTo(x + s * r * 2, y + r * 0.2);
          g.lineTo(x + s * r * (1.7 + sway), y - r * 2);
          g.stroke();
        }
      }
      g.globalAlpha = 1;
    },
  },
  crown: {
    base(S, a, o) {
      // A ring of gold light settles on the middle of the record.
      const { g, v, c } = S,
        gold = tone(S, blend("#e0ae52", c.warm, 0.4), o),
        come = ease(Math.min(1, o.u / 0.9));
      pool(v, gold, 0, 0, 0.8, 0.5 * a, 0);
      flat(v, 0.003, S.t * 0.2, () => {
        g.globalCompositeOperation = "screen";
        g.strokeStyle = gold;
        g.globalAlpha = 0.85 * a;
        g.lineWidth = 0.012;
        g.beginPath();
        for (let j = 0; j <= 36; j++) {
          const r = mix(1, 0.52, come) + (j % 2 ? 0.07 : 0),
            b = (j / 36) * TAU;
          g.lineTo(Math.cos(b) * r, Math.sin(b) * r);
        }
        g.stroke();
      });
    },
    front: (S, a, o) => shows.glitter.front(S, a * 0.7, o),
  },
  wings: {
    among(S, push, a, o) {
      push(-0.12, () => {
        // Two wings unfold behind the middle and beat slowly.
        const { g, v, t } = S,
          X = v.X(0),
          Y = v.Y(0.26, -0.05),
          open = settle(Math.min(1, o.u / 1.1)),
          flap = 0.16 * Math.sin(t * 2.2),
          color = tone(S, "#fff8ea", o);
        glow(g, "#fff0c8", X, Y, v.k * 0.9, v.k * 0.6, 0.3 * a, 0);
        g.globalCompositeOperation = "screen";
        for (const s of [-1, 1])
          for (let j = 10; j >= 0; j--) {
            const b = mix(-0.35, 1.15, j / 10) * open + flap * (j / 10),
              l =
                v.k *
                mix(
                  0.36,
                  0.82,
                  Math.sin((0.25 + 0.75 * (j / 10)) * Math.PI * 0.55),
                ) *
                open;
            g.save();
            g.globalCompositeOperation = "screen";
            g.translate(X + s * v.k * 0.05, Y);
            g.rotate(s * -b);
            g.scale(s, 1);
            g.globalAlpha = 0.3 * a;
            g.fillStyle = blend(color, "#9fb0dc", 0.4 * (1 - j / 10));
            g.beginPath();
            g.moveTo(0, 0);
            g.quadraticCurveTo(l * 0.6, -l * 0.17, l, 0);
            g.quadraticCurveTo(l * 0.55, l * 0.12, 0, l * 0.06);
            g.fill();
            g.strokeStyle = "#8a9ac840";
            g.lineWidth = 1.5;
            g.stroke();
            g.restore();
          }
      });
    },
  },
  // ---- States of mind
  dark: {
    over(S, a) {
      const { v, hero } = S;
      wash(S, "#07060f", 0.3 * a, "dark");
      edge(S, "#020106", 0.58 * a, v.X(hero.x), v.Y(0.05, hero.z), 0.16, 0.95);
    },
  },
  spot: {
    over(S, a) {
      // One light, one person.
      const { g, v, hero } = S,
        X = v.X(hero.x),
        Y = v.Y(0, hero.z);
      edge(S, "#04030c", 0.68 * a, X, Y - v.k * 0.05, 0.2, 0.85);
      add(g, () => {
        const m = g.createLinearGradient(X, Y - 1.7 * v.k, X, Y);
        m.addColorStop(0, fade("#fff2d4", 0.05 * a));
        m.addColorStop(1, fade("#fff2d4", 0.3 * a));
        g.fillStyle = m;
        g.beginPath();
        g.moveTo(X - v.k * 0.03, Y - 1.7 * v.k);
        g.lineTo(X + v.k * 0.03, Y - 1.7 * v.k);
        g.lineTo(X + v.k * 0.24, Y);
        g.ellipse(X, Y, v.k * 0.24, v.k * 0.24 * v.sp, 0, 0, Math.PI);
        g.fill();
      });
    },
  },
  hush: {
    over: (S, a) => (
      wash(S, "#0a0a18", 0.34 * a, "dark"),
      edge(S, "#04030a", 0.5 * a)
    ),
  },
  drain: {
    over: (S, a) =>
      wash(S, "#808080", (0.6 + 0.18 * Math.sin(S.t * 0.5)) * a, "saturation"),
  },
  fade: {
    over(S, a) {
      wash(S, "#8a8a92", 0.55 * a, "saturation");
      add(S.g, () =>
        riseOf(S, a, 50, 0.16, (x, y, j, u, b) =>
          speck(
            S,
            "#e8ecff",
            x + S.v.k * 0.3 * u,
            y,
            S.v.k * 0.02 * (1.2 - u),
            b * 0.9,
          ),
        ),
      );
    },
  },
  redden: {
    over(S, a, o) {
      wash(S, tone(S, "#ff3a3a", o), 0.7 * a);
      wash(S, "#160206", 0.14 * a, "dark");
      edge(
        S,
        tone(S, "#a00a1a", o),
        (0.42 + 0.16 * S.kick) * a,
        S.W / 2,
        S.H / 2,
        0.6,
        1.9,
      );
    },
  },
  blur: {
    over(S, a) {
      const { g, W, H, t } = S;
      for (let j = 0; j < 3; j++) {
        g.globalAlpha = 0.26 * a;
        const b = t * 0.9 + j * 2.1,
          d = W * 0.022 * a;
        g.drawImage(g.canvas, Math.cos(b) * d, Math.sin(b) * d, W, H);
      }
      g.globalAlpha = 1;
    },
  },
  dream: {
    over(S, a, o) {
      const { c } = S;
      wash(S, tone(S, "#c79aff", o), 0.4 * a);
      mist(S, () =>
        riseOf(S, a, 26, 0.06, (x, y, j, u, b) =>
          glow(
            S.g,
            [c.a, c.b, "#d8b8ff"][j % 3],
            x,
            y,
            S.v.k * 0.14,
            S.v.k * 0.14,
            0.4 * b,
            0,
          ),
        ),
      );
      edge(S, "#f4e6ff", 0.3 * a, S.W / 2, S.H / 2, 0.7, 1.8);
    },
  },
  ink: {
    base(S, a, o) {
      const { g, v, c } = S;
      flat(v, 0.003, v.turn, () => {
        for (let j = 0; j < 7 + Math.min(4, o.n); j++) {
          const born = o.loop
              ? wrap(S.t * 0.12 + hash(j * 3), 1)
              : clamp((o.u - j * 0.22) / 2.2),
            r = 0.34 * ease(born) * (0.5 + 0.7 * hash(j * 7)),
            b = hash(j * 11) * TAU,
            d = 0.75 * Math.sqrt(hash(j * 13)),
            x = Math.cos(b) * d,
            y = Math.sin(b) * d;
          g.globalAlpha = a * 0.86 * (o.loop ? Math.sin(Math.PI * born) : 1);
          g.fillStyle = j % 3 ? "#0a0814" : dark(c.a, 0.35);
          g.beginPath();
          for (let i = 0; i <= 40; i++) {
            const q = (i / 40) * TAU,
              e =
                r *
                (1 +
                  0.16 * Math.sin(q * 5 + j) +
                  0.1 * Math.sin(q * 11 + j * 3) +
                  0.2 * hash((i % 40) * 7 + j) * born);
            // It stops at the rim.
            const X = x + Math.cos(q) * e,
              Y = y + Math.sin(q) * e,
              f = Math.min(1, 0.985 / Math.hypot(X, Y));
            g.lineTo(X * f, Y * f);
          }
          g.fill();
        }
      });
      g.globalAlpha = 1;
    },
  },
  shatter: {
    over(S, a, o) {
      // A knock on the glass: a few shards jump, catch the light and are gone.
      // Left running, it comes back once in sixteen beats.
      const { g, W, H } = S,
        every = 16 * S.song.beat,
        since = o.loop ? S.t - (o.from ?? 0) : o.u,
        hit = o.loop ? Math.max(0, Math.floor(since / every)) : o.n,
        u = since - (o.loop ? hit * every : 0);
      if (u < 0 || u > cracked) return;
      const seed = (hit * 5 + (o.loop ? 1 : 3)) % 17,
        run = ease(clamp(u / 0.09)),
        slip = ease(clamp((u - 0.1) / 0.95)),
        show = a * (1 - ease(clamp((u - 0.35) / (cracked - 0.35)))),
        left = hash(seed * 7 + 1) < 0.5,
        X = W * (left ? 0.2 : 0.8) + W * 0.1 * (hash(seed * 3) - 0.5),
        Y = H * (0.24 + 0.16 * hash(seed * 11)),
        R = Math.min(W, H) * 0.42,
        still = twin(g.canvas),
        m = g.getTransform(),
        px = Math.hypot(m.a, m.b);
      const at = (b, d) => [
        X + Math.cos(b) * d * R * run,
        Y + Math.sin(b) * d * R * run,
      ];
      g.lineJoin = "round";
      for (const s of shards(seed)) {
        const mid = s.b + s.wide / 2,
          far = R * 0.045 * slip * s.slip,
          dx = Math.cos(mid) * far,
          dy = Math.sin(mid) * far + R * 0.05 * slip * slip * s.slip,
          p = [
            at(s.b + s.wide * 0.4, s.near),
            at(s.b, s.far * s.skew),
            at(s.b + s.wide * 0.35, s.far),
            at(s.b + s.wide, s.far * (1.25 - s.skew)),
          ].map(([x, y]) => [x + dx, y + dy]);
        const path = () => {
          g.beginPath();
          p.forEach((q) => g.lineTo(...q));
          g.closePath();
        };
        // The picture seen through it is a little out of place.
        g.save();
        path();
        g.clip();
        g.save();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = show;
        const off = R * 0.05 * (0.4 + s.slip) * run * px;
        g.drawImage(still, dx * px + off * (s.lit - 0.5) * 2, dy * px + off);
        g.restore();
        const shine = g.createLinearGradient(...p[0], ...p[2]);
        shine.addColorStop(0, fade("#eaf2fa", 0.02));
        shine.addColorStop(1, fade(s.lit > 0.4 ? "#eaf2fa" : "#0a1020", 0.2));
        g.globalAlpha = show;
        g.fillStyle = shine;
        g.fillRect(X - 2 * R, Y - 2 * R, 4 * R, 4 * R);
        g.restore();
        // Dark all round, and light on the one edge that faces the lamp.
        g.lineWidth = Math.max(0.5, R * 0.004);
        g.strokeStyle = "#0a0e18";
        g.globalAlpha = 0.3 * show;
        path();
        g.stroke();
        g.strokeStyle = "#eef5fb";
        g.globalAlpha = (0.25 + 0.3 * s.lit) * show;
        g.beginPath();
        g.moveTo(...p[1]);
        g.lineTo(...p[2]);
        g.lineTo(...p[3]);
        g.stroke();
      }
      g.globalAlpha = 1;
    },
  },
  speed: {
    over(S, a) {
      const { g, W, H, t, v, hero } = S,
        X = v.X(hero.x),
        Y = v.Y(0.1, hero.z),
        R = Math.hypot(W, H) * 0.7;
      add(g, () => {
        const n = Math.floor(t * 14);
        for (let j = 0; j < 54; j++) {
          const b = hash(j * 3 + n * 7) * TAU,
            r = R * (0.42 + 0.4 * hash(j * 5 + n)),
            w = 0.006 + 0.012 * hash(j);
          g.globalAlpha = 0.34 * a;
          g.fillStyle = j % 4 ? "#ffffff" : S.c.b;
          g.beginPath();
          g.moveTo(X + Math.cos(b) * r, Y + Math.sin(b) * r);
          g.lineTo(
            X + Math.cos(b - w) * R * 1.3,
            Y + Math.sin(b - w) * R * 1.3,
          );
          g.lineTo(
            X + Math.cos(b + w) * R * 1.3,
            Y + Math.sin(b + w) * R * 1.3,
          );
          g.fill();
        }
      });
    },
  },
  whirl: {
    base(S, a, o) {
      const { g, v, c } = S;
      flat(v, 0.003, -S.t * 1.8, () => {
        g.globalCompositeOperation = "screen";
        g.lineCap = "round";
        for (let j = 0; j < 6; j++) {
          g.globalAlpha = 0.75 * a;
          g.strokeStyle = tone(S, [c.a, c.b, c.warm][j % 3], o);
          g.beginPath();
          for (let i = 0; i <= 40; i++) {
            const r = (0.96 * i) / 40,
              b = (j / 6) * TAU + r * 4.2;
            g.lineTo(Math.cos(b) * r, Math.sin(b) * r);
          }
          g.lineWidth = 0.022;
          g.stroke();
          g.strokeStyle = "#ffffff";
          g.lineWidth = 0.005;
          g.stroke();
        }
      });
    },
  },
  shout: {
    front(S, a, o) {
      const { g, v, c, hero } = S,
        X = v.X(hero.x),
        Y = v.Y(0.16, hero.z);
      add(g, () => {
        for (let j = 0; j < 6; j++) {
          const u = wrap(S.t * 1.3 + j / 6, 1);
          g.globalAlpha = a * (1 - u);
          g.strokeStyle = tone(S, j % 2 ? c.a : c.warm, o);
          g.lineWidth = v.k * 0.022 * (1 - u) + 1;
          for (const s of [0, Math.PI]) {
            g.beginPath();
            for (let i = 0; i <= 14; i++) {
              const b = s + (i / 14 - 0.5) * 1.5,
                r = v.k * (0.1 + 1.0 * u) * (1 + 0.045 * (i % 2 ? 1 : -1));
              g.lineTo(X + Math.cos(b) * r, Y + Math.sin(b) * r * 0.85);
            }
            g.stroke();
          }
        }
      });
    },
  },
  fall: {
    over(S, a) {
      // Everything rushes up, so we must be falling.
      const { g, W, H, t } = S;
      g.strokeStyle = "#ffffff";
      for (let j = 0; j < 46; j++) {
        const u = wrap(1 - t * (0.9 + 0.7 * hash(j)) + hash(j * 3), 1),
          x = W * hash(j * 7),
          y = H * (1.2 * u - 0.1),
          l = H * (0.06 + 0.1 * hash(j * 5));
        g.globalAlpha = 0.36 * a * Math.sin(Math.PI * u);
        g.lineWidth = 1 + S.layout.k * 0.005 * hash(j);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + l);
        g.stroke();
      }
      g.globalAlpha = 1;
      edge(S, "#05040c", 0.5 * a, W / 2, H / 2, 0.5, 1.8);
    },
  },
  rise: {
    front(S, a) {
      const { g, v, c } = S;
      add(g, () => {
        const m = g.createLinearGradient(0, v.Y(1.6, 0), 0, v.Y(0, 0));
        m.addColorStop(0, fade(c.b, 0));
        m.addColorStop(1, fade(light(c.b, 0.4), 0.5 * a));
        g.fillStyle = m;
        g.beginPath();
        g.ellipse(
          v.X(0),
          v.Y(0, 0),
          v.k * 0.5,
          v.k * 0.5 * v.sp,
          0,
          0,
          Math.PI,
        );
        g.lineTo(v.X(-0.34), v.Y(1.7, 0));
        g.lineTo(v.X(0.34), v.Y(1.7, 0));
        g.fill();
        riseOf(S, a, 50, 0.3, (x, y, j, u, b) => {
          g.globalAlpha = b;
          g.fillStyle = j % 2 ? "#ffffff" : c.b;
          g.fillRect(x, y, Math.max(1, v.k * 0.006), v.k * 0.07);
        });
      });
    },
  },
  glitch: {
    over(S, a, o) {
      const { g, W, H, t } = S,
        n = Math.floor(t * 9),
        on = o.loop ? hash(Math.floor(t * 1.4)) < 0.4 : true;
      if (!on) return;
      for (let j = 0; j < 11; j++) {
        const y = Math.floor(hash(n * 7 + j) * H),
          h = Math.max(2, Math.floor(H * 0.03 * hash(n * 3 + j)));
        g.drawImage(
          g.canvas,
          0,
          y,
          W,
          h,
          (hash(n * 11 + j) - 0.5) * W * 0.16 * a,
          y,
          W,
          h,
        );
        g.globalAlpha = 0.4 * a;
        g.fillStyle = j % 2 ? S.c.a : S.c.b;
        g.fillRect(
          (hash(n * 5 + j) - 0.2) * W,
          y,
          W * 0.25 * hash(j + n),
          Math.max(2, h * 0.3),
        );
        g.globalAlpha = 1;
      }
    },
  },
  scan: {
    over(S, a) {
      const { g, W, H, t } = S;
      g.globalAlpha = 0.17 * a;
      g.fillStyle = "#000000";
      const step = Math.max(3, Math.round(H / 420));
      for (let y = 0; y < H; y += step * 2) g.fillRect(0, y, W, step);
      const y = wrap(t * 0.22, 1) * H * 1.3 - H * 0.15,
        m = g.createLinearGradient(0, y - H * 0.1, 0, y + H * 0.1);
      m.addColorStop(0, "#ffffff00");
      m.addColorStop(0.5, "#cfe4ff");
      m.addColorStop(1, "#ffffff00");
      g.globalAlpha = 0.34 * a;
      g.fillStyle = m;
      g.fillRect(0, y - H * 0.1, W, H * 0.2);
      g.globalAlpha = 1;
      edge(S, "#000308", 0.6 * a, W / 2, H / 2, 0.8, 1.9);
    },
  },
  scratch: {
    base(S, a) {
      const { g, v } = S,
        wob = Math.sin(S.beat * TAU) * 0.5;
      flat(v, 0.004, wob, () => {
        g.globalCompositeOperation = "screen";
        g.lineCap = "round";
        for (let j = 0; j < 30; j++) {
          const r = 0.2 + 0.77 * hash(j * 3),
            b = hash(j * 7) * TAU,
            l = (0.2 + 0.7 * hash(j * 5)) * (0.4 + Math.abs(wob));
          g.globalAlpha = a * (0.3 + 0.6 * hash(j * 11));
          g.strokeStyle = j % 4 ? "#ffffff" : S.c.a;
          g.lineWidth = 0.004 + 0.007 * hash(j);
          g.beginPath();
          g.arc(0, 0, r, b, b + l);
          g.stroke();
        }
      });
    },
  },
  flashes: {
    over(S, a) {
      const { g, W, H, v } = S,
        n = Math.floor(S.t * 1.6),
        q = spark(S, 0.9, 2) * a;
      if (q < 0.04) return;
      add(g, () => {
        for (let j = 0; j < 3; j++) {
          const x = W * hash(n * 7 + j),
            y = H * (0.1 + 0.55 * hash(n * 3 + j));
          glow(g, "#ffffff", x, y, v.k * 0.5, v.k * 0.5, q);
          glow(g, "#ffffff", x, y, v.k * 1.1, v.k * 0.04, q, 0);
        }
      });
    },
  },
  clock: {
    base(S, a) {
      // The record becomes a clock face, and time runs.
      const { g, v, c } = S;
      flat(v, 0.004, 0, () => {
        g.globalCompositeOperation = "screen";
        g.lineCap = "round";
        g.strokeStyle = light(c.warm, 0.4);
        for (let j = 0; j < 60; j++) {
          const b = (j / 60) * TAU,
            big = j % 5 === 0;
          g.globalAlpha = a * (big ? 1 : 0.5);
          g.lineWidth = big ? 0.02 : 0.007;
          g.beginPath();
          g.moveTo(
            Math.cos(b) * (big ? 0.84 : 0.9),
            Math.sin(b) * (big ? 0.84 : 0.9),
          );
          g.lineTo(Math.cos(b) * 0.95, Math.sin(b) * 0.95);
          g.stroke();
        }
        for (const [b, l, w] of [
          [S.beat * TAU * 0.02, 0.46, 0.036],
          [S.beat * TAU * 0.14, 0.74, 0.022],
        ]) {
          g.globalAlpha = 0.95 * a;
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(Math.cos(b) * l, Math.sin(b) * l);
          g.stroke();
        }
      });
    },
  },
  lighthouse: {
    front(S, a) {
      const { g, v, t } = S,
        X = v.X(0),
        Y = v.Y(0.45, 0);
      add(g, () => {
        for (const s of [0, Math.PI]) {
          const b = t * 0.9 + s,
            ex = X + Math.cos(b) * 1.8 * v.k,
            ey = Y + Math.sin(b) * 1.8 * v.k * v.sp * 0.6,
            m = g.createLinearGradient(X, Y, ex, ey);
          m.addColorStop(0, fade("#fff3cc", 0.8 * a));
          m.addColorStop(1, fade("#fff3cc", 0));
          g.fillStyle = m;
          g.beginPath();
          g.moveTo(X, Y);
          g.lineTo(ex - Math.sin(b) * 0.2 * v.k, ey + Math.cos(b) * 0.2 * v.k);
          g.lineTo(ex + Math.sin(b) * 0.2 * v.k, ey - Math.cos(b) * 0.2 * v.k);
          g.fill();
        }
        glow(g, "#fff3cc", X, Y, v.k * 0.3, v.k * 0.3, a);
      });
    },
  },
};
function ribbons(S, a) {
  const { g, v, t, c, W } = S,
    y0 = Math.max(v.Y(0.62, -1.1), v.k * 0.42);
  add(g, () => {
    for (let q = 0; q < 3; q++) {
      const color = [c.b, "#6affb0", c.a][q],
        n = 42;
      for (let j = 0; j < n; j++) {
        const u = j / (n - 1),
          x = W * (u * 1.2 - 0.1),
          y =
            y0 +
            v.k *
              (0.16 * q -
                0.2 +
                0.14 * Math.sin(u * 5 + t * 0.5 + q * 2) +
                0.07 * Math.sin(u * 13 - t * 0.7)),
          h = v.k * (0.5 + 0.22 * Math.sin(u * 9 + t * 0.9 + q)),
          al =
            a *
            0.42 *
            (0.5 + 0.5 * Math.sin(u * 17 + t * 1.3 + q * 3)) *
            Math.sin(Math.PI * u);
        g.globalAlpha = clamp(al * (0.8 + 0.4 * S.voice));
        g.drawImage(soft(color), x - W * 0.036, y - h, W * 0.072, h * 1.5);
      }
    }
  });
}
void tube;
