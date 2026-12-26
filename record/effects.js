// Light and air over the diorama. Each entry can draw on the ground before the
// town (base), between the houses (among) or over everything (over). Picked ones
// follow the music. Some words call one up for a moment on their own.
import {
  TAU,
  ball,
  blend,
  clamp,
  ease,
  fade,
  flat,
  glow,
  hash,
  keep,
  light,
  mix,
  pool,
  soft,
  surface,
  wrap,
} from "./space.js";
import { dancer } from "./pieces.js";
import { burst, fireworks } from "./weathering.js";
import { reach } from "./vinyl.js";

const big = (S) => clamp(0.25 + 0.55 * S.level + 0.5 * S.drop);
export const effects = {
  Shockwaves: {
    note: "rings run out with the kick",
    fits: "Party Hype Hard Night",
    base(S) {
      const { g, v, c, song } = S;
      flat(v, 0.002, 0, () => {
        g.globalCompositeOperation = "lighter";
        const now = Math.floor(S.beat);
        for (let j = 0; j < 3; j++) {
          const u = (S.beat - now + j) / 2.4;
          if (u >= 1 || now - j < 0) continue;
          ring(g, c.a, u, big(S) * (0.35 + 0.65 * song.partLevel(S.t)) * 0.55);
        }
      });
    },
  },
  Equalizer: {
    note: "bars stand round the rim",
    fits: "Party Hype",
    among(S, push) {
      const { v, c, g } = S,
        n = 72;
      for (let half = 0; half < 2; half++)
        push(half ? 0.62 : -0.62, () => {
          g.globalCompositeOperation = "lighter";
          for (let j = 0; j < n; j++) {
            const a = (j / n) * TAU + v.turn,
              z = Math.sin(a) * 0.972;
            if (z >= 0 !== !!half) continue;
            const b =
                S.bands[Math.floor(Math.abs((((j / n) * 2) % 2) - 1) * 31)],
              h = (0.015 + 0.2 * b * mix(1, 0.4, half)) * v.k * v.cp,
              X = v.X(Math.cos(a) * 0.972),
              Y = v.Y(0, z),
              w = v.k * 0.026;
            g.globalAlpha = 0.35 + 0.55 * b;
            g.fillStyle = blend(c.b, c.a, b);
            g.fillRect(X - w / 2, Y - h, w, h);
            g.globalAlpha = 0.9 * b;
            g.fillStyle = "#ffffff";
            g.fillRect(X - w / 2, Y - h, w, Math.max(1, v.k * 0.004));
          }
          g.globalAlpha = 1;
          g.globalCompositeOperation = "source-over";
        });
    },
  },
  "Light Trails": {
    note: "the traveller leaves a line of light",
    fits: "Night Party Wonder",
    base(S) {
      const { g, v, c, way } = S;
      if (S.s <= 0) return;
      flat(v, 0.004, v.turn, () => {
        g.globalCompositeOperation = "lighter";
        g.lineCap = "round";
        const n = way.points.length - 1,
          end = Math.floor(S.s * n),
          len = Math.floor(70 + 60 * S.level);
        for (const [off, tone] of [
          [-0.02, c.a],
          [0.02, c.b],
        ])
          for (let i = Math.max(0, end - len); i < end; i += 5) {
            const f = 1 - (end - i) / len;
            g.globalAlpha = f * (0.5 + 0.5 * S.kick);
            g.strokeStyle = tone;
            g.lineWidth = 0.014 * f + 0.002;
            g.beginPath();
            for (let j = i; j <= Math.min(end, i + 5); j++) {
              const p = way.points[j],
                r = p.r + off + 0.008 * Math.sin(j * 0.3);
              g.lineTo(Math.cos(p.a) * r, Math.sin(p.a) * r);
            }
            g.stroke();
          }
      });
    },
  },
  "Glow Grooves": {
    note: "the grooves burn with the sound",
    fits: "Wonder Party Sad",
  },
  Lasers: {
    note: "beams sweep out of the middle",
    fits: "Party",
    over(S) {
      const { g, v, c } = S,
        a = big(S),
        n = 10;
      g.globalCompositeOperation = "lighter";
      const X = v.X(0),
        Y = v.Y(0.12, -0.1);
      for (let j = 0; j < n; j++) {
        const step = Math.floor(S.beat / 2),
          fan = (j / (n - 1) - 0.5) * (1.6 + 0.8 * hash(step)),
          b =
            -Math.PI / 2 +
            fan +
            0.3 *
              Math.sin(S.beat * Math.PI * 0.25 + j * 0.4) *
              (step % 2 ? 1 : -1),
          l = 2.6 * v.k,
          tone = [c.a, c.b, c.warm][(j + step) % 3];
        const m = g.createLinearGradient(
          X,
          Y,
          X + Math.cos(b) * l,
          Y + Math.sin(b) * l,
        );
        m.addColorStop(0, fade(light(tone, 0.5), 0.9));
        m.addColorStop(1, fade(tone, 0));
        g.strokeStyle = m;
        g.globalAlpha =
          a * (0.3 + 0.7 * S.kick) * ((j + Math.floor(S.beat)) % 3 ? 0.75 : 1);
        for (const w of [0.016, 0.005]) {
          g.lineWidth = w * v.k;
          g.beginPath();
          g.moveTo(X, Y);
          g.lineTo(X + Math.cos(b) * l, Y + Math.sin(b) * l);
          g.stroke();
        }
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
    },
  },
  Searchlights: {
    note: "two beams look for something in the sky",
    fits: "Hype Party",
    behind(S) {
      const { g, v } = S;
      const s = keep("search", () => {
        const q = surface(80, 256),
          p = q.getContext("2d"),
          m = p.createLinearGradient(0, 256, 0, 0);
        m.addColorStop(0, "#ffffffb0");
        m.addColorStop(1, "#ffffff00");
        p.fillStyle = m;
        p.beginPath();
        p.moveTo(37, 256);
        p.lineTo(0, 0);
        p.lineTo(80, 0);
        p.lineTo(43, 256);
        p.fill();
        return q;
      });
      g.globalCompositeOperation = "lighter";
      for (let j = 0; j < 3; j++) {
        g.save();
        g.translate(v.X(-0.8 + j * 0.72), v.Y(0, -1.1));
        g.rotate(0.5 * Math.sin(S.t * (0.35 + 0.1 * j) + j * 2.2));
        g.globalAlpha = (0.16 + 0.2 * big(S)) * (0.8 + 0.3 * S.kick);
        g.drawImage(s, -0.28 * v.k, -2.2 * v.k, 0.56 * v.k, 2.2 * v.k);
        g.restore();
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
    },
  },
  Strobe: {
    note: "white hits on the drop, never faster than three a second",
    fits: "Party Hard",
    over(S) {
      // Slow enough to be safe for people who react to flashing light.
      const every = Math.max(1, Math.ceil(0.36 / S.song.beat)),
        n = Math.floor(S.beat / every),
        age = (S.beat - n * every) * S.song.beat,
        a = S.drop * Math.exp(-age * 13) * 0.42;
      if (a < 0.01) return;
      S.g.globalAlpha = a;
      S.g.fillStyle = light(S.c.a, 0.82);
      S.g.fillRect(-S.W, -S.H, 3 * S.W, 3 * S.H);
      S.g.globalAlpha = 1;
    },
  },
  Fireworks: {
    note: "bursts over the skyline",
    fits: "Hype",
    behind: (S) => fireworks(S, 0.5 + 0.5 * S.drop),
  },
  Sparkles: {
    note: "hi-hats scatter glitter",
    fits: "Love Wonder Night",
    over(S) {
      const { g, v, c, t } = S;
      for (let j = 0; j < 46; j++) {
        const q = t * (0.7 + 0.6 * hash(j)) + hash(j * 3),
          n = Math.floor(q),
          u = q - n,
          a = hash(j * 7 + n) * TAU,
          r = Math.sqrt(hash(j * 11 + n)) * 0.95,
          x = Math.cos(a) * r,
          z = Math.sin(a) * r,
          s = Math.sin(Math.PI * u) * (0.35 + 0.65 * S.hat);
        star(
          g,
          v.X(x),
          v.Y(0.04 + 0.2 * u * hash(j), z),
          v.k * 0.03 * s,
          [c.a, c.b, "#ffffff"][j % 3],
          s,
        );
      }
    },
  },
  Hearts: {
    note: "they rise from the grooves",
    fits: "Love",
    over: (S) => hearts(S, 0.55 + 0.3 * S.level),
  },
  "Music Notes": {
    note: "notes float off the needle",
    fits: "Chill Love",
    over(S) {
      const { g, v, c, t } = S;
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let j = 0; j < 14; j++) {
        const u = wrap(t * 0.16 + j / 14, 1),
          a = j * 2.4,
          x = 0.62 + 0.3 * Math.cos(a) * u - 0.7 * u * hash(j),
          y = 0.1 + 0.85 * u;
        g.globalAlpha = Math.sin(Math.PI * u) * 0.9;
        g.fillStyle = [c.a, c.b, c.warm][j % 3];
        note(
          g,
          v.X(x) + v.k * 0.03 * Math.sin(t * 2 + j),
          v.Y(y, 0.05),
          v.k * (0.055 + 0.02 * S.kick),
          j % 2,
        );
      }
      g.globalAlpha = 1;
    },
  },
  Crowd: {
    note: "small fans jump along the front edge",
    fits: "Party Hype",
    front(S) {
      const { v } = S,
        n = 40;
      for (let row = 0; row < 2; row++)
        for (let j = 0; j < n; j++) {
          const x = mix(
              reach.l + 0.05,
              reach.r - 0.05,
              (j + 0.5 * row + 0.3 * hash(j)) / n,
            ),
            z = 1.1 + row * 0.055 - 0.02 * hash(j * 3),
            // Everyone has their own idea of the beat, though not by much.
            up =
              Math.abs(Math.sin(Math.PI * (S.beat + 0.1 * hash(j * 7 + row)))) *
              (0.015 + 0.05 * big(S));
          if (Math.hypot(x, z) < 1.09) continue;
          dancer(S, x, z, 0.075, reach.y + up, j * 7 + row * 3);
        }
      void v;
    },
  },
  "Stage Smoke": {
    note: "low fog that catches the light",
    fits: "Hard Hype Sad",
    over(S) {
      const { g, v, c, t } = S;
      for (let j = 0; j < 14; j++) {
        const x = wrap(hash(j * 3) * 3 + t * (0.05 + 0.04 * hash(j)), 3) - 1.5,
          z = -0.7 + 1.8 * hash(j * 7),
          s = (0.4 + 0.3 * hash(j * 5)) * v.k;
        g.globalAlpha = 0.13 * clamp(1.7 - Math.abs(x)) * (0.7 + 0.5 * S.bass);
        g.drawImage(
          soft(blend("#d9d6ea", [c.a, c.b][j & 1], 0.45)),
          v.X(x) - s,
          v.Y(0.05, z) - s * 0.36,
          2 * s,
          0.72 * s,
        );
      }
      g.globalAlpha = 1;
    },
  },
  "Disco Dots": {
    note: "spots of light wander over everything",
    fits: "Party",
    over(S) {
      const { v, c, t } = S;
      for (let j = 0; j < 40; j++) {
        const a = j * 2.399 + t * 0.35,
          r = 0.15 + 1.1 * ((j * 0.618) % 1);
        pool(
          v,
          [c.a, c.b, c.warm, "#ffffff"][j % 4],
          Math.cos(a) * r,
          Math.sin(a) * r,
          0.07,
          // Newer scenes are fuller, so the spots have to be brighter.
          (S.kept ? 0.75 : 0.35) * (0.5 + 0.6 * S.kick),
        );
      }
    },
  },
  Bubbles: {
    note: "they wobble up and pop",
    fits: "Chill Wonder",
    over(S) {
      const { g, v, t, c } = S;
      for (let j = 0; j < 22; j++) {
        const u = wrap(t * (0.09 + 0.05 * hash(j)) + hash(j * 3), 1),
          x = (hash(j * 7) - 0.5) * 1.8 + 0.05 * Math.sin(t + j),
          r = v.k * (0.015 + 0.035 * hash(j * 11));
        const X = v.X(x),
          Y = v.Y(1.3 * u, (hash(j * 5) - 0.5) * 1.2);
        g.globalAlpha = 0.55 * Math.sin(Math.PI * u);
        g.strokeStyle = j % 2 ? light(c.b, 0.5) : light(c.a, 0.5);
        g.lineWidth = Math.max(1, r * 0.1);
        g.beginPath();
        g.arc(X, Y, r, 0, TAU);
        g.stroke();
        g.fillStyle = "#ffffff";
        g.beginPath();
        g.arc(X - r * 0.35, Y - r * 0.35, r * 0.16, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;
    },
  },
  Shake: { note: "drops rattle the table", fits: "Hard Hype" },
};
function ring(g, color, u, a) {
  const r = 0.06 + 0.93 * u;
  g.lineWidth = 0.05 * (1 - u) + 0.006;
  g.strokeStyle = color;
  g.globalAlpha = clamp(a * (1 - u) ** 1.4);
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.stroke();
  g.strokeStyle = "#ffffff";
  g.lineWidth = 0.005;
  g.stroke();
}
function star(g, x, y, r, color, a) {
  if (r < 0.6) return;
  g.globalAlpha = clamp(a);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y);
  g.quadraticCurveTo(x, y, x, y - r);
  g.fill();
  g.globalAlpha = 1;
}
function note(g, x, y, s, pair) {
  g.beginPath();
  g.ellipse(x - s * 0.3, y + s * 0.5, s * 0.28, s * 0.2, -0.4, 0, TAU);
  g.fill();
  g.fillRect(x - s * 0.08, y - s * 0.7, s * 0.1, s * 1.2);
  if (pair) {
    g.beginPath();
    g.ellipse(x + s * 0.55, y + s * 0.38, s * 0.28, s * 0.2, -0.4, 0, TAU);
    g.fill();
    g.fillRect(x + s * 0.77, y - s * 0.82, s * 0.1, s * 1.2);
    g.fillRect(x - s * 0.08, y - s * 0.78, s * 0.95, s * 0.2);
  } else g.fillRect(x - s * 0.08, y - s * 0.7, s * 0.4, s * 0.18);
}
export function heart(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(
    x - s * 1.5,
    y - s * 0.1,
    x - s * 0.75,
    y - s * 1.1,
    x,
    y - s * 0.35,
  );
  g.bezierCurveTo(
    x + s * 0.75,
    y - s * 1.1,
    x + s * 1.5,
    y - s * 0.1,
    x,
    y + s * 0.9,
  );
  g.fill();
}
function hearts(S, a) {
  const { g, v, t, c, hero } = S;
  for (let j = 0; j < 20; j++) {
    const u = wrap(t * (0.2 + 0.08 * hash(j)) + hash(j * 3), 1),
      home = j % 2,
      x =
        (home ? 0 : hero.x) +
        (hash(j * 7) - 0.5) * (home ? 0.5 : 0.3) * (0.4 + u),
      y = 0.08 + 0.75 * u;
    const X = v.X(x) + v.k * 0.03 * Math.sin(t * 2.4 + j),
      Y = v.Y(y, home ? 0 : hero.z),
      s = v.k * (0.013 + 0.016 * hash(j * 11)) * (1 + 0.4 * S.kick);
    g.globalAlpha = clamp(a * Math.sin(Math.PI * u) * 1.2);
    g.fillStyle = j % 3 ? c.a : light(c.a, 0.45);
    heart(g, X, Y, s);
    glow(g, c.a, X, Y, s * 3.4, s * 3.4, a * 0.4 * Math.sin(Math.PI * u));
  }
  g.globalAlpha = 1;
}
const picked = (S) => S.fxNow.map((n) => effects[n]).filter(Boolean);
export const effectsBehind = (S) => picked(S).forEach((e) => e.behind?.(S));
export function effectsBase(S) {
  picked(S).forEach((e) => e.base?.(S));
  // Words and drops send their own ring down the grooves.
  const { g, v, c, t, song } = S;
  const hits = [...song.acts.recent("boom", t, 1.1).map((a) => t - a.t)];
  if (S.dropAge < 1.4) hits.push(S.dropAge, S.dropAge - 0.12);
  if (hits.length)
    flat(v, 0.002, 0, () => {
      g.globalCompositeOperation = "lighter";
      for (const h of hits) if (h > 0) ring(g, c.a, clamp(h / 1.1), 1);
    });
  const sea = S.act("ocean");
  if (sea > 0.02)
    flat(v, 0.002, 0, () => {
      for (let j = 0; j < 5; j++)
        ring(g, c.b, wrap(t * 0.35 + j / 5, 1), sea * 0.35);
    });
}
export const effectsAmong = (S, push) =>
  picked(S).forEach((e) => e.among?.(S, push));
export const effectsFront = (S) => picked(S).forEach((e) => e.front?.(S));
export function effectsOver(S) {
  picked(S).forEach((e) => e.over?.(S));
  const { g, v, c, t, song } = S;
  if (!S.fx("Hearts") && S.act("love") > 0.02) hearts(S, S.act("love"));
  // Time: a bright hand sweeps over the record.
  const time = S.act("time");
  if (time > 0.02)
    flat(v, 0.01, S.beat * TAU * 0.125, () => {
      const m = g.createConicGradient?.(0, 0, 0);
      if (!m) return;
      m.addColorStop(0, fade(light(c.warm, 0.3), 0));
      m.addColorStop(0.14, fade(light(c.warm, 0.3), 0.36 * time));
      m.addColorStop(0.142, fade(c.warm, 0));
      m.addColorStop(1, fade(c.warm, 0));
      g.globalCompositeOperation = "lighter";
      g.fillStyle = m;
      g.beginPath();
      g.arc(0, 0, 0.99, 0, TAU);
      g.fill();
    });
  for (const a of song.acts.recent("glow", t, 1.6)) {
    const u = (t - a.t) / 1.6;
    glow(
      g,
      light(c.a, 0.3),
      v.X(S.hero.x),
      v.Y(0.05, S.hero.z),
      v.k * (0.15 + 0.5 * u),
      v.k * (0.15 + 0.4 * u),
      0.7 * (1 - u) ** 2,
      0,
    );
  }
  for (const a of song.acts.recent("party", t, 1.5)) {
    const seed = Math.floor(a.t * 100);
    burst(
      S,
      v.X(-0.3 + 0.6 * hash(seed)),
      v.Y(0.75, -0.5),
      v.k * 0.5,
      (t - a.t) / 1.5,
      [c.warm, c.a, c.b],
      seed,
    );
  }
  // Fires catch along the road.
  const fire = S.act("fire");
  if (fire > 0.02)
    for (let j = 0; j < 10; j++) {
      const p = S.spot(clamp(S.s - 0.02 - j * 0.045));
      if (S.s - j * 0.045 < 0.03) break;
      flame(S, p.x, p.z, 0, 0.05 + 0.03 * hash(j), fire, j);
    }
}
export function flame(S, x, z, y, size, a, seed = 0) {
  const { g, v, t } = S;
  for (let j = 0; j < 7; j++) {
    const u = wrap(t * (1.1 + 0.5 * hash(j + seed)) + hash(j * 3 + seed), 1),
      X = v.X(
        x +
          size * 0.3 * Math.sin(t * 7 + j * 2 + seed) * u +
          (hash(j * 5 + seed) - 0.5) * size * 0.5,
      ),
      Y = v.Y(y + size * 1.5 * u, z),
      r = v.k * size * (0.75 - 0.55 * u);
    glow(
      g,
      u < 0.35 ? "#ffd98a" : u < 0.7 ? "#ff8a2e" : "#e2431e",
      X,
      Y,
      r,
      r * 1.25,
      a * (1 - u) * 0.95,
      0,
    );
  }
}
export { ball, ease };
