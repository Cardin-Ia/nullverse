// More rooms for the lyrics, and one people design themselves. They stay darker
// than the type and are drawn for whatever height is visible.
import { hash, mix, clamp } from "./glyphs.js";
const TAU = Math.PI * 2;
const alpha = (color, a) =>
  color +
  Math.round(clamp(a) * 255)
    .toString(16)
    .padStart(2, "0");
const wrap = (v, n) => ((v % n) + n) % n;
function line(g, x, y, u, v) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(u, v);
  g.stroke();
}
function shade(g, y, h, ...stops) {
  const m = g.createLinearGradient(0, y, 0, y + h);
  stops.forEach((c, i) => m.addColorStop(i / (stops.length - 1), c));
  g.fillStyle = m;
  g.fillRect(0, y, 1080, h);
}
function light(g, x, y, r, color, a) {
  const m = g.createRadialGradient(x, y, 0, x, y, r);
  m.addColorStop(0, alpha(color, a));
  m.addColorStop(1, alpha(color, 0));
  g.fillStyle = m;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function ridge(g, y, tall, color, seed, bottom, pines) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, bottom);
  for (let j = 0; j <= 54; j++) {
    const x = j * 20.4;
    const v =
      0.5 +
      0.3 * Math.sin(j * 0.17 + seed) +
      0.2 * Math.sin(j * 0.41 + seed * 3);
    g.lineTo(x, y - v * tall);
    if (pines && j < 54) {
      const size = pines * (0.5 + hash(j * 7 + seed * 11));
      g.lineTo(x + 3, y - v * tall);
      g.lineTo(x + 10, y - v * tall - size);
      g.lineTo(x + 17, y - v * tall);
    }
  }
  g.lineTo(1080, bottom);
  g.fill();
}
function stars(g, t, top, h, count, seed = 0) {
  for (let j = 0; j < count; j++) {
    const z = hash(j * 3 + seed);
    g.fillStyle = alpha(
      "#eaf1ff",
      (0.2 + 0.7 * z) * (0.55 + 0.45 * Math.sin(t * (0.6 + z) + j)),
    );
    const s = 1.2 + 2.6 * z * z;
    g.fillRect(hash(j * 7 + seed) * 1080, top + hash(j * 11 + seed) * h, s, s);
  }
}
export const worlds = {
  // Deep blue with slow violet clouds and lights far out of focus.
  "Night Sky"(g, { t, top, h, c }) {
    shade(g, top, h, "#0a0920", "#070816", "#04050d");
    light(
      g,
      240 + 160 * Math.sin(t * 0.13),
      top + h * (0.3 + 0.1 * Math.sin(t * 0.17)),
      760,
      "#4c2a9c",
      0.34,
    );
    light(
      g,
      860 + 140 * Math.cos(t * 0.11),
      top + h * (0.62 + 0.12 * Math.cos(t * 0.15)),
      820,
      "#1a4396",
      0.36,
    );
    light(g, 540, top + h * 0.5, 520, c[0], 0.07);
    stars(g, t, top, h, 90);
    for (let j = 0; j < 15; j++) {
      const x = wrap(hash(j * 5) * 1180 + t * 9 * (hash(j) - 0.4), 1180) - 50,
        y = top + wrap(hash(j * 9) * h - t * 12 * hash(j * 2), h);
      light(
        g,
        x,
        y,
        22 + 34 * hash(j * 4),
        c[j % 3],
        0.16 + 0.14 * Math.sin(t * 0.6 + j),
      );
    }
  },
  "Winter Forest"(g, { t, top, h, c }) {
    shade(g, top, h, "#07112a", "#12284a", "#1c3556");
    stars(g, t, top, h * 0.5, 70, 40);
    light(g, 800, top + h * 0.17, 330, "#dbe8ff", 0.34);
    g.fillStyle = "#eef3ffd0";
    g.beginPath();
    g.arc(800, top + h * 0.17, Math.min(56, h * 0.045), 0, TAU);
    g.fill();
    light(g, 300, top + h * 0.26, 700, c[2], 0.13);
    const b = top + h;
    ridge(g, top + h * 0.7, h * 0.12, "#16304f", 1, b, h * 0.035);
    ridge(g, top + h * 0.79, h * 0.1, "#0f2440", 4, b, h * 0.06);
    ridge(g, top + h * 0.93, h * 0.07, "#0a182d", 8, b, h * 0.1);
    ridge(g, top + h * 0.985, h * 0.05, "#223a5c", 2, b);
  },
  "Ember Valley"(g, { t, top, h, c }) {
    shade(g, top, h, "#0b0610", "#260d14", "#5a1f12");
    stars(g, t, top, h * 0.45, 50, 90);
    light(
      g,
      540 + 60 * Math.sin(t * 0.2),
      top + h * 0.86,
      820,
      "#ff6a21",
      0.36 + 0.05 * Math.sin(t * 1.7),
    );
    light(g, 300, top + h * 0.5, 600, c[0], 0.07);
    const b = top + h;
    ridge(g, top + h * 0.77, h * 0.17, "#2c0f13", 3, b);
    ridge(g, top + h * 0.87, h * 0.13, "#1b090d", 6, b);
    ridge(g, top + h * 0.98, h * 0.08, "#0c0407", 1, b, h * 0.025);
  },
  // City lights out of focus behind wet glass.
  "Rainy Window"(g, { t, top, h, c }) {
    shade(g, top, h, "#070b16", "#0b1424", "#0a101c");
    for (let j = 0; j < 32; j++) {
      const r = 46 + 88 * hash(j * 3),
        x = hash(j * 7) * 1080,
        y = top + h * (0.4 + 0.6 * hash(j * 11));
      g.fillStyle = alpha(
        ["#ffb25c", "#6db4ff", c[0], "#ff6b6b"][j % 4],
        0.09 + 0.05 * Math.sin(t * 0.7 + j),
      );
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    }
    g.lineCap = "round";
    for (let j = 0; j < 80; j++) {
      const r = 2 + 5 * hash(j * 5);
      g.fillStyle = "#cfe2ff36";
      g.beginPath();
      g.arc(hash(j * 13) * 1080, top + hash(j * 17) * h, r, 0, TAU);
      g.fill();
    }
    for (let j = 0; j < 17; j++) {
      // Drops wait, then run down the pane and leave a trace.
      const clock = t * (0.1 + 0.09 * hash(j)) + hash(j * 3),
        n = Math.floor(clock) * 19 + j,
        p = wrap(clock, 1),
        q = Math.max(0, (p - 0.25) / 0.75) ** 2,
        x = hash(n * 7) * 1080,
        y = top + h * (hash(n * 5) * 0.4 + q);
      const wave = (v) => x + Math.sin(v * 0.021 + n) * 9;
      g.strokeStyle = "#b9d3ff26";
      g.lineWidth = 6;
      g.beginPath();
      for (let k = 0; k <= 9; k++) {
        const v = y - (k * Math.min(260, q * h)) / 9;
        g.lineTo(wave(v), v);
      }
      g.stroke();
      g.fillStyle = "#e3eeff90";
      g.beginPath();
      g.ellipse(wave(y), y, 7, 10, 0, 0, TAU);
      g.fill();
    }
  },
  Synthwave(g, { t, top, h, c }) {
    const y = top + h * 0.62;
    shade(g, top, h * 0.62, "#0c0420", "#2b0a45", "#5c1450");
    const r = Math.min(270, h * 0.24);
    const m = g.createLinearGradient(0, y - r * 1.5, 0, y);
    m.addColorStop(0, alpha(c[2], 0.75));
    m.addColorStop(1, alpha(c[0], 0.75));
    g.save();
    g.beginPath();
    g.arc(540, y - r * 0.45, r, 0, TAU);
    g.clip();
    g.fillStyle = m;
    for (let k = 0; k < 12; k++) {
      const f = k / 12;
      g.fillRect(
        540 - r,
        y - r * 1.45 + f * r * 1.45,
        2 * r,
        (r * 1.45) / 12 - k * 1.1,
      );
    }
    g.restore();
    // Two rows of mountains slide past at different speeds.
    for (let row = 0; row < 2; row++) {
      g.fillStyle = row ? "#0d0618" : "#210b38";
      g.beginPath();
      g.moveTo(0, y);
      for (let j = 0; j <= 28; j++) {
        const at = j + t * (row ? 0.12 : 0.05),
          i = Math.floor(at),
          v = mix(
            hash(i * 13 + row * 77),
            hash((i + 1) * 13 + row * 77),
            at - i,
          );
        g.lineTo(j * 40, y - v * h * (row ? 0.05 : 0.1));
      }
      g.lineTo(1080, y);
      g.fill();
    }
    g.fillStyle = "#0a0312";
    g.fillRect(0, y, 1080, h * 0.38 + 1);
    g.lineWidth = 2;
    for (let k = 0; k < 12; k++) {
      const p = ((k + wrap(t * 0.9, 1)) / 12) ** 2.4;
      g.strokeStyle = alpha(c[1], 0.12 + 0.5 * p);
      line(g, 0, y + p * h * 0.38, 1080, y + p * h * 0.38);
    }
    g.strokeStyle = alpha(c[1], 0.3);
    for (let j = -14; j <= 14; j++)
      line(g, 540 + j * 40, y, 540 + j * 260, top + h);
  },
  "Neon City"(g, { t, top, h, c }) {
    shade(g, top, h, "#05060f", "#0c0b1e", "#170d22");
    light(g, 540, top + h * 0.75, 640, c[0], 0.22);
    for (let row = 0; row < 3; row++) {
      const wide = 90 + row * 46,
        slide = t * (3 + row * 7),
        first = Math.floor(slide / wide);
      for (let k = first; k * wide - slide < 1080; k++) {
        const x = k * wide - slide,
          tall = h * (0.3 + 0.32 * hash(k * 17 + row * 101)) * (1 - row * 0.2),
          y = top + h - tall;
        g.fillStyle = ["#0e1126", "#0a0c1b", "#060711"][row];
        g.fillRect(x, y, wide - 8, tall);
        const s = 13 + row * 4;
        for (let v = 0; v * s * 2.1 < tall; v++)
          for (let u = 0; u < 3; u++) {
            const n = hash(k * 31 + v * 7 + u * 3 + row * 11);
            if (n > 0.42) continue;
            const on = hash(k + v * 5 + u + Math.floor(t * 0.4 + n * 9)) > 0.15;
            g.fillStyle = alpha(
              c[Math.floor(n * 7) % 3],
              on ? 0.2 + row * 0.12 : 0.04,
            );
            g.fillRect(
              x + 12 + u * (wide / 3.6),
              y + 16 + v * s * 2.1,
              s * 0.8,
              s,
            );
          }
        if (hash(k * 5 + row) > 0.72) {
          const flick = hash(Math.floor(t * 11) + k) > 0.08 ? 1 : 0.25;
          g.fillStyle = alpha(c[k & 1], 0.55 * flick);
          g.fillRect(x + wide * 0.4, y - 40, 8, 90);
          light(g, x + wide * 0.4, y, 120, c[k & 1], 0.22 * flick);
        }
      }
    }
    g.strokeStyle = "#bcd4ff24";
    for (let j = 0; j < 70; j++) {
      const x = hash(j * 3) * 1130,
        y = top + wrap(hash(j * 7) * h + t * (900 + hash(j) * 500), h);
      line(g, x, y, x - 9, y + 52);
    }
  },
  Underwater(g, { t, top, h, c }) {
    shade(g, top, h, "#0b4a63", "#06283f", "#020c17");
    for (let j = 0; j < 7; j++) {
      const x = 100 + j * 160 + Math.sin(t * 0.3 + j * 2) * 90,
        a = 0.05 + 0.05 * Math.sin(t * 0.7 + j * 1.7);
      const m = g.createLinearGradient(0, top, 0, top + h * 0.85);
      m.addColorStop(0, alpha("#a8f3ff", a * 1.7));
      m.addColorStop(1, "#a8f3ff00");
      g.fillStyle = m;
      g.beginPath();
      g.moveTo(x - 34, top);
      g.lineTo(x + 34, top);
      g.lineTo(x + 240, top + h);
      g.lineTo(x + 20, top + h);
      g.fill();
    }
    g.lineWidth = 2;
    for (let j = 0; j < 42; j++) {
      const p = wrap(hash(j * 7) + t * (0.05 + hash(j) * 0.07), 1),
        r = 4 + hash(j * 5) * 17;
      g.strokeStyle = alpha(c[1], 0.45 * Math.sin(p * Math.PI));
      g.beginPath();
      g.arc(
        hash(j * 11) * 1080 + Math.sin(t * 1.6 + j) * 22,
        top + (1 - p) * h,
        r,
        0,
        TAU,
      );
      g.stroke();
    }
    // Weeds sway on the floor.
    g.lineWidth = 7;
    for (let j = 0; j < 22; j++) {
      const x = j * 51 + hash(j) * 30,
        tall = h * (0.07 + 0.13 * hash(j * 9));
      g.strokeStyle = alpha(c[2], 0.2);
      g.beginPath();
      g.moveTo(x, top + h);
      for (let k = 1; k <= 8; k++)
        g.lineTo(
          x + Math.sin(t * 1.1 + j + k * 0.45) * k * 4,
          top + h - (tall * k) / 8,
        );
      g.stroke();
    }
  },
  Notebook(g, { t, top, h, c, i }) {
    shade(g, top, h, "#26221f", "#1d1a18");
    g.lineWidth = 2;
    g.strokeStyle = "#8fb8e03a";
    for (let y = top + 90; y < top + h; y += 62) line(g, 0, y, 1080, y);
    g.strokeStyle = "#ff6b6b66";
    line(g, 128, top, 128, top + h);
    for (let k = 0; k * 330 < h; k++) {
      g.fillStyle = "#0c0a09";
      g.beginPath();
      g.arc(58, top + 170 + k * 330, 21, 0, TAU);
      g.fill();
    }
    // A pencil doodle draws itself for each line, then the next begins.
    g.strokeStyle = alpha(c[i % 3], 0.5);
    g.lineWidth = 4;
    g.lineCap = "round";
    const p = wrap(t * 0.22, 1) * 1.4,
      kind = Math.floor(t * 0.22 + 1) % 4,
      small = Math.min(1, h / 1300),
      x0 = 860,
      y0 = top + h * 0.17;
    g.beginPath();
    for (let k = 0; k <= 120 * Math.min(1, p); k++) {
      const a = (k / 120) * TAU,
        r = [
          105 + 45 * Math.cos(a * 5),
          (k / 120) * 130,
          125 * Math.abs(Math.cos(a * 2)) + 18,
          0,
        ][kind];
      const at =
        kind === 3
          ? [
              7.6 * 16 * Math.sin(a) ** 3,
              -7.6 *
                (13 * Math.cos(a) -
                  5 * Math.cos(2 * a) -
                  2 * Math.cos(3 * a) -
                  Math.cos(4 * a)),
            ]
          : [
              Math.cos(kind === 1 ? a * 4 : a) * r,
              Math.sin(kind === 1 ? a * 4 : a) * r,
            ];
      g.lineTo(
        x0 + at[0] * small,
        y0 + at[1] * small + Math.sin(k * 1.7) * 1.5,
      );
    }
    g.stroke();
    g.font = '500 28px "IBM Plex Mono"';
    g.fillStyle = "#e7ddcf66";
    g.fillText("p. " + (i + 1), 960, top + h - 42);
  },
  Chalkboard(g, { t, top, h, c, i }) {
    shade(g, top, h, "#18352c", "#10251f");
    for (let j = 0; j < 7; j++) {
      g.save();
      g.translate(hash(j * 5) * 1080, top + hash(j * 9) * h);
      g.rotate(-0.4 + hash(j) * 0.5);
      g.scale(3.4, 1);
      light(g, 0, 0, 120, "#dff5ea", 0.055);
      g.restore();
    }
    g.font = '500 40px "IBM Plex Mono"';
    g.textBaseline = "middle";
    const notes = [
      "f(x) = love",
      "a² + b² = c²",
      "∑ nights",
      "x → ∞",
      "Δt = 0",
      "y = sin(x)",
      "if p then q",
      "e^iπ + 1 = 0",
    ];
    for (let j = 0; j < 6; j++) {
      const clock = t * 0.11 + j / 6,
        p = wrap(clock, 1),
        n = Math.floor(clock) * 6 + j,
        text = notes[wrap(n * 5 + j, notes.length)],
        side = j < 3 ? 0.06 + j * 0.095 : 0.68 + (j - 3) * 0.1;
      g.globalAlpha = 0.42 * Math.min(1, (1 - p) * 5);
      g.fillStyle = j % 3 ? "#ecfff5" : c[j % 3];
      g.save();
      g.translate(90 + hash(n * 7) * 560, top + h * (side + 0.02));
      g.rotate((hash(n * 3) - 0.5) * 0.12);
      g.fillText(text.slice(0, Math.ceil(p * 34)), 0, 0);
      g.restore();
    }
    g.globalAlpha = 1;
    g.strokeStyle = alpha(c[1], 0.32);
    g.lineWidth = 4;
    const y = top + h * 0.9;
    line(g, 90, y, 990, y);
    g.beginPath();
    for (let x = 90; x < 990 * Math.min(1, 0.1 + wrap(t * 0.13, 1.25)); x += 8)
      g.lineTo(x, y - 34 * Math.sin((x - 90) * 0.021 + i));
    g.stroke();
    for (let j = 0; j < 26; j++) {
      const p = wrap(hash(j * 3) + t * 0.06, 1);
      g.fillStyle = "#eafff44a";
      g.fillRect(hash(j * 7) * 1080, top + p * h, 3, 3);
    }
  },
  "Server Room"(g, { t, top, h, c, i }) {
    shade(g, top, h, "#04070c", "#070d16", "#03050a");
    // Racks recede to the middle on both sides.
    for (const side of [-1, 1])
      for (let k = 5; k >= 0; k--) {
        const z = 1 / (0.55 + (k + 1 - wrap(t * 0.12, 1)) * 0.34),
          x = 540 + side * 330 * z,
          wide = 150 * z,
          tall = Math.min(h * 0.94, h * 0.62 * z),
          y = 960 - tall / 2;
        g.fillStyle = alpha("#0c1420", 0.95);
        g.fillRect(side > 0 ? x : x - wide, y, wide, tall);
        g.strokeStyle = alpha(c[1], 0.12 + 0.1 * z);
        g.lineWidth = 2;
        g.strokeRect(side > 0 ? x : x - wide, y, wide, tall);
        const rows = 16;
        for (let r = 0; r < rows; r++)
          for (let u = 0; u < 4; u++) {
            const id = hash(k * 97 + r * 13 + u * 5 + (side > 0 ? 400 : 0)),
              on = hash(Math.floor(t * (2 + id * 7)) + id * 999) > 0.42;
            g.fillStyle = alpha(
              c[id < 0.7 ? 2 : id < 0.9 ? 1 : 0],
              on ? 1 : 0.16,
            );
            g.fillRect(
              (side > 0 ? x : x - wide) + wide * (0.14 + u * 0.12),
              y + ((r + 0.4) * tall) / rows,
              5 * z + 2,
              4 * z + 2,
            );
          }
      }
    light(g, 540, 960, 520, c[1], 0.13);
    g.font = '500 24px "IBM Plex Mono"';
    g.fillStyle = alpha(c[2], 0.6);
    g.fillText(
      "rack " +
        String(i + 1).padStart(2, "0") +
        "  /  " +
        (38 + 4 * Math.sin(t * 0.5)).toFixed(1) +
        " C  /  up " +
        t.toFixed(0) +
        "s",
      60,
      top + h - 40,
    );
  },
  Cathedral(g, { t, top, h, c }) {
    shade(g, top, h, "#0c0812", "#120b18", "#050308");
    const wide = 250,
      tall = Math.min(h * 0.6, 900);
    for (let j = 0; j < 3; j++) {
      const x = 540 + (j - 1) * 345,
        y = top + h * 0.05 + (j === 1 ? 0 : h * 0.04),
        sway = Math.sin(t * 0.35 + j) * 60;
      // Light falls through the glass and crosses the floor.
      const m = g.createLinearGradient(x, y, x + 160 + sway, top + h);
      m.addColorStop(0, alpha(c[j], 0.22 + 0.06 * Math.sin(t * 0.8 + j * 2)));
      m.addColorStop(1, alpha(c[j], 0));
      g.fillStyle = m;
      g.beginPath();
      g.moveTo(x - wide / 2, y + 80);
      g.lineTo(x + wide / 2, y + 80);
      g.lineTo(x + wide + 210 + sway, top + h);
      g.lineTo(x - wide / 2 + 60 + sway, top + h);
      g.fill();
      g.save();
      g.beginPath();
      g.moveTo(x - wide / 2, y + tall);
      g.lineTo(x - wide / 2, y + tall * 0.32);
      g.quadraticCurveTo(x - wide / 2, y + tall * 0.08, x, y);
      g.quadraticCurveTo(
        x + wide / 2,
        y + tall * 0.08,
        x + wide / 2,
        y + tall * 0.32,
      );
      g.lineTo(x + wide / 2, y + tall);
      g.closePath();
      g.clip();
      for (let r = 0; r < 12; r++)
        for (let u = 0; u < 4; u++) {
          const n = hash(r * 7 + u * 31 + j * 101);
          g.fillStyle = alpha(
            c[Math.floor(n * 9) % 3],
            0.16 + 0.24 * (0.5 + 0.5 * Math.sin(t * (0.4 + n) + n * 20)),
          );
          g.fillRect(
            x - wide / 2 + (u * wide) / 4 + 3,
            y + (r * tall) / 12 + 3,
            wide / 4 - 6,
            tall / 12 - 6,
          );
        }
      g.restore();
    }
    for (let j = 0; j < 50; j++) {
      const p = wrap(hash(j * 9) + t * 0.025, 1);
      g.fillStyle = alpha("#fff1d6", 0.4 * Math.sin(p * Math.PI));
      g.fillRect(
        hash(j * 3) * 1080 + Math.sin(t * 0.6 + j) * 40,
        top + h * (1 - p),
        3,
        3,
      );
    }
  },
  Arcade(g, { t, top, h, c, i }) {
    shade(g, top, h, "#07040f", "#0c0618");
    const s = 9,
      ships = [
        "00100100,00011000,00111100,01011010,11111111,10111101,10100101,00011000",
        "00011000,00111100,01111110,11011011,11111111,00100100,01011010,10100101",
      ];
    const step = Math.floor(t * 2),
      sideways = [0, 1, 2, 3, 2, 1][step % 6] * 34;
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < 8; k++) {
        if (hash(k * 7 + r * 31 + Math.floor(t / 9) * 3) < 0.16) continue;
        const bits = ships[(r + step) % 2].split(",");
        g.fillStyle = alpha(c[r], 0.55);
        bits.forEach((row, y) => {
          for (let x = 0; x < 8; x++)
            if (row[x] === "1")
              g.fillRect(
                70 + sideways + k * 114 + x * s,
                top +
                  h * 0.1 +
                  r * Math.min(112, h * 0.085) +
                  y * s * Math.min(1, h / 1200),
                s - 1,
                s * Math.min(1, h / 1200),
              );
        });
      }
    const x = 540 + Math.sin(t * 1.1) * 380,
      y = top + h * 0.9;
    g.fillStyle = alpha(c[1], 0.8);
    g.fillRect(x - 46, y, 92, 24);
    g.fillRect(x - 12, y - 22, 24, 24);
    for (let k = 0; k < 4; k++) {
      const p = wrap(t * 1.3 + k / 4, 1),
        from = 540 + Math.sin((t - p / 1.3) * 1.1) * 380;
      g.fillStyle = alpha("#ffffff", 0.7);
      g.fillRect(from - 3, y - 30 - p * h * 0.62, 6, 26);
    }
    g.font = '500 30px "IBM Plex Mono"';
    g.fillStyle = "#ffffff99";
    g.fillText(
      "1UP " + String(Math.floor(t * 130)).padStart(6, "0"),
      70,
      top + h * 0.055 + 10,
    );
    g.fillText("LINE " + (i + 1), 850, top + h * 0.055 + 10);
  },
  Custom(g, { t, top, h, c, i, title, custom }) {
    const o = { ...plainTheme, ...custom },
      clock = t * o.speed,
      n = o.amount;
    g.save();
    shade(g, top, h, o.top, o.bottom);
    const ink = (a) => alpha(o.accent, a);
    if (o.glow) {
      light(
        g,
        540 + Math.sin(clock * 0.5) * 300,
        960 + Math.cos(clock * 0.37) * h * 0.25,
        640,
        o.accent,
        0.3 * o.glow,
      );
    }
    g.strokeStyle = ink(0.32);
    g.fillStyle = ink(0.5);
    g.lineWidth = 2;
    const gap = mix(170, 48, n);
    switch (o.pattern) {
      case "Grid":
        for (let x = wrap(clock * 14, gap) - gap; x < 1080; x += gap)
          line(g, x, top, x, top + h);
        for (let y = top + wrap(clock * 14, gap) - gap; y < top + h; y += gap)
          line(g, 0, y, 1080, y);
        break;
      case "Dots":
        for (let y = top, r = 0; y < top + h + gap; y += gap, r++)
          for (let x = (r % 2) * gap * 0.5; x < 1080 + gap; x += gap) {
            const v = 0.5 + 0.5 * Math.sin(x * 0.006 + y * 0.005 - clock * 2);
            g.beginPath();
            g.arc(x, y, 2 + 8 * v, 0, TAU);
            g.fill();
          }
        break;
      case "Stars":
        for (let j = 0; j < 40 + n * 260; j++) {
          const z = 0.3 + hash(j * 3) * 0.7,
            s = 2 + z * 4;
          g.fillStyle = ink(0.3 + 0.6 * Math.sin(t * (0.5 + z) + j) ** 2);
          g.fillRect(
            hash(j * 7) * 1080,
            top + wrap(hash(j * 11) * h + clock * 34 * z, h),
            s,
            s,
          );
        }
        break;
      case "Rings":
        for (let j = 0; j < 4 + n * 14; j++) {
          const p = wrap(j / (4 + Math.floor(n * 14)) + clock * 0.07, 1);
          g.strokeStyle = ink(0.6 * Math.sin(p * Math.PI));
          g.beginPath();
          g.arc(540, 960, 60 + p * Math.max(760, h * 0.62), 0, TAU);
          g.stroke();
        }
        break;
      case "Waves":
        for (let y = top - 60; y < top + h + 60; y += gap * 0.8) {
          g.beginPath();
          for (let x = 0; x <= 1080; x += 18)
            g.lineTo(
              x,
              y +
                Math.sin(x * 0.008 + y * 0.01 + clock) * 26 +
                Math.sin(x * 0.019 - clock * 1.4) * 11,
            );
          g.stroke();
        }
        break;
      case "Stripes":
        g.fillStyle = ink(0.13);
        g.translate(540, 960);
        g.rotate(-0.6);
        for (let x = -1400 + wrap(clock * 30, gap * 2); x < 1400; x += gap * 2)
          g.fillRect(x, -1500, gap, 3000);
        g.setTransform(1, 0, 0, 1, 0, 0);
        break;
      case "Code":
        g.font = '500 28px "IBM Plex Mono"';
        for (let j = 0; j < 12 + n * 46; j++) {
          const p = wrap(hash(j * 7) + clock * 0.03 * (0.5 + hash(j)), 1);
          g.fillStyle = ink(0.55 * Math.sin(p * Math.PI));
          g.fillText(
            [
              "{ }",
              "=> ",
              "if ()",
              "</>",
              "&&",
              "0x1F",
              "null",
              "#",
              "[ ]",
              "++",
            ][j % 10],
            hash(j * 13) * 1040,
            top + (1 - p) * h,
          );
        }
        break;
    }
    g.restore();
    g.save();
    g.strokeStyle = ink(0.75);
    g.fillStyle = ink(0.85);
    g.lineWidth = 3;
    g.font = '500 26px "IBM Plex Mono"';
    const pad = 42;
    if (o.frame === "Border")
      g.strokeRect(pad, top + pad, 1080 - 2 * pad, h - 2 * pad);
    if (o.frame === "Corners")
      for (const x of [pad, 1080 - pad])
        for (const y of [top + pad, top + h - pad]) {
          const dx = x < 540 ? 70 : -70,
            dy = y < 960 ? 70 : -70;
          g.beginPath();
          g.moveTo(x + dx, y);
          g.lineTo(x, y);
          g.lineTo(x, y + dy);
          g.stroke();
        }
    if (o.frame === "Window") {
      g.fillStyle = ink(0.16);
      g.fillRect(0, top, 1080, 84);
      [c[0], c[2], c[1]].forEach((color, k) => {
        g.fillStyle = color;
        g.beginPath();
        g.arc(50 + k * 38, top + 42, 11, 0, TAU);
        g.fill();
      });
      g.fillStyle = ink(0.9);
    }
    const label = o.label || (o.frame === "Window" ? title || "" : "");
    if (label)
      g.fillText(
        label.replaceAll("{line}", i + 1).slice(0, 44),
        o.frame === "Window" ? 180 : 72,
        o.frame === "Window" ? top + 51 : top + h - 66,
        o.frame === "Window" ? 840 : 936,
      );
    g.restore();
  },
};
export const plainTheme = {
  top: "#1b1036",
  bottom: "#050409",
  accent: "#8fd0ff",
  pattern: "Grid",
  frame: "Corners",
  speed: 1,
  amount: 0.5,
  glow: 0.6,
  label: "",
};
export const patterns = [
  "Grid",
  "Dots",
  "Stars",
  "Rings",
  "Waves",
  "Stripes",
  "Code",
  "None",
];
export const frames = ["None", "Corners", "Border", "Window"];
// Settings arrive from links and old saves. Keep only what makes sense.
export function cleanTheme(raw) {
  const out = { ...plainTheme };
  if (!raw || typeof raw !== "object") return out;
  for (const k of ["top", "bottom", "accent"])
    if (/^#[0-9a-f]{6}$/i.test(raw[k])) out[k] = raw[k];
  if (patterns.includes(raw.pattern)) out.pattern = raw.pattern;
  if (frames.includes(raw.frame)) out.frame = raw.frame;
  for (const [k, high] of [
    ["speed", 3],
    ["amount", 1],
    ["glow", 1],
  ])
    if (Number.isFinite(raw[k])) out[k] = Math.min(high, Math.max(0, raw[k]));
  if (typeof raw.label === "string") out.label = raw.label.slice(0, 44);
  return out;
}
