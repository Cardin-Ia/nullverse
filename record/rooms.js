// Five more rooms for the record to stand in. Same shape as backdrops.js.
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
  soft,
  stream,
  wrap,
} from "./space.js";
import { wash } from "./backdrops.js";

const rect = (g, c, x, y, w, h, r = 0) => {
  g.fillStyle = c;
  if (!r) return g.fillRect(x, y, w, h);
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
const planks = (g, color, { l, r, d }, gap = 0.3) => {
  wash(g, l, 0, r - l, d, [
    [0, light(color, 0.06)],
    [0.4, color],
    [1, dark(color, 0.5)],
  ]);
  for (let x = Math.floor(l / gap) * gap; x < r; x += gap) {
    g.fillStyle = "#00000040";
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x * 1.5, d);
    g.lineTo(x * 1.5 + 0.014, d);
    g.lineTo(x + 0.008, 0);
    g.fill();
  }
};
// A big soft cloud, in one color, with a lit top.
function cloud(g, x, y, w, color, seed, glowTop) {
  const r = stream(seed);
  for (let j = 0; j < 26; j++) {
    const u = r(),
      px = x + (u - 0.5) * w,
      up = Math.sin(Math.PI * u) * w * 0.3 * (0.4 + 0.6 * r()),
      s = w * mix(0.08, 0.19, r()) * (0.5 + 0.5 * Math.sin(Math.PI * u));
    g.fillStyle = blend(
      color,
      glowTop,
      clamp((up / (w * 0.3)) * 0.75 * r() + 0.12),
    );
    g.beginPath();
    g.arc(px, y - up, s, 0, TAU);
    g.fill();
  }
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y + w * 0.02, w * 0.56, w * 0.07, 0, 0, TAU);
  g.fill();
}
export const rooms = {
  "Grey Window": {
    v: 2,
    note: "rain on the glass, the sea outside",
    fits: "Sad Night",
    paint(g, c, { l, r, u }) {
      const pale = blend(c.wall, "#9aa8b0", 0.45),
        low = blend(c.wall, "#66757f", 0.4);
      wash(g, l, -u, r - l, u, [
        [0, blend(c.wall, "#1c232a", 0.35)],
        [0.45, low],
        [0.8, pale],
        [1, low],
      ]);
      for (let j = 0; j < 9; j++)
        cloud(
          g,
          -2.6 + j * 0.66,
          -1.05 - 0.5 * hash(j * 3),
          0.9 + 0.6 * hash(j),
          blend(low, "#3f4a53", 0.35 * hash(j * 7)),
          j + 3,
          pale,
        );
      // The sea, with a line of surf.
      wash(g, l, -0.44, r - l, 0.44, [
        [0, blend(c.wall, "#5a717b", 0.55)],
        [1, blend(c.wall, "#2c3b44", 0.6)],
      ]);
      for (let j = 0; j < 90; j++) {
        g.fillStyle = "#e4eef0";
        g.globalAlpha = 0.08 + 0.2 * hash(j);
        g.fillRect(
          l + (r - l) * hash(j * 3),
          -0.42 + 0.4 * hash(j * 7),
          0.05 + 0.18 * hash(j * 5),
          0.006,
        );
      }
      g.globalAlpha = 1;
      const wood = blend(c.see("#d3d6d6"), c.wall, 0.35);
      for (let x = -3.9; x < r; x += 1.5) {
        rect(g, dark(wood, 0.25), x, -u, 0.075, u);
        rect(g, wood, x, -u, 0.05, u);
      }
      for (const y of [-0.98, -2.1, -0.03]) {
        rect(g, dark(wood, 0.3), l, y + 0.04, r - l, 0.03);
        rect(g, wood, l, y, r - l, 0.045);
      }
      // Heavy knitted curtains.
      for (const s of [-1, 1])
        for (let j = 0; j < 10; j++)
          wash(g, s < 0 ? l + j * 0.06 : r - 0.6 + j * 0.06, -u, 0.062, u, [
            [0, blend(c.shelf, "#0c0f12", 0.3 + 0.25 * (j % 2))],
            [1, blend(c.shelf, "#0c0f12", 0.5 + 0.2 * (j % 2))],
          ]);
    },
    print: { base: 0.95, gain: 0.35 },
    desk: (g, c, a) => planks(g, blend(c.see("#8b8a84"), c.desk, 0.5), a),
    live(S, at) {
      const { g, t, v } = S;
      // Drops hang on the glass, then run.
      for (let j = 0; j < 46; j++) {
        const u = wrap(t * (0.03 + 0.05 * hash(j * 3)) + hash(j), 1),
          run = clamp((u - 0.55) / 0.45) ** 2,
          [x, y] = at(
            -1.9 + 3.8 * hash(j * 7),
            -2.1 + 1.6 * hash(j * 11) + run * 0.9,
          );
        const s = (0.007 + 0.01 * hash(j * 13)) * v.k;
        g.globalAlpha = 0.45 * Math.min(1, u * 6) * (1 - run * 0.7);
        g.fillStyle = "#eef6f8";
        g.beginPath();
        g.ellipse(x, y, s * 0.7, s * (1 + run), 0, 0, TAU);
        g.fill();
        if (run > 0) {
          g.globalAlpha *= 0.35;
          g.fillRect(
            x - s * 0.25,
            y - run * 0.5 * v.k,
            s * 0.5,
            run * 0.5 * v.k,
          );
        }
      }
      g.globalAlpha = 1;
      const p = wrap(t / 40, 1),
        [bx, by] = at(-2.2 + 4.4 * p, -1.35 + 0.1 * Math.sin(t * 0.6));
      g.strokeStyle = "#2c353b";
      g.lineWidth = Math.max(1, v.k * 0.007);
      for (let j = 0; j < 3; j++) {
        const f = 0.02 * Math.sin(t * 5 + j) * v.k,
          x = bx + j * 0.12 * v.k,
          y = by + j * 0.05 * v.k;
        g.beginPath();
        g.moveTo(x - 0.035 * v.k, y - f);
        g.quadraticCurveTo(x - 0.015 * v.k, y - f * 0.2 - 0.01 * v.k, x, y);
        g.quadraticCurveTo(
          x + 0.015 * v.k,
          y - f * 0.2 - 0.01 * v.k,
          x + 0.035 * v.k,
          y - f,
        );
        g.stroke();
      }
    },
  },
  "Deep Water": {
    v: 2,
    note: "light from far above, slow shapes in the blue",
    fits: "Wonder Sad",
    open: false,
    paint(g, c, { l, r, u }) {
      wash(g, l, -u, r - l, u, [
        [0, blend(c.b, c.shelf, 0.35)],
        [0.3, c.shelf],
        [0.75, c.wall],
        [1, dark(c.wall, 0.4)],
      ]);
      g.globalCompositeOperation = "lighter";
      for (let j = 0; j < 12; j++) {
        const x = -2 + j * 0.36 + 0.2 * hash(j),
          w = 0.1 + 0.2 * hash(j * 3),
          m = g.createLinearGradient(0, -u, 0, -0.3);
        m.addColorStop(0, fade(c.a, 0.34));
        m.addColorStop(1, fade(c.a, 0));
        g.fillStyle = m;
        g.beginPath();
        g.moveTo(x, -u);
        g.lineTo(x + w, -u);
        g.lineTo(x + w * 2.4 + 0.7, -0.2);
        g.lineTo(x + 0.4, -0.2);
        g.fill();
      }
      g.globalCompositeOperation = "source-over";
      // Ruins and reeds far away.
      for (let j = 0; j < 16; j++) {
        const x = -2.4 + j * 0.32 + 0.1 * hash(j),
          h = 0.25 + 0.6 * hash(j * 5);
        g.fillStyle = blend(c.wall, "#020c12", 0.35 + 0.2 * hash(j));
        if (j % 3) g.fillRect(x, -h, 0.09 + 0.08 * hash(j * 7), h);
        else {
          g.beginPath();
          g.arc(x, 0, h * 0.8, Math.PI, 0);
          g.arc(x, 0, h * 0.58, 0, Math.PI, true);
          g.fill();
        }
      }
    },
    print: { base: 1, gain: 0.2 },
    desk: (g, c, { l, r, d }) => {
      wash(g, l, 0, r - l, d, [
        [0, blend("#c8b98a", c.wall, 0.72)],
        [1, dark(c.desk, 0.3)],
      ]);
      for (let j = 0; j < 40; j++) {
        g.strokeStyle = fade("#d8cda4", 0.1);
        g.lineWidth = 0.01;
        g.beginPath();
        const y = d * (j / 40) ** 1.3;
        for (let x = l; x < r; x += 0.1)
          g.lineTo(x, y + 0.02 * Math.sin(x * 6 + j));
        g.stroke();
      }
    },
    live(S, at) {
      const { g, t, v, c } = S;
      for (let j = 0; j < 22; j++) {
        const u = wrap(t * (0.04 + 0.03 * hash(j)) + hash(j * 3), 1),
          [x, y] = at(
            -2 + 4 * hash(j * 7) + 0.04 * Math.sin(t + j),
            -0.1 - 2.4 * u,
          );
        g.globalAlpha = 0.35 * Math.sin(Math.PI * u);
        g.strokeStyle = "#d8fffb";
        g.lineWidth = Math.max(0.7, v.k * 0.003);
        g.beginPath();
        g.arc(x, y, (0.012 + 0.02 * hash(j * 5)) * v.k, 0, TAU);
        g.stroke();
      }
      // A whale goes by once in a while.
      const u = wrap(t / 34 + 0.2, 1),
        [x, y] = at(-2.7 + 5.4 * u, -1.35 + 0.1 * Math.sin(t * 0.4)),
        k = v.k * 0.42;
      g.globalAlpha = 0.5;
      g.fillStyle = blend(c.wall, "#021018", 0.45);
      g.beginPath();
      g.ellipse(x, y, k, k * 0.27, -0.05, 0, TAU);
      g.fill();
      const f = Math.sin(t * 1.4) * k * 0.14;
      g.beginPath();
      g.moveTo(x - k * 0.85, y);
      g.quadraticCurveTo(x - k * 1.2, y, x - k * 1.45, y - k * 0.22 + f);
      g.quadraticCurveTo(
        x - k * 1.25,
        y + k * 0.02 + f * 0.4,
        x - k * 1.45,
        y + k * 0.2 + f,
      );
      g.quadraticCurveTo(x - k * 1.15, y + k * 0.14, x - k * 0.8, y + k * 0.1);
      g.fill();
      g.globalAlpha = 1;
    },
  },
  "Subway Wall": {
    v: 2,
    note: "white tiles, a route map and a train that does not stop",
    fits: "Night Hype Sad",
    paint(g, c, { l, r, u }) {
      const tile = blend("#cfd8d2", c.wall, 0.45);
      rect(g, dark(tile, 0.45), l, -u, r - l, u);
      const w = 0.17,
        h = 0.085;
      for (let y = -h, j = 0; y > -u - h; y -= h, j++)
        for (let x = Math.floor(l / w) * w - (j % 2) * w * 0.5; x < r; x += w) {
          g.fillStyle = blend(
            tile,
            hash(x * 31 + j) > 0.5 ? "#ffffff" : "#1a2224",
            0.14 * hash(x * 17 + j * 3) + 0.05 * (j / 20),
          );
          g.fillRect(x + 0.004, y + 0.004, w - 0.008, h - 0.008);
        }
      rect(g, c.a, l, -1.58, r - l, 0.085);
      rect(g, dark(c.a, 0.4), l, -1.49, r - l, 0.02);
      // The route map.
      rect(g, "#12181a", -0.44, -1.36, 0.9, 0.62, 0.02);
      rect(g, blend("#eef2ea", c.wall, 0.15), -0.42, -1.34, 0.86, 0.58, 0.012);
      [c.a, c.b, "#e0564a", "#4a7ae0"].forEach((q, i) => {
        g.strokeStyle = q;
        g.lineWidth = 0.02;
        g.lineJoin = "round";
        g.beginPath();
        g.moveTo(-0.38, -1.24 + i * 0.13);
        g.lineTo(-0.14 + i * 0.04, -1.24 + i * 0.13);
        g.lineTo(0.08 + i * 0.03, -0.9 - i * 0.07);
        g.lineTo(0.4, -0.9 - i * 0.07);
        g.stroke();
        for (const x of [-0.34, -0.22, 0.2, 0.33]) {
          g.fillStyle = "#ffffff";
          g.beginPath();
          g.arc(x, x < 0 ? -1.24 + i * 0.13 : -0.9 - i * 0.07, 0.011, 0, TAU);
          g.fill();
        }
      });
      for (const x of [-1.75, 1.05]) {
        rect(g, "#20282a", x, -1.3, 0.5, 0.52, 0.015);
        wash(g, x + 0.02, -1.28, 0.46, 0.48, [
          [0, blend(c.a, "#101616", 0.25)],
          [1, blend(c.b, "#101616", 0.45)],
        ]);
      }
      wash(g, l, -u, r - l, u * 0.5, [
        [0, "#000000a0"],
        [1, "#00000000"],
      ]);
    },
    lit(g, c, { l, r }) {
      for (let x = -3; x < r; x += 1.5)
        rect(g, "#f4fff4", x + l * 0, -1.98, 1.1, 0.05, 0.02);
      void c;
    },
    spill: [
      [-0.9, -1.95, 0.9, 0.3],
      [0.7, -1.95, 0.9, 0.3],
    ],
    print: { base: 0.95, gain: 0.3 },
    desk: (g, c, a) => planks(g, blend(c.see("#59605e"), c.desk, 0.5), a, 0.5),
    live(S, at) {
      // Light from a passing train runs over the tiles.
      const { g, t, v } = S,
        u = wrap(t / 15, 1) * 5;
      if (u > 1.2) return;
      for (let j = 0; j < 7; j++) {
        const [x, y] = at(-3.2 + 6.4 * u - j * 0.42, -0.75);
        glow(
          g,
          "#fff3cf",
          x,
          y,
          0.16 * v.k,
          0.62 * v.k,
          0.4 * Math.sin((Math.PI * u) / 1.2),
          0,
        );
      }
    },
  },
  Basement: {
    v: 2,
    note: "band posters, pipes and one string of lights",
    fits: "Hard Hype",
    paint(g, c, { l, r, u }) {
      const brick = blend(c.see("#6a3a34"), c.wall, 0.5);
      rect(g, dark(brick, 0.55), l, -u, r - l, u);
      for (let y = -0.09, j = 0; y > -u - 0.1; y -= 0.09, j++)
        for (
          let x = Math.floor(l / 0.24) * 0.24 - (j % 2) * 0.12;
          x < r;
          x += 0.24
        ) {
          g.fillStyle = blend(
            brick,
            hash(x * 13 + j) > 0.5 ? "#000000" : "#e0a090",
            0.3 * hash(x * 7 + j * 5),
          );
          g.fillRect(x + 0.006, y + 0.006, 0.228, 0.078);
        }
      const q = stream(9);
      for (let j = 0; j < 16; j++) {
        const x = -2.1 + (j % 8) * 0.52 + 0.1 * q(),
          y = -0.62 - Math.floor(j / 8) * 0.66 - 0.08 * q(),
          w = 0.3 + 0.1 * q(),
          h = w * 1.35;
        g.save();
        g.translate(x + w / 2, y);
        g.rotate((q() - 0.5) * 0.16);
        const tone = [c.a, "#e8e0e0", "#1a1216", c.b, c.warm][j % 5];
        rect(g, "#00000066", -w / 2 + 0.015, -h / 2 + 0.02, w, h);
        rect(g, blend(tone, c.wall, 0.25), -w / 2, -h / 2, w, h);
        const ink = j % 5 === 2 ? c.a : "#140a0e";
        g.fillStyle = ink;
        if (j % 3 === 0) {
          g.beginPath();
          g.arc(0, -h * 0.05, w * 0.3, 0, TAU);
          g.fill();
        } else if (j % 3 === 1) {
          g.beginPath();
          for (let i = 0; i < 18; i++)
            g.lineTo(
              Math.cos((i / 18) * TAU) * w * (i % 2 ? 0.16 : 0.4),
              -h * 0.05 + Math.sin((i / 18) * TAU) * w * (i % 2 ? 0.16 : 0.4),
            );
          g.fill();
        } else
          for (let i = 0; i < 5; i++)
            g.fillRect(
              -w * 0.36,
              -h * 0.4 + i * h * 0.13,
              w * (0.4 + 0.32 * q()),
              h * 0.07,
            );
        for (let i = 0; i < 3; i++)
          g.fillRect(
            -w * 0.38,
            h * 0.32 + i * 0.022,
            w * (0.3 + 0.45 * q()),
            0.01,
          );
        g.restore();
      }
      for (const y of [-2.02, -1.9]) {
        rect(g, dark(c.trim, 0.55), l, y, r - l, 0.06);
        rect(g, dark(c.trim, 0.25), l, y + 0.012, r - l, 0.012);
      }
    },
    lit(g, c, { l, r }) {
      for (let x = Math.floor(l / 0.19) * 0.19, j = 0; x < r; x += 0.19, j++) {
        g.fillStyle = [c.a, "#ffd9a0", "#ffffff"][j % 3];
        g.beginPath();
        g.arc(x, -1.74 + 0.1 * Math.sin(x * 2.4) ** 2, 0.022, 0, TAU);
        g.fill();
      }
    },
    spill: [[0, -1.7, 1.4, 0.35]],
    print: { base: 0.95, gain: 0.3 },
    desk: (g, c, a) => planks(g, blend(c.see("#4a332c"), c.desk, 0.4), a),
  },
  "Sunset Sky": {
    v: 2,
    note: "one enormous evening sky",
    fits: "Wonder Love Party",
    paint(g, c, { l, r, u }) {
      const top = blend(c.shelf, "#2a2a7a", 0.35),
        mid = blend(c.wall, c.a, 0.35),
        low = blend(c.warm, "#fff0c0", 0.25);
      wash(g, l, -u, r - l, u, [
        [0, top],
        [0.42, blend(top, mid, 0.65)],
        [0.72, mid],
        [1, low],
      ]);
      const m = g.createRadialGradient(0.2, -0.1, 0.05, 0.2, -0.1, 1.8);
      m.addColorStop(0, fade("#fff0b8", 0.85));
      m.addColorStop(0.3, fade(c.warm, 0.45));
      m.addColorStop(1, fade(c.warm, 0));
      g.fillStyle = m;
      g.fillRect(l, -u, r - l, u);
      cloud(
        g,
        -1.35,
        -0.72,
        1.6,
        blend(mid, "#8a4a8a", 0.4),
        5,
        light(low, 0.35),
      );
      cloud(g, 1.4, -0.9, 1.9, blend(mid, "#9a4a7a", 0.35), 9, light(low, 0.4));
      cloud(g, 0.1, -1.5, 1.2, blend(top, mid, 0.5), 14, light(c.a, 0.4));
      cloud(g, -2.1, -1.7, 1.3, blend(top, mid, 0.4), 21, light(c.a, 0.35));
      cloud(g, 2.3, -0.35, 1.2, blend(mid, low, 0.3), 25, light(low, 0.5));
      for (let j = 0; j < 26; j++) {
        // A city, small and dark, under all of it.
        const x = l + (j / 26) * (r - l),
          h = 0.08 + 0.2 * hash(j * 3) ** 1.6;
        rect(g, blend("#3a1e4a", mid, 0.3), x, -h, (r - l) / 26 + 0.01, h);
      }
    },
    print: { base: 1, gain: 0.25 },
    desk: (g, c, a) =>
      planks(g, blend(c.see("#a86a5a", 0.1), c.desk, 0.45), a, 0.42),
    live(S, at) {
      const { g, t, v } = S;
      for (let j = 0; j < 7; j++) {
        const u = wrap(t / 30 + j * 0.018, 1),
          [x, y] = at(
            2.4 - 4.8 * u,
            -1.15 - 0.12 * Math.abs(j - 3) + 0.05 * Math.sin(t * 0.7),
          ),
          f = Math.sin(t * 6 + j) * 0.014 * v.k;
        g.strokeStyle = "#3a1e3a";
        g.lineWidth = Math.max(1, v.k * 0.006);
        g.beginPath();
        g.moveTo(x - 0.028 * v.k, y - f);
        g.lineTo(x, y);
        g.lineTo(x + 0.028 * v.k, y - f);
        g.stroke();
      }
    },
  },
};
void soft;
