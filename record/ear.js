// Listens to a piece of sound and says how fast it is, how much energy it has
// and how bright its mood is. Plain arithmetic on the samples, so the same sound
// always gets the same answer. It works on whole songs and on short previews.
import { clamp } from "./space.js";

const rate = 11025;
const heard = new WeakMap();
// Mono, at a low rate, at most 40 seconds from the middle.
function thin(sound) {
  const step = sound.sampleRate / rate,
    n = Math.floor(Math.min(sound.duration, 40) * rate),
    from = Math.max(0, (sound.duration * rate - n) / 2),
    chans = Array.from(
      { length: Math.min(2, sound.numberOfChannels) },
      (_, i) => sound.getChannelData(i),
    ),
    out = new Float32Array(n),
    wide = Math.max(1, Math.floor(step));
  for (let i = 0; i < n; i++) {
    const p = Math.floor((from + i) * step);
    let v = 0;
    for (const c of chans) for (let j = 0; j < wide; j++) v += c[p + j] ?? 0;
    out[i] = v / (chans.length * wide);
  }
  return out;
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j)
      (([re[i], re[j]] = [re[j], re[i]]), ([im[i], im[j]] = [im[j], im[i]]));
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len,
      wr = Math.cos(a),
      wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1,
        ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const p = i + k,
          q = p + len / 2,
          xr = re[q] * cr - im[q] * ci,
          xi = re[q] * ci + im[q] * cr;
        re[q] = re[p] - xr;
        im[q] = im[p] - xi;
        re[p] += xr;
        im[p] += xi;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
}
const majorKey = [
    6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88,
  ],
  minorKey = [
    6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17,
  ];
const match = (a, b, turn) => {
  const ma = a.reduce((s, v) => s + v, 0) / 12,
    mb = b.reduce((s, v) => s + v, 0) / 12;
  let x = 0,
    y = 0,
    z = 0;
  for (let i = 0; i < 12; i++) {
    const p = a[(i + turn) % 12] - ma,
      q = b[i] - mb;
    x += p * q;
    y += p * p;
    z += q * q;
  }
  return x / Math.sqrt(y * z || 1);
};
export function listen(sound) {
  let out = heard.get(sound);
  if (out) return out;
  const x = thin(sound),
    N = 1024,
    hop = 256,
    frames = Math.max(0, Math.floor((x.length - N) / hop));
  if (frames < 60) {
    heard.set(sound, (out = { bpm: 0, energy: 0, mood: 0, bright: 0.3 }));
    return out;
  }
  const win = Float32Array.from(
      { length: N },
      (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N),
    ),
    re = new Float32Array(N),
    im = new Float32Array(N),
    was = new Float32Array(N / 2),
    flux = new Float32Array(frames),
    low = new Float32Array(frames),
    chroma = new Array(12).fill(0);
  let power = 0,
    center = 0,
    weight = 0,
    top = 0;
  for (let f = 0; f < frames; f++) {
    let e = 0;
    for (let i = 0; i < N; i++) {
      const v = x[f * hop + i];
      e += v * v;
      re[i] = v * win[i];
      im[i] = 0;
    }
    power += e / N;
    fft(re, im);
    for (let k = 1; k < N / 2; k++) {
      const m = Math.sqrt(re[k] * re[k] + im[k] * im[k]),
        l = Math.log1p(8 * m),
        up = l - was[k];
      if (up > 0) {
        flux[f] += up;
        if (k < 14) low[f] += up * 3;
      }
      was[k] = l;
      const hz = (k * rate) / N;
      center += m * hz;
      weight += m;
      if (hz > 2500) top += m;
      if (hz > 110 && hz < 1400 && f % 3 === 0)
        chroma[((Math.round(12 * Math.log2(hz / 440)) % 12) + 12 + 9) % 12] +=
          m;
    }
  }
  const per = rate / hop,
    both = flux.map((v, i) => v + low[i]);
  // Take the slow swell away, keep the hits.
  const mean = new Float32Array(frames);
  let run = 0;
  const w = Math.round(per * 0.5);
  for (let i = 0; i < frames + w; i++) {
    if (i < frames) run += both[i];
    if (i >= 2 * w) run -= both[i - 2 * w];
    if (i >= w) mean[i - w] = run / Math.min(2 * w, i + 1, frames - i + 2 * w);
  }
  const hits = both.map((v, i) => Math.max(0, v - mean[i])),
    corr = (lag) => {
      const a = Math.floor(lag),
        f = lag - a;
      let s = 0;
      for (let i = 0; i + a + 1 < frames; i++)
        s += hits[i] * (hits[i + a] * (1 - f) + hits[i + a + 1] * f);
      return s / (frames - a);
    },
    zero = corr(0) || 1;
  let bpm = 0,
    most = -1;
  for (let b = 62; b <= 186; b += 0.5) {
    const lag = (60 / b) * per,
      // A beat repeats at twice and four times its length too.
      s =
        (corr(lag) +
          0.7 * corr(lag * 2) +
          0.5 * corr(lag * 4) +
          0.35 * corr(lag / 2)) *
        Math.exp(-0.5 * (Math.log2(b / 118) / 0.75) ** 2);
    if (s > most) ((most = s), (bpm = b));
  }
  // Finer, over many beats.
  let fine = bpm,
    peak = -1;
  for (let b = bpm - 2; b <= bpm + 2; b += 0.05) {
    let s = 0;
    for (const n of [4, 8, 16]) s += corr((60 / b) * per * n);
    if (s > peak) ((peak = s), (fine = b));
  }
  const pulse = clamp(most / zero / 1.2);
  let count = 0;
  const line = 1.5 * (hits.reduce((s, v) => s + v, 0) / frames);
  for (let i = 2; i < frames - 2; i++)
    if (
      hits[i] > line &&
      hits[i] >= hits[i - 1] &&
      hits[i] > hits[i + 1] &&
      hits[i] >= hits[i - 2] &&
      hits[i] > hits[i + 2]
    )
      count++;
  const db = 10 * Math.log10(power / frames + 1e-9),
    loud = clamp((db + 30) / 19),
    busy = clamp((count / (frames / per) - 1.2) / 4.2),
    light = clamp((center / weight - 450) / 1350),
    air = clamp((top / weight) * 3.2);
  let major = -1,
    minor = -1;
  for (let k = 0; k < 12; k++)
    ((major = Math.max(major, match(chroma, majorKey, k))),
      (minor = Math.max(minor, match(chroma, minorKey, k))));
  // Weights fitted to two dozen well known recordings. Loudness says little,
  // since everything is mastered loud. Treble and a firm pulse say the most.
  const energy = (0.62 * air + 0.27 * pulse + 0.18 * loud - 0.62) * 2.1,
    mood = clamp((major - minor) * 1.7 + 0.25 * energy, -1, 1);
  const two = (v) => Math.round(v * 100) / 100;
  out = {
    bpm: Math.round(fine * 10) / 10,
    energy: two(clamp(energy, -1, 1)),
    mood: two(mood),
    bright: two(light),
    raw: {
      db: two(db),
      busy: two(busy),
      pulse: two(pulse),
      air: two(air),
      major: two(major),
      minor: two(minor),
    },
  };
  heard.set(sound, out);
  return out;
}
