// What the recording is doing at one moment: 32 bands from low to high, each 0
// to 1 against its own loudness in this song. Read on demand, so any frame can
// be drawn alone and the preview matches the export.
import { clamp } from "./glyphs.js";
export const bands = 32;
const size = 2048,
  half = size / 2;
const cos = new Float32Array(half),
  sin = new Float32Array(half),
  hann = new Float32Array(size),
  order = new Uint16Array(size);
for (let i = 0; i < half; i++) {
  cos[i] = Math.cos((2 * Math.PI * i) / size);
  sin[i] = Math.sin((2 * Math.PI * i) / size);
}
for (let i = 0; i < size; i++) {
  hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size);
  order[i] = (order[i >> 1] >> 1) | (i & 1 ? half : 0);
}
const re = new Float32Array(size),
  im = new Float32Array(size);
export function raw(sound, t) {
  const x = sound.getChannelData(0),
    y = sound.numberOfChannels > 1 ? sound.getChannelData(1) : x,
    from = Math.round(t * sound.sampleRate) - half;
  for (let i = 0; i < size; i++) {
    const k = from + i;
    re[order[i]] = ((x[k] ?? 0) + (y[k] ?? 0)) * 0.5 * hann[i];
  }
  im.fill(0);
  for (let n = 2; n <= size; n *= 2)
    for (let a = 0, step = size / n; a < size; a += n)
      for (let j = 0, w = 0; j < n / 2; j++, w += step) {
        const p = a + j,
          q = p + n / 2,
          u = re[q] * cos[w] + im[q] * sin[w],
          v = im[q] * cos[w] - re[q] * sin[w];
        re[q] = re[p] - u;
        im[q] = im[p] - v;
        re[p] += u;
        im[p] += v;
      }
  const out = new Float32Array(bands),
    edge = (b) => (45 * (11000 / 45) ** (b / bands) * size) / sound.sampleRate;
  for (let b = 0; b < bands; b++) {
    const lo = Math.max(1, Math.floor(edge(b))),
      hi = Math.min(half - 1, Math.max(lo, Math.floor(edge(b + 1))));
    let peak = 0;
    for (let k = lo; k <= hi; k++)
      peak = Math.max(peak, Math.hypot(re[k], im[k]));
    out[b] = Math.log10(peak + 1e-3);
  }
  return out;
}
// Quiet and loud for each band, from moments across the whole song.
const scales = new WeakMap();
function scale(sound) {
  let s = scales.get(sound);
  if (!s) {
    const all = Array.from({ length: 72 }, (_, i) =>
      raw(sound, ((i + 0.5) / 72) * sound.duration),
    );
    s = Array.from({ length: bands }, (_, b) => {
      const v = all.map((f) => f[b]).sort((a, c) => a - c),
        high = v[66];
      return [Math.min(v[14], high - 0.7), high];
    });
    scales.set(sound, s);
  }
  return s;
}
export function levels(sound, t) {
  const s = scale(sound),
    out = new Float32Array(bands);
  // Bars jump up with the music and sink back.
  for (let j = 0; j < 4; j++) {
    const f = raw(sound, t - j * 0.045);
    for (let b = 0; b < bands; b++) {
      const v = f[b] < -2.4 ? 0 : clamp((f[b] - s[b][0]) / (s[b][1] - s[b][0]));
      out[b] = Math.max(out[b], v * 0.78 ** j);
    }
  }
  return out;
}
