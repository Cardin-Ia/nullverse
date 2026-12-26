// Ambient scenes. Weather is typeset from the same characters as the editor,
// layered by focus distance, and seeded so any timestamp can be drawn alone.
import {
  hash,
  mix,
  clamp,
  ease,
  tint,
  cloud,
  sprite,
  halo,
  stamp,
  clear,
  volume,
  channels,
  bolt,
  gain,
} from "./glyphs.js";

const wrap = (v, n) => ((v % n) + n) % n;

// Far, middle and near planes: size, blur, speed, opacity, trail, count.
const sheets = [
  [21, 0, 760, 0.36, 4, 74],
  [34, 0, 1180, 0.66, 6, 44],
  [66, 4, 1980, 0.24, 6, 11],
];
export function rain(g, t, color, amount = 1, gust = 0.09, front = null) {
  g.save();
  sheets.forEach(([size, blur, speed, opacity, trail, count], plane) => {
    if (front !== null && front !== (plane === 2)) return;
    const streak = ["|", "|", "|", ":", ":", "."].map((ch, k) =>
      sprite(
        gust > 0.2 && ch === "|" ? "/" : ch,
        k ? color : tint(color, "#ffffff", 0.45),
        size,
        blur,
      ),
    );
    const span = 2300;
    for (let j = 0; j < count * Math.min(1.7, amount); j++) {
      const s = plane * 4001 + j * 17;
      const v = speed * (0.86 + hash(s + 1) * 0.3);
      const fall = hash(s + 2) * span + v * t;
      const pass = Math.floor(fall / span);
      const y = wrap(fall, span) - 180;
      const x = wrap(hash(s + pass * 101 + 3) * 1500 - gust * y, 1500) - 210;
      const glint = 0.55 + 0.45 * hash(s + pass * 7 + 5);
      for (let k = 0; k < trail; k++) {
        const yy = y - k * size * 0.86;
        stamp(
          g,
          streak[k],
          x + k * size * 0.86 * gust,
          yy,
          opacity *
            glint *
            (1 - k / trail) ** 1.35 *
            clear(yy) *
            Math.min(1, amount),
        );
      }
    }
  });
  // Drops break into small marks on an unseen floor.
  if (front !== true) {
    const tick = sprite(".", color, 32),
      arm = sprite("'", color, 30),
      ring = sprite("-", color, 32);
    for (let j = 0; j < 30 * Math.min(1.4, amount); j++) {
      const rate = 1.15 + hash(j + 900) * 0.8;
      const beat = t * rate + hash(j + 901) * 9,
        n = Math.floor(beat),
        p = beat - n;
      const x = hash(n * 57 + j * 11) * 1080,
        depth = hash(n * 31 + j * 13);
      const y = 1660 + depth * 215,
        a = (0.2 + 0.45 * depth) * Math.min(1, amount);
      if (p < 0.4) {
        const q = p / 0.4;
        stamp(g, tick, x, y - 12 * Math.sin(q * Math.PI), a * (1 - q));
        const lean = hash(n * 19 + j) < 0.5 ? -1 : 1;
        stamp(
          g,
          arm,
          x + lean * (10 + q * 30),
          y - 26 * Math.sin(q * 3),
          a * (1 - q),
          lean * 0.6,
        );
      }
      const q = p * (0.4 + depth);
      stamp(g, ring, x - 60 * q, y + 7, a * 0.7 * (1 - p), 0, 1 + q);
      stamp(g, ring, x + 60 * q, y + 7, a * 0.7 * (1 - p), 0, 1 + q);
    }
  }
  g.restore();
}

// Character density follows the same field as the soft volume beneath it.
const ramp = " .·:~=+*%";
function smoke(g, t, color, amount) {
  const cols = 34,
    rows = 52,
    cw = 1080 / cols,
    c = channels(tint(color, "#8593ad", 0.55));
  const field = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const u = x / 9.8,
        v = y / 12.6;
      const bend = cloud(u * 0.8 + t * 0.05, v * 0.8 + t * 0.16, 11) - 0.5;
      const d = cloud(u + bend * 2.1 - t * 0.03, v + t * 0.23 + bend, 47);
      const veil = 0.62 + 0.38 * Math.sin((x / cols) * 5 + t * 0.21);
      field[y * cols + x] =
        clamp((d - 0.4) * 2.6) * veil * mix(0.72, 1, y / rows);
    }
  volume(g, "smoke", cols, rows, 0.3 * amount, (x, y) => [
    ...c,
    field[y * cols + x] * clear((y / rows) * 1920, 0.7),
  ]);
  g.save();
  const ink = tint(color, "#c3cbdc", 0.65);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      let d = field[i];
      if (d < 0.13) continue;
      // Marks come apart where the plume thins.
      const life = Math.floor(t * 5 + hash(i) * 5);
      d += (hash(i * 7 + life) - 0.5) * 0.26;
      const ch = ramp[Math.round(clamp(d) * (ramp.length - 1))];
      if (ch === " ") continue;
      const yy = (y + 0.5) * (1920 / rows);
      stamp(
        g,
        sprite(ch, ink, 36),
        (x + 0.5) * cw,
        yy,
        (0.08 + d * 0.5) * clear(yy) * amount,
      );
    }
  g.restore();
}

function embers(g, t, front, amount = 1) {
  g.save();
  if (!front) {
    const v = g.createRadialGradient(540, 2080, 40, 540, 2080, 1150);
    const breath = 0.8 + 0.2 * Math.sin(t * 1.3) * Math.sin(t * 0.47);
    v.addColorStop(0, "#ff6a1f5c");
    v.addColorStop(0.4, "#c2300f2b");
    v.addColorStop(1, "#5a0f0500");
    g.globalAlpha = breath * amount * gain;
    g.fillStyle = v;
    g.fillRect(0, 900, 1080, 1020);
  }
  const marks = ["·", ".", "*", "'", "+", "·"];
  const heat = ["#ffe7b0", "#ffb25a", "#ff7a2c", "#d6401b", "#7c2114"];
  for (let j = 0; j < 104; j++) {
    const near = j % 13 === 0;
    if (near !== front) continue;
    const z = hash(j * 5 + 1),
      rise = near ? 330 : 95 + z * 210;
    const life = hash(j * 5 + 2) + (t * rise) / 2100,
      n = Math.floor(life),
      p = life - n;
    const y = 1980 - p * 2100;
    const drift = hash(j * 5 + n * 71 + 3);
    const sway = (q) =>
      Math.sin(q * 1.6 + j) * 46 + Math.sin(q * 3.7 + j * 2) * 15;
    const x = drift * 1160 - 40 + sway(t) + p * (drift - 0.3) * 260;
    const lean = Math.atan2(sway(t + 0.05) - sway(t), rise * 0.05);
    const flick = 0.62 + 0.38 * Math.sin(t * (6 + z * 7) + j * 3);
    const cool = clamp(p * 1.25 + (1 - flick) * 0.25);
    const color = heat[Math.min(4, Math.floor(cool * 5))];
    const a = flick * ease(p * 9) * ease((1 - p) * 2.6) * clear(y);
    const s = near
      ? sprite("*", color, 64, 9)
      : sprite(marks[j % 6], color, 24 + Math.round(z * 3) * 9, 0);
    if (!near && z > 0.62)
      stamp(g, halo("#ff7a2c"), x, y, a * 0.6 * amount, 0, 0.8);
    stamp(
      g,
      s,
      x,
      y,
      a * (near ? 0.3 : 0.95) * amount,
      lean,
      1,
      near ? 1.3 : 1.55,
    );
  }
  g.restore();
}

function snow(g, t, color, front) {
  g.save();
  const marks = ["·", ".", "*", "·", "+", "'"];
  for (let j = 0; j < 135; j++) {
    const near = j % 15 === 0;
    if (near !== front) continue;
    const z = near ? 1.5 : hash(j * 5 + 1);
    const fall = hash(j * 5 + 2) + (t * (52 + z * 118)) / 2150,
      n = Math.floor(fall),
      y = (fall - n) * 2150 - 110;
    const x =
      hash(j * 5 + n * 53 + 3) * 1220 -
      70 +
      Math.sin(t * (0.4 + z * 0.4) + j) * (24 + z * 40) +
      Math.sin(t * 0.23) * 60 * z;
    stamp(
      g,
      near
        ? sprite("*", color, 78, 12)
        : sprite(
            marks[j % 6],
            color,
            22 + Math.round(z * 4) * 9,
            z < 0.2 ? 1 : 0,
          ),
      x,
      y,
      (near ? 0.24 : 0.26 + z * 0.6) * clear(y),
      Math.sin(t * 0.5 + j) * 0.8,
    );
  }
  g.restore();
}

function fireflies(g, t, color) {
  g.save();
  const warm = tint("#e9f59a", color, 0.25);
  for (let j = 0; j < 38; j++) {
    const z = hash(j * 9 + 1),
      a = hash(j * 9 + 2) * 6.3,
      w = 0.16 + hash(j * 9 + 3) * 0.24;
    const x =
      hash(j * 9 + 4) * 1080 +
      Math.sin(t * w + a) * 150 +
      Math.sin(t * w * 2.7 + a * 3) * 42;
    const y =
      hash(j * 9 + 5) * 1980 -
      30 +
      Math.cos(t * w * 1.3 + a) * 130 +
      Math.sin(t * w * 3.1 + a) * 30;
    // Slow breaths. Most lights rest dark at any one moment.
    const glow = clamp(Math.sin(t * (0.7 + z * 0.8) + a * 2) * 1.35 - 0.2) ** 2;
    const vis = clear(y, 0.85);
    stamp(g, halo(warm), x, y, glow * 0.75 * vis, 0, 0.45 + z * 0.75);
    stamp(
      g,
      sprite(
        j % 3 ? (j % 3 > 1 ? "+" : "·") : "*",
        warm,
        30 + Math.round(z * 2) * 12,
        z > 0.85 ? 3 : 0,
      ),
      x,
      y,
      (0.1 + glow * 0.9) * vis,
    );
  }
  g.restore();
}

function aurora(g, t, palette) {
  const cols = 36,
    rows = 54,
    cw = 1080 / cols,
    ch = 1920 / rows;
  const bands = [
    tint("#38e8b6", palette[2], 0.35),
    tint("#5f7bff", palette[2], 0.3),
    tint("#c25cf0", palette[0], 0.45),
  ].map(channels);
  const light = new Float32Array(cols * rows),
    colors = new Array(cols * rows);
  for (let x = 0; x < cols; x++) {
    const u = x / cols;
    const ridge = bands.map(
      (_, j) =>
        0.4 +
        j * 0.1 +
        0.1 * Math.sin(t * 0.33 + u * 5.2 + j * 2.1) +
        0.055 * Math.sin(t * 0.61 - u * 11 + j),
    );
    const fold = bands.map(
      (_, j) => 0.35 + 0.65 * cloud(u * 7 + t * 0.12 + j * 9, t * 0.21, 5 + j),
    );
    for (let y = 0; y < rows; y++) {
      const v = y / rows;
      let sum = 0,
        r = 0,
        gr = 0,
        b = 0;
      bands.forEach((c, j) => {
        // Sharp lower hem, long fade upward.
        const d = ridge[j] - v;
        const a =
          (d > 0 ? Math.exp(-d * 6.4) : Math.exp(d * 24)) * fold[j] * 0.62;
        sum += a;
        r += c[0] * a;
        gr += c[1] * a;
        b += c[2] * a;
      });
      light[y * cols + x] = sum;
      colors[y * cols + x] = [r / sum, gr / sum, b / sum];
    }
  }
  volume(g, "aurora", cols, rows, 0.36, (x, y) => [
    ...colors[y * cols + x],
    light[y * cols + x] * clear((y / rows) * 1920, 0.62),
  ]);
  g.save();
  const inks = [palette[2], tint("#8ff5d8", palette[2], 0.4), palette[0]].map(
    (c) => tint(c, "#ffffff", 0.35),
  );
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x,
        d = light[i] * (0.7 + 0.5 * hash(x * 7 + Math.floor(t * 3 + y * 0.4)));
      if (d < 0.17) continue;
      const yy = (y + 0.5) * ch;
      stamp(
        g,
        sprite(
          d > 0.72 ? "#" : d > 0.52 ? "|" : d > 0.32 ? ":" : ".",
          inks[x % 3],
          34,
        ),
        (x + 0.5) * cw,
        yy,
        (0.08 + d * 0.5) * clear(yy, 0.85),
      );
    }
  g.restore();
}

// Code held far outside the focal plane.
function bokeh(g, t, palette, front) {
  g.save();
  const marks = ["{", "0", "}", "*", ";", "o", "(", "=", ")", "+"];
  for (let j = 0; j < 30; j++) {
    const z = hash(j * 7 + 1),
      near = z > 0.72;
    if (near !== front) continue;
    const size = 70 + Math.round(z * 5) * 34;
    const y = wrap(hash(j * 7 + 3) * 2400 - t * (14 + z * 38), 2400) - 240;
    const x = hash(j * 7 + 2) * 1080 + Math.sin(t * (0.16 + z * 0.14) + j) * 70;
    const color = tint(palette[j % 3], "#ffffff", 0.12);
    stamp(
      g,
      sprite(marks[j % 10], color, size, 3 + Math.round(z * 4) * 3),
      x,
      y,
      (0.3 + 0.16 * Math.sin(t * 0.5 + j * 2)) *
        clear(y, 0.7) *
        (near ? 0.55 : 1),
      Math.sin(t * 0.13 + j) * 0.5,
    );
    if (j % 5 === 0)
      stamp(g, halo(color), x + 90, y - 60, 0.24 * clear(y), 0, 1.6 + z);
  }
  g.restore();
}

// Barely there: motes crossing a slow key light.
function dust(g, t, color, amount = 1) {
  g.save();
  for (let j = 0; j < 34; j++) {
    const z = hash(j * 11 + 1);
    const y = wrap(hash(j * 11 + 2) * 2000 - t * (9 + z * 24), 2000) - 40;
    const x =
      wrap(hash(j * 11 + 3) * 1200 + t * (5 + z * 12), 1200) -
      60 +
      Math.sin(t * 0.3 + j) * 24;
    const lit = Math.exp(-(((x - 620 + (y - 900) * 0.35) / 330) ** 2));
    stamp(
      g,
      sprite(
        j % 5 ? "·" : "+",
        color,
        24 + Math.round(z * 3) * 8,
        z > 0.8 ? 3 : 0,
      ),
      x,
      y,
      (0.12 + lit * 0.5) * clear(y) * amount,
    );
  }
  g.restore();
}

export function discharge(g, seed, age, x, y, tx, ty, color, power) {
  // Leader reaches down, restrikes once, then its characters cool and dissolve.
  const cells = bolt(seed, x, y, tx, ty);
  const reach = (age / 0.07) * ((ty - y) / 32);
  const live =
    Math.exp(-age * 9) + 0.75 * Math.exp(-(((age - 0.17) / 0.045) ** 2));
  const after = Math.exp(-age * 2.6) * 0.42;
  g.save();
  for (const [i, q] of cells.entries()) {
    if (q.at > reach) continue;
    const fade = [1, 0.62, 0.36][q.level];
    const gone = hash(seed + i * 3) < clamp((age - 0.2) * 1.15);
    if (q.level === 0 && i % 3 === 0)
      stamp(g, halo(color), q.x, q.y, live * 0.55 * power, 0, 2);
    const jump = (hash(seed + i + Math.floor(age * 24) * 91) - 0.5) * 7 * live;
    stamp(
      g,
      sprite(
        age > 0.32 ? (hash(i + seed) < 0.5 ? ":" : ".") : q.ch,
        live > 0.35 ? "#f3f2ff" : color,
        q.level ? 32 : 46,
      ),
      q.x + jump,
      q.y,
      (gone ? 0 : 1) * (live + after) * fade * power * clear(q.y, 0.5),
    );
  }
  g.restore();
  return clamp(live) * power;
}
function distantStorm(g, t) {
  const slot = Math.floor(t / 3.9),
    age = t - slot * 3.9 - 0.4 - hash(slot + 61) * 2.2;
  if (age < 0 || age > 1.1) return;
  const x =
    hash(slot + 17) < 0.5 ? 120 + hash(slot) * 260 : 720 + hash(slot) * 250;
  const live = discharge(
    g,
    slot * 6007 + 5,
    age,
    x,
    -30,
    x + (hash(slot + 3) - 0.5) * 240,
    760,
    "#a9b8ff",
    0.62,
  );
  const v = g.createRadialGradient(x, 120, 10, x, 120, 1250);
  v.addColorStop(0, "#8fa2e066");
  v.addColorStop(1, "#28335a00");
  g.save();
  g.globalAlpha = live * 0.8 * gain;
  g.fillStyle = v;
  g.fillRect(0, 0, 1080, 1400);
  g.restore();
}

// Behind the lyric.
export function atmosphere(g, t, fx, palette, hush = 0) {
  if (fx === "Off" || fx === "Clear") return;
  const cool = tint("#a8c7e6", palette[2], 0.45);
  const rest = 1 - 0.75 * hush;
  if (fx === "Rain") {
    const v = g.createLinearGradient(0, 0, 0, 900);
    v.addColorStop(0, cool + "1c");
    v.addColorStop(1, cool + "00");
    g.save();
    g.globalAlpha = gain;
    g.fillStyle = v;
    g.fillRect(0, 0, 1080, 900);
    g.restore();
    rain(g, t, cool, rest, 0.09, false);
  } else if (fx === "Storm") {
    smoke(g, t * 1.7, cool, 0.55 * rest);
    distantStorm(g, t);
    rain(g, t, cool, 1.55 * rest, 0.3 + 0.05 * Math.sin(t * 0.6), false);
  } else if (fx === "Smoke") smoke(g, t, palette[2], rest);
  else if (fx === "Embers") embers(g, t, false, rest);
  else if (fx === "Snow") snow(g, t, tint("#e2eefc", palette[2], 0.2), false);
  else if (fx === "Fireflies") fireflies(g, t, palette[1]);
  else if (fx === "Aurora") aurora(g, t, palette);
  else if (fx === "Bokeh") bokeh(g, t, palette, false);
  else dust(g, t, tint(palette[1], "#ffffff", 0.2), rest);
}
// Between the lyric and the lens. Always out of focus, never over the line.
export function foreground(g, t, fx, palette, hush = 0) {
  const cool = tint("#a8c7e6", palette[2], 0.45);
  if (fx === "Rain") rain(g, t, cool, 1 - 0.75 * hush, 0.09, true);
  else if (fx === "Storm")
    rain(g, t, cool, 1.4, 0.3 + 0.05 * Math.sin(t * 0.6), true);
  else if (fx === "Embers") embers(g, t, true, 1 - 0.75 * hush);
  else if (fx === "Snow") snow(g, t, tint("#e2eefc", palette[2], 0.2), true);
  else if (fx === "Bokeh") bokeh(g, t, palette, true);
}
