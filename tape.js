// A random-access, seeded transport. No mutable RNG or frame-history dependence.
function noise(i) {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}
export function tracking(t) {
  const slot = Math.floor(t / 6.4),
    frame = Math.floor(t * 24);
  const start = 0.12 + noise(slot + 28) * 1.65,
    span = 1.95 + noise(slot + 62) * 2.5;
  const u = (t - slot * 6.4 - start) / span;
  const group = Math.floor(t / 2.15);
  const dt = t - group * 2.15 - 0.2 - noise(group + 103) * 1.49;
  const burst =
    dt < 0 ? 0 : Math.max(0, 1 - dt / (0.09 + noise(group + 7) * 0.3));
  return {
    frame,
    burst,
    y: (u + Math.sin(6 * u) * 0.032) * 2300 - 180,
    band: 60 + noise(slot + 4) * 144,
    jitter: (noise(frame) - 0.5) * (3 + burst * 25),
  };
}
// `amount` lets a nostalgic word borrow a worn-tape look without the full effect.
export function tapeOverlay(g, { frame, burst, y, band }, amount = 1) {
  g.save();
  g.globalAlpha = amount;
  g.fillStyle = "#00000038";
  for (let j = 0; j < 1920; j += 7) g.fillRect(0, j, 1080, 2);
  const v = g.createLinearGradient(0, y - band, 0, y + band * 0.25);
  for (const [k, c] of [
    [0, "#afdfff00"],
    [0.7, "#c1e3ff19"],
    [0.82, "#e3f4ff43"],
    [0.85, "#10051742"],
    [1, "#18041400"],
  ])
    v.addColorStop(k, c);
  g.fillStyle = v;
  g.fillRect(0, y - band, 1080, band * 1.25);
  // Narrow horizontal sync tears, head-switch noise and brief snow.
  for (let k = 0; k < 4; k++) {
    const seed = frame * 23 + k;
    const h = 2 + noise(seed + 3) * 16;
    const row =
      k === 0
        ? y
        : burst > 0
          ? 850 + noise(seed) * 230
          : 1890 + noise(seed) * 24;
    if (row < 0 || row + h > 1920) continue;
    const off =
      (noise(seed + 179) - 0.5) * (k === 0 ? 24 : 12 + burst * 80) * amount;
    g.globalAlpha = 1;
    g.drawImage(g.canvas, 0, row, 1080, h, off, row, 1080, h);
  }
  for (let j = 0; j < (60 + burst * 170) * amount; j++) {
    const seed = frame * 330 + j;
    g.globalAlpha = 0.15 + noise(seed + 17) * 0.5;
    g.fillStyle = j % 4 ? "#deeefc" : "#ed88a3";
    g.fillRect(
      noise(seed) * 1080,
      j < 40
        ? 1890 + noise(seed + 25) * 27
        : j < 60
          ? y + noise(seed + 1) * 10
          : noise(seed + 6) * 1920,
      1 + noise(seed + 121) ** 4 * 80,
      1 + noise(seed + 82) * 3,
    );
  }
  g.restore();
}
