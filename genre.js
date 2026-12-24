// What kind of song this is, so long breaks get visuals that suit it. Listens
// to the recording and reads the genre of the matched song, the tempo and the
// lyrics. Nothing leaves the browser for this.
import { feelingOf } from "./feelings.js";
import { bands, raw } from "./sound.js";
import { clamp } from "./glyphs.js";

export const kinds = [
  "Electronic",
  "Emotional",
  "Hip-Hop",
  "Rock",
  "Pop",
  "Chill",
];
// What a genre's name says about each kind. Broad names leave room for what
// the recording and the lyrics say: a sad pop song is not a party.
const names = [
  [/hip.?hop|rap|trap|drill|grime|phonk/i, { "Hip-Hop": 4 }],
  [/lounge|lo-?fi|ambient|new age|chill|downtempo|bossa|jazz/i, { Chill: 4 }],
  [/^electronica?$/i, { Electronic: 2.6, Chill: 1.6 }],
  [
    /dance|electro|house|techno|trance|dubstep|edm|garage|drum.*bass|hardstyle|club|rave/i,
    { Electronic: 4 },
  ],
  [/indie/i, { Chill: 1.4, Rock: 1.2, Emotional: 0.6 }],
  [/rock|metal|punk|grunge|hardcore/i, { Rock: 3, Chill: 0.6 }],
  [/singer|songwriter|folk/i, { Emotional: 2.4, Chill: 1.6 }],
  [/classical|soundtrack|ballad|piano|opera/i, { Emotional: 1.6 }],
  [/r&b|soul/i, { "Hip-Hop": 1, Emotional: 1, Chill: 1, Pop: 1 }],
  [/reggae$|country/i, { Chill: 1.5, Pop: 1, Emotional: 1 }],
  [/pop|disco|funk|latin|afrobeat|reggaet/i, { Pop: 2.2, Emotional: 1.6 }],
  [/alternative/i, { Rock: 1.3, Emotional: 0.9, Chill: 0.9 }],
];
export const prior = (genre) =>
  names.find(([r]) => r.test(genre || ""))?.[1] ?? {};

// Plain facts about a recording: where its energy sits and how it moves.
const known = new WeakMap();
export function traits(sound) {
  if (known.has(sound)) return known.get(sound);
  const x = sound.getChannelData(0),
    rate = sound.sampleRate,
    hop = Math.round(rate / 100),
    // A minute and a half from three places says enough about a long song.
    span = Math.min(30, sound.duration / 3),
    a = 1 - Math.exp((-2 * Math.PI * 130) / rate),
    b = 1 - Math.exp((-2 * Math.PI * 4500) / rate);
  let low = 0,
    air = 0,
    all = 0,
    beats = 0,
    bars = 0,
    self = 0,
    steady = 0,
    house = 0,
    gaps = 0,
    hits = 0,
    count = 0;
  const loud = [];
  for (const at of [0.12, 0.45, 0.78]) {
    const from = Math.floor(
        Math.max(0, Math.min(at * sound.duration, sound.duration - span)) *
          rate,
      ),
      kick = [];
    let l1 = 0,
      l2 = 0,
      h = 0,
      was = -9,
      flat = -9,
      sum = 0;
    for (let f = 0; f < span * 100; f++) {
      let el = 0,
        eh = 0,
        e = 0;
      for (let i = from + f * hop; i < from + (f + 1) * hop; i++) {
        const v = x[i] || 0;
        l1 += a * (v - l1);
        l2 += a * (l1 - l2);
        h += b * (v - h);
        el += l2 * l2;
        eh += (v - h) ** 2;
        e += v * v;
      }
      low += el;
      air += eh;
      all += e;
      sum += e;
      const k = Math.log10(el / hop + 1e-5),
        o = Math.log10(e / hop + 1e-5);
      kick.push(Math.max(0, k - was));
      if (f) hits += Math.max(0, o - flat);
      was = k;
      flat = o;
      count++;
      if (f % 40 === 39) {
        loud.push(Math.log10(sum / hop / 40 + 1e-6));
        sum = 0;
      }
    }
    // How well the low end repeats after one beat, whatever the tempo is.
    kick[0] = 0;
    const mean = kick.reduce((p, v) => p + v, 0) / kick.length,
      k = kick.map((v) => v - mean),
      match = (lag) => {
        let s = 0;
        for (let i = lag; i < k.length; i++)
          s += k[i] * Math.max(k[i - lag], k[i - lag - 1] || 0, k[i - lag + 1]);
        return s;
      };
    let best = 0,
      long = 0,
      step = 50;
    for (let lag = 40; lag <= 66; lag++) {
      const v = match(lag);
      if (v > best) [best, step] = [v, lag];
    }
    // Drum machines keep perfect time, so four beats later still fits.
    let four = 0;
    for (let lag = step * 4 - 3; lag <= step * 4 + 3; lag++)
      four = Math.max(four, match(lag));
    steady += four;
    // House and its relatives live around 125 beats a minute.
    house += best * Math.exp(-(((6000 / step - 126) / 7) ** 2));
    // Something new in the low end between the beats is rare in house and
    // common in rap.
    gaps += match(Math.round(step / 2));
    for (let lag = 100; lag <= 200; lag++) long = Math.max(long, match(lag));
    beats += best;
    bars += long;
    self += k.reduce((p, v) => p + v * v, 0) + 1e-6;
  }
  // The shape of the spectrum, and how filled-in it is.
  const shape = new Float32Array(bands);
  let full = 0,
    move = 0,
    last;
  for (let i = 0; i < 90; i++) {
    const f = raw(sound, ((i + 0.5) / 90) * sound.duration),
      top = Math.max(...f);
    for (let j = 0; j < bands; j++) {
      shape[j] += (f[j] - top) / 90;
      if (f[j] > top - 1.1) full += 1 / 90 / bands;
    }
    last = f;
    const next = raw(sound, ((i + 0.5) / 90) * sound.duration + 0.05);
    for (let j = 0; j < bands; j++)
      move += Math.abs(next[j] - last[j]) / 90 / bands;
  }
  loud.sort((p, q) => p - q);
  const part = (p, q) => shape.slice(p, q).reduce((s, v) => s + v, 0) / (q - p);
  const out = {
    bass: Math.log10(low / (all + 1e-6) + 1e-3),
    air: Math.log10(air / (all + 1e-6) + 1e-4),
    beats: beats / self,
    bars: bars / self,
    steady: steady / self,
    house: house / self,
    gaps: gaps / self,
    hits: (hits / count) * 100,
    level: loud[Math.floor(loud.length / 2)] ?? -6,
    range:
      (loud[Math.floor(loud.length * 0.9)] ?? 0) -
      (loud[Math.floor(loud.length * 0.15)] ?? 0),
    full,
    move,
    sub: part(0, 5),
    mud: part(6, 13),
    mid: part(14, 21),
    top: part(24, 31),
  };
  known.set(sound, out);
  return out;
}

// How the lyrics feel, from 0 to 1 each.
const moods = {
  sad: /^(Tears|Grief|Regret|Longing|Loneliness|Fracture|Void|Rupture|Nostalgia|Ghost)$/,
  hard: /^(Anger|Blood|Defiance|Collision|Quake|Chains|Panic|Fire)$/,
  rich: /^(Money|Diamond|Royal|Toxic|Smoke)$/,
  bright: /^(Euphoria|Confetti|Fireworks|Music|Neon|Sun|Kisses|Rush)$/,
  dreamy: /^(Moon|Ocean|Stars|Wind|Petals|Whisper|Butterflies|Bubbles)$/,
};
export function lyricMood(cues) {
  const out = Object.fromEntries(Object.keys(moods).map((k) => [k, 0]));
  let words = 0;
  for (const q of cues)
    for (const w of q.text.match(/\S+/gu) ?? []) {
      words++;
      const feel = feelingOf(w);
      for (const k in moods) if (feel && moods[k].test(feel)) out[k]++;
    }
  // Short lyrics say little, so they count for less.
  for (const k in out) out[k] = clamp((out[k] / Math.max(40, words)) * 11);
  out.pace = words;
  return out;
}
// Fitted on 578 short previews by 85 artists. For each trait its usual value and
// spread, then for each kind a weight for the trait, for its square, and a start.
const usual = {
  bass: [-0.603, 0.327],
  air: [-1.784, 0.323],
  beats: [0.19, 0.155],
  bars: [0.215, 0.152],
  steady: [0.135, 0.151],
  house: [0.068, 0.136],
  gaps: [0.058, 0.109],
  hits: [7.881, 1.777],
  level: [-0.931, 0.386],
  range: [0.528, 0.38],
  full: [0.586, 0.116],
  move: [0.258, 0.069],
  sub: [-0.677, 0.394],
  mud: [-0.645, 0.203],
  mid: [-0.951, 0.249],
  top: [-1.624, 0.384],
};
const weights = {
  Electronic: [
    0.371, 0.247, 0.116, 0.092, 0.203, 0.518, 0.112, -0.232, 0.263, -0.004,
    0.066, -0.188, -0.156, -0.172, 0.032, 0.34, 0.105, 0.044, -0.15, 0.205,
    -0.189, 0.219, 0.069, 0.102, 0.107, -0.034, -0.18, 0.22, 0.106, 0.137,
    0.214, 0.115, 0.605,
  ],
  Emotional: [
    -0.618, -0.196, 0.034, -0.107, -0.014, -0.108, -0.026, -0.274, -0.058,
    0.151, -0.157, -0.29, 0.091, 0.068, 0.01, -0.368, -0.105, 0.028, -0.05,
    0.114, 0.016, -0.093, -0.038, -0.112, -0.096, 0.073, 0.063, 0.053, 0.0,
    -0.212, 0.168, -0.151, 0.18,
  ],
  "Hip-Hop": [
    0.589, 0.074, -0.084, -0.169, -0.346, -0.191, -0.143, -0.119, 0.202, 0.138,
    -0.242, 0.827, 0.185, -0.187, -0.038, -0.103, 0.198, -0.029, 0.056, 0.004,
    0.042, -0.117, 0.013, 0.004, 0.18, -0.06, 0.159, 0.06, -0.158, 0.129,
    -0.107, -0.24, -0.18,
  ],
  Rock: [
    -0.139, 0.263, -0.145, -0.092, -0.163, -0.023, 0.094, 0.186, -0.131, -0.138,
    0.436, -0.442, 0.069, 0.564, -0.163, 0.192, -0.178, 0.058, 0.041, -0.193,
    0.05, -0.163, 0.044, 0.09, 0.178, 0.085, 0.445, -0.211, 0.051, 0.039,
    -0.182, 0.049, -0.58,
  ],
  Pop: [
    0.017, 0.292, 0.366, 0.133, 0.133, -0.024, -0.042, 0.181, 0.121, -0.118,
    0.051, 0.098, 0.201, -0.36, 0.044, 0.38, 0.176, -0.176, -0.039, -0.054, 0.1,
    0.087, -0.102, -0.005, -0.246, -0.212, -0.2, -0.059, 0.053, -0.162, -0.244,
    0.2, -0.018,
  ],
  Chill: [
    -0.22, -0.68, -0.287, 0.144, 0.187, -0.172, 0.005, 0.259, -0.396, -0.029,
    -0.154, -0.005, -0.39, 0.087, 0.115, -0.441, -0.197, 0.075, 0.143, -0.077,
    -0.019, 0.067, 0.015, -0.079, -0.123, 0.149, -0.288, -0.061, -0.053, 0.07,
    0.152, 0.026, -0.007,
  ],
};
function listen(sound) {
  const facts = traits(sound),
    z = Object.entries(usual).map(([k, [mean, spread]]) =>
      Math.max(-3, Math.min(3, (facts[k] - mean) / spread)),
    ),
    row = [...z, ...z.map((v) => v * v - 1), 1];
  return Object.fromEntries(
    kinds.map((k) => [k, row.reduce((s, v, i) => s + v * weights[k][i], 0)]),
  );
}

const softmax = (o) => {
  const top = Math.max(...Object.values(o)),
    e = Object.fromEntries(
      Object.entries(o).map(([k, v]) => [k, Math.exp(v - top)]),
    ),
    sum = Object.values(e).reduce((a, b) => a + b, 0);
  return Object.fromEntries(Object.entries(e).map(([k, v]) => [k, v / sum]));
};
export function odds({ sound, cues = [], genre, bpm }) {
  const mood = lyricMood(cues),
    heard = sound?.getChannelData ? listen(sound) : null;
  const s = Object.fromEntries(kinds.map((k) => [k, heard?.[k] ?? 0]));
  if (!heard) s.Pop += 0.4;
  const label = prior(genre);
  for (const k in label) s[k] += label[k];
  s.Emotional += 2.6 * mood.sad - 0.8 * mood.bright;
  s["Hip-Hop"] += 1.4 * mood.rich;
  s.Rock += 1.2 * mood.hard;
  s.Pop += 0.9 * mood.bright;
  s.Electronic += 0.7 * mood.bright;
  s.Chill += 0.9 * mood.dreamy;
  // Linked songs start at 120 until somebody sets the tempo, so that says
  // nothing. A tempo in the middle of house does.
  if (bpm >= 121 && bpm <= 132) s.Electronic += 0.5;
  if (bpm && bpm < 82) ((s.Emotional += 0.4), (s.Chill += 0.3));
  return softmax(s);
}
export function kindOf(song) {
  return Object.entries(odds(song)).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}
