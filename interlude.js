// What fills the screen when nobody sings for a while. Scenes built from code
// characters follow the recording and change every few bars. Everything here
// depends only on the time, the song and its lyrics.
import {
  hash,
  mix,
  clamp,
  ease,
  tint,
  halo,
  stamp,
  faded,
  put,
} from "./glyphs.js";
import { bands, levels } from "./sound.js";
import { stages } from "./stages.js";

export const longest = 15;
const TAU = Math.PI * 2;
// Stretches longer than 15 seconds without a sung word, the start and end of
// the song included.
export function gaps(cues, duration) {
  const out = [];
  let from = 0,
    after = -1;
  const add = (to, before) => {
    if (to - from > longest) out.push({ from, to, after, before });
  };
  cues.forEach((q, i) => {
    if (!q.text.trim()) return;
    add(q.words?.[0]?.start ?? q.t, i);
    const end = q.words?.at(-1)?.end ?? q.t;
    from = Math.max(from, q.stop ? Math.min(q.stop, end) : end);
    after = i;
  });
  add(duration, -1);
  return out;
}
// How far the visuals have taken over, and how much of older lines is left.
export function interludeAt(cues, duration, t) {
  const list = gaps(cues, duration),
    n = list.findLastIndex((g) => g.from <= t);
  if (n < 0) return null;
  const g = list[n],
    opening = g.after < 0,
    lead = opening ? 0.9 : 1.6,
    level =
      ease((t - g.from - lead) / 1.6) *
      (g.before < 0 ? 1 : 1 - ease((t - g.to + 1.7) / 1.3));
  return {
    ...g,
    n,
    level,
    // Lines sung before the break do not come back after it.
    kept: opening ? 1 : 1 - ease((t - g.from - lead) / 1.2),
  };
}

// Each scene draws around the middle (540, 960) of a window h tall.
const scenes = {
  ...stages,
  // The spectrum as a skyline and its reflection.
  Skyline(g, m) {
    const rows = Math.floor(Math.min(15, (m.h * 0.42) / 46)),
      n = 27;
    for (let c = 0; c < n; c++) {
      const b = Math.abs(c - 13) * 2.3,
        v = mix(m.band[b | 0], m.band[Math.min(bands - 1, (b | 0) + 1)], b % 1),
        tall = 0.6 + v * rows;
      for (let k = 0; k < tall; k++) {
        const p = k / rows,
          head = k + 1 >= tall,
          x = 20 + c * 40,
          color = p < 0.34 ? m.c[1] : p < 0.67 ? m.c[0] : m.c[2],
          ch = head ? "=" : k % 4 === 3 ? "|" : "#";
        put(g, ch, head ? "#fff2e9" : color, 44, x, 940 - k * 46, 0.95);
        if (k < rows * 0.75)
          put(g, ch, color, 44, x, 1000 + k * 46, 0.42 * (1 - k / rows));
      }
    }
  },
  // A ring that breathes with the bass and grows spikes from the spectrum.
  Pulse(g, m) {
    const r = m.u * (225 + 70 * m.bass + 34 * m.hit),
      n = 64;
    stamp(
      g,
      halo(m.c[0]),
      540,
      960,
      0.25 + 0.5 * m.hit,
      0,
      m.u * (4 + 2 * m.bass),
    );
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + m.t * 0.16,
        b = Math.floor((Math.abs(i - n / 2) / (n / 2)) * (bands - 1)),
        long = 1 + m.band[b] * 7;
      for (let k = 0; k < long; k++) {
        const d = r + k * 38 * m.u;
        put(
          g,
          k ? (k + 1 >= long ? "·" : "-") : "=",
          k ? m.c[k < 4 ? 1 : 2] : m.c[0],
          44,
          540 + Math.cos(a) * d,
          960 + Math.sin(a) * d,
          0.95 - k * 0.07,
          a,
          m.u,
        );
      }
    }
    // Brackets orbit the other way and open on the beat.
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU - m.t * 0.3,
        d = r * 0.62 - 16 * m.hit;
      put(
        g,
        ["{", "}", "(", ")", "[", "]"][i],
        "#fff2e9",
        72,
        540 + Math.cos(a) * d,
        960 + Math.sin(a) * d,
        0.5 + 0.5 * m.hit,
        a,
        m.u * (0.85 + 0.35 * m.hit),
      );
    }
  },
  // Flying through nested blocks of code, one new block a beat.
  Tunnel(g, m) {
    const chars = ["#", "=", "/", "+", ":", "*"];
    for (let k = 9; k >= 0; k--) {
      const p = (k + m.phase) / 10,
        id = m.n - k,
        s = 0.05 + p ** 2.5 * 1.5,
        turn = 0.24 * Math.sin(m.t * 0.35 + p * 2.4),
        color = m.c[((id % 3) + 3) % 3],
        a = ease(p * 4) * (1 - ease((p - 0.8) / 0.2)),
        w = 620 * s,
        v = Math.min(860, m.h * 0.5) * s * 1.1,
        ch = chars[((id % 6) + 6) % 6],
        cx = Math.cos(turn),
        sn = Math.sin(turn);
      const at = (x, y, rot) =>
        put(
          g,
          ch,
          color,
          48,
          540 + x * cx - y * sn,
          960 + x * sn + y * cx,
          a * (0.65 + 0.35 * m.band[(k * 3) % bands]),
          rot + turn,
          0.35 + s * 0.9,
        );
      for (let j = 0; j <= 12; j++) {
        const f = (j / 12) * 2 - 1;
        at(f * w, -v, 0);
        at(f * w, v, 0);
        if (j && j < 12) {
          at(-w, f * v, Math.PI / 2);
          at(w, f * v, Math.PI / 2);
        }
      }
    }
    stamp(g, halo("#fff2e9"), 540, 960, 0.35 + 0.5 * m.hit, 0, 1.4 + m.bass);
  },
  // The last seconds of sound as rolling hills, the newest in front.
  Ridges(g, m) {
    const rows = 15,
      n = 55;
    for (let k = 0; k < rows; k++) {
      const f = (k + (m.t % 0.12) / 0.12) / rows,
        band = m.at(m.t - (m.t % 0.12) - k * 0.12),
        y = 960 + m.h * (0.31 - 0.56 * f),
        size = 1 - f * 0.5,
        color = tint(m.c[k % 2], m.c[2], Math.round(f * 4) / 4);
      for (let j = 0; j < n; j++) {
        const s = (j / (n - 1)) * 2 - 1,
          hill = Math.exp(-((s * 1.75) ** 2)),
          b = Math.min(bands - 1, Math.floor(Math.abs(s) * bands * 0.8)),
          up = band[b] * hill * 400 * m.u * size;
        put(
          g,
          up > 130 ? "#" : up > 60 ? "+" : up > 18 ? "=" : "-",
          up > 190 ? "#fff2e9" : color,
          44,
          540 + s * 590 * (1 - f * 0.42),
          y - up,
          Math.min(1, 1.35 * (1 - f)) * Math.min(1, f * 9 + 0.15),
          0,
          size,
        );
      }
    }
  },
  // Every beat throws a burst of syntax from a new place.
  Bursts(g, m) {
    for (let k = 0; k < 5; k++) {
      const id = m.n - k,
        r = (j) => hash(m.seed * 41 + id * 97 + j),
        age = k + m.phase,
        out = 1 - Math.exp(-age * 1.25),
        a = (1 - ease(age / 5)) * (0.75 + 0.25 * m.hit),
        x = 540 + (r(1) - 0.5) * 620,
        y = 960 + (r(2) - 0.5) * m.h * 0.56,
        color = m.c[Math.floor(r(3) * 3)],
        n = 34;
      stamp(g, halo(color), x, y, a * Math.exp(-age * 1.5), 0, 5 * m.u);
      for (let j = 0; j < n; j++) {
        const w = (j / n) * TAU + r(4) * 6,
          far = out * m.u * [430, 300, 190][j % 3] * (0.85 + 0.3 * r(5 + j));
        for (let q = 0; q < 3; q++)
          put(
            g,
            q ? "·" : ["*", "+", "{", ";", "<", "}"][(j + id * 5 + 600) % 6],
            q ? color : j % 2 ? "#fff2e9" : color,
            44,
            x + Math.cos(w) * far * (1 - q * 0.12),
            y + Math.sin(w) * far * (1 - q * 0.12) + age * age * 7,
            a * (1 - q * 0.3),
            w + age,
            m.u * (1.35 + 0.3 * m.hit),
          );
      }
    }
    const line = Math.floor(27 * 0.5);
    for (let j = -line; j <= line; j++) {
      const v = m.band[Math.min(bands - 1, Math.abs(j) * 2)];
      put(
        g,
        "|",
        m.c[1],
        44,
        540 + j * 40,
        960 + m.h * 0.43,
        0.75,
        0,
        1,
        0.2 + v * 2.2,
      );
    }
  },
  // Words of the song return as big type, one a beat.
  Words(g, m) {
    for (let k = 4; k >= 0; k--) {
      const id = m.n - k,
        r = (j) => hash(m.seed * 59 + id * 131 + j),
        age = k + m.phase,
        slow = m.calm ? 2.4 : 1,
        word =
          m.words[((id % m.words.length) + m.words.length) % m.words.length],
        gap = Math.min(230, m.h * 0.17),
        fit = Math.min(gap / 165, 900 / (Array.from(word).length * 93)),
        land = ease(age / (m.calm ? 1.6 : 0.22)),
        slot = ((id % 5) + 5) % 5,
        a = land * (1 - ease((age - 1.4) / (m.calm ? 2.8 : 3.4)));
      put(
        g,
        word,
        k ? m.c[slot % 3] : "#fff2e9",
        150,
        540 +
          (r(2) - 0.5) * 120 +
          (1 - land) * ((r(3) < 0.5 ? -260 : 260) / slow ** 2),
        960 + (slot - 2) * gap,
        a * (k ? 0.75 : 1),
        (r(4) - 0.5) * 0.14,
        fit * (1 + (0.35 * (1 - land)) / slow ** 2 + 0.06 * m.bass),
      );
    }
    for (let i = 0; i < 46; i++) {
      const x = hash(i * 7 + m.seed) * 1080,
        fall = (hash(i * 11) + m.t * (0.05 + hash(i * 13) * 0.07)) % 1;
      put(
        g,
        ["{", "}", ";", "(", ")", "="][i % 6],
        m.c[i % 3],
        32,
        x,
        960 + (0.5 - fall) * m.h,
        0.4 * Math.sin(fall * Math.PI) * (0.4 + 0.6 * m.band[i % bands]),
        m.t * 0.4 + i,
      );
    }
  },
};
export const interludes = Object.keys(scenes);
// Which scenes suit which kind of song, and how they move: how hard the beat
// lands, how long it rings, and how many seconds a scene stays.
export const shows = {
  Electronic: {
    list: ["Lasers", "Tunnel", "Horizon", "Panels", "Skyline"],
    kick: 1.3,
    ring: 7,
    stay: 7.5,
  },
  Emotional: {
    list: ["Rainfall", "Heartline", "Words", "Moonlight"],
    kick: 0.25,
    ring: 2.5,
    stay: 12,
    calm: true,
  },
  "Hip-Hop": {
    list: ["Speakers", "Vinyl", "City", "Words", "Skyline"],
    kick: 1.2,
    ring: 6,
    stay: 8,
  },
  Rock: {
    list: ["Flames", "Strings", "Shatter", "Bursts"],
    kick: 1.5,
    ring: 8,
    stay: 7,
    shake: 1,
  },
  Pop: {
    list: ["Kaleidoscope", "Bounce", "Ribbons", "Bursts", "Pulse"],
    kick: 1,
    ring: 7,
    stay: 8,
  },
  Chill: {
    list: ["Constellation", "Ocean", "Orbits", "Ridges"],
    kick: 0.35,
    ring: 3,
    stay: 11,
    calm: true,
  },
  Mixed: { list: interludes, kick: 1, ring: 7, stay: 8 },
};
export function interlude(
  g,
  gap,
  t,
  { sound, grid, palette, viewHeight: h, cues, title, kind, amount = 1 },
) {
  if (!gap || !(gap.level * amount > 0.01)) return;
  // Very fast songs move on every other beat.
  const one = 60 / grid.bpm,
    beat = one < 0.4 ? one * 2 : one,
    at = (t - grid.origin) / beat,
    n = Math.floor(at),
    phase = at - n,
    show = shows[kind] ?? shows.Mixed,
    kick = Math.exp(-phase * beat * show.ring) * ease(phase * 9 + 0.35);
  const cache = new Map();
  // Linked players keep their sound to themselves. The beat grid stands in.
  const level = (when) => {
    if (!cache.has(when))
      cache.set(
        when,
        sound?.getChannelData
          ? levels(sound, when)
          : Float32Array.from({ length: bands }, (_, b) => {
              const p = ((((when - grid.origin) / beat) % 1) + 1) % 1;
              return clamp(
                0.2 +
                  0.42 * Math.exp(-p * beat * 5) * (1 - b / 48) +
                  0.3 * Math.sin(when * (0.9 + hash(b * 7) * 1.9) + b) ** 2,
              );
            }),
      );
    return cache.get(when);
  };
  const band = level(t),
    bass = (band[0] + band[1] + band[2] + band[3] + band[4]) / 5;
  const sung = (gap.after < 0 ? [] : cues.slice(0, gap.after + 1))
    .flatMap((q) => q.text.match(/[\p{L}\p{N}'’]+/gu) ?? [])
    .filter((w) => w.length > 2 && w.length < 13);
  const name =
    (title || "Nullverse")
      .replace(/\.(wav|mp3|m4a|mp4)$/i, "")
      .match(/[\p{L}\p{N}'’]+/gu) ?? [];
  const words =
    sung.length > 1 ? sung.slice(-24) : name.length ? name : ["Nullverse"];
  const m = {
    t,
    h,
    u: Math.min(1, 0.36 + h / 2700),
    c: palette.slice(0, 3),
    band,
    bass,
    at: level,
    // The beat lands harder when the low end is really there.
    hit: kick * (sound ? 0.35 + 0.65 * bass : 0.65),
    n,
    phase,
    pulse: at,
    calm: !!show.calm,
    seed: gap.n + 1 + cues.length,
    words: [...new Set(words.map((w) => w.slice(0, 14).toLowerCase()))],
  };
  // Scenes last whole bars, about as long as the show asks, and cross on the beat.
  const long = Math.max(4, Math.round(show.stay / beat / 4) * 4),
    first = Math.ceil((gap.from - grid.origin) / beat),
    since = (at - first) / long,
    turn = Math.max(0, Math.floor(since)),
    enter = turn
      ? ease(((since - turn) * long * beat) / (show.calm ? 1.8 : 0.7))
      : 1;
  // Each break begins with another scene of the show.
  const list = show.list,
    start = Math.floor(hash(cues.length * 77) * list.length) + gap.n * 2,
    pick = (k) => scenes[list[(start + k) % list.length]];
  g.save();
  // Beats nudge the camera a little.
  const zoom = 1 + 0.035 * m.hit * show.kick,
    shake = show.shake ? m.hit * 9 : 0;
  g.translate(540 + Math.sin(t * 71) * shake, 960 + Math.cos(t * 59) * shake);
  g.rotate(0.025 * Math.sin(t * 0.5));
  g.scale(zoom, zoom);
  g.translate(-540, -960);
  const play = (k, part) => {
    if (part > 0.01) faded(gap.level * amount * part, () => pick(k)(g, m));
  };
  if (enter < 1) play(turn - 1, 1 - enter);
  play(turn, enter);
  g.restore();
}
