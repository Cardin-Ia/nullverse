// Real particles for any look: snow, rain, fire and more. Every particle is a
// function of the clock alone, so seeking and exports repeat exactly. Most fall
// behind the words. A few large soft ones pass in front.
import { clamp, hash, mix, halo } from "./glyphs.js";
import { cycle } from "./looks.js";
const TAU = Math.PI * 2;
const wrap = (v, n) => ((v % n) + n) % n;
let paths;
function shapes() {
  if (paths) return paths;
  const path = (d) => new Path2D(d);
  paths = {
    leaf: path("M0-12C9-8 10 3 0 13C-10 3-9-8 0-12ZM0-12V18"),
    petal: path("M0-10C8-9 9 2 1 10L0 7L-1 10C-9 2-8-9 0-10Z"),
    heart: path(
      "M0 10C-14 0-11-11-5-10C-2-10 0-7 0-5C0-7 2-10 5-10C11-11 14 0 0 10Z",
    ),
    feather: path("M0-20C8-10 7 8 0 18C-7 8-8-10 0-20ZM0-14V27"),
    flake: path(
      Array.from({ length: 6 }, (_, i) => {
        const w = (i * Math.PI) / 3,
          at = (r, a) =>
            (Math.cos(w + a) * r).toFixed(2) +
            " " +
            (Math.sin(w + a) * r).toFixed(2);
        return `M0 0L${at(12, 0)}M${at(7, 0)}L${at(10.5, 0.4)}M${at(7, 0)}L${at(10.5, -0.4)}`;
      }).join(""),
    ),
    glint: path("M0-12L1.4-1.4L12 0L1.4 1.4L0 12L-1.4 1.4L-12 0L-1.4-1.4Z"),
  };
  return paths;
}
export function shape(
  g,
  name,
  x,
  y,
  size,
  turn,
  color,
  alpha,
  flat = 1,
  stroke,
) {
  if (alpha < 0.01) return;
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale((size / 12) * flat, size / 12);
  g.globalAlpha = Math.min(1, alpha);
  if (stroke) {
    g.strokeStyle = color;
    g.lineWidth = stroke;
    g.stroke(shapes()[name]);
  } else {
    g.fillStyle = color;
    g.fill(shapes()[name]);
  }
  g.restore();
}
export function dot(g, color, x, y, r, alpha) {
  if (alpha < 0.01) return;
  g.globalAlpha = Math.min(1, alpha);
  g.drawImage(halo(color), x - r, y - r, 2 * r, 2 * r);
}
function disc(g, color, x, y, r, alpha) {
  g.globalAlpha = clamp(alpha);
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}
const lightly = (g) => (g.globalCompositeOperation = "screen");
// Shared falling motion: x sways, y wraps around the visible window.
function falling(n, j, { t, top, h }, speed, sway, seed) {
  const a = hash(j * 7 + seed),
    b = hash(j * 13 + seed + 1),
    z = hash(j * 29 + seed + 2);
  const y = wrap(b * (h + 160) + t * speed * (0.45 + z), h + 160) - 80;
  const x =
    wrap(a * 1180 + Math.sin(t * (0.5 + z) + j) * sway * (0.4 + z), 1180) - 50;
  return { x, y: top + y, z };
}
function streaks(g, o, count, speed, lean, long, color, alpha, wide) {
  const { t, top, h } = o;
  g.strokeStyle = color;
  for (let j = 0; j < count; j++) {
    const z = hash(j * 11 + 3),
      n = h + 300,
      way = t * speed * (0.7 + 0.6 * z) + hash(j * 17) * n,
      y = top - 150 + wrap(way, n);
    // Each pass falls somewhere else.
    const x =
      wrap(
        hash(j * 23 + Math.floor(way / n) * 7) * 1500 + (y - top) * lean,
        1500,
      ) - 200;
    const l = long * (0.5 + z);
    g.globalAlpha = alpha * (0.35 + 0.65 * z);
    g.lineWidth = wide * (0.5 + z);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - lean * l, y - l);
    g.stroke();
  }
}
function splashes(g, o, count, color, level) {
  const floor = o.top + o.h;
  g.strokeStyle = color;
  g.lineWidth = 2;
  for (let j = 0; j < count; j++) {
    const clock = o.t * 1.9 + hash(j * 5),
      p = wrap(clock, 1),
      n = Math.floor(clock) * 31 + j;
    g.globalAlpha = level * (1 - p);
    g.beginPath();
    g.ellipse(
      hash(n) * 1080,
      floor - 14 - hash(n + 9) * o.h * 0.09,
      8 + p * 44,
      2 + p * 9,
      0,
      0,
      TAU,
    );
    g.stroke();
  }
}
function fogbank(g, o, color, alpha, speed, low = 0) {
  lightly(g);
  for (let j = 0; j < 11; j++) {
    const r = 330 + hash(j * 3) * 330,
      x = wrap(hash(j * 7) * 1900 + o.t * speed * (0.5 + hash(j)), 1900) - 420,
      y =
        o.top +
        o.h * (low + (1 - low) * hash(j * 13)) +
        Math.sin(o.t * 0.3 + j) * 40;
    dot(g, color, x, y, r, alpha * (0.6 + 0.4 * Math.sin(o.t * 0.4 + j * 2)));
  }
}
function sparks(g, o, count, colors, speed, level) {
  lightly(g);
  for (let j = 0; j < count; j++) {
    const z = hash(j * 5 + 1),
      p = wrap(hash(j * 7) + (o.t * speed * (0.5 + z)) / o.h, 1),
      x =
        hash(j * 13) * 1080 +
        Math.sin(o.t * (0.9 + z) + j) * 60 +
        Math.sin(p * 9 + j) * 34,
      y = o.top + o.h * (1.03 - p * 1.06);
    const a =
      level *
      Math.sin(p * Math.PI) ** 0.7 *
      (0.55 + 0.45 * Math.sin(o.t * 9 + j * 3));
    dot(g, colors[j % colors.length], x, y, 15 + z * 30, a);
    disc(g, "#fff3cf", x, y, 1.6 + z * 3, a);
  }
}
function tumble(g, o, name, count, colors, speed, size, sway, seed) {
  for (let j = 0; j < count; j++) {
    const f = falling(count, j, o, speed, sway, seed);
    const turn = o.t * (0.5 + f.z) * (j % 2 ? 1 : -1) + j;
    shape(
      g,
      name,
      f.x,
      f.y,
      size * (0.5 + f.z * 0.9),
      turn,
      colors[j % colors.length],
      0.4 + 0.55 * f.z,
      // Turning in the air shows the thin side now and then.
      0.25 + 0.75 * Math.abs(Math.cos(o.t * (1.1 + f.z) + j)),
    );
  }
}

const kinds = {
  Snow(g, o) {
    lightly(g);
    if (o.front) {
      for (let j = 0; j < 13; j++) {
        const f = falling(13, j, o, 330, 130, 500);
        dot(g, "#dfeeff", f.x, f.y, 30 + f.z * 46, 0.5);
      }
      return;
    }
    for (let j = 0; j < 190 * o.dense; j++) {
      const f = falling(190, j, o, 175, 70, 20);
      if (j % 7) {
        disc(g, "#eef6ff", f.x, f.y, 1.4 + f.z * 3.4, 0.35 + f.z * 0.6);
        if (f.z > 0.72) dot(g, "#cfe5ff", f.x, f.y, 17, 0.55);
      } else
        shape(
          g,
          "flake",
          f.x,
          f.y,
          9 + f.z * 15,
          o.t * 0.4 + j,
          "#eaf5ff",
          0.35 + 0.5 * f.z,
          1,
          1.5,
        );
    }
  },
  Blizzard(g, o) {
    if (!o.front) fogbank(g, o, "#b9d3f2", 0.42, 560);
    lightly(g);
    const count = o.front ? 16 : 230 * o.dense;
    for (let j = 0; j < count; j++) {
      const z = hash(j * 5 + (o.front ? 900 : 0));
      const x = wrap(hash(j * 7) * 1300 + o.t * (820 + 760 * z), 1300) - 110,
        y =
          o.top +
          wrap(
            hash(j * 13) * o.h +
              o.t * (210 + 160 * z) +
              Math.sin(o.t * 3 + j) * 24,
            o.h,
          );
      const r = o.front ? 26 + z * 32 : 0;
      if (r) dot(g, "#e4f0ff", x, y, r, 0.42);
      else {
        g.globalAlpha = 0.25 + 0.6 * z;
        g.strokeStyle = "#f1f7ff";
        g.lineWidth = 1.5 + z * 3.4;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - 12 - 24 * z, y - 4 - 6 * z);
        g.stroke();
      }
    }
  },
  Rain(g, o) {
    lightly(g);
    if (o.front) return streaks(g, o, 9, 2900, 0.1, 210, "#cfe4ff", 0.2, 5);
    streaks(g, o, 125 * o.dense, 1950, 0.1, 92, "#bcd8fb", 0.72, 3);
    splashes(g, o, 26, "#b8d7ff", 0.5);
  },
  Thunderstorm(g, o) {
    lightly(g);
    if (o.front) return streaks(g, o, 14, 3300, 0.26, 250, "#d5e6ff", 0.22, 5);
    // One strike in most five-second windows. The sky glows, it never strobes.
    const n = Math.floor(o.t / 4.7),
      age = o.t - n * 4.7 - hash(n * 7) * 2.6;
    if (hash(n * 3 + 1) > 0.22 && age > 0 && age < 0.95) {
      const e = Math.exp(-age * 4.6);
      let x = 180 + hash(n * 11) * 720;
      const y0 = o.top;
      dot(g, "#9db9ff", x, y0 + o.h * 0.12, 900, 0.75 * e);
      g.strokeStyle = "#eef3ff";
      g.shadowColor = "#8fb0ff";
      g.shadowBlur = 26;
      g.lineJoin = "round";
      g.globalAlpha = e;
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(x, y0);
      for (let k = 1; k < 17; k++) {
        x += (hash(n * 37 + k) - 0.5) * 120;
        const y = y0 + (o.h * 0.56 * k) / 16;
        g.lineTo(x, y);
        if (hash(n * 41 + k) > 0.76) {
          const s = hash(k + n) > 0.5 ? 1 : -1;
          g.lineTo(x + s * 60, y + 50);
          g.lineTo(x + s * 80, y + 110);
          g.moveTo(x, y);
        }
      }
      g.stroke();
      g.shadowBlur = 0;
    }
    streaks(g, o, 170 * o.dense, 2400, 0.26, 112, "#b4cff6", 0.72, 3);
    splashes(g, o, 34, "#b8d7ff", 0.55);
  },
  Fire(g, o) {
    lightly(g);
    const floor = o.top + o.h,
      tall = Math.min(o.h * 0.3, 560);
    if (o.front) return sparks(g, o, 11, ["#ff8a2b"], 520, 0.75);
    const m = g.createLinearGradient(0, floor, 0, floor - tall * 1.9);
    m.addColorStop(0, "#ff5a14a0");
    m.addColorStop(0.4, "#c02a0a50");
    m.addColorStop(1, "#60100000");
    g.globalAlpha = 0.85 + 0.15 * Math.sin(o.t * 7) + 0.15 * o.hit;
    g.fillStyle = m;
    g.fillRect(0, floor - tall * 1.9, 1080, tall * 1.9);
    // Tongues in three layers, each brighter and shorter than the last.
    for (const [count, high, wide, near, color] of [
      [11, 1, 150, 0.5, "#e2360c"],
      [13, 0.72, 104, 0.6, "#ff7d1c"],
      [15, 0.44, 66, 0.62, "#ffd66b"],
    ]) {
      for (let j = 0; j < count; j++) {
        const r = (k) => hash(j * 31 + count * 7 + k),
          x = ((j + 0.5) / count) * 1160 - 40 + (r(1) - 0.5) * 60;
        const lick =
          0.62 +
          0.26 * Math.sin(o.t * (3.1 + 2 * r(2)) + j * 2.3) +
          0.14 * Math.sin(o.t * (7.3 + 3 * r(3)) + j);
        const rise =
            tall * high * (0.6 + 0.6 * r(4)) * lick * (1 + 0.3 * o.hit) + 60,
          w = wide * (0.7 + 0.5 * r(5)),
          lean = Math.sin(o.t * 2.1 + j * 1.7) * w * 0.55,
          curl = Math.sin(o.t * 4.3 + j) * w * 0.3,
          y = floor + 30;
        const m = g.createLinearGradient(0, y, 0, y - rise);
        m.addColorStop(0, color + "e0");
        m.addColorStop(0.45, color + "8c");
        m.addColorStop(1, color + "00");
        // Wide and faint, then narrow: a soft edge without a blur.
        for (const [k, a] of [
          [1.35, 0.3],
          [1, 0.45],
          [0.62, near],
        ]) {
          const b = w * k;
          g.globalAlpha = a;
          g.fillStyle = m;
          g.beginPath();
          g.moveTo(x - b, y);
          g.bezierCurveTo(
            x - b * 1.1,
            y - rise * 0.38,
            x - b * 0.3 + curl,
            y - rise * 0.55,
            x + lean,
            y - rise,
          );
          g.bezierCurveTo(
            x + b * 0.45 + curl,
            y - rise * 0.6,
            x + b * 1.15,
            y - rise * 0.34,
            x + b,
            y,
          );
          g.fill();
        }
      }
    }
    for (let j = 0; j < 9; j++)
      dot(
        g,
        "#ff9a35",
        j * 135,
        floor + 20,
        210 + 40 * Math.sin(o.t * 5 + j * 2),
        0.5,
      );
    sparks(g, o, 60 * o.dense, ["#ffb347", "#ff7a1f", "#ffd97a"], 330, 1);
  },
  Embers(g, o) {
    if (o.front) return sparks(g, o, 7, ["#ff7a2a"], 380, 0.6);
    sparks(g, o, 105 * o.dense, ["#ff8c32", "#ffb75a", "#ff5a26"], 210, 1);
  },
  Ash(g, o) {
    const count = o.front ? 8 : 130 * o.dense;
    for (let j = 0; j < count; j++) {
      const f = falling(count, j, o, o.front ? 210 : 105, 95, 60);
      const r = o.front ? 13 : 3 + f.z * 7;
      g.save();
      g.translate(f.x, f.y);
      g.rotate(o.t * (f.z - 0.4) + j);
      g.globalAlpha = o.front ? 0.2 : 0.25 + 0.45 * f.z;
      g.fillStyle = j % 3 ? "#8f8a8a" : "#c9c2bd";
      g.fillRect(-r, -r * 0.4, 2 * r, r * 0.8);
      g.restore();
    }
    if (!o.front) sparks(g, o, 16, ["#ff6a24"], 130, 0.7);
  },
  "Autumn Leaves"(g, o) {
    const c = ["#d8642a", "#e79a35", "#b8412b", "#c98a2c", "#8f3b24"];
    o.front
      ? tumble(g, o, "leaf", 4, c, 420, 62, 210, 700)
      : tumble(g, o, "leaf", 40 * o.dense, c, 210, 25, 170, 40);
  },
  "Cherry Blossom"(g, o) {
    const c = ["#ffc4d9", "#ff9fc1", "#ffe1ec", "#f7b1cf"];
    o.front
      ? tumble(g, o, "petal", 5, c, 330, 46, 230, 800)
      : tumble(g, o, "petal", 68 * o.dense, c, 150, 18, 190, 90);
  },
  Hearts(g, o) {
    const count = o.front ? 4 : 30 * o.dense;
    for (let j = 0; j < count; j++) {
      const z = hash(j * 5 + 2),
        p = wrap(hash(j * 7) + o.t * (0.055 + 0.05 * z), 1);
      const x = hash(j * 13) * 1080 + Math.sin(o.t * 1.1 + j) * 40,
        y = o.top + o.h * (1.06 - p * 1.12),
        size = (o.front ? 54 : 13 + z * 22) * (1 + 0.12 * o.hit),
        a = Math.sin(p * Math.PI) * (o.front ? 0.25 : 0.8);
      const color = ["#ff5f8d", "#ff8fb3", "#e8447a"][j % 3];
      lightly(g);
      dot(g, color, x, y, size * 2.3, a * 0.6);
      g.globalCompositeOperation = "source-over";
      shape(g, "heart", x, y, size, Math.sin(o.t + j) * 0.25, color, a);
    }
  },
  Fireflies(g, o) {
    lightly(g);
    for (let j = 0; j < (o.front ? 4 : 46 * o.dense); j++) {
      const s = j + (o.front ? 400 : 0),
        x =
          hash(s * 7) * 1080 +
          130 * Math.sin(o.t * 0.31 + s) +
          50 * Math.sin(o.t * 0.83 + s * 2),
        y =
          o.top +
          hash(s * 11) * o.h +
          90 * Math.cos(o.t * 0.27 + s * 3) +
          30 * Math.sin(o.t * 1.1 + s);
      const a =
        clamp(Math.sin(o.t * (0.7 + hash(s)) + s * 5) * 1.5) *
        (o.front ? 0.5 : 1);
      dot(g, "#d9ff6a", x, y, o.front ? 90 : 34, a * 0.8);
      disc(g, "#fbffd8", x, y, o.front ? 7 : 3.2, a);
    }
  },
  Stardust(g, o) {
    lightly(g);
    for (let j = 0; j < (o.front ? 7 : 170 * o.dense); j++) {
      const s = j + (o.front ? 600 : 0),
        z = hash(s * 5),
        x = wrap(hash(s * 7) * 1080 + o.t * 14 * (z - 0.3), 1080),
        y = o.top + wrap(hash(s * 11) * o.h - o.t * 22 * z, o.h),
        a =
          (0.2 + 0.8 * Math.sin(o.t * (0.9 + 2 * z) + s) ** 2) *
          (0.75 + 0.4 * o.hit);
      const color = s % 4 ? "#eef4ff" : o.palette[s % 3];
      if (o.front) dot(g, o.palette[j % 3], x, y, 62, a * 0.5);
      else if (s % 9 === 0) {
        shape(g, "glint", x, y, 9 + 17 * z, 0, color, a);
        dot(g, color, x, y, 26, a * 0.6);
      } else disc(g, color, x, y, 0.9 + z * 2.2, a);
    }
  },
  "Shooting Stars"(g, o) {
    if (o.front) return;
    kinds.Stardust(g, { ...o, dense: o.dense * 0.6 });
    for (let j = 0; j < 4; j++) {
      const clock = o.t * 0.42 + j * 0.31,
        n = Math.floor(clock) * 7 + j,
        p = (clock % 1) / 0.42;
      if (p > 1 || p < 0) continue;
      const x = -100 + hash(n * 5) * 900 + p * 620,
        y = o.top + hash(n * 9) * o.h * 0.5 + p * 330,
        long = 330 * Math.sin(p * Math.PI);
      const m = g.createLinearGradient(x, y, x - long * 0.88, y - long * 0.47);
      m.addColorStop(0, "#ffffff");
      m.addColorStop(0.2, "#bcd9ffb0");
      m.addColorStop(1, "#7fb0ff00");
      g.globalAlpha = Math.sin(p * Math.PI);
      g.strokeStyle = m;
      g.lineWidth = 4;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - long * 0.88, y - long * 0.47);
      g.stroke();
      dot(g, "#dcebff", x, y, 34, Math.sin(p * Math.PI));
    }
  },
  Bubbles(g, o) {
    lightly(g);
    for (let j = 0; j < (o.front ? 4 : 46 * o.dense); j++) {
      const z = hash(j * 5 + 3),
        p = wrap(hash(j * 7) + o.t * (0.04 + 0.07 * z), 1),
        r = (o.front ? 74 : 7 + z ** 2 * 38) * (0.8 + 0.2 * p),
        x = hash(j * 13) * 1080 + Math.sin(o.t * (1 + z) + j) * 26,
        y = o.top + o.h * (1.08 - 1.16 * p),
        a = Math.sin(p * Math.PI) ** 0.5 * (o.front ? 0.24 : 0.7);
      g.globalAlpha = a;
      g.strokeStyle = o.palette[j % 3];
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.stroke();
      dot(g, o.palette[j % 3], x, y, r * 1.5, a * 0.35);
      g.globalAlpha = a;
      g.strokeStyle = "#ffffff";
      g.beginPath();
      g.arc(x, y, r * 0.72, 3.6, 4.5);
      g.stroke();
    }
  },
  Fog(g, o) {
    o.front
      ? fogbank(g, o, "#9fb0c8", 0.2, 46, 0.55)
      : fogbank(g, o, "#93a6c4", 0.6, 30, 0.12);
  },
  Confetti(g, o) {
    const c = [...o.palette, "#ffe06b", "#6bf0c1", "#ff7db0"];
    const count = o.front ? 6 : 100 * o.dense;
    for (let j = 0; j < count; j++) {
      const f = falling(count, j, o, o.front ? 560 : 330, 90, 140);
      const s = o.front ? 26 : 6 + f.z * 11;
      g.save();
      g.translate(f.x, f.y);
      g.rotate(o.t * (1 + 2 * f.z) + j);
      g.scale(1, Math.cos(o.t * (3 + 4 * f.z) + j));
      g.globalAlpha = o.front ? 0.5 : 0.9;
      g.fillStyle = c[j % c.length];
      j % 3
        ? g.fillRect(-s, -s * 0.5, 2 * s, s)
        : g.fillRect(-s * 0.6, -s * 0.6, 1.2 * s, 1.2 * s);
      g.restore();
    }
  },
  Feathers(g, o) {
    const c = ["#f3f1ff", "#d8dcf5", "#ffffff"];
    o.front
      ? tumble(g, o, "feather", 3, c, 190, 52, 330, 820)
      : tumble(g, o, "feather", 24 * o.dense, c, 95, 21, 260, 210);
  },
  "Dust Motes"(g, o) {
    lightly(g);
    for (let j = 0; j < (o.front ? 9 : 100 * o.dense); j++) {
      const z = hash(j * 5 + (o.front ? 77 : 0)),
        x = wrap(
          hash(j * 7) * 1080 +
            o.t * 26 * (z - 0.4) +
            40 * Math.sin(o.t * 0.4 + j),
          1080,
        ),
        y = o.top + wrap(hash(j * 11) * o.h + o.t * 17 * (0.5 - z), o.h),
        a = 0.3 + 0.5 * Math.sin(o.t * (0.4 + z) + j) ** 2;
      dot(
        g,
        "#ffe2b0",
        x,
        y,
        o.front ? 60 : 8 + z * 22,
        a * (o.front ? 0.4 : 0.9),
      );
    }
  },
  Sandstorm(g, o) {
    if (!o.front) fogbank(g, o, "#b98447", 0.55, 640);
    g.lineCap = "round";
    for (let j = 0; j < (o.front ? 9 : 190 * o.dense); j++) {
      const z = hash(j * 5 + 9),
        x = wrap(hash(j * 7) * 1400 + o.t * (900 + 900 * z), 1400) - 160,
        y = o.top + hash(j * 11) * o.h + Math.sin(o.t * 2 + j) * 40;
      g.globalAlpha = (o.front ? 0.14 : 0.6) * (0.3 + 0.7 * z);
      g.strokeStyle = j % 3 ? "#e2b06f" : "#fff0cf";
      g.lineWidth = o.front ? 8 : 1 + 2.4 * z;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - (o.front ? 260 : 20 + 50 * z), y - 4);
      g.stroke();
    }
  },
  Sparks(g, o) {
    // Showers from both corners, thrown again on every other beat.
    if (o.front) return;
    lightly(g);
    g.lineCap = "round";
    const turn = Math.floor(o.beat / 2);
    for (let back = 0; back < 2; back++) {
      const n = turn - back,
        age = (o.beat / 2 - n) * 2 * o.beatLength;
      if (age > 1.9) continue;
      for (let j = 0; j < 80; j++) {
        const side = j % 2 ? 1 : -1,
          r = (k) => hash(n * 977 + j * 13 + k);
        const vx = -side * (130 + 620 * r(1)),
          vy = -(900 + 900 * r(2)) * Math.min(1, o.h / 1500 + 0.25);
        const at = (u) => [
          540 + side * 560 + vx * u,
          o.top + o.h + 10 + vy * u + 950 * u * u * 0.9,
        ];
        const life = 0.9 + r(3) * 0.9;
        if (age > life) continue;
        g.globalAlpha = (1 - age / life) * 0.95;
        g.strokeStyle = ["#ffd98a", "#ffb03b", "#fff4d8"][j % 3];
        g.lineWidth = 1.5 + 2.5 * r(4);
        g.beginPath();
        g.moveTo(...at(age));
        g.lineTo(...at(Math.max(0, age - 0.045)));
        g.stroke();
      }
    }
  },
};
export const weathers = Object.keys(kinds);
// Mixed weather holds for four lines, then drifts into the next.
export function weather(g, mode, o, i, settle) {
  if (!mode || mode === "None" || !(o.level > 0)) return;
  const pick = (k) => (mode === "Mixed" ? cycle(weathers, k >> 2, 61) : mode);
  const now = pick(i),
    was = pick(Math.max(0, i - 1));
  const list =
    now === was
      ? [[now, 1]]
      : [
          [was, 1 - settle],
          [now, settle],
        ];
  for (const [name, share] of list) {
    if (!Object.hasOwn(kinds, name) || share < 0.02) continue;
    g.save();
    g.beginPath();
    g.rect(0, o.top, 1080, o.h);
    g.clip();
    const full = share * o.level > 0.97;
    if (full) kinds[name](g, o);
    else {
      // Fade the whole scene on its own surface.
      const c = (weather.pad ??= document.createElement("canvas"));
      if (!c.width || c.width !== 1080 || c.height !== 1920) {
        c.width = 1080;
        c.height = 1920;
      }
      const k = c.getContext("2d", { willReadFrequently: true });
      k.setTransform(1, 0, 0, 1, 0, 0);
      k.globalCompositeOperation = "source-over";
      k.clearRect(0, 0, 1080, 1920);
      k.save();
      kinds[name](k, o);
      k.restore();
      g.globalAlpha = clamp(share * o.level);
      g.drawImage(c, 0, 0);
    }
    g.restore();
  }
}
