// Vocal isolation framing, resampling and lyric-to-sound matching.
// Pure maths, so it runs the same in a worker and in tests.
export const RATE = 44100,
  SPEECH = 16000,
  SIZE = 7680,
  HOP = 1024,
  BINS = 3072,
  FRAMES = 256,
  TRIM = SIZE / 2,
  CHUNK = HOP * (FRAMES - 1),
  STEP = CHUNK - 2 * TRIM;
const GAIN = 1.021;

// Mixed-radix FFT for sizes built from 2, 3 and 5.
function plan(n) {
  const factors = [];
  for (let m = n, p = 5; m > 1;) {
    if (m % 4 === 0) p = 4;
    else if (m % 2 === 0) p = 2;
    else if (m % 3 === 0) p = 3;
    else p = 5;
    factors.push(p);
    m /= p;
  }
  const cos = new Float64Array(n),
    sin = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / n);
    sin[i] = -Math.sin((2 * Math.PI * i) / n);
  }
  let ar = new Float64Array(n),
    ai = new Float64Array(n),
    br = new Float64Array(n),
    bi = new Float64Array(n);
  // Stockham passes: input in re/im, result returned in natural order.
  return (re, im) => {
    ar.set(re);
    ai.set(im);
    let len = n,
      stride = 1;
    for (const p of factors) {
      const m = len / p;
      for (let k = 0; k < m; k++)
        for (let q = 0; q < p; q++) {
          const w = (q * k * stride) % n,
            wr = cos[w],
            wi = sin[w];
          for (let s = 0; s < stride; s++) {
            let xr = 0,
              xi = 0;
            for (let j = 0; j < p; j++) {
              const t = (((j * q) % p) * (n / p)) % n,
                a = s + stride * (k + m * j);
              xr += ar[a] * cos[t] - ai[a] * sin[t];
              xi += ar[a] * sin[t] + ai[a] * cos[t];
            }
            const b = s + stride * (p * k + q);
            br[b] = xr * wr - xi * wi;
            bi[b] = xr * wi + xi * wr;
          }
        }
      [ar, br] = [br, ar];
      [ai, bi] = [bi, ai];
      len = m;
      stride *= p;
    }
    re.set(ar);
    im.set(ai);
  };
}
const fft = plan(SIZE),
  win = Float64Array.from(
    { length: SIZE },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE),
  );
const norm = new Float64Array(SIZE + CHUNK);
for (let k = 0; k < FRAMES; k++)
  for (let i = 0; i < SIZE; i++) norm[k * HOP + i] += win[i] ** 2;

// One 5.9 second piece of stereo sound to the model's picture of it.
export function picture(left, right) {
  const out = new Float32Array(4 * BINS * FRAMES),
    re = new Float64Array(SIZE),
    im = new Float64Array(SIZE),
    fold = (i) => (i < 0 ? -i : i >= CHUNK ? 2 * CHUNK - 2 - i : i);
  for (let k = 0; k < FRAMES; k++) {
    for (let i = 0; i < SIZE; i++) {
      const at = fold(k * HOP + i - TRIM);
      re[i] = left[at] * win[i];
      im[i] = right[at] * win[i];
    }
    fft(re, im);
    for (let b = 3; b < BINS; b++) {
      const c = SIZE - b,
        at = b * FRAMES + k,
        all = BINS * FRAMES;
      out[at] = (re[b] + re[c]) / 2;
      out[at + all] = (im[b] - im[c]) / 2;
      out[at + 2 * all] = (im[b] + im[c]) / 2;
      out[at + 3 * all] = (re[c] - re[b]) / 2;
    }
  }
  return out;
}
// The model's picture of the voice back to mono sound, edges removed.
export function voice(spec) {
  const re = new Float64Array(SIZE),
    im = new Float64Array(SIZE),
    y = new Float64Array(SIZE + CHUNK),
    all = BINS * FRAMES;
  for (let k = 0; k < FRAMES; k++) {
    re.fill(0);
    im.fill(0);
    for (let b = 0; b < BINS; b++) {
      const at = b * FRAMES + k,
        r = (spec[at] + spec[at + 2 * all]) / 2,
        i = b ? (spec[at + all] + spec[at + 3 * all]) / 2 : 0;
      // The inverse of a real signal: conjugate in, real part out.
      re[b] = r;
      im[b] = -i;
      if (b) {
        re[SIZE - b] = r;
        im[SIZE - b] = i;
      }
    }
    fft(re, im);
    for (let i = 0; i < SIZE; i++) y[k * HOP + i] += (re[i] / SIZE) * win[i];
  }
  const out = new Float32Array(STEP);
  for (let i = 0; i < STEP; i++) {
    const at = i + TRIM + TRIM;
    out[i] = (y[at] / Math.max(1e-8, norm[at])) * GAIN;
  }
  return out;
}
// 44.1 kHz to 16 kHz with a windowed-sinc low-pass.
export function toSpeech(x) {
  const up = 160,
    down = 441,
    half = 10 * down,
    taps = new Float64Array(2 * half + 1);
  let sum = 0;
  for (let i = -half; i <= half; i++) {
    const t = i / down,
      w = 0.54 + 0.46 * Math.cos((Math.PI * i) / half);
    taps[i + half] = (i ? Math.sin(Math.PI * t) / (Math.PI * t) : 1) * w;
    sum += taps[i + half];
  }
  const out = new Float32Array(Math.ceil((x.length * up) / down));
  for (let n = 0; n < out.length; n++) {
    const at = n * down,
      from = Math.max(0, Math.ceil((at - half) / up)),
      to = Math.min(x.length - 1, Math.floor((at + half) / up));
    let v = 0;
    for (let i = from; i <= to; i++) v += x[i] * taps[at - i * up + half];
    out[n] = (v * up) / sum;
  }
  return out;
}

export const VIEW = 20,
  MARGIN = 2,
  TICK = 320;
export const views = (samples) =>
  Math.ceil(samples / ((VIEW - 2 * MARGIN) * SPEECH));
const STRETCH = ((VIEW - 2 * MARGIN) * SPEECH) / TICK,
  WIDE = (VIEW * SPEECH) / TICK;
// Which twenty seconds to hear for a sixteen second stretch, in ticks. Views
// lean into the song at its ends, since added silence confuses the model.
export function view(k, samples) {
  const all = Math.floor(samples / TICK),
    from = Math.max(
      0,
      Math.min(k * STRETCH - (MARGIN * SPEECH) / TICK, all - WIDE),
    );
  return { from, to: Math.min(all, from + WIDE) };
}
// Put each view's own stretch into the full sheet of letters.
export function place(sheet, rows, k, from) {
  const start = k * STRETCH,
    end = Math.min(sheet.length / SYMBOLS, start + STRETCH);
  for (let t = start; t < end; t++) {
    const at = (t - from) * SYMBOLS;
    if (at + SYMBOLS <= rows.length)
      sheet.set(rows.subarray(at, at + SYMBOLS), t * SYMBOLS);
    else sheet.fill(-20, t * SYMBOLS + 1, (t + 1) * SYMBOLS);
  }
}
// Even out the level the way the model was taught to expect.
export function level(x) {
  const out = new Float32Array(x.length);
  let mean = 0,
    sq = 0;
  for (const v of x) mean += v;
  mean /= x.length;
  for (const v of x) sq += (v - mean) ** 2;
  const sd = Math.sqrt(sq / x.length + 1e-7);
  for (let i = 0; i < x.length; i++) out[i] = (x[i] - mean) / sd;
  return out;
}
// Model letters: 0 quiet, 1 to 26 a to z, 27 apostrophe.
const ORDER = [
  7, 24, 19, 14, 5, 20, 21, 11, 10, 29, 26, 15, 17, 9, 8, 23, 30, 13, 12, 6, 16,
  25, 18, 28, 22, 31, 27,
];
export const SYMBOLS = 28;
export function letters(logits, width) {
  const n = logits.length / width,
    out = new Float32Array(n * SYMBOLS);
  for (let t = 0; t < n; t++) {
    const at = t * width,
      row = t * SYMBOLS;
    let sum = 0,
      top = -Infinity;
    for (let i = 0; i < width; i++) top = Math.max(top, logits[at + i]);
    const p = (i) => Math.exp(logits[at + i] - top);
    out[row] = p(0) + p(4);
    ORDER.forEach((id, i) => (out[row + i + 1] = p(id)));
    for (let i = 0; i < SYMBOLS; i++) sum += out[row + i];
    for (let i = 0; i < SYMBOLS; i++)
      out[row + i] = Math.log(Math.max(1e-12, out[row + i] / sum));
  }
  return out;
}

export const spell = (word) =>
  Array.from(
    word
      .normalize("NFKD")
      .toLowerCase()
      .replaceAll("’", "'")
      .replace(/[^a-z']/g, ""),
    (c) => (c === "'" ? 27 : c.charCodeAt(0) - 96),
  );
// The best single path that sings every word in order. Between words the
// singer may rest, or do anything else at a fixed cost.
export function match(
  E,
  words,
  { other = -3, inner = 0.05, early = 0.04 } = {},
) {
  const T = E.length / SYMBOLS,
    state = [-1],
    owner = [-1];
  words.forEach((w, n) => {
    spell(w.text).forEach((c, i) => {
      if (i) {
        state.push(0);
        owner.push(-1);
      }
      state.push(c);
      owner.push(n);
    });
    state.push(w.last ? -1 : -2);
    owner.push(-1);
  });
  const N = state.length;
  const back = new Uint8Array(T * N),
    skip = state.map(
      (s, j) => j > 1 && s > 0 && state[j - 1] <= 0 && s !== state[j - 2],
    );
  let D = new Float64Array(N).fill(-1e9),
    next = new Float64Array(N);
  const cost = (t, s) =>
    s > 0
      ? E[t * SYMBOLS + s]
      : s === 0
        ? E[t * SYMBOLS] - inner
        : Math.max(E[t * SYMBOLS], other) - (s === -2 ? inner : 0);
  D[0] = cost(0, state[0]);
  if (N > 1) D[1] = cost(0, state[1]);
  for (let t = 1; t < T; t++) {
    for (let j = 0; j < N; j++) {
      let v = D[j],
        b = 0;
      if (j && D[j - 1] > v) ((v = D[j - 1]), (b = 1));
      if (skip[j] && D[j - 2] > v) ((v = D[j - 2]), (b = 2));
      next[j] = v + cost(t, state[j]);
      back[t * N + j] = b;
    }
    [D, next] = [next, D];
  }
  const out = words.map((w) => ({
    text: w.text,
    start: NaN,
    end: NaN,
    n: 0,
    sum: 0,
  }));
  let j = N > 1 && D[N - 2] > D[N - 1] ? N - 2 : N - 1;
  for (let t = T - 1; t >= 0; t--) {
    const w = out[owner[j]];
    if (w) {
      w.start = (t * TICK) / SPEECH;
      if (Number.isNaN(w.end)) w.end = ((t + 1) * TICK) / SPEECH;
      w.sum -= E[t * SYMBOLS + state[j]];
      w.n++;
    }
    j -= back[t * N + j];
  }
  let last = 0;
  return out.map(({ text, start, end, n, sum }) => {
    if (!n) return { text, start: last, end: last + 0.1, loss: NaN };
    last = end;
    return { text, start: Math.max(0, start - early), end, loss: sum / n };
  });
}
