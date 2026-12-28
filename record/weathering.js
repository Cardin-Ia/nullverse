// Weather for the small world. The drops and flakes in the air are the Studio's
// own. What they do when they land belongs here: rings on the grooves, snow that
// stays, petals that lie about.
import { weather as falling } from "../weather.js";
import {
  TAU,
  blend,
  clamp,
  ease,
  fade,
  flat,
  glow,
  hash,
  light,
  mix,
  shelf,
  soft,
  stream,
  surface,
  wrap,
} from "./space.js";

const night = (S) => 0.25 + 0.75 * S.c.night;
// air: which of the Studio's weathers fills the air, and how thick. back is
// painted on the wall side, land on the record.
export const skies = {
  None: { note: "clear", back: null },
  Rain: {
    note: "rings spread on the grooves",
    fits: "Sad Night",
    air: ["Rain", 0.6],
    wet: 1,
    land: ripples,
  },
  Storm: {
    note: "lightning over the city, wind and rain",
    fits: "Hard Sad",
    air: ["Thunderstorm", 0.9],
    wet: 1,
    land: (S, a) => (ripples(S, a), mist(S, a * 0.8)),
    back: lightning,
  },
  Snow: {
    note: "it settles on roofs and grooves",
    fits: "Wonder",
    air: ["Snow", 0.7],
    snow: 1,
  },
  Fog: {
    note: "mist slides between the houses",
    fits: "Hard Sad",
    air: ["Fog", 0.1],
    land: mist,
  },
  Petals: {
    note: "blossom drifts down and stays",
    fits: "Love",
    air: ["Cherry Blossom", 0.55],
    land: (S, a) => litter(S, a, ["#ffc4dc", "#ff9fc4", "#fff0f6"], 5),
  },
  Leaves: {
    note: "an autumn wind",
    fits: "Chill Sad",
    air: ["Autumn Leaves", 0.5],
    land: (S, a) => litter(S, a, ["#d9772b", "#b8452a", "#e0b04a"], 9),
  },
  Embers: {
    note: "sparks climb out of the dark",
    fits: "Hard Hype",
    air: ["Embers", 1.3],
    land: coals,
  },
  Stars: {
    note: "a clear sky full of them",
    fits: "Wonder Love",
    air: ["Stardust", 0.42],
    back: starfield,
    land: twinkles,
  },
  "Shooting Stars": {
    note: "make a wish",
    fits: "Wonder Love",
    air: ["Shooting Stars", 0.3],
    back: (S, a) => (starfield(S, a * 0.7), meteors(S, a)),
    land: twinkles,
  },
  Aurora: { note: "curtains of light", fits: "Wonder", back: aurora },
  Confetti: {
    note: "for the big moment",
    fits: "Party",
    air: ["Confetti", 0.6],
    land: (S, a) => litter(S, a, [S.c.a, S.c.b, S.c.warm, "#ffffff"], 13),
  },
  Fireworks: {
    note: "they burst on the beat",
    fits: "Hype Party",
    back: fireworks,
    land: blooms,
  },
  Fireflies: {
    note: "slow green lights",
    fits: "Chill Wonder",
    air: ["Fireflies", 1.3],
  },
  "Dust Motes": {
    note: "specks in warm light",
    fits: "Chill Love",
    air: ["Dust Motes", 1.5],
  },
};
// Words bring their own weather for a while, whatever was picked.
const called = {
  rain: "Rain",
  storm: "Storm",
  snow: "Snow",
  bloom: "Petals",
  stars: "Stars",
  party: "Confetti",
  smoke: "Fog",
  fire: "Embers",
};
export function skyNow(S) {
  const list = new Map(),
    f = ease((S.t - S.part.from) / 2.2),
    swell =
      (S.part.type === "drop" ? 1 : 0.55 + 0.45 * S.level) *
      ease((S.t - S.song.open) / 3);
  // The sky changes with the part of the song, one weather over the other.
  const add = (name, a) => {
    if (name && name !== "None" && skies[name] && a > 0.01)
      list.set(name, Math.min(1, (list.get(name) ?? 0) + a * swell));
  };
  add(S.weather, f);
  add(S.before, 1 - f);
  for (const [act, name] of Object.entries(called)) {
    const a = S.act(act);
    if (a > 0.02) list.set(name, Math.max(list.get(name) ?? 0, a * 0.9));
  }
  return [...list];
}
// How white the world is by now.
export function coverOf(S) {
  const long = clamp(
    (S.t - S.song.opened) / Math.min(40, S.song.duration * 0.4),
  );
  let most = S.set.snowy ?? 0;
  if (S.weather === "Snow") most = Math.max(most, 0.2 + 0.8 * long);
  return clamp(Math.max(most, 0.8 * S.act("snow")));
}
// Fog is drawn small and laid over the picture together with the glow.
export function fogLight(S, g, w, h) {
  const s = w / 1080,
    fog = soft("#93a6c4");
  g.globalCompositeOperation = "screen";
  for (const [name, a] of S.skies) {
    if (skies[name].air?.[0] !== "Fog") continue;
    for (let j = 0; j < 11; j++) {
      const r = (330 + hash(j * 3) * 330) * s,
        x =
          (wrap(hash(j * 7) * 1900 + S.t * 30 * (0.5 + hash(j)), 1900) - 420) *
          s,
        // It lies behind the town and in front of it, never on it.
        back = S.v.Y(0.1, -1) * (h / S.H) - r * 0.55,
        y =
          (j % 4 === 3
            ? S.v.Y(0, 1.05) * (h / S.H) + r * 0.95
            : back * (0.35 + 0.65 * hash(j * 13))) +
          Math.sin(S.t * 0.3 + j) * 30 * s;
      g.globalAlpha = clamp(
        0.5 * a * (S.set.haze ?? 1) * (0.6 + 0.4 * Math.sin(S.t * 0.4 + j * 2)),
      );
      g.drawImage(fog, x - r, y - r, 2 * r, 2 * r);
    }
  }
  g.globalAlpha = 1;
}
function blow(S, g, kind, W, H, a) {
  const s = W / 1080;
  g.scale(s, s);
  falling(
    g,
    kind.air[0],
    {
      t: S.t,
      top: 0,
      h: Math.min(1920, H / s),
      dense:
        kind.air[1] *
        (0.7 + 0.5 * S.level) *
        (S.layout.wide ? 0.7 : 1) *
        (S.lean ? 0.55 : 1) *
        // It thins out drop by drop, which costs less than fading it as a whole.
        (S.live ? clamp(a) : 1),
      level: S.live ? 1 : clamp(a),
      palette: [S.c.a, S.c.warm, S.c.b, S.c.wall],
      hit: S.kick * 0.8,
      beat: S.beat,
      beatLength: S.song.beat,
      front: false,
    },
    0,
    1,
  );
}
export function sky(S, front) {
  const { g, W, H } = S;
  for (const [name, a] of S.skies) {
    const kind = skies[name];
    if (!front) {
      kind.back?.(S, a);
      continue;
    }
    if (!kind.air || (S.glows && kind.air[0] === "Fog")) continue;
    g.save();
    blow(S, g, kind, W, H, a);
    g.restore();
  }
}
export function ground(S) {
  if (S.cover > 0.02) snowed(S);
  if (S.wet > 0.02) wet(S);
  for (const [name, a] of S.skies) skies[name].land?.(S, a);
}
// Streaks that end in the rings below.
export function among(S, push) {
  if (S.wet < 0.05) return;
  const { g, v, t } = S;
  push(0.9, () => {
    g.strokeStyle = "#cfe2ff";
    g.lineWidth = Math.max(0.7, v.k * 0.003);
    for (let j = 0; j < 34; j++) {
      const n = Math.floor(t * 2.2 + hash(j * 3)),
        u = wrap(t * 2.2 + hash(j * 3), 1);
      if (u > 0.16) continue;
      const r = Math.sqrt(hash(j * 17 + n * 5)) * 0.95,
        a = hash(j * 23 + n * 11) * TAU,
        X = v.X(Math.cos(a) * r),
        Y = v.Y(0, Math.sin(a) * r),
        up = (1 - u / 0.16) * 0.5 * v.k;
      g.globalAlpha = 0.5 * S.wet;
      g.beginPath();
      g.moveTo(X + up * 0.05, Y - up);
      g.lineTo(X + up * 0.05 * 0.7, Y - up - 0.1 * v.k);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}
function wet(S) {
  // The grooves turn to mirrors.
  const { g, v, c } = S;
  g.globalCompositeOperation = "lighter";
  g.globalAlpha = 0.1 * S.wet;
  g.drawImage(
    soft(light(c.shelf, 0.3)),
    v.X(-1),
    v.Y(0, -1),
    2 * v.k,
    2 * v.k * v.sp,
  );
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
}
function ripples(S, a) {
  const { g, v, t } = S;
  flat(v, 0.001, v.yaw, () => {
    for (let j = 0; j < (S.lean ? 26 : 54); j++) {
      const q = t * 1.1 + hash(j * 3),
        n = Math.floor(q),
        u = q - n,
        r = Math.sqrt(hash(j * 17 + n * 5)) * 0.95,
        b = hash(j * 23 + n * 11) * TAU;
      g.strokeStyle = "#d8e8ff";
      g.globalAlpha = 0.5 * a * (1 - u) ** 1.6;
      g.lineWidth = 0.0045 * (1 - u * 0.6);
      for (const s of [1, 0.55]) {
        g.beginPath();
        g.arc(Math.cos(b) * r, Math.sin(b) * r, 0.055 * u * s + 0.003, 0, TAU);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  });
}
function snowed(S) {
  const { g, v, cover } = S,
    R = 420;
  const white = shelf(S.live ? "snow round" : "snow", () => {
    const q = surface(2 * R, 2 * R),
      p = q.getContext("2d"),
      r = stream(12);
    for (let j = 0; j < 1500; j++) {
      const a = r() * TAU,
        d = Math.sqrt(r()) * R * 0.99,
        s = 4 + 26 * r() ** 2;
      p.globalAlpha = 0.12 + 0.2 * r();
      p.fillStyle = r() > 0.4 ? "#eef4ff" : "#cddcf6";
      p.save();
      p.translate(R + Math.cos(a) * d, R + Math.sin(a) * d);
      p.rotate(a + Math.PI / 2);
      p.beginPath();
      p.ellipse(0, 0, s * 1.7, s * 0.55, 0, 0, TAU);
      p.fill();
      p.restore();
    }
    return q;
  });
  if (S.live && !white.round) {
    const p = white.getContext("2d");
    p.globalCompositeOperation = "destination-in";
    p.globalAlpha = 1;
    p.beginPath();
    p.arc(R, R, R * 0.992, 0, TAU);
    p.fill();
    white.round = true;
  }
  flat(v, 0.001, v.turn, () => {
    g.save();
    if (!S.live) {
      g.beginPath();
      g.arc(0, 0, 0.992, 0, TAU);
      g.clip();
    }
    g.globalAlpha = clamp(cover * 0.85) * S.open * mix(1, 0.62, S.c.night);
    g.drawImage(white, -1, -1, 2, 2);
    g.globalAlpha = 1;
    g.restore();
  });
}
function litter(S, a, tones, seed) {
  const { g, v } = S,
    many =
      (S.lean ? 60 : 150) *
      clamp((S.t - S.song.opened) / Math.min(30, S.song.duration * 0.4));
  flat(v, 0.001, v.turn, () => {
    for (let j = 0; j < many; j++) {
      const r = Math.sqrt(hash(j * 5 + seed)) * 0.97,
        b = hash(j * 9 + seed) * TAU;
      g.globalAlpha = 0.75 * clamp(a * 1.4) * clamp(many - j);
      g.fillStyle = tones[j % tones.length];
      g.save();
      g.translate(Math.cos(b) * r, Math.sin(b) * r);
      g.rotate(hash(j * 13) * TAU);
      g.beginPath();
      g.ellipse(0, 0, 0.0105, 0.006, 0, 0, TAU);
      g.fill();
      g.restore();
    }
    g.globalAlpha = 1;
  });
}
function mist(S, a) {
  const { g, v, t } = S;
  for (let j = 0; j < 12; j++) {
    const x = wrap(hash(j * 3) * 3 + t * (0.03 + 0.03 * hash(j)), 3) - 1.5,
      z = (hash(j * 7) - 0.5) * 1.7,
      s = (0.36 + 0.3 * hash(j * 5)) * v.k;
    g.globalAlpha = 0.2 * a * (S.set.haze ?? 1) * clamp(1.6 - Math.abs(x));
    g.drawImage(
      soft("#c9d2ea"),
      v.X(x) - s,
      v.Y(0.03, z) - s * 0.34,
      2 * s,
      0.68 * s,
    );
  }
  g.globalAlpha = 1;
}
function coals(S, a) {
  const { v, t } = S;
  for (let j = 0; j < 26; j++) {
    const r = Math.sqrt(hash(j * 5)) * 0.95,
      b = hash(j * 9) * TAU + v.turn;
    glow(
      v.g,
      "#ff6a2a",
      v.X(Math.cos(b) * r),
      v.Y(0, Math.sin(b) * r),
      v.k * 0.03,
      v.k * 0.02,
      a * (0.3 + 0.4 * Math.sin(t * 3 + j) + 0.5 * S.kick),
    );
  }
}
function starfield(S, a) {
  const { g, W, t } = S,
    low = S.wallAt(0, -0.35)[1];
  g.fillStyle = "#ffffff";
  for (let j = 0; j < 190; j++) {
    const x = hash(j * 3) * W,
      y = hash(j * 7) ** 1.2 * low,
      s = (0.9 + 2.6 * hash(j * 5) ** 4) * S.layout.u * 1.8,
      tw = 0.5 + 0.5 * Math.sin(t * (1 + 3 * hash(j * 11)) + j);
    g.globalAlpha =
      clamp(a * (0.25 + 0.6 * tw + 0.4 * S.hat * hash(j))) * night(S);
    g.fillRect(x, y, s, s);
    if (j % 9) continue;
    // The bright ones wear a cross of light.
    const X = x + s / 2,
      Y = y + s / 2,
      l = (9 + 20 * hash(j * 19)) * S.layout.u * (0.6 + 0.6 * tw);
    glow(
      g,
      j % 2 ? "#cfe0ff" : S.c.a,
      X,
      Y,
      l * 1.7,
      l * 1.7,
      a * (0.35 + 0.65 * tw) * night(S),
    );
    g.globalAlpha = clamp(a * (0.3 + 0.7 * tw)) * night(S);
    g.fillRect(X - l, Y - s * 0.25, 2 * l, s * 0.5);
    g.fillRect(X - s * 0.25, Y - l, s * 0.5, 2 * l);
  }
  g.globalAlpha = 1;
}
// The sky lies mirrored in the vinyl.
function twinkles(S, a) {
  const { v, t } = S;
  for (let j = 0; j < 40; j++) {
    const r = 0.3 + 0.66 * Math.sqrt(hash(j * 5 + 2)),
      b = hash(j * 9 + 4) * TAU + v.turn,
      on = Math.max(0, Math.sin(t * (0.8 + 1.6 * hash(j)) + j * 3));
    glow(
      v.g,
      j % 3 ? "#e6efff" : S.c.a,
      v.X(Math.cos(b) * r),
      v.Y(0, Math.sin(b) * r),
      v.k * (0.016 + 0.014 * hash(j * 13)),
      v.k * (0.011 + 0.009 * hash(j * 13)),
      a * on * (0.7 + 0.5 * S.hat),
    );
  }
}
function meteors(S, a) {
  const { g, W, t, song } = S,
    low = S.wallAt(0, -0.4)[1],
    every = song.beat * 4;
  for (let j = 0; j < 5; j++) {
    const q = t / every + j / 5,
      n = Math.floor(q),
      u = (q - n) * 2.6;
    if (u > 1 || hash(n * 7 + j) < 0.3) continue;
    const x = W * (0.25 + 0.85 * hash(n * 13 + j)) - u * W * 0.5,
      y = low * (0.02 + 0.4 * hash(n * 17 + j)) + u * low * 0.5,
      l = W * 0.24 * Math.sin(Math.PI * u);
    const m = g.createLinearGradient(x, y, x + l, y - l * 0.62);
    m.addColorStop(0, "#ffffff");
    m.addColorStop(1, "#ffffff00");
    g.strokeStyle = m;
    g.globalAlpha = a * Math.sin(Math.PI * u);
    g.lineWidth = 4 * S.layout.u;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + l, y - l * 0.62);
    g.stroke();
    glow(
      g,
      "#ffffff",
      x,
      y,
      24 * S.layout.u,
      24 * S.layout.u,
      a * Math.sin(Math.PI * u),
    );
  }
  g.globalAlpha = 1;
}
function aurora(S, a) {
  const { g, W, t, c } = S,
    low = S.wallAt(0, -0.25)[1];
  g.save();
  g.globalCompositeOperation = "lighter";
  const n = 64;
  for (let b = 0; b < 3; b++) {
    const tone = [blend(c.b, "#48f0a0", 0.5), c.b, c.a][b];
    const s = shelf("curtain" + tone, () => {
      const q = surface(8, 160),
        p = q.getContext("2d"),
        m = p.createLinearGradient(0, 0, 0, 160);
      m.addColorStop(0, fade(tone, 0));
      m.addColorStop(0.65, fade(tone, 0.5));
      m.addColorStop(0.9, fade(light(tone, 0.3), 0.85));
      m.addColorStop(1, fade(tone, 0));
      p.fillStyle = m;
      p.fillRect(0, 0, 8, 160);
      return q;
    });
    for (let j = 0; j < n; j++) {
      const u = j / n,
        y =
          low *
          (0.5 +
            0.12 * b +
            0.13 * Math.sin(u * 5 + t * 0.25 + b * 2) +
            0.05 * Math.sin(u * 13 - t * 0.5)),
        h =
          low *
          (0.42 + 0.18 * Math.sin(u * 8 + t * 0.4 + b)) *
          (0.8 + 0.4 * S.level);
      g.globalAlpha =
        clamp(
          a *
            (0.16 +
              0.2 * (0.5 + 0.5 * Math.sin(u * 21 + t * 0.9 + b * 3)) +
              0.16 * S.voice),
        ) * night(S);
      g.drawImage(s, u * W, y - h, W / n + 1, h);
    }
  }
  g.restore();
}
function lightning(S, a) {
  // Forks behind the skyline, on the strong beats of loud parts and on the words.
  const { g, W, t, song, v } = S,
    every = song.beat * 8,
    n = Math.floor((t - 0.02) / every),
    age = t - n * every - hash(n * 5) * song.beat * 4;
  const word = song.acts.recent("storm", t, 0.5).at(-1);
  const strike = (seed, at, power) => {
    if (at < 0 || at > 0.45) return;
    const on = Math.exp(-at * 7) * (at > 0.07 && at < 0.11 ? 0.2 : 1) * power;
    g.globalAlpha = on * 0.3;
    g.fillStyle = "#cfdcff";
    g.fillRect(0, 0, W, S.wallAt(0, 0)[1]);
    g.globalAlpha = on;
    g.strokeStyle = "#eef3ff";
    const fork = (x, y, w, len, s) => {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      for (let j = 0; j < len; j++) {
        x += (hash(s + j * 3) - 0.5) * 0.16 * v.k;
        y += (0.05 + 0.05 * hash(s + j * 7)) * v.k;
        g.lineTo(x, y);
        if (w > 1.4 && hash(s + j * 11) > 0.72) {
          g.stroke();
          fork(x, y, w * 0.5, Math.floor(len * 0.5), s + j * 31);
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(x, y);
        }
      }
      g.stroke();
    };
    const x = W * (0.1 + 0.8 * hash(seed));
    fork(x, 0, Math.max(2, 0.012 * v.k), 22, seed * 100);
    glow(g, "#bcd0ff", x, S.wallAt(0, -0.7)[1], v.k * 1.4, v.k, on * 0.5, 0);
  };
  if (hash(n * 3) < 0.35 + 0.65 * S.level) strike(n * 17 + 3, age, a);
  if (word) strike(Math.floor(word.t * 31), t - word.t, 1);
  g.globalAlpha = 1;
}
export function burst(S, x, y, r, u, tones, seed, a = 1) {
  const { g } = S,
    n = 26;
  if (u <= 0 || u >= 1) return;
  const open = 1 - (1 - u) ** 3;
  glow(g, tones[0], x, y, r * 1.5, r * 1.5, a * 0.5 * (1 - u) ** 2, 0);
  for (let j = 0; j < n; j++) {
    const b = (j / n) * TAU + hash(seed + j) * 0.2,
      d = r * open * (0.72 + 0.35 * hash(seed + j * 3)),
      X = x + Math.cos(b) * d,
      Y = y + Math.sin(b) * d + r * 0.38 * u * u;
    g.strokeStyle = tones[j % tones.length];
    g.globalAlpha =
      a * (1 - u) * (u > 0.6 ? 0.5 + 0.5 * Math.sin(u * 90 + j) : 1);
    g.lineWidth = Math.max(1, r * 0.022);
    g.beginPath();
    g.moveTo(
      x + Math.cos(b) * d * 0.72,
      y + Math.sin(b) * d * 0.72 + r * 0.3 * u * u,
    );
    g.lineTo(X, Y);
    g.stroke();
    if (j % 2)
      glow(g, tones[j % tones.length], X, Y, r * 0.09, r * 0.09, a * (1 - u));
  }
  g.globalAlpha = 1;
}
// The shells in the air right now: which, how old, in what colors.
function shells(S) {
  const { song, t, c } = S,
    step = song.beat * (S.part.type === "drop" ? 1 : 2),
    out = [];
  for (let j = 0; j < 4; j++) {
    const n = Math.floor(t / step) - j,
      u = (t - n * step) / 1.6;
    if (n < 0 || u > 1 || hash(n * 3) > 0.55 + 0.45 * S.level) continue;
    out.push([
      n,
      u,
      [
        [c.a, "#ffffff"],
        [c.b, c.warm],
        [c.warm, "#fff3c4"],
        [c.trim, c.a],
      ][n % 4],
    ]);
  }
  return out;
}
export function fireworks(S, a) {
  const { W, v } = S,
    low = S.wallAt(0, -0.55)[1];
  for (const [n, u, tones] of shells(S))
    burst(
      S,
      W * (0.12 + 0.72 * hash(n * 7)),
      low * (0.18 + 0.5 * hash(n * 11)),
      v.k * (0.36 + 0.26 * hash(n * 13)),
      u,
      tones,
      n * 40,
      a,
    );
}
// Each one lights the vinyl for a moment.
function blooms(S, a) {
  const { v, W } = S;
  for (const [n, u, tones] of shells(S)) {
    const x = clamp(0.12 + 0.72 * hash(n * 7)) * W;
    glow(
      v.g,
      tones[0],
      x,
      v.Y(0, -0.2),
      v.k * 0.75,
      v.k * 0.42,
      a * 0.6 * (1 - u) ** 2,
      0,
    );
  }
}
