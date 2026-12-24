// Short-time energy rises, autocorrelation over 70–180 BPM and beat phase.
export function rhythm(audio) {
  const x = audio.getChannelData(0),
    size = Math.round(audio.sampleRate / 100),
    flux = [];
  let prev = 0;
  for (let i = 0; i + size < x.length; i += size) {
    let e = 0;
    for (let j = i; j < i + size; j += 3) e += x[j] ** 2;
    e = Math.log(1 + e * 50);
    flux.push(Math.max(0, e - prev));
    prev = e;
  }
  let best = 0,
    lag = 50;
  for (let k = 33; k <= 86; k++) {
    let score = 0;
    for (let j = k; j < flux.length; j++)
      score +=
        flux[j] *
        (flux[j - k] + 0.5 * (flux[j - k + 1] + (flux[j - k - 1] || 0)));
    if (score > best) {
      lag = k;
      best = score;
    }
  }
  const peaks = [],
    phase = new Float32Array(lag);
  flux.forEach((v, i) => {
    phase[i % lag] += v;
    if (v > 0.15 && v > flux[i - 1] && v >= flux[i + 1]) peaks.push(i / 100);
  });
  return {
    bpm: best ? Math.round(6000 / lag) : 120,
    origin: phase.indexOf(Math.max(...phase)) / 100,
    peaks,
  };
}
export function beat(t, { origin, bpm }) {
  let step = 60 / bpm;
  return origin + Math.round((t - origin) / step) * step;
}
export function estimate(text, t, end, grid) {
  const tokens = text.match(/\s*\S+/g) || [];
  if (!tokens.length) return [];
  const step = Math.min((end - t) / tokens.length, 60 / grid.bpm);
  const peaks = grid.peaks || [];
  const words = tokens.map((s, i) => {
    let start = t + i * step;
    if (i) {
      let lo = 0,
        hi = peaks.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (peaks[mid] < start) lo = mid + 1;
        else hi = mid;
      }
      const nearest =
        Math.abs(peaks[lo - 1] - start) <
        Math.abs((peaks[lo] ?? Infinity) - start)
          ? peaks[lo - 1]
          : peaks[lo];
      const snap =
        Math.abs(nearest - start) < step * 0.32 ? nearest : beat(start, grid);
      if (Math.abs(snap - start) < step * 0.32) start = snap;
    }
    return { len: s.length, start, end: Math.min(end, start + step * 0.86) };
  });
  return words.map((w, i) => ({
    ...w,
    end: Math.min(w.end, words[i + 1]?.start ?? end),
  }));
}
export function shift(cues, i, target, follow, duration) {
  let last = follow ? cues.length - 1 : i;
  const d = Math.max(
    (cues[i - 1]?.t ?? -0.03) + 0.03 - cues[i].t,
    Math.min(
      target - cues[i].t,
      (cues[last + 1]?.t ?? duration) - 0.03 - cues[last].t,
    ),
  );
  for (let j = i; j <= last; j++) {
    let q = cues[j];
    q.t += d;
    if (q.stop != null) q.stop += d;
    q.words?.forEach((w) => {
      w.start += d;
      w.end += d;
    });
  }
}
export function demoCues() {
  return [
    ["After you've gone", 0.13, 1.02, 1.62, 3.53],
    ["And left me crying", 3.85, 4.29, 4.72, 5.18, 6.68],
    ["After you've gone", 7.1, 7.91, 8.39, 9.91],
    ["There's no denying", 10.29, 10.88, 11.31, 12.95],
    ["You'll feel blue", 13.15, 13.66, 14.1, 16],
    ["You'll feel sad", 16.34, 16.82, 17.21, 18.96],
  ].map(([text, ...times]) => ({
    text,
    t: times[0],
    words: text
      .match(/\s*\S+/g)
      .map((s, i) => ({ len: s.length, start: times[i], end: times[i + 1] })),
  }));
}
