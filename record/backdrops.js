// The room behind the record. paint draws what is there, lit what shines, both
// once and in units of the record's radius: x 0 is the middle of the record, y 0
// the line where wall meets desk, up is negative. desk paints the table top. live
// adds what moves; at(x, y) gives a place on the wall in pixels. Add an entry and
// the menus, the Auto Director and sharing know it.
import {
  TAU,
  blend,
  clamp,
  dark,
  fade,
  glow,
  hash,
  light,
  mix,
  stream,
  wrap,
} from "./space.js";
import { rooms } from "./rooms.js";

export const wash = (g, x, y, w, h, stops, across) => {
  const m = across
    ? g.createLinearGradient(x, 0, x + w, 0)
    : g.createLinearGradient(0, y, 0, y + h);
  stops.forEach(([at, c]) => m.addColorStop(at, c));
  g.fillStyle = m;
  g.fillRect(x, y, w, h);
};
const rect = (g, c, x, y, w, h, r = 0) => {
  g.fillStyle = c;
  if (!r) return g.fillRect(x, y, w, h);
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
// Records standing in a row, seen from their backs.
function spines(g, c, x, y, w, h, seed, tones) {
  const r = stream(seed);
  let at = x;
  while (at < x + w) {
    const s = 0.018 + r() * 0.03,
      tone = tones[Math.floor(r() * tones.length)],
      tilt = r() < 0.05 ? 0.02 : 0;
    const top = y + r() * h * 0.05;
    g.fillStyle = blend(tone, r() < 0.5 ? "#000000" : "#ffffff", r() * 0.4);
    g.globalAlpha = 0.55 + 0.45 * r();
    g.beginPath();
    g.moveTo(at + tilt, top);
    g.lineTo(at + s + tilt, top);
    g.lineTo(at + s, y + h);
    g.lineTo(at, y + h);
    g.fill();
    g.globalAlpha = 0.5;
    g.fillStyle = "#000000";
    g.fillRect(at + s - 0.004, top, 0.004, h);
    if (r() < 0.6) {
      g.globalAlpha = 0.45;
      g.fillStyle = light(tone, 0.6);
      g.fillRect(
        at + s * 0.3,
        top + h * (0.1 + r() * 0.3),
        s * 0.35,
        h * (0.15 + r() * 0.35),
      );
    }
    at += s;
  }
  g.globalAlpha = 1;
}
function plank(g, c, x, y, w, tone, thick = 0.045) {
  rect(g, tone, x, y, w, thick);
  rect(g, light(tone, 0.25), x, y, w, 0.008);
  wash(g, x, y + thick, w, 0.1, [
    [0, "#000000aa"],
    [1, "#00000000"],
  ]);
}
function plant(g, c, x, y, s, tone, seed = 1) {
  const leaf = blend(tone, c.wall, 0.35);
  for (let j = 0; j < 26; j++) {
    const a = -Math.PI / 2 + (hash(j * 3 + seed) - 0.5) * 2.5,
      l = s * (0.35 + 0.55 * hash(j * 7 + seed));
    const tx = x + Math.cos(a) * l,
      ty = y - s * 0.3 + Math.sin(a) * l;
    g.strokeStyle = dark(leaf, 0.3);
    g.lineWidth = s * 0.02;
    g.beginPath();
    g.moveTo(x, y - s * 0.25);
    g.quadraticCurveTo(x + (tx - x) * 0.3, ty, tx, ty);
    g.stroke();
    g.fillStyle = blend(leaf, hash(j) > 0.5 ? "#ffffff" : "#000000", 0.18);
    g.save();
    g.translate(tx, ty);
    g.rotate(a + 0.6);
    g.beginPath();
    g.ellipse(0, 0, s * 0.13, s * 0.055, 0, 0, TAU);
    g.fill();
    g.restore();
  }
  const pot = blend(c.shelf, c.wall, 0.25);
  g.fillStyle = pot;
  g.beginPath();
  g.moveTo(x - s * 0.24, y - s * 0.34);
  g.lineTo(x + s * 0.24, y - s * 0.34);
  g.lineTo(x + s * 0.17, y);
  g.lineTo(x - s * 0.17, y);
  g.fill();
  rect(g, light(pot, 0.18), x - s * 0.27, y - s * 0.39, s * 0.54, s * 0.08);
}
function skyline(g, x0, x1, y, h, tone, seed, step = 0.1) {
  const r = stream(seed);
  g.fillStyle = tone;
  for (let x = x0; x < x1;) {
    const w = step * (0.6 + r());
    const H = h * (0.3 + 0.7 * r());
    g.fillRect(x, y - H, w * 0.96, H);
    if (r() > 0.7)
      g.fillRect(x + w * 0.45, y - H - h * 0.14, w * 0.05, h * 0.14);
    x += w;
  }
}
function skylights(g, c, x0, x1, y, h, seed, step = 0.1, strength = 1) {
  const r = stream(seed),
    l = stream(seed + 5);
  for (let x = x0; x < x1;) {
    const w = step * (0.6 + r()),
      H = h * (0.3 + 0.7 * r());
    r();
    for (let a = x + 0.012; a < x + w - 0.02; a += 0.022)
      for (let b = y - H + 0.018; b < y - 0.02; b += 0.03) {
        const k = l();
        if (k < 0.55) continue;
        g.globalAlpha = (0.25 + 0.7 * l()) * strength * (0.25 + 0.75 * c.night);
        g.fillStyle = k > 0.95 ? c.a : k > 0.91 ? c.b : c.glass;
        g.fillRect(a, b, 0.011, 0.014);
      }
    x += w;
  }
  g.globalAlpha = 1;
}
// The frame of a big window, bars included.
function sash(g, tone, x, y, w, h, nx, ny, bar = 0.03) {
  g.fillStyle = tone;
  g.fillRect(x - bar, y - bar, w + 2 * bar, bar);
  g.fillRect(x - bar, y + h, w + 2 * bar, bar);
  for (let i = 0; i <= nx; i++)
    g.fillRect(
      x + (w * i) / nx - (i ? (i === nx ? 0 : bar / 2) : bar),
      y,
      bar * (i && i < nx ? 0.7 : 1),
      h,
    );
  for (let j = 1; j < ny; j++)
    g.fillRect(x, y + (h * j) / ny - bar * 0.3, w, bar * 0.6);
}

// Stars, or specks, inside a rectangle.
const dotted = (g, c, x, y, w, h, n, seed, strength = 1) => {
  for (let j = 0; j < n; j++) {
    g.globalAlpha = (0.2 + 0.8 * hash(j * 3 + seed)) * strength;
    const s = 0.003 + 0.007 * hash(j * 5 + seed) ** 3;
    g.fillStyle = j % 9 ? "#ffffff" : c.b;
    g.beginPath();
    g.arc(x + w * hash(j * 7 + seed), y + h * hash(j * 11 + seed), s, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;
};
// Open sky for this time of day.
function heaven(g, c, x, y, w, h, deep = 1) {
  const [top, mid, low] = {
    Night: [
      dark(c.wall, 0.55),
      blend(c.wall, c.shelf, 0.3),
      blend(c.shelf, c.a, 0.32),
    ],
    Dawn: ["#5a6aa8", "#d59bb8", "#ffd0a8"],
    Day: ["#4f9be0", "#9ccdf2", "#e4f2fb"],
    Sunset: ["#3b2a68", "#c4517a", "#ffa45c"],
  }[c.hour];
  wash(g, x, y, w, h, [
    [0, top],
    [mix(0.3, 0.55, deep), mid],
    [1, low],
  ]);
}
// Table tops: boards running along, with a grain of their own.
function boards(g, tone, { l, r, d }, grain = 0.7) {
  wash(g, l, 0, r - l, d, [
    [0, light(tone, 0.07)],
    [0.5, tone],
    [1, dark(tone, 0.55)],
  ]);
  const n = stream(91);
  for (let j = 0; j < 90 * grain; j++) {
    const y = n() * d;
    g.strokeStyle = fade(j % 3 ? "#000000" : "#ffffff", 0.05 + 0.07 * n());
    g.lineWidth = 0.004 + 0.012 * n();
    g.beginPath();
    g.moveTo(l, y);
    for (let x = l; x < r; x += 0.5)
      g.lineTo(x + 0.5, y + 0.02 * Math.sin(x * 2.3 + j));
    g.stroke();
  }
  if (grain > 0.3)
    for (let y = 0.3; y < d; y += 0.46) {
      g.fillStyle = "#00000048";
      g.fillRect(l, y, r - l, 0.012);
      g.fillStyle = fade(light(tone, 0.5), 0.16);
      g.fillRect(l, y + 0.012, r - l, 0.006);
    }
}
// Text in these small units. Canvas fonts dislike sizes under a pixel.
function small(g, s, x, y, size) {
  g.save();
  g.translate(x, y);
  g.scale(size / 20, size / 20);
  g.font = '600 20px "IBM Plex Mono"';
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.fillText(s, 0, 0);
  g.restore();
}
function neon(g, color, s, x, y, size) {
  g.fillStyle = color;
  small(g, s, x, y, size);
  g.globalAlpha = 0.75;
  g.fillStyle = light(color, 0.7);
  small(g, s, x + size * 0.02, y - size * 0.02, size);
  g.globalAlpha = 1;
}
// Made-up covers and posters: a few shapes in the scene's colors.
function art(g, c, x, y, s, seed, h = s) {
  const r = stream(seed * 31 + 7),
    pick = () =>
      c.see(
        [c.a, c.b, c.warm, c.trim, "#f1eadb", "#1a1626"][Math.floor(r() * 6)],
        0.12,
      );
  g.save();
  g.beginPath();
  g.rect(x, y, s, h);
  g.clip();
  rect(g, pick(), x, y, s, h);
  const kind = Math.floor(r() * 5);
  for (let j = 0; j < 7; j++) {
    g.fillStyle = pick();
    g.globalAlpha = 0.9;
    if (kind === 0) {
      g.beginPath();
      g.arc(x + s / 2, y + h * 0.45, s * 0.42 * (1 - j / 7), 0, TAU);
      g.fill();
    } else if (kind === 1) g.fillRect(x, y + (h * j) / 7, s, h / 14);
    else if (kind === 2) {
      g.beginPath();
      g.moveTo(x + s * r(), y + h);
      g.lineTo(x + s * r(), y + h * r() * 0.6);
      g.lineTo(x + s * r(), y + h);
      g.fill();
    } else if (kind === 3)
      g.fillRect(x + s * r() * 0.8, y + h * r() * 0.8, s * 0.3, s * 0.3);
    else {
      g.beginPath();
      g.arc(
        x + s * (0.2 + 0.6 * r()),
        y + h * (0.2 + 0.5 * r()),
        s * 0.18 * r() + s * 0.04,
        0,
        TAU,
      );
      g.fill();
    }
  }
  g.globalAlpha = 1;
  g.restore();
  rect(g, "#00000055", x, y + h, s, 0.012);
}
function poster(g, c, x, y, w, h, seed) {
  rect(g, "#00000050", x + 0.012, y + 0.016, w, h);
  rect(g, c.see("#ded6da"), x, y, w, h);
  art(g, c, x + 0.022, y + 0.022, w - 0.044, seed * 17, h - 0.12);
  g.fillStyle = c.see("#2b2533");
  rect(g, c.see("#2b2533"), x + 0.03, y + h - 0.075, w * 0.5, 0.018);
  rect(g, c.see("#2b2533"), x + 0.03, y + h - 0.045, w * 0.32, 0.012);
}
function pineShape(g, x, y, h, tone) {
  for (let j = 0; j < 5; j++) {
    const w = h * 0.36 * (1 - j * 0.17),
      b = y - h * (0.08 + j * 0.17);
    g.fillStyle = blend(tone, "#000000", 0.34 - j * 0.06);
    g.beginPath();
    g.moveTo(x - w, b);
    g.lineTo(x, b - h * 0.33);
    g.lineTo(x + w, b);
    g.fill();
  }
}
function cosmos(g, c, x, y, w, h, seed) {
  rect(g, blend("#04040c", c.wall, 0.28), x, y, w, h);
  for (let j = 0; j < 16; j++) {
    const a = x + w * hash(j * 3 + seed),
      b = y + h * hash(j * 7 + seed),
      s = 0.4 + 1.1 * hash(j * 11 + seed),
      m = g.createRadialGradient(a, b, 0, a, b, s);
    const tone = [c.a, c.b, c.shelf, c.trim][j % 4];
    m.addColorStop(0, fade(tone, 0.16));
    m.addColorStop(1, fade(tone, 0));
    g.fillStyle = m;
    g.fillRect(x, y, w, h);
  }
  dotted(g, c, x, y, w, h, 1100, seed + 40);
}

export const backdrops = {
  "Record Shelf": {
    note: "shelves of records and pink lit windows",
    fits: "Night Hype Hard",
    paint(g, c, { l, r, u }) {
      wash(g, l, -u, r - l, u, [
        [0, dark(c.wall, 0.25)],
        [0.55, c.wall],
        [1, light(c.wall, 0.07)],
      ]);
      const tones = [
        c.shelf,
        blend(c.shelf, c.a, 0.25),
        blend(c.shelf, c.b, 0.14),
        dark(c.shelf, 0.35),
        light(c.shelf, 0.16),
      ];
      // Shelves climb as high as the picture goes.
      for (let j = 0, y = -0.8; y > -u - 1; j++, y -= 0.74) {
        plank(g, c, l, y, r - l, dark(c.shelf, 0.45));
        spines(
          g,
          c,
          -0.44 + (j % 2) * -0.5,
          y - 0.56,
          r + 0.6,
          0.56,
          40 + j,
          tones,
        );
        if (j % 2 === 0) {
          wash(g, l, y - 0.6, -0.44 - l, 0.6, [
            [0, dark(c.wall, 0.5)],
            [1, dark(c.wall, 0.2)],
          ]);
        } else spines(g, c, l, y - 0.5, -0.94 - l, 0.5, 90 + j, tones);
      }
      // The amplifier that gives the glow: a dark case with a wooden top.
      const case0 = dark(c.wall, 0.3);
      rect(g, case0, -0.46, -0.6, 1.22, 0.6, 0.02);
      rect(g, light(case0, 0.14), -0.46, -0.6, 1.22, 0.012);
      rect(g, light(case0, 0.1), -0.46, -0.225, 1.22, 0.009);
      for (const [x, y, s] of [
        [0.47, -0.33, 0.055],
        [0.4, -0.1, 0.028],
        [0.54, -0.1, 0.028],
        [0.67, -0.1, 0.028],
      ]) {
        g.strokeStyle = light(c.shelf, 0.4);
        g.lineWidth = 0.006;
        g.beginPath();
        g.arc(x, y, s, 0, TAU);
        g.stroke();
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + s * 0.6, y - s * 0.6);
        g.stroke();
      }
      plant(g, c, -0.79, -0.01, 0.66, "#6a5fc0", 4);
      plant(g, c, -2.75, -0.02, 0.6, "#6a5fc0", 9);
      // More of the wall for wide pictures: speakers and stacked records.
      for (const x of [-1.75, 1.72]) {
        rect(g, dark(c.wall, 0.45), x - 0.24, -0.74, 0.48, 0.74, 0.015);
        for (const [y, s] of [
          [-0.56, 0.08],
          [-0.24, 0.16],
        ]) {
          g.fillStyle = dark(c.shelf, 0.55);
          g.beginPath();
          g.arc(x, y, s, 0, TAU);
          g.fill();
          g.strokeStyle = light(c.shelf, 0.1);
          g.lineWidth = 0.012;
          g.stroke();
          g.fillStyle = dark(c.shelf, 0.2);
          g.beginPath();
          g.arc(x, y, s * 0.36, 0, TAU);
          g.fill();
        }
      }
      spines(g, c, 2.15, -0.56, 1.5, 0.56, 17, tones);
      spines(g, c, -3.6, -0.5, 1.4, 0.5, 23, tones);
    },
    lit(g, c) {
      for (const x of [-0.265, -0.118, 0.028]) {
        g.fillStyle = c.a;
        g.beginPath();
        g.roundRect(x, -0.49, 0.088, 0.17, [0.044, 0.044, 0.02, 0.02]);
        g.fill();
      }
      rect(g, c.a, -0.31, -0.185, 0.265, 0.165);
      rect(g, c.a, 0.015, -0.185, 0.265, 0.165);
    },
    spill: [
      [-0.08, -0.38, 0.62, 0.42],
      [-0.02, -0.08, 0.8, 0.4],
    ],
    // The needles of the two meters follow the sound.
    live(S, at) {
      const { g, c } = S;
      for (const [i, x] of [-0.178, 0.147].entries()) {
        const a =
          -Math.PI / 2 -
          0.75 +
          1.4 * clamp(0.2 + 0.55 * S.bass + 0.35 * (i ? S.snare : S.kick));
        const [X, Y] = at(x, -0.012),
          l = 0.145 * S.v.k;
        g.strokeStyle = "#1a0716";
        g.lineWidth = Math.max(1, 0.008 * S.v.k);
        g.beginPath();
        g.moveTo(X, Y);
        g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l);
        g.stroke();
      }
    },
  },

  "City Window": {
    note: "a windowsill over the city at night",
    fits: "Night Sad Wonder",
    paint(g, c, a) {
      const { l, r, u } = a;
      heaven(g, c, l, -u, r - l, u, 1);
      dotted(g, c, l, -u, r - l, u * 0.75, 260, 7, c.night);
      const far = blend(c.wall, c.shelf, 0.35);
      skyline(g, l, r, 0, 0.92, blend(far, c.air, 0.25), 11, 0.15);
      skylights(g, c, l, r, 0, 0.92, 11, 0.15, 0.5);
      skyline(g, l, r, 0, 0.58, blend(c.wall, "#05040a", 0.5), 19, 0.12);
      skylights(g, c, l, r, 0, 0.58, 19, 0.12, 1);
      const wood = blend(c.see("#e8dfe6"), c.wall, 0.42);
      for (let x = -3.72; x < r; x += 1.86)
        sash(g, wood, x + 0.05, -2.9, 1.76, 2.86, 2, 2, 0.045);
      // Curtains gather at the sides.
      for (const s of [-1, 1])
        for (let j = 0; j < 9; j++) {
          const x = s < 0 ? l + j * 0.055 : r - 0.5 + j * 0.055;
          wash(g, x, -u, 0.06, u, [
            [0, blend(c.shelf, "#000000", 0.35 + 0.3 * (j % 2))],
            [1, blend(c.shelf, "#000000", 0.55 + 0.2 * (j % 2))],
          ]);
        }
    },
    desk: (g, c, a) => boards(g, blend(c.see("#d9cfd6"), c.desk, 0.72), a, 0.9),
    live(S, at) {
      // Red lamps on the far towers and a plane crossing now and then.
      const { g, c, t } = S;
      for (let j = 0; j < 8; j++) {
        const [x, y] = at(
          -1.9 + j * 0.55 + 0.2 * hash(j),
          -0.62 - 0.35 * hash(j * 3),
        );
        glow(
          g,
          "#ff4a3a",
          x,
          y,
          0.035 * S.v.k,
          0.035 * S.v.k,
          c.night * (0.25 + 0.7 * S.blink(hash(j * 5))),
        );
      }
      const u = wrap(t / 26 + 0.3, 1),
        [px, py] = at(-2.6 + 5.2 * u, -1.72 + 0.25 * u);
      glow(
        g,
        "#ffffff",
        px,
        py,
        0.03 * S.v.k,
        0.03 * S.v.k,
        wrap(t, 1) < 0.16 ? 0.9 : 0.25,
      );
    },
  },
  "Bedroom Desk": {
    note: "a wooden desk, a lamp, posters on the wall",
    fits: "Chill Sad Love",
    paint(g, c, { l, r, u }) {
      const wall = blend(c.wall, c.warm, 0.1 * c.night);
      wash(g, l, -u, r - l, u, [
        [0, dark(wall, 0.3)],
        [1, light(wall, 0.05)],
      ]);
      for (let x = Math.floor(l / 0.34) * 0.34; x < r; x += 0.34)
        rect(g, fade("#000000", 0.14), x, -u, 0.012, u);
      // A small window with the night in it.
      heaven(g, c, 0.98, -1.75, 0.86, 1.0, 1);
      dotted(g, c, 0.98, -1.75, 0.86, 0.6, 40, 3, c.night);
      skyline(g, 0.98, 1.84, -0.75, 0.3, dark(c.wall, 0.4), 5, 0.09);
      sash(
        g,
        blend(c.see("#cfc3cc"), c.wall, 0.45),
        0.98,
        -1.75,
        0.86,
        1.0,
        2,
        2,
        0.04,
      );
      poster(g, c, -0.62, -1.3, 0.42, 0.58, 1);
      poster(g, c, -0.1, -1.18, 0.34, 0.46, 2);
      poster(g, c, 0.34, -1.36, 0.46, 0.6, 3);
      poster(g, c, -1.72, -1.24, 0.5, 0.68, 4);
      poster(g, c, 2.2, -1.2, 0.5, 0.66, 5);
      plank(g, c, l, -1.62, r - l, c.see("#8a5f3e"));
      const books = [
        c.see("#b0553f"),
        c.see("#d6a24a"),
        c.see("#4e7f86"),
        c.see("#c9bfae"),
        c.see("#6d4a72"),
      ];
      spines(g, c, -1.0, -2.02, 0.9, 0.4, 61, books);
      spines(g, c, 0.3, -1.98, 0.7, 0.36, 67, books);
      spines(g, c, -2.6, -2.0, 1.1, 0.38, 71, books);
      plant(g, c, 0.1, -1.62, 0.36, "#4f8f63", 3);
      plank(g, c, l, -2.5, r - l, c.see("#8a5f3e"));
      spines(g, c, -0.7, -2.88, 1.4, 0.38, 83, books);
      // The lamp: foot, two arms and a shade that throws light down.
      const metal = c.see("#d8b46a", 0.2);
      rect(g, dark(metal, 0.4), -1.02, -0.035, 0.24, 0.035, 0.012);
      g.strokeStyle = metal;
      g.lineWidth = 0.022;
      g.lineJoin = "round";
      g.beginPath();
      g.moveTo(-0.9, -0.03);
      g.lineTo(-1.04, -0.42);
      g.lineTo(-0.78, -0.78);
      g.stroke();
      g.save();
      g.translate(-0.76, -0.78);
      g.rotate(-0.5);
      g.fillStyle = metal;
      g.beginPath();
      g.moveTo(-0.05, -0.05);
      g.lineTo(0.05, -0.05);
      g.lineTo(0.15, 0.14);
      g.lineTo(-0.15, 0.14);
      g.fill();
      g.restore();
    },
    lit(g, c) {
      g.save();
      g.translate(-0.76, -0.78);
      g.rotate(-0.5);
      g.fillStyle = light(c.warm, 0.55);
      g.beginPath();
      g.ellipse(0, 0.145, 0.145, 0.035, 0, 0, TAU);
      g.fill();
      g.restore();
      const m = g.createRadialGradient(-0.68, -0.6, 0.02, -0.5, -0.1, 1.15);
      m.addColorStop(0, fade(c.warm, 0.75));
      m.addColorStop(0.35, fade(c.warm, 0.3));
      m.addColorStop(1, fade(c.warm, 0));
      g.fillStyle = m;
      g.beginPath();
      g.moveTo(-0.8, -0.62);
      g.lineTo(-0.58, -0.72);
      g.lineTo(0.75, 0);
      g.lineTo(-1.25, 0);
      g.fill();
    },
    spill: [[-0.6, -0.35, 1.0, 0.7, "warm"]],
    desk: (g, c, a) => boards(g, c.see("#7a4c2c", 0.1), a),
  },
  "Studio Monitors": {
    note: "two screens, foam panels and strips of light",
    fits: "Party Hype",
    paint(g, c, { l, r, u }) {
      const wall = dark(c.wall, 0.35);
      wash(g, l, -u, r - l, u, [
        [0, dark(wall, 0.3)],
        [1, wall],
      ]);
      // Foam wedges.
      for (let j = 0, y = -u; y < -1.12; y += 0.4, j++)
        for (let x = Math.floor(l / 0.4) * 0.4; x < r; x += 0.4) {
          const turned = (Math.round(x / 0.4) + j) % 2;
          for (let n = 0; n < 4; n++)
            turned
              ? wash(
                  g,
                  x + n * 0.096 + 0.008,
                  y + 0.008,
                  0.09,
                  0.384,
                  [
                    [0, light(wall, 0.12)],
                    [1, dark(wall, 0.4)],
                  ],
                  true,
                )
              : wash(g, x + 0.008, y + n * 0.096 + 0.008, 0.384, 0.09, [
                  [0, light(wall, 0.12)],
                  [1, dark(wall, 0.4)],
                ]);
        }
      for (const x of [-0.98, 0.04]) {
        rect(g, "#06060a", x, -0.98, 0.94, 0.66, 0.02);
        rect(g, blend("#0c1020", c.wall, 0.3), x + 0.022, -0.958, 0.896, 0.6);
        rect(g, "#101018", x + 0.42, -0.32, 0.1, 0.24);
        rect(g, "#181822", x + 0.26, -0.09, 0.42, 0.05, 0.02);
      }
      for (const x of [-1.62, 1.52, -2.7, 2.6]) {
        rect(
          g,
          blend("#15151d", c.wall, 0.2),
          x - 0.21,
          -0.78,
          0.42,
          0.74,
          0.02,
        );
        for (const [y, s, tone] of [
          [-0.6, 0.075, "#2b2b35"],
          [-0.29, 0.155, "#d9b53a"],
        ]) {
          g.fillStyle = "#08080c";
          g.beginPath();
          g.arc(x, y, s, 0, TAU);
          g.fill();
          g.fillStyle = c.see(tone, 0.2);
          g.beginPath();
          g.arc(x, y, s * 0.8, 0, TAU);
          g.fill();
          g.fillStyle = "#14141b";
          g.beginPath();
          g.arc(x, y, s * 0.3, 0, TAU);
          g.fill();
        }
      }
    },
    lit(g, c, { l, r }) {
      wash(
        g,
        l,
        -1.115,
        r - l,
        0.028,
        [
          [0, c.a],
          [0.5, c.b],
          [1, c.a],
        ],
        true,
      );
      wash(
        g,
        l,
        -0.02,
        r - l,
        0.014,
        [
          [0, c.b],
          [0.5, c.a],
          [1, c.b],
        ],
        true,
      );
    },
    spill: [
      [-0.7, -1.08, 1.6, 0.6],
      [0.9, -1.08, 1.6, 0.6, "b"],
    ],
    live(S, at) {
      const { g, c, v, song, t } = S,
        k = v.k,
        tall = v.cp / 0.8;
      // Left: the song as a track that scrolls. Right: its spectrum.
      const [x0, y0] = at(-0.958, -0.958);
      const w = 0.896 * k,
        h = 0.6 * k * tall;
      for (let row = 0; row < 4; row++) {
        const y = y0 + h * (0.16 + row * 0.215);
        for (let j = 0; j < 44; j++) {
          const at0 = t + (j / 44 - 0.35) * 9,
            e =
              at0 < 0 || at0 > song.duration
                ? 0
                : [song.energy, song.partLevel, song.voice, song.bass][row](
                    at0,
                  );
          const b =
            h *
            0.17 *
            clamp(e * (0.5 + 0.5 * hash(Math.floor(at0 * 4.9) * 7 + row)));
          g.fillStyle = fade(
            [c.a, c.b, c.warm, c.trim][row],
            j / 44 < 0.35 ? 0.9 : 0.4,
          );
          g.fillRect(x0 + (j / 44) * w, y - b / 2, w / 58, Math.max(1, b));
        }
      }
      g.fillStyle = "#ffffffc0";
      g.fillRect(
        x0 + w * 0.35,
        y0 + h * 0.04,
        Math.max(1, k * 0.005),
        h * 0.92,
      );
      const [x1, y1] = at(0.062, -0.358);
      for (let j = 0; j < 32; j++) {
        const b = h * 0.88 * clamp(S.bands[j] * 1.05);
        g.fillStyle = fade(blend(c.b, c.a, j / 31), 0.85);
        g.fillRect(x1 + (j + 0.15) * (w / 32), y1 - b, w / 32 - w / 100, b);
      }
      glow(
        g,
        c.b,
        x0 + w * 1.05,
        y0 + h * 0.5,
        w * 1.3,
        h * 1.1,
        0.2 + 0.18 * S.kick,
        0,
      );
    },
    desk: (g, c, a) => boards(g, blend("#17151d", c.desk, 0.4), a, 0.35),
  },
  Rooftop: {
    note: "under the sky, over the streets",
    fits: "Hype Night Party",
    paint(g, c, { l, r, u }) {
      heaven(g, c, l, -u, r - l, u, 0.9);
      dotted(g, c, l, -u, r - l, u * 0.8, 420, 17, c.night);
      skyline(g, l, r, -0.12, 0.8, blend(c.wall, c.shelf, 0.42), 31, 0.17);
      skylights(g, c, l, r, -0.12, 0.8, 31, 0.17, 0.6);
      skyline(g, l, r, -0.12, 0.42, blend(c.wall, "#04040a", 0.45), 37, 0.14);
      skylights(g, c, l, r, -0.12, 0.42, 37, 0.14, 1);
      // Water tower.
      const wood = blend(c.see("#7a5a44"), c.wall, 0.4);
      for (const x of [-0.98, -0.62])
        rect(g, dark(wood, 0.4), x, -0.62, 0.025, 0.62);
      g.strokeStyle = dark(wood, 0.4);
      g.lineWidth = 0.014;
      g.beginPath();
      g.moveTo(-0.97, -0.1);
      g.lineTo(-0.6, -0.55);
      g.moveTo(-0.6, -0.1);
      g.lineTo(-0.97, -0.55);
      g.stroke();
      wash(
        g,
        -1.05,
        -1.12,
        0.5,
        0.52,
        [
          [0, light(wood, 0.1)],
          [0.6, wood],
          [1, dark(wood, 0.5)],
        ],
        true,
      );
      for (let y = -1.02; y < -0.62; y += 0.13)
        rect(g, dark(wood, 0.55), -1.05, y, 0.5, 0.014);
      g.fillStyle = dark(wood, 0.25);
      g.beginPath();
      g.moveTo(-1.1, -1.12);
      g.lineTo(-0.8, -1.36);
      g.lineTo(-0.5, -1.12);
      g.fill();
      // Parapet.
      wash(g, l, -0.16, r - l, 0.16, [
        [0, light(c.shelf, 0.02)],
        [0.12, dark(c.shelf, 0.5)],
        [1, dark(c.shelf, 0.72)],
      ]);
      rect(g, light(c.shelf, 0.14), l, -0.175, r - l, 0.022);
      for (const x of [2.0, -2.6]) {
        rect(g, dark(c.shelf, 0.35), x, -0.5, 0.6, 0.5, 0.015);
        for (let j = 0; j < 7; j++)
          rect(g, dark(c.shelf, 0.65), x + 0.05, -0.44 + j * 0.055, 0.5, 0.025);
      }
    },
    lit(g, c, { l, r }) {
      // A string of bulbs across the roof.
      for (let j = 0; j < 40; j++) {
        const x = l + ((r - l) * j) / 39,
          y = -1.16 + 0.12 * Math.sin((x + 1) * 3.4) ** 2;
        g.fillStyle = light(c.warm, 0.5);
        g.beginPath();
        g.arc(x, y, 0.021, 0, TAU);
        g.fill();
      }
    },
    spill: [[0, -1.05, 1.8, 0.35, "warm"]],
    live: (S, at) => backdrops["City Window"].live(S, at),
    desk: (g, c, a) => boards(g, blend(c.see("#5d5a68"), c.desk, 0.6), a, 0),
  },
  "Dorm Desk": {
    note: "pinned notes, a light strip, a pennant",
    fits: "Chill Hype",
    paint(g, c, { l, r, u }) {
      const wall = blend(c.wall, c.b, 0.08);
      wash(g, l, -u, r - l, u, [
        [0, wall],
        [1, light(wall, 0.05)],
      ]);
      // Painted blocks.
      g.fillStyle = "#00000030";
      for (let j = 0, y = 0; y > -u; y -= 0.24, j++) {
        g.fillRect(l, y, r - l, 0.01);
        for (let x = Math.floor(l) + (j % 2) * 0.26; x < r; x += 0.52)
          g.fillRect(x, y - 0.24, 0.01, 0.24);
      }
      const cork = c.see("#b98654", 0.05);
      rect(g, dark(cork, 0.5), -0.92, -1.36, 1.28, 0.92, 0.015);
      rect(g, cork, -0.88, -1.32, 1.2, 0.84);
      dotted(g, { b: dark(cork, 0.5) }, -0.88, -1.32, 1.2, 0.84, 200, 5, 0.4);
      const paper = ["#f4efe2", "#ffe08a", "#ffb3c7", "#aee3e8", "#c9f0b4"];
      for (let j = 0; j < 13; j++) {
        g.save();
        g.translate(
          -0.76 + 0.2 * (j % 6) + 0.05 * hash(j),
          -1.16 + 0.3 * Math.floor(j / 5) + 0.08 * hash(j * 3),
        );
        g.rotate((hash(j * 7) - 0.5) * 0.4);
        const s = 0.13 + 0.05 * hash(j * 11);
        rect(
          g,
          c.see(paper[j % 5], 0.2),
          -s / 2,
          -s / 2,
          s,
          s * (j % 3 ? 1 : 1.3),
        );
        if (j % 3 === 0)
          rect(
            g,
            c.see([c.a, c.b, c.warm][((j % 9) / 3) | 0], 0.3),
            -s * 0.4,
            -s * 0.4,
            s * 0.8,
            s * 0.75,
          );
        else
          for (let n = 0; n < 4; n++)
            rect(
              g,
              "#3a344680",
              -s * 0.38,
              -s * 0.3 + n * s * 0.18,
              s * (0.45 + 0.3 * hash(j + n)),
              s * 0.05,
            );
        rect(
          g,
          c.see("#e0483e", 0.4),
          -0.012,
          -s / 2 - 0.004,
          0.024,
          0.024,
          0.012,
        );
        g.restore();
      }
      // Pennant.
      g.fillStyle = c.see(c.a, 0.1);
      g.beginPath();
      g.moveTo(0.62, -1.38);
      g.lineTo(1.5, -1.2);
      g.lineTo(0.62, -1.02);
      g.fill();
      g.fillStyle = light(c.a, 0.6);
      g.font = '600 0.15px "IBM Plex Mono"';
      small(g, "SIDE A", 0.7, -1.15, 0.15);
      poster(g, c, -1.66, -1.3, 0.5, 0.7, 7);
      poster(g, c, 1.8, -1.24, 0.46, 0.62, 8);
      const steel = blend(c.see("#8d93a6"), c.wall, 0.3);
      rect(g, steel, l, -1.78, r - l, 0.06);
      wash(g, l, -2.16, r - l, 0.38, [
        [0, c.see("#7a86b8")],
        [1, dark(c.see("#7a86b8"), 0.4)],
      ]);
      for (let x = Math.ceil(l); x < r; x += 1.9)
        rect(g, dark(steel, 0.2), x + 0.42, -u, 0.05, u);
      // A little fridge and a stack of cups.
      rect(g, c.see("#c9ccd6"), -2.6, -0.74, 0.6, 0.74, 0.03);
      rect(g, dark(c.see("#c9ccd6"), 0.4), -2.6, -0.5, 0.6, 0.012);
    },
    lit(g, c, { l, r }) {
      wash(
        g,
        l,
        -1.715,
        r - l,
        0.026,
        [
          [0, c.b],
          [0.35, c.a],
          [0.65, c.trim],
          [1, c.b],
        ],
        true,
      );
    },
    spill: [[0, -1.6, 2, 0.7]],
    desk: (g, c, a) => boards(g, c.see("#b48a5c", 0.02), a, 0.6),
  },
  "Cafe Table": {
    note: "brick, chalk menu and hanging lamps",
    fits: "Chill Love",
    paint(g, c, { l, r, u }) {
      const brick = blend(c.see("#8a4a3a"), c.wall, 0.35);
      rect(g, dark(brick, 0.5), l, -u, r - l, u);
      for (let j = 0, y = -0.1; y > -u - 0.1; y -= 0.1, j++)
        for (
          let x = Math.floor(l / 0.24) * 0.24 + (j % 2) * 0.12;
          x < r;
          x += 0.24
        ) {
          const k = hash(j * 97 + Math.round(x * 50));
          rect(
            g,
            blend(
              brick,
              k > 0.5 ? "#000000" : "#ffffff",
              0.22 * Math.abs(k - 0.5) * 2,
            ),
            x + 0.007,
            y + 0.007,
            0.226,
            0.086,
          );
        }
      const frame = c.see("#7a5334");
      rect(g, frame, -0.82, -1.4, 0.84, 0.94, 0.01);
      rect(g, blend("#161b1a", c.wall, 0.2), -0.78, -1.36, 0.76, 0.86);
      g.fillStyle = "#e8efe9";
      for (const [s, x, y, z] of [
        ["today", -0.72, -1.22, 0.1],
        ["espresso ... 3", -0.72, -1.06, 0.06],
        ["oat latte .. 5", -0.72, -0.95, 0.06],
        ["cocoa ...... 4", -0.72, -0.84, 0.06],
        ["side a, free", -0.72, -0.66, 0.06],
      ])
        small(g, s, x, y, z);
      for (const [y, seed] of [
        [-0.62, 3],
        [-0.98, 8],
        [-1.34, 13],
      ]) {
        plank(g, c, 0.2, y, 1.9, frame, 0.03);
        for (let j = 0; j < 11; j++) {
          const x = 0.28 + j * 0.165,
            k = hash(j * 5 + seed);
          const tone = c.see(
            ["#e9e2d6", "#c96f4a", "#5e8a86", "#d9b25c"][Math.floor(k * 4)],
          );
          if (k > 0.72) {
            rect(g, tone, x, y - 0.2, 0.075, 0.2, 0.012);
            rect(g, dark(tone, 0.4), x + 0.02, y - 0.25, 0.035, 0.05);
          } else {
            rect(g, tone, x, y - 0.1, 0.09, 0.1, [0.01, 0.01, 0.03, 0.03]);
            g.strokeStyle = tone;
            g.lineWidth = 0.013;
            g.beginPath();
            g.arc(x + 0.1, y - 0.055, 0.025, -1.4, 1.4);
            g.stroke();
          }
        }
      }
      plant(g, c, -1.12, -0.01, 0.6, "#5c9566", 12);
      plant(g, c, 2.4, -0.01, 0.7, "#5c9566", 15);
      poster(g, c, -2.1, -1.2, 0.5, 0.66, 9);
      for (const x of [-1.55, -0.38, 0.78, 1.95, -2.7]) {
        rect(g, "#0a0a0d", x - 0.006, -u, 0.012, u - 1.68);
        g.fillStyle = c.see("#2c2a30");
        g.beginPath();
        g.moveTo(x - 0.05, -1.72);
        g.lineTo(x + 0.05, -1.72);
        g.lineTo(x + 0.18, -1.55);
        g.lineTo(x - 0.18, -1.55);
        g.fill();
      }
    },
    lit(g, c) {
      for (const x of [-1.55, -0.38, 0.78, 1.95, -2.7]) {
        g.fillStyle = light(c.warm, 0.6);
        g.beginPath();
        g.arc(x, -1.53, 0.06, 0, TAU);
        g.fill();
        const m = g.createRadialGradient(x, -1.5, 0.03, x, -1.3, 0.8);
        m.addColorStop(0, fade(c.warm, 0.5));
        m.addColorStop(1, fade(c.warm, 0));
        g.fillStyle = m;
        g.beginPath();
        g.moveTo(x - 0.17, -1.55);
        g.lineTo(x + 0.17, -1.55);
        g.lineTo(x + 0.7, -0.55);
        g.lineTo(x - 0.7, -0.55);
        g.fill();
      }
    },
    spill: [
      [-0.38, -1.45, 0.7, 0.6, "warm"],
      [0.78, -1.45, 0.7, 0.6, "warm"],
    ],
    desk: (g, c, a) => boards(g, c.see("#5e3b26", 0.08), a, 1),
  },
  "Record Shop": {
    note: "crates of vinyl and a wall of covers",
    fits: "Hype Hard Chill",
    paint(g, c, { l, r, u }) {
      wash(g, l, -u, r - l, u, [
        [0, dark(c.wall, 0.3)],
        [1, light(c.wall, 0.04)],
      ]);
      // Covers on the wall, each a small picture of its own.
      for (let j = 0, y = -0.98; y > -u - 0.4; y -= 0.46, j++)
        for (let x = Math.floor(l / 0.46) * 0.46 + 0.04; x < r; x += 0.46)
          art(g, c, x, y, 0.38, Math.round(x * 13) + j * 101);
      // Crates full of records, tops toward us.
      const wood = blend(c.see("#8a6240"), c.wall, 0.25);
      for (
        let x = Math.floor(l / 0.74) * 0.74 + 0.06, j = 0;
        x < r;
        x += 0.74, j++
      ) {
        for (let n = 0; n < 9; n++) {
          const tone = c.see(
            [c.a, c.b, c.warm, "#e6e0d2", c.trim, "#3a3648"][
              Math.floor(hash(j * 31 + n) * 6)
            ],
            0.05,
          );
          rect(
            g,
            blend(tone, "#000000", 0.45 - n * 0.045),
            x + 0.03 + n * 0.004,
            -0.5 + n * 0.022,
            0.62,
            0.34,
          );
        }
        wash(g, x, -0.27, 0.68, 0.27, [
          [0, light(wood, 0.08)],
          [1, dark(wood, 0.5)],
        ]);
        rect(g, dark(wood, 0.6), x + 0.24, -0.2, 0.2, 0.06, 0.03);
      }
    },
    lit(g, c) {
      neon(g, c.a, "RECORDS", -0.56, -0.62, 0.17);
    },
    spill: [[-0.05, -0.68, 0.9, 0.32]],
    live(S, at) {
      // This song has the best spot on the wall.
      const { g, picture, v } = S;
      if (!picture) return;
      const [x, y] = at(0.5, -0.98),
        w = 0.38 * v.k,
        q = Math.min(picture.width, picture.height);
      g.drawImage(
        picture,
        (picture.width - q) / 2,
        (picture.height - q) / 2,
        q,
        q,
        x,
        y,
        w,
        (w * v.cp) / 0.8,
      );
    },
    desk: (g, c, a) => boards(g, c.see("#6a4a34", 0.02), a, 0.8),
  },
  "Deep Space": {
    note: "no walls, only stars",
    fits: "Wonder Party",
    paint(g, c, a) {
      cosmos(g, c, a.l, -a.u, a.r - a.l, a.u, 3);
    },
    print: { base: 0.9, gain: 0.9 },
    desk: (g, c, a) => cosmos(g, c, a.l, 0, a.r - a.l, a.d, 9),
    open: true,
    live(S, at) {
      const { g, t, v } = S;
      for (let j = 0; j < 26; j++) {
        const [x, y] = at(-2.4 + 4.8 * hash(j * 3), -2.4 + 3.6 * hash(j * 7)),
          a = 0.5 + 0.5 * Math.sin(t * (1 + 2 * hash(j)) + j);
        glow(
          g,
          j % 4 ? "#ffffff" : S.c.b,
          x,
          y,
          0.03 * v.k,
          0.03 * v.k,
          a * (0.5 + 0.5 * S.hat),
        );
      }
    },
  },
  "Plain Gradient": {
    note: "nothing but color and light",
    fits: "Party Wonder",
    paint(g, c, { l, r, u }) {
      wash(g, l, -u, r - l, u, [
        [0, dark(c.wall, 0.3)],
        [0.6, blend(c.wall, c.shelf, 0.3)],
        [1, blend(c.wall, c.shelf, 0.55)],
      ]);
      const m = g.createRadialGradient(0, -0.45, 0.05, 0, -0.45, 1.9);
      m.addColorStop(0, fade(blend(c.shelf, c.a, 0.35), 0.75));
      m.addColorStop(1, fade(c.shelf, 0));
      g.fillStyle = m;
      g.fillRect(l, -u, r - l, u);
    },
    plain: true,
    desk(g, c, { l, r, d }) {
      wash(g, l, 0, r - l, d, [
        [0, blend(c.wall, c.shelf, 0.5)],
        [0.25, blend(c.desk, c.shelf, 0.35)],
        [1, dark(c.desk, 0.3)],
      ]);
    },
  },
  Fireplace: {
    note: "stockings, garland and a warm hearth",
    fits: "Love Chill",
    paint(g, c, { l, r, u }) {
      const wall = blend(c.wall, c.see("#7a2e2e"), 0.35);
      wash(g, l, -u, r - l, u, [
        [0, dark(wall, 0.35)],
        [1, wall],
      ]);
      for (let x = Math.floor(l / 0.2) * 0.2; x < r; x += 0.2)
        rect(g, "#00000024", x, -u, 0.09, u);
      const stone = blend(c.see("#7d716f"), c.wall, 0.25);
      rect(g, dark(stone, 0.55), -0.9, -0.92, 1.72, 0.92);
      for (let j = 0, y = -0.13; y > -0.95; y -= 0.13, j++)
        for (let x = -0.9 + (j % 2) * 0.1; x < 0.8; x += 0.21) {
          if (x > -0.62 && x < 0.44 && y > -0.62) continue;
          rect(
            g,
            blend(
              stone,
              hash(j * 7 + x * 20) > 0.5 ? "#ffffff" : "#000000",
              0.12,
            ),
            x + 0.006,
            y + 0.006,
            0.195,
            0.117,
            0.02,
          );
        }
      rect(g, "#0a0506", -0.5, -0.6, 0.92, 0.6, [0.12, 0.12, 0, 0]);
      const wood = c.see("#6b412a", 0.05);
      rect(g, wood, -1.04, -1.02, 2.0, 0.11, 0.012);
      rect(g, light(wood, 0.2), -1.04, -1.02, 2.0, 0.014);
      // Garland and stockings.
      const leaf = c.see("#2f6b45");
      for (let j = 0; j < 90; j++) {
        const u0 = j / 89,
          x = -1.0 + 1.92 * u0,
          y = -0.9 + 0.09 * Math.abs(Math.sin(u0 * Math.PI * 3));
        g.save();
        g.translate(x, y);
        g.rotate(hash(j) * 6);
        rect(
          g,
          blend(leaf, j % 2 ? "#000000" : "#ffffff", 0.15),
          -0.045,
          -0.009,
          0.09,
          0.018,
        );
        rect(g, blend(leaf, "#000000", 0.2), -0.009, -0.04, 0.018, 0.08);
        g.restore();
      }
      for (const [x, tone] of [
        [-0.76, "#c03a35"],
        [-0.3, "#e8e2d8"],
        [0.18, "#3f7d5a"],
        [0.62, "#c03a35"],
      ]) {
        const q = c.see(tone, 0.12);
        g.fillStyle = q;
        g.beginPath();
        g.roundRect(x - 0.05, -0.84, 0.1, 0.22, 0.02);
        g.roundRect(x - 0.05, -0.68, 0.17, 0.09, 0.045);
        g.fill();
        rect(g, c.see("#f6f1ea", 0.15), x - 0.06, -0.86, 0.12, 0.05, 0.02);
      }
      poster(g, c, -0.3, -1.62, 0.52, 0.42, 6);
      pineShape(g, -1.62, -0.02, 1.7, c.see("#2c6a48"));
      pineShape(g, 1.9, -0.02, 1.9, c.see("#2c6a48"));
      rect(g, c.see("#c9a24a"), 0.5, -1.2, 0.04, 0.18);
      rect(g, c.see("#c9a24a"), -0.84, -1.2, 0.04, 0.18);
    },
    lit(g, c) {
      for (let j = 0; j < 26; j++) {
        const u0 = j / 25;
        g.fillStyle = [c.warm, c.a, c.b, "#ffe9b0"][j % 4];
        g.beginPath();
        g.arc(
          -1.0 + 1.92 * u0,
          -0.88 + 0.09 * Math.abs(Math.sin(u0 * Math.PI * 3)),
          0.017,
          0,
          TAU,
        );
        g.fill();
      }
      for (const [x0, h] of [
        [-1.62, 1.7],
        [1.9, 1.9],
      ])
        for (let j = 0; j < 46; j++) {
          const v = hash(j * 3 + x0),
            y = -0.2 - (h - 0.35) * v;
          g.fillStyle = [c.warm, c.a, "#ffe9b0", c.b][j % 4];
          g.beginPath();
          g.arc(
            x0 + (hash(j * 7) - 0.5) * (1 - v) * h * 0.62,
            y,
            0.018,
            0,
            TAU,
          );
          g.fill();
        }
    },
    spill: [[-0.04, -0.2, 1.1, 0.7, "warm"]],
    live(S, at) {
      const { g, v, t, c } = S,
        k = v.k;
      for (let j = 0; j < 13; j++) {
        const u = wrap(t * (0.7 + 0.4 * hash(j)) + hash(j * 5), 1),
          [x, y] = at(
            -0.34 + 0.6 * hash(j * 3) + 0.03 * Math.sin(t * 5 + j),
            -0.06 - 0.42 * u * (0.7 + 0.3 * S.kick),
          );
        glow(
          g,
          u < 0.4 ? "#ffd27a" : "#ff7a2a",
          x,
          y,
          k * 0.16 * (1 - u * 0.7),
          k * 0.2 * (1 - u * 0.6),
          0.75 * (1 - u),
          0,
        );
      }
      const [x, y] = at(-0.04, -0.06);
      glow(
        g,
        c.warm,
        x,
        y,
        k * 1.5,
        k * 0.9,
        0.34 + 0.12 * Math.sin(t * 11) * Math.sin(t * 7) + 0.1 * S.kick,
        0,
      );
    },
    desk: (g, c, a) => boards(g, c.see("#6d4327", 0.12), a, 0.9),
  },
  "Arcade Hall": {
    note: "rows of cabinets, every screen alive",
    fits: "Party",
    paint(g, c, { l, r, u }) {
      wash(g, l, -u, r - l, u, [
        [0, "#05040a"],
        [1, dark(c.wall, 0.2)],
      ]);
      for (let x = Math.floor(l / 0.66) * 0.66, j = 0; x < r; x += 0.66, j++) {
        const tone = c.see([c.a, c.b, c.warm, c.trim][((j % 4) + 4) % 4], 0);
        rect(g, dark(tone, 0.62), x + 0.05, -1.36, 0.56, 1.36, 0.03);
        rect(g, dark(tone, 0.25), x + 0.05, -1.36, 0.035, 1.36);
        rect(g, dark(tone, 0.25), x + 0.575, -1.36, 0.035, 1.36);
        rect(g, "#040406", x + 0.12, -1.02, 0.42, 0.42, 0.02);
        rect(g, dark(tone, 0.45), x + 0.07, -0.52, 0.52, 0.12);
        for (let n = 0; n < 4; n++)
          rect(
            g,
            [c.a, c.b, c.warm, "#ffffff"][n],
            x + 0.28 + n * 0.07,
            -0.48,
            0.035,
            0.035,
            0.018,
          );
        rect(g, "#0b0b10", x + 0.24, -0.3, 0.18, 0.2, 0.01);
      }
      for (let x = Math.floor(l), j = 0; x < r; x += 1.1, j++) {
        g.strokeStyle = fade([c.a, c.b][j & 1], 0.35);
        g.lineWidth = 0.02;
        g.beginPath();
        g.arc(x, -2.0, 0.34, 0, TAU);
        g.stroke();
      }
    },
    lit(g, c, { l, r }) {
      for (let x = Math.floor(l / 0.66) * 0.66, j = 0; x < r; x += 0.66, j++) {
        const tone = [c.b, c.a, c.trim, c.warm][((j % 4) + 4) % 4];
        rect(g, tone, x + 0.1, -1.3, 0.46, 0.17, 0.015);
        g.fillStyle = "#07060c";
        small(
          g,
          ["PLAY", "TILT", "WARP", "BOSS", "LOOP"][((j % 5) + 5) % 5],
          x + 0.185,
          -1.215,
          0.12,
        );
      }
      wash(
        g,
        l,
        -1.62,
        r - l,
        0.022,
        [
          [0, c.a],
          [0.5, c.b],
          [1, c.a],
        ],
        true,
      );
    },
    spill: [
      [-0.6, -1.2, 1.1, 0.5, "b"],
      [0.7, -1.2, 1.1, 0.5],
    ],
    live(S, at) {
      const { g, c, v, t } = S,
        k = v.k,
        tall = v.cp / 0.8;
      for (let j = -4; j < 5; j++) {
        const x = j * 0.66 + 0.12,
          [X, Y] = at(x, -1.02),
          w = 0.42 * k,
          h = 0.42 * k * tall;
        if (X > S.W || X + w < 0) continue;
        const tone = [c.b, c.a, c.warm][((j % 3) + 3) % 3];
        glow(
          g,
          tone,
          X + w / 2,
          Y + h / 2,
          w * 0.9,
          h * 0.9,
          0.3 + 0.2 * S.kick,
          0,
        );
        // Little blocks march about, one game per screen.
        const n = Math.floor(S.beat * 2);
        for (let q = 0; q < 12; q++) {
          const cx = (hash(q * 3 + j * 50) * 9 + (q % 2 ? n : 0) * 0.5) % 9,
            cy = hash(q * 7 + j * 31) * 9;
          g.fillStyle = q % 4 ? tone : "#ffffff";
          g.globalAlpha = 0.85;
          g.fillRect(
            X + (Math.floor(cx) / 10 + 0.06) * w,
            Y + (Math.floor(cy) / 10 + 0.06) * h,
            w * 0.075,
            h * 0.075,
          );
        }
        g.globalAlpha = 1;
      }
      void t;
    },
    desk: (g, c, a) => boards(g, "#0d0b15", a, 0.15),
  },
};
Object.assign(backdrops, rooms);
