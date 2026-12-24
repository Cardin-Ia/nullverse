// Screen finishes that work on the finished picture. Each one moves. at holds
// where the caret is on screen, hit how hard the beat or a word lands just now,
// and beat counts beats.
import { hash, clamp, halo, sprite } from "./glyphs.js";
const pool = {};
function pad(name, w, h) {
  const c = (pool[name] ??= document.createElement("canvas"));
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  const k = c.getContext("2d", { willReadFrequently: true });
  k.setTransform(1, 0, 0, 1, 0, 0);
  k.globalCompositeOperation = "source-over";
  k.globalAlpha = 1;
  k.clearRect(0, 0, w, h);
  return k;
}
// A small copy of the visible window.
function shrink(g, name, y, h, w, tall) {
  const k = pad(name, w, tall);
  k.imageSmoothingEnabled = true;
  k.drawImage(g.canvas, 0, y, 1080, h, 0, 0, w, tall);
  return k;
}
function glowAt(g, color, x, y, w, h, a) {
  g.globalAlpha = a;
  g.drawImage(halo(color), x - w / 2, y - h / 2, w, h);
}
function strip(g, y, h, dx) {
  g.drawImage(g.canvas, 0, y, 1080, h, dx, y, 1080, h);
}
const dots = {};
function pattern(g, name, size, paint) {
  if (!dots[name]) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    paint(c.getContext("2d"), size);
    dots[name] = c;
  }
  return g.createPattern(dots[name], "repeat");
}
// The heat scale: night blue, violet, red, orange, white.
const heat = (() => {
  const stops = [
    [6, 6, 38],
    [52, 12, 120],
    [170, 22, 112],
    [240, 74, 34],
    [255, 190, 44],
    [255, 252, 226],
  ];
  return Uint8ClampedArray.from({ length: 768 }, (_, i) => {
    const v = (Math.floor(i / 3) / 255) * 4.999,
      k = Math.floor(v);
    return stops[k][i % 3] + (stops[k + 1][i % 3] - stops[k][i % 3]) * (v - k);
  });
})();

export const finishes = {
  // Wide lens: every light smears sideways, flares slide against the caret and
  // the shot itself drifts slowly.
  Anamorphic(g, { t, y, h, a, at, hit, beat }) {
    const z = 1.03 + (0.012 * Math.sin(t * 0.6) + 0.014 * hit) * a,
      dx = Math.sin(t * 0.43) * 13 * a;
    g.drawImage(
      g.canvas,
      0,
      y,
      1080,
      h,
      540 - 540 * z + dx,
      960 - (h / 2) * z,
      1080 * z,
      h * z,
    );
    const x0 = 540 + (at.x - 540) * z + dx,
      y0 = 960 + (at.y - 960) * z;
    const tall = Math.max(40, Math.round(h / 9)),
      k = shrink(g, "wide", y, h, 270, tall);
    // Only what is bright leaves a streak.
    k.globalCompositeOperation = "multiply";
    k.drawImage(k.canvas, 0, 0);
    const n = pad("streak", 9, tall);
    n.drawImage(k.canvas, 0, 0, 9, tall);
    n.globalCompositeOperation = "multiply";
    n.fillStyle = "#5aa6ff";
    n.fillRect(0, 0, 9, tall);
    g.globalCompositeOperation = "screen";
    g.globalAlpha = a;
    for (let i = 0; i < 3 + Math.round(hit * 3); i++)
      g.drawImage(n.canvas, 0, y, 1080, h);
    // A beam runs the full width through the caret and flickers like glass.
    const live = 0.62 + 0.1 * Math.sin(t * 9) + 0.38 * hit;
    const beam = (x, v, wide, thick, color, level) => {
      const m = g.createLinearGradient(x - wide, 0, x + wide, 0);
      m.addColorStop(0, color + "00");
      m.addColorStop(0.42, color + "70");
      m.addColorStop(0.5, "#f2faff");
      m.addColorStop(0.58, color + "70");
      m.addColorStop(1, color + "00");
      g.fillStyle = m;
      g.globalAlpha = a * level;
      g.fillRect(0, v - thick / 2, 1080, thick);
      g.globalAlpha = a * level * 0.24;
      g.fillRect(0, v - thick * 3.5, 1080, thick * 7);
    };
    beam(x0, y0, 780 + 420 * hit, 4 + 7 * hit, "#4d9bff", live);
    glowAt(g, "#3f7dff", x0, y0, 620, 380, a * (0.3 + 0.35 * hit));
    // Soft ghosts travel through the middle, opposite to the light.
    for (let i = 0; i < 6; i++) {
      const f = [-0.45, -0.9, 0.35, -1.35, 0.7, -1.8][i],
        x = 540 + (x0 - 540) * f + Math.sin(t * 0.7 + i) * 90,
        v = 960 + (y0 - 960) * f + Math.sin(t * 0.5 + i * 2) * h * 0.17,
        s = 150 + hash(i * 7) * 260,
        color = ["#4aa3ff", "#8c6bff", "#48ffe0", "#ff8f5a"][i % 4];
      glowAt(g, color, x, v, s, s * 2.1, a * (0.22 + 0.26 * hit));
      g.strokeStyle = color;
      g.lineWidth = 2;
      g.globalAlpha = a * (0.09 + 0.12 * hit);
      g.beginPath();
      g.ellipse(x, v, s * 0.24, s * 0.5, 0, 0, Math.PI * 2);
      g.stroke();
    }
    // Another light crosses the frame every eight beats.
    const p = (((beat / 8) % 1) + 1) % 1,
      v = 960 - h * (0.27 - 0.1 * Math.sin(beat / 5));
    beam(-250 + 1580 * p, v, 620, 4, "#6db6ff", Math.sin(p * Math.PI) * 0.8);
    glowAt(
      g,
      "#6db6ff",
      -250 + 1580 * p,
      v,
      300,
      190,
      a * Math.sin(p * Math.PI) * 0.6,
    );
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.fillStyle = "#010103";
    g.fillRect(0, y, 1080, h * 0.065);
    g.fillRect(0, y + h * 0.935, 1080, h * 0.065 + 1);
  },
  VHS(g, { t, y, h, a, hit }) {
    const f = Math.floor(t * 15);
    for (let j = 0; j < 9; j++) {
      const r = (k) => hash(f * 31 + j * 7 + k);
      if (r(1) < 0.42)
        strip(g, y + r(2) * h, 5 + r(3) * 38, (r(4) - 0.5) * 34 * a);
    }
    // The tracking band rolls up through the picture.
    const band = y + h - ((t * 0.21) % 1.25) * h;
    for (let j = 0; j < 9; j++)
      strip(g, band + j * 11, 11, Math.sin(j * 1.9 + t * 40) * 38 * a);
    g.fillStyle = "#ffffff1c";
    g.fillRect(0, band, 1080, 99);
    const k = pad("shift", 540, Math.round(h / 2));
    k.drawImage(g.canvas, 0, y, 1080, h, 0, 0, 540, Math.round(h / 2));
    k.globalCompositeOperation = "multiply";
    k.fillStyle = "#c80a4a";
    k.fillRect(0, 0, 540, h);
    g.globalCompositeOperation = "screen";
    g.globalAlpha = a * 0.55;
    g.drawImage(k.canvas, 11 + 14 * hit, y, 1080, h);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = a;
    g.fillStyle = "#0000003a";
    for (let j = y; j < y + h; j += 6) g.fillRect(0, j, 1080, 2);
    g.font = '500 40px "IBM Plex Mono"';
    g.textBaseline = "alphabetic";
    g.fillStyle = "#f4f7ffd8";
    const s = Math.max(0, Math.floor(t)),
      two = (v) => String(v).padStart(2, "0");
    if (s % 2 === 0 || t % 2 < 1.5)
      g.fillText("PLAY >", 74, y + h * 0.075 + 24);
    g.fillText(
      "SP 0:" + two(Math.floor(s / 60)) + ":" + two(s % 60),
      74,
      y + h * 0.95,
    );
  },
  "8mm Film"(g, { t, y, h, a }) {
    const f = Math.floor(t * 16),
      r = (k) => hash(f * 53 + k);
    // The film never sits quite still in the gate.
    g.globalAlpha = a;
    g.drawImage(
      g.canvas,
      0,
      y,
      1080,
      h,
      (r(1) - 0.5) * 9 * a,
      y + (r(2) - 0.5) * 13 * a,
      1080,
      h,
    );
    g.globalCompositeOperation = "color";
    g.globalAlpha = a * 0.5;
    g.fillStyle = "#b98a55";
    g.fillRect(0, y, 1080, h);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = a;
    g.fillStyle = "rgba(255,226,170," + (0.025 + 0.05 * r(3)) + ")";
    g.fillRect(0, y, 1080, h);
    for (let j = 0; j < 3; j++) {
      const slow = Math.floor(t * 1.4 + j * 0.4);
      if (hash(slow * 19 + j) < 0.45) continue;
      g.fillStyle = j ? "#fff3d62e" : "#00000066";
      g.fillRect(hash(slow * 7 + j) * 1080 + (r(j + 9) - 0.5) * 8, y, 2 + j, h);
    }
    for (let j = 0; j < 13; j++) {
      g.fillStyle = j % 3 ? "#0a0502c0" : "#fff2d0b0";
      const s = 2 + r(j * 3 + 20) ** 4 * 17;
      g.beginPath();
      g.ellipse(
        r(j * 5 + 21) * 1080,
        y + r(j * 7 + 22) * h,
        s,
        s * 0.5,
        r(j) * 6,
        0,
        7,
      );
      g.fill();
    }
    g.fillStyle = "#070403";
    g.beginPath();
    g.rect(-2, y - 2, 1084, h + 4);
    g.roundRect(26, y + 26, 1028, h - 52, 60);
    g.fill("evenodd");
  },
  Glitch(g, { t, y, h, a, hit }) {
    // Calm between beats, torn on them.
    const f = Math.floor(t * 18),
      power = a * (0.18 + 0.95 * hit);
    for (let j = 0; j < 12; j++) {
      const r = (k) => hash(f * 71 + j * 13 + k);
      if (r(1) > 0.15 + power * 0.65) continue;
      const top = y + r(2) * h;
      strip(g, top, 8 + r(3) * h * 0.06, (r(4) - 0.5) * 260 * power);
      if (r(5) < 0.4) {
        g.globalCompositeOperation = "difference";
        g.fillStyle = ["#00e5ff", "#ff0a5c", "#3dff6e"][j % 3];
        g.globalAlpha = 0.55 * clamp(power);
        g.fillRect(r(6) * 900, top, 60 + r(7) * 300, 6 + r(8) * 34);
        g.globalCompositeOperation = "source-over";
        g.globalAlpha = 1;
      }
    }
  },
  Chromatic(g, { t, y, h, a, hit }) {
    const d = (11 + 26 * hit + 4 * Math.sin(t * 1.3)) * a,
      tall = Math.round(h / 2),
      whole = pad("whole", 540, tall);
    whole.drawImage(g.canvas, 0, y, 1080, h, 0, 0, 540, tall);
    g.fillStyle = "#000";
    g.fillRect(0, y, 1080, h);
    g.globalCompositeOperation = "lighter";
    ["#ff0000", "#00ff00", "#0000ff"].forEach((color, i) => {
      const k = pad("one", 540, tall);
      k.drawImage(whole.canvas, 0, 0);
      k.globalCompositeOperation = "multiply";
      k.fillStyle = color;
      k.fillRect(0, 0, 540, tall);
      // Channels part toward the edges, like a cheap lens.
      const grow = (i - 1) * d;
      g.drawImage(
        k.canvas,
        -grow + (i - 1) * d * 0.5,
        y - (grow * h) / 1080,
        1080 + 2 * grow,
        h + (2 * grow * h) / 1080,
      );
    });
  },
  Bloom(g, { t, y, h, a, hit }) {
    const tall = Math.round(h / 12),
      k = shrink(g, "bloom", y, h, 90, tall);
    k.globalCompositeOperation = "multiply";
    k.drawImage(k.canvas, 0, 0);
    const n = shrink(g, "bloom2", y, h, 26, Math.round(h / 42));
    g.globalCompositeOperation = "screen";
    const breathe = 0.8 + 0.2 * Math.sin(t * 1.7);
    g.globalAlpha = a * clamp(breathe + 0.3 * hit);
    for (let i = 0; i < 2; i++) {
      const s = 1 + i * 0.02 + 0.03 * hit;
      g.drawImage(k.canvas, 540 - 540 * s, 960 - (h / 2) * s, 1080 * s, h * s);
    }
    g.globalAlpha = a * (0.6 + 0.4 * hit);
    g.drawImage(n.canvas, 0, y, 1080, h);
  },
  Halftone(g, { t, y, h, a, hit }) {
    // Printed dots that swell with light and shift like a loose press.
    const size = 12,
      cols = 90,
      rows = Math.ceil(h / size),
      k = shrink(g, "tone", y, h, cols, rows),
      px = k.getImageData(0, 0, cols, rows).data;
    g.globalAlpha = a;
    g.fillStyle = "#0b0a10b8";
    g.fillRect(0, y, 1080, h);
    const sway = Math.sin(t * 0.9) * 2.5;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 4,
          v = Math.max(px[i], px[i + 1], px[i + 2]) / 255;
        if (v < 0.15) continue;
        const s = size * Math.min(1.15, Math.sqrt(v) * (1.05 + 0.25 * hit));
        g.fillStyle = `rgb(${px[i] * 1.25 + 20},${px[i + 1] * 1.25 + 16},${px[i + 2] * 1.25 + 20})`;
        g.beginPath();
        g.arc(
          (c + 0.5 + (r % 2) / 2) * size + sway,
          y + (r + 0.5) * size,
          s / 2,
          0,
          7,
        );
        g.fill();
      }
  },
  Thermal(g, { t, y, h, a }) {
    const w = 270,
      tall = Math.round(h / 4),
      k = shrink(g, "heat", y, h, w, tall),
      image = k.getImageData(0, 0, w, tall),
      d = image.data;
    for (let r = 0; r < tall; r++) {
      // Heat shimmers upward.
      const lift = 9 * Math.sin(r * 0.09 + t * 3.2);
      for (let c = 0; c < w; c++) {
        const i = (r * w + c) * 4,
          v = Math.min(
            255,
            Math.max(
              0,
              ((d[i] * 0.4 + d[i + 1] * 0.45 + d[i + 2] * 0.15) / 255) ** 0.72 *
                300 +
                lift,
            ),
          );
        const j = (v | 0) * 3;
        d[i] = heat[j];
        d[i + 1] = heat[j + 1];
        d[i + 2] = heat[j + 2];
      }
    }
    k.putImageData(image, 0, 0);
    g.globalAlpha = a;
    g.drawImage(k.canvas, 0, y, 1080, h);
  },
  "Night Vision"(g, { t, y, h, a }) {
    g.globalAlpha = a;
    g.globalCompositeOperation = "color";
    g.fillStyle = "#35ff62";
    g.fillRect(0, y, 1080, h);
    g.globalCompositeOperation = "screen";
    g.fillStyle = "#0a3d16";
    g.fillRect(0, y, 1080, h);
    const f = Math.floor(t * 20);
    g.save();
    g.translate(hash(f) * 120, hash(f + 5) * 120);
    g.fillStyle = pattern(g, "noise", 128, (k, n) => {
      for (let i = 0; i < 2600; i++) {
        k.fillStyle = "rgba(150,255,170," + hash(i * 3) * 0.2 + ")";
        k.fillRect(hash(i * 7) * n, hash(i * 11) * n, 2, 2);
      }
    });
    g.fillRect(-130, y - 130, 1340, h + 260);
    g.restore();
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "#b8ffc21c";
    g.fillRect(0, y + ((t * 260) % h), 1080, 36);
    const m = g.createRadialGradient(
      540,
      960,
      h * 0.2,
      540,
      960,
      Math.max(620, h * 0.56),
    );
    m.addColorStop(0, "#00080100");
    m.addColorStop(1, "#000801f2");
    g.fillStyle = m;
    g.fillRect(0, y, 1080, h);
    g.fillStyle = "#9dffae";
    g.font = '500 32px "IBM Plex Mono"';
    g.textBaseline = "alphabetic";
    if (t % 1 < 0.6) g.fillText("[REC]", 80, y + h * 0.09);
    g.fillText(
      "NV " + (18 + 3 * Math.sin(t * 0.4)).toFixed(1) + "x",
      850,
      y + h * 0.09,
    );
  },
  Pixel(g, { y, h, a, hit }) {
    // Blocks grow for a moment when something lands.
    const size = 9 + Math.round(9 * hit),
      w = Math.round(1080 / size),
      tall = Math.round(h / size),
      k = shrink(g, "pixel", y, h, w, tall);
    g.globalAlpha = a;
    g.imageSmoothingEnabled = false;
    g.drawImage(k.canvas, 0, y, 1080, h);
    g.fillStyle = "#0000002b";
    for (let j = 0; j <= tall; j++) g.fillRect(0, y + (j * h) / tall, 1080, 2);
    for (let j = 0; j <= w; j++) g.fillRect((j * 1080) / w, y, 2, h);
  },
  Hologram(g, { t, y, h, a, hit }) {
    const f = Math.floor(t * 14);
    g.globalAlpha = a;
    g.globalCompositeOperation = "color";
    g.fillStyle = "#36dcff";
    g.fillRect(0, y, 1080, h);
    g.globalCompositeOperation = "screen";
    g.globalAlpha = a * (0.32 + 0.3 * hit);
    const d = 9 + 20 * hit + 4 * Math.sin(t * 2.1);
    g.drawImage(g.canvas, 0, y, 1080, h, -d, y - d * 0.6, 1080, h);
    g.drawImage(g.canvas, 0, y, 1080, h, d, y + d * 0.4, 1080, h);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = a * (0.8 + 0.2 * hash(f));
    g.fillStyle = "#00141f55";
    for (let j = y - 8 + ((t * 34) % 8); j < y + h; j += 8)
      g.fillRect(0, j, 1080, 3);
    const sweep = y + h * (1.1 - ((t * 0.32) % 1.2));
    g.globalCompositeOperation = "screen";
    const m = g.createLinearGradient(0, sweep, 0, sweep + 170);
    m.addColorStop(0, "#7feaff66");
    m.addColorStop(1, "#7feaff00");
    g.fillStyle = m;
    g.fillRect(0, sweep, 1080, 170);
  },
};

// Hits that last under half a second. a runs from 0 to 1, s from 1 to 0.
const RAY = Math.PI * 2;
export const impacts = {
  Shockwave(g, { a, s, h, color }) {
    // Rings of the picture itself, pushed outward.
    const r = 90 + a * 820;
    for (let j = 3; j >= 0; j--) {
      const d = r - j * 34;
      if (d < 30) continue;
      g.save();
      g.globalAlpha = 1;
      g.beginPath();
      g.arc(0, 0, d + 17, 0, RAY);
      g.arc(0, 0, Math.max(1, d - 17), 0, RAY, true);
      g.clip();
      const z = 1 + 0.13 * s * (1 - j * 0.2);
      g.drawImage(
        g.canvas,
        0,
        960 - h / 2,
        1080,
        h,
        -540 * z,
        (-h / 2) * z,
        1080 * z,
        h * z,
      );
      g.restore();
    }
    g.strokeStyle = color;
    g.lineWidth = 3 + 15 * s;
    g.globalAlpha = s * 0.9;
    g.beginPath();
    g.arc(0, 0, r + 20, 0, RAY);
    g.stroke();
  },
  Negative(g, { a, s, h }) {
    // One inverted wedge that sweeps off, never a full-screen flash.
    g.globalCompositeOperation = "difference";
    g.globalAlpha = Math.min(0.86, s * 3);
    g.fillStyle = "#ffffff";
    const x = -1000 + a * 2700;
    g.beginPath();
    g.moveTo(x, -h / 2);
    g.lineTo(x + 330, -h / 2);
    g.lineTo(x + 110, h / 2);
    g.lineTo(x - 220, h / 2);
    g.fill();
  },
  "Zoom Punch"(g, { s, h }) {
    for (let j = 1; j <= 5; j++) {
      const z = 1 + j * 0.055 * s;
      g.globalAlpha = (0.42 * s) / (0.6 + j * 0.4);
      g.drawImage(
        g.canvas,
        0,
        960 - h / 2,
        1080,
        h,
        -540 * z,
        (-h / 2) * z,
        1080 * z,
        h * z,
      );
    }
  },
  Slice(g, { s, h, seed, color }) {
    // The picture is cut along a slant and the halves slip apart.
    const lean = (hash(seed + 3) - 0.5) * 260,
      d = 74 * s;
    const c = pad("slice", 1080, Math.round(h));
    c.drawImage(g.canvas, 0, 960 - h / 2, 1080, h, 0, 0, 1080, Math.round(h));
    g.globalAlpha = 1;
    for (const side of [-1, 1]) {
      g.save();
      g.beginPath();
      g.moveTo(-541, -lean);
      g.lineTo(541, lean);
      g.lineTo(541, (side * h) / 2);
      g.lineTo(-541, (side * h) / 2);
      g.clip();
      g.drawImage(c.canvas, -540 + side * d, -h / 2 + side * d * 0.18);
      g.restore();
    }
    g.globalAlpha = s;
    g.strokeStyle = color;
    g.lineWidth = 2 + 9 * s;
    g.beginPath();
    g.moveTo(-560, -lean);
    g.lineTo(560, lean);
    g.stroke();
  },
  "Speed Lines"(g, { a, s, h, seed, color }) {
    for (let j = 0; j < 70; j++) {
      const y = (hash(j * 13 + seed) - 0.5) * h,
        clear = Math.min(1, Math.max(0, Math.abs(y) - 60) / 170);
      if (!clear) continue;
      const long = 180 + hash(j * 5) * 640,
        x = -1100 + ((hash(j * 29) * 1300 + a * 2300) % 2200);
      g.globalAlpha = s * clear * (0.35 + 0.6 * hash(j * 3));
      g.fillStyle = j % 4 ? "#fff4e8" : color;
      g.fillRect(x, y, long, 2 + hash(j * 7) * 7);
    }
  },
  Shatter(g, { a, s, h, seed, color }) {
    g.lineCap = "round";
    for (let j = 0; j < 15; j++) {
      const w = (j / 15) * RAY + hash(j + seed) * 0.3;
      let x = 0,
        y = 0;
      g.strokeStyle = j % 3 ? "#f4fbff" : color;
      g.lineWidth = 1.5 + 4 * s * hash(j * 3);
      g.beginPath();
      g.moveTo(Math.cos(w) * 130, Math.sin(w) * 90);
      for (let k = 1; k <= 7; k++) {
        const turn = w + (hash(j * 17 + k + seed) - 0.5) * 0.8,
          reach = 130 + k * 115 * Math.min(1, 0.45 + a * 2);
        x = Math.cos(turn) * reach;
        y = Math.sin(turn) * reach * Math.min(1.5, h / 1100);
        g.lineTo(x, y);
        if (k % 3 === 0) {
          const o = (w + 0.36) % RAY;
          g.moveTo(x, y);
          g.lineTo(
            Math.cos(o) * reach * 0.96,
            Math.sin(o) * reach * 0.96 * Math.min(1.5, h / 1100),
          );
          g.moveTo(x, y);
        }
      }
      g.globalAlpha = s;
      g.stroke();
    }
  },
  Ink(g, { a, s, h, seed, color }) {
    // Splashes with a ragged rim, thrown outward, dripping as they fade.
    const out = 1 - (1 - a) ** 4;
    g.fillStyle = color;
    g.globalAlpha = Math.min(1, s * 1.6) * 0.85;
    for (let j = 0; j < 30; j++) {
      const w = hash(j * 7 + seed) * RAY,
        far = 330 + hash(j * 11 + seed) * 380 + 120 * out,
        r = (hash(j * 13 + seed) ** 3 * 78 + 6) * (0.4 + 0.6 * out),
        x = Math.cos(w) * far,
        y = Math.sin(w) * far * Math.min(1.35, h / 1080);
      g.beginPath();
      for (let k = 0; k <= 26; k++) {
        const v = (k / 26) * RAY,
          spike = 0.72 + 0.7 * hash((k % 26) * 5 + j * 17) ** 4,
          // The side away from the middle throws further.
          reach = r * spike * (1 + 0.8 * Math.max(0, Math.cos(v - w)) ** 6);
        g.lineTo(x + Math.cos(v) * reach, y + Math.sin(v) * reach);
      }
      g.fill();
      for (let k = 1; k < 4; k++) {
        const f = far + r * (1.5 + k * 0.8);
        g.beginPath();
        g.arc(
          Math.cos(w + 0.02 * k) * f,
          Math.sin(w) * f * Math.min(1.35, h / 1080),
          r * (0.26 - k * 0.055),
          0,
          RAY,
        );
        g.fill();
      }
      if (r > 26) {
        const long = r * (0.6 + 3 * a * hash(j * 3)),
          thin = r * 0.07;
        g.beginPath();
        g.roundRect(x - thin, y, 2 * thin, r * 0.6 + long, thin);
        g.fill();
      }
    }
  },
  "Glyph Blast"(g, { a, s, h, seed, color }) {
    const out = 1 - (1 - a) ** 3;
    for (let j = 0; j < 54; j++) {
      const w = j * 2.4 + seed,
        far = 190 + out * (240 + hash(j * 5 + seed) * 620),
        image = sprite("{}<>/*+;=#"[j % 10], j % 3 ? color : "#fff4e8", 72);
      g.save();
      g.globalAlpha = Math.min(1, s * 1.5);
      g.translate(
        Math.cos(w) * far,
        Math.sin(w) * far * Math.min(1.4, h / 1080),
      );
      g.rotate(w + a * 5 * (j % 2 ? 1 : -1));
      const z = 1 + hash(j * 3) * 1.6;
      g.scale(z, z);
      g.drawImage(image, -image.width / 2, -image.height / 2);
      g.restore();
    }
  },
};
