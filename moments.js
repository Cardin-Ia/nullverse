// The second set of word effects. Each one is a few lines of moving type:
// shape: seconds to build, hold and let go. ink: word color, aura, reach.
// feel: what it does to the grade while it lasts. punch: on the first beat.
// letters: how the sung word moves. paint: what happens around it.
// Like everything on screen, each frame depends only on the time.
import {
  hash,
  mix,
  clamp,
  ease,
  tint,
  sprite,
  halo,
  stamp,
  clear,
} from "./glyphs.js";

const TAU = Math.PI * 2;
const put = (g, ch, color, size, x, y, a, rot = 0, sx = 1, sy = sx, blur = 0) =>
  stamp(g, sprite(ch, color, size, blur), x, y, a, rot, sx, sy);
// A steady loop through 0..1, and which pass it is on.
const loop = (x) => x - Math.floor(x);
const dice = (e, i, salt) => (k) => hash(e.seed * salt + i * 37 + k);
function wash(g, x, y, r, stops, alpha) {
  if (!(alpha > 0.01)) return;
  const v = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, c] of stops) v.addColorStop(at, c);
  g.globalAlpha = Math.min(1, alpha);
  g.fillStyle = v;
  g.fillRect(0, 0, 1080, 1920);
}
const glowAt = (g, at, r, a, b, alpha) =>
  wash(
    g,
    at.x,
    at.y,
    r,
    [
      [0, a],
      [0.35, b],
      [1, b.slice(0, 7) + "00"],
    ],
    alpha,
  );
const onScreen = (x, pad = 240) => Math.min(1080 - pad, Math.max(pad, x));
const plain = (s) => s.replace(/[^\p{L}\p{N}'’]/gu, "") || "...";

export const moments = {
  Grief: {
    shape: [0.38, 1.25, 2.2],
    ink: ["#c9d7e8", "#6986bc", 28],
    feel: { cold: 0.92, hush: 0.7, pull: 0.5 },
    letters: (e, v, i) => [0, v * (4 + i * 1.1)],
    paint(g, e, at, p, v) {
      const x = onScreen(at.x);
      for (let j = 0; j < 24; j++) {
        const r = dice(e, j, 31),
          u = loop(r(1) + e.age * 0.26);
        put(
          g,
          r(3) < 0.5 ? "|" : ":",
          "#a4c8ff",
          r(2) * 22 + 13,
          x + (r(4) - 0.5) * 730,
          at.y + 64 + u * u * 720,
          v * Math.sin(u * Math.PI) * 0.72,
          0,
          1,
          1 + u * 3,
        );
      }
    },
  },
  Regret: {
    shape: [0.16, 0.72, 1.8],
    ink: ["#ffe4ca", "#fa8058", 26],
    feel: { faded: 0.9, tape: 0.36 },
    paint(g, e, at, p, v) {
      for (let k = 0; k < 4; k++)
        put(
          g,
          "<< " + plain(at.text).slice(0, 16),
          "#ffb992",
          40,
          onScreen(at.x) - 65 * e.age,
          at.y - 140 - k * 69,
          (v * 0.64) / (1 + k),
          -0.055,
        );
    },
  },
  Devotion: {
    shape: [0.35, 1.1, 1.8],
    ink: ["#ffe7dc", "#ff637d", 46],
    feel: { rose: 0.9, warm: 0.35 },
    paint(g, e, at, p, v) {
      glowAt(g, at, 520, "#ff61804a", "#7c182c21", v);
      for (let j = 0; j < 70; j++) {
        const u = (j * TAU) / 70 + e.age * 0.54;
        put(
          g,
          j % 5 ? "·" : "+",
          "#ffc2b2",
          26,
          onScreen(at.x) + 305 * Math.sin(u),
          at.y + 129 * Math.sin(2 * u),
          v * 0.69,
        );
      }
    },
  },
  Euphoria: {
    shape: [0.08, 0.72, 1.35],
    ink: ["#fffdea", "#ffb52c", 50],
    feel: { warm: 0.9 },
    punch: { kick: 0.8 },
    letters: (e, v, i) => [0, -13 * v * Math.sin(i * 0.55 + e.age * 4)],
    paint(g, e, at, p, v) {
      glowAt(g, at, 690, "#ffd96c57", "#ff852c23", v);
      for (let j = 0; j < 50; j++) {
        const r = dice(e, j, 47),
          u = r(1) * TAU,
          d = 110 + (1 - Math.exp(-e.age * 2)) * r(2) * 591;
        put(
          g,
          j % 2 ? "✦" : "+",
          j % 3 ? "#ffdfa3" : "#fff7dd",
          12 + 28 * r(4),
          onScreen(at.x) + d * Math.cos(u),
          at.y + d * Math.sin(u) - e.age * 85,
          v * 0.84,
          u + e.age,
        );
      }
    },
  },
  Panic: {
    shape: [0.05, 0.47, 1.03],
    ink: ["#ffcec2", "#ff3636", 36],
    feel: { red: 0.54, flicker: 0.42 },
    punch: { shake: 0.8, kick: 0.8 },
    letters: (e, v, i) => [
      v * 5 * Math.sin(51 * e.age + i),
      v * 7 * Math.cos(57 * e.age + i),
    ],
    paint(g, e, at, p, v) {
      for (let j = 0; j < 5; j++)
        for (const side of [-1, 1]) {
          const d = 262 + j * 39 - 45 * Math.sin(e.age * 12 - j * 0.6);
          put(
            g,
            side < 0 ? "[" : "]",
            "#ff6868",
            140,
            onScreen(at.x) + d * side,
            at.y,
            v * (1 - j / 6) * 0.7,
            0,
            0.64,
            1.65,
          );
        }
    },
  },
  Rebirth: {
    shape: [0.38, 0.97, 1.75],
    ink: ["#c9ffe2", "#77ffae", 34],
    feel: { warm: 0.55, pull: 0.4 },
    letters: (e, v, i) => [0, v * 16 * Math.exp(-e.age * 2) * Math.cos(i)],
    paint(g, e, at, p, v) {
      for (let j = 0; j < 63; j++) {
        const r = dice(e, j, 63),
          u = loop(e.age * 0.38 + r(2));
        put(
          g,
          j % 4 ? "^" : "/",
          "#96ffc9",
          15 + r(4) * 17,
          onScreen(at.x) + (r(1) - 0.5) * (120 + u * 720),
          at.y + 110 - u * 631,
          v * Math.sin(Math.PI * u) * 0.77,
          0,
          1,
          0.7 + u * 2,
        );
      }
    },
  },
  Defiance: {
    shape: [0.09, 0.68, 1.32],
    ink: ["#fff3ad", "#ff752f", 42],
    punch: { kick: 1, shake: 0.38 },
    feel: { warm: 0.55 },
    paint(g, e, at, p, v) {
      for (let j = 0; j < 15; j++) {
        const x = onScreen(at.x) + (j - 7) * 52;
        put(
          g,
          "/",
          "#ff8b46",
          72,
          x,
          at.y + 116 + 23 * Math.sin(j * 0.47 - e.age * 7),
          v * 0.74,
          0,
          1.3,
          0.53,
        );
      }
    },
  },
  Void: {
    shape: [0.48, 0.93, 1.64],
    ink: ["#bac5fc", "#6050cc", 19],
    feel: { hush: 1, pull: 0.99, cold: 0.65 },
    letters: (e, v, i) => [
      0,
      0,
      1 - 0.38 * v * (0.5 + 0.5 * Math.cos(e.age * 2 + i)),
    ],
    paint(g, e, at, p, v) {
      for (let j = 0; j < 66; j++) {
        const r = dice(e, j, 28),
          u = 1 - loop(e.age * 0.49 + r(1)),
          a = u * 2 + r(2) * TAU;
        put(
          g,
          j % 2 ? "0" : "·",
          "#a495f7",
          23,
          onScreen(at.x) + u * Math.cos(a) * 710,
          at.y + u * Math.sin(a) * 470,
          v * 0.53 * Math.sin(u * Math.PI),
          a,
        );
      }
    },
  },
  Collision: {
    shape: [0.025, 0.32, 0.75],
    ink: ["#ffffff", "#ff4b24", 51],
    punch: { shake: 1, kick: 1.6, split: 13 },
    paint(g, e, at, p, v) {
      for (let j = 0; j < 40; j++) {
        const u = j * 2.4,
          d = 100 + ease(e.age * 1.6) * (120 + hash(j) * 600);
        put(
          g,
          "—",
          j % 2 ? "#ff6033" : "#ffdbac",
          27,
          onScreen(at.x) + d * Math.cos(u),
          at.y + d * Math.sin(u),
          v * 0.82,
          u,
          3,
          0.78,
        );
      }
    },
  },
  Rupture: {
    shape: [0.055, 0.52, 1.35],
    ink: ["#ffd4db", "#fc3c73", 38],
    punch: { split: 11, kick: 1 },
    feel: { red: 0.49 },
    letters: (e, v, i, r, f, n) => [0, (i < n / 2 ? -11 : 11) * v],
    paint(g, e, at, p, v) {
      for (let j = -16; j <= 16; j++)
        put(
          g,
          "/",
          j % 2 ? "#ff4670" : "#fff0f4",
          39,
          onScreen(at.x) + j * 21 + hash(j) * 23,
          at.y - j * 41,
          v * 0.77,
        );
    },
  },
  Longing: {
    shape: [0.53, 1.17, 2.02],
    ink: ["#ffddf3", "#cf6ac4", 44],
    feel: { rose: 0.55, pull: 0.67, faded: 0.4 },
    paint(g, e, at, p, v) {
      for (let j = 0; j < 48; j++) {
        const u = j / 47;
        put(
          g,
          j % 5 ? "·" : "~",
          "#ffbfdf",
          28,
          1080 * u,
          at.y + 148 + 88 * Math.sin(Math.PI * 2 * u + e.age),
          v * (0.39 + 0.42 * Math.cos(u * 5 + e.age)),
        );
      }
    },
  },
  Gravity: {
    shape: [0.15, 0.72, 1.5],
    ink: ["#dfcbff", "#9879fa", 36],
    feel: { cold: 0.34, pull: 0.68 },
    punch: { kick: 1.1 },
    letters: (e, v, i) => [0, v * 21 * Math.sin(e.age * 2 + i * 0.32)],
    paint(g, e, at, p, v) {
      for (let k = 0; k < 7; k++) {
        const d = loop(k / 7 + e.age * 0.31);
        g.globalAlpha = clamp(v * Math.sin(d * Math.PI) * 0.61);
        g.lineWidth = 2;
        g.strokeStyle = "#ad91ff";
        g.beginPath();
        g.ellipse(
          onScreen(at.x),
          at.y + 80 + 310 * d,
          99 + 321 * d,
          25 + d * 54,
          0,
          0,
          TAU,
        );
        g.stroke();
      }
    },
  },

  Fire: {
    shape: [0.12, 1, 1.5],
    ink: ["#ffd27a", "#ff5a14", 50],
    feel: { warm: 0.9 },
    punch: { kick: 0.6 },
    letters: (e, v, i) => [
      Math.sin(e.age * 13 + i * 2) * 2.4 * v,
      -Math.abs(Math.sin(e.age * 9 + i * 1.7)) * 7 * v,
    ],
    paint(g, e, at, palette, v) {
      glowAt(g, at, 900, "#ff7a2a70", "#a8280c38", v);
      const heat = ["#fff0b8", "#ffc04a", "#ff8a26", "#f4511c", "#8c2a1c"];
      for (let i = 0; i < 130; i++) {
        const r = dice(e, i, 101),
          b = e.age / (0.75 + r(1) * 0.6) + r(2),
          p = loop(b);
        const x =
          mix(at.left - 40, at.right + 40, r(3)) + Math.sin(b * 6 + i) * 34 * p;
        put(
          g,
          ["#", "%", "&", "(", ")", "^", "'", "."][Math.floor(p * 8)],
          heat[Math.floor(p * 5)],
          p < 0.35 ? 66 : p < 0.7 ? 50 : 32,
          x,
          at.y + 46 - p * (170 + r(4) * 520),
          v * Math.sin(Math.PI * Math.min(1, p + 0.18)) * 0.95,
          (r(5) - 0.5) * 0.8,
        );
      }
    },
  },
  Ice: {
    shape: [0.25, 1.5, 1.8],
    ink: ["#e4f7ff", "#7fd4ff", 26],
    feel: { cold: 0.9, hush: 0.25 },
    paint(g, e, at, palette, v) {
      const ink = tint("#cdefff", palette[2], 0.2);
      const spots = [
        [60, 210],
        [1010, 330],
        [180, 640],
        [930, 690],
        [90, 1290],
        [980, 1240],
        [330, 1650],
        [820, 1720],
      ];
      spots.forEach(([x, y], i) => {
        const r = dice(e, i, 103),
          grow = ease((e.age - r(1) * 0.3) / 0.8),
          turn = r(2) * 1.05;
        for (let arm = 0; arm < 6; arm++) {
          const a = turn + (arm * TAU) / 6,
            n = 5 + Math.floor(r(3) * 3);
          for (let k = 1; k <= n * grow; k++) {
            const d = k * 27,
              px = x + Math.cos(a) * d,
              py = y + Math.sin(a) * d;
            put(g, "-", ink, 40, px, py, v * 0.8 * clear(py), a);
            if (k > 1 && k % 2 === 0)
              for (const s of [-1, 1])
                put(
                  g,
                  "-",
                  ink,
                  28,
                  px + Math.cos(a + s) * 18,
                  py + Math.sin(a + s) * 18,
                  v * 0.6 * clear(py),
                  a + s,
                );
          }
        }
        put(g, "*", "#ffffff", 40, x, y, v * grow * clear(y));
        stamp(g, halo("#9fdcff"), x, y, v * grow * 0.4, 0, 1.2);
      });
    },
  },
  Ocean: {
    shape: [0.6, 1.5, 2],
    ink: ["#c8f1ff", "#2f9be0", 30],
    feel: { cold: 0.6 },
    letters: (e, v, i) => [0, Math.sin(e.age * 2.6 - i * 0.7) * 15 * v],
    paint(g, e, at, palette, v) {
      const deep = ["#dff6ff", "#8fd3f2", "#4ea6da", "#2b78b4", "#1f5a92"];
      for (let row = 0; row < 9; row++) {
        const top = 1960 - ease(e.age / 0.9) * (760 - row * 88);
        for (let c = 0; c < 26; c++) {
          const x = c * 44 - 10 + Math.sin(e.age * 0.8 + row) * 22,
            swell = Math.sin(
              x * 0.0085 + e.age * (1.9 - row * 0.1) + row * 1.3,
            );
          put(
            g,
            swell > 0.82 ? "^" : "~",
            swell > 0.82 ? deep[0] : deep[1 + (row >> 1) - (row > 7 ? 1 : 0)],
            row < 2 ? 40 : 54,
            x,
            top - swell * 30,
            v * (0.9 - row * 0.05),
          );
        }
      }
    },
  },
  Wind: {
    shape: [0.25, 1, 1.6],
    ink: ["#e6eef2", "#9fc0c8", 16],
    feel: { cold: 0.25 },
    letters: (e, v, i) => [
      (Math.sin(e.age * 5 + i * 0.5) * 6 + i * 2.2) * v,
      Math.sin(e.age * 6.5 + i) * 6 * v,
    ],
    paint(g, e, at, palette, v) {
      const ink = tint("#d7e4ea", palette[2], 0.25);
      for (let i = 0; i < 34; i++) {
        const r = dice(e, i, 107),
          head = ((r(1) * 1900 + e.age * (800 + r(2) * 1100)) % 1900) - 300,
          y = r(3) * 1900,
          n = 5 + Math.floor(r(4) * 9);
        for (let k = 0; k < n; k++)
          put(
            g,
            k < 2 ? "=" : "-",
            ink,
            32,
            head - k * 24,
            y + Math.sin((head - k * 24) * 0.006 + i) * 38,
            v * (1 - k / n) * 0.75 * clear(y),
          );
      }
      for (let i = 0; i < 14; i++) {
        const r = dice(e, i, 109),
          b = r(1) * 1700 + e.age * (520 + r(2) * 420);
        put(
          g,
          [")", ",", "(", "~"][i % 4],
          tint("#d9a45f", palette[1], 0.3),
          52,
          (b % 1700) - 260,
          r(3) * 1800 + Math.sin(b * 0.01 + i) * 90,
          v * 0.8,
          b * 0.012,
        );
      }
    },
  },
  Smoke: {
    shape: [0.5, 1.3, 2.2],
    ink: ["#d9d6d6", "#8b8790", 20],
    feel: { hush: 0.35, faded: 0.3 },
    letters: (e, v, i) => [Math.sin(e.age * 1.6 + i) * 4 * v, -v * 3, 0.82],
    paint(g, e, at, palette, v) {
      for (let i = 0; i < 110; i++) {
        const r = dice(e, i, 113),
          b = e.age / (2.4 + r(1) * 1.6) + r(2),
          p = loop(b),
          near = i % 4 === 0;
        put(
          g,
          ["(", ")", "~", "o", "·", "@"][i % 6],
          i % 2 ? "#bdb8c4" : "#8b8694",
          near ? 120 : 62,
          mix(at.left - 60, at.right + 60, r(3)) +
            Math.sin(p * 5 + i) * 150 * p,
          at.y + 30 - p * 900,
          v * Math.sin(p * Math.PI) * (near ? 0.3 : 0.62),
          p * 2 + i,
          0.6 + p * 0.9,
          0.6 + p * 0.9,
          near ? 10 : 3,
        );
      }
    },
  },
  Quake: {
    shape: [0.03, 0.7, 1.3],
    ink: ["#ffe2c0", "#b5713a", 20],
    feel: { warm: 0.2 },
    punch: { shake: 1, kick: 0.9 },
    letters: (e, v, i, r, f) => [
      (r(f * 11 + 3) - 0.5) * 12 * v,
      (r(f * 13 + 5) - 0.5) * 24 * v,
    ],
    paint(g, e, at, palette, v) {
      const f = Math.floor(e.age * 16),
        ink = tint("#c79a6c", palette[1], 0.25);
      for (let row = 0; row < 8; row++)
        for (let c = 0; c < 28; c++) {
          const jolt = (hash(row * 91 + c * 7 + f * 3) - 0.5) * 90 * v;
          put(
            g,
            ["_", "=", "#", "/", "\\", "_"][
              Math.floor(hash(row * 17 + c * 5 + e.seed) * 6)
            ],
            row % 3 ? ink : "#7c5636",
            44,
            c * 40,
            1290 + row * 84 + jolt * (1 - row * 0.08),
            v * 0.75,
          );
        }
      for (let i = 0; i < 40; i++) {
        const r = dice(e, i, 127),
          b = e.age - r(1) * 0.6;
        if (b > 0)
          put(
            g,
            i % 3 ? "." : "o",
            ink,
            32,
            r(2) * 1080,
            -30 + b * b * 900 + b * 260,
            v * 0.8,
          );
      }
    },
  },
  Sun: {
    shape: [0.5, 1.4, 2],
    ink: ["#fff0b0", "#ffb52e", 52],
    feel: { warm: 1 },
    paint(g, e, at, palette, v) {
      const x = 540,
        y = 380,
        ink = tint("#ffd36b", palette[1], 0.2);
      wash(
        g,
        x,
        y,
        1300,
        [
          [0, "#ffd98096"],
          [0.25, "#f79a3f4a"],
          [0.7, "#8a3f1e18"],
          [1, "#2a120c00"],
        ],
        v,
      );
      for (let i = 0; i < 28; i++) {
        const a = (i * TAU) / 28 + e.age * 0.16,
          n = i % 2 ? 6 : 9;
        for (let k = 0; k < n * ease(e.age / 0.8); k++) {
          const d = 190 + k * 42 + Math.sin(e.age * 3 + i) * 10;
          const py = y + Math.sin(a) * d;
          put(
            g,
            k < 2 ? "=" : "-",
            ink,
            46,
            x + Math.cos(a) * d,
            py,
            v * (1 - k / (n + 2)) * clear(py),
            a,
          );
        }
      }
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4,
          d = Math.sqrt(i) * 28;
        put(g, "@", "#fff1c4", 40, x + Math.cos(a) * d, y + Math.sin(a) * d, v);
      }
      stamp(g, halo("#ffe6a0"), x, y, v, 0, 4);
    },
  },
  Moon: {
    shape: [0.8, 1.6, 2.2],
    ink: ["#eef2ff", "#a9b9ea", 34],
    feel: { cold: 0.4, hush: 0.3 },
    paint(g, e, at, palette, v) {
      const cx = 760,
        cy = 420 - ease(e.age / 2.4) * 50;
      stamp(g, halo("#c3d0ff"), cx + 95, cy + 35, v * 0.55, 0, 6);
      for (let y = -210; y <= 210; y += 30)
        for (let x = -210; x <= 210; x += 24) {
          const d = Math.hypot(x, y),
            cut = Math.hypot(x + 112, y + 40);
          if (d > 212 || cut < 178) continue;
          const lit = clamp((cut - 170) / 90) * (1 - (d / 230) ** 8);
          put(
            g,
            [".", ":", "+", "*", "#", "@"][Math.floor(clamp(lit) * 5.9)],
            "#f2efe0",
            34,
            cx + x,
            cy + y,
            v * (0.5 + 0.5 * lit),
          );
        }
      for (let i = 0; i < 9; i++) {
        const y = 1500 + i * 44;
        for (let k = 0; k < 9 - (i % 3); k++)
          put(
            g,
            "~",
            "#aebce8",
            40,
            760 + (k - 4) * 42 + Math.sin(e.age * 1.5 + i) * 26,
            y,
            v * 0.55 * (0.6 + 0.4 * Math.sin(e.age * 2 + i * 1.7 + k)),
          );
      }
    },
  },
  Rainbow: {
    shape: [0.5, 1.5, 2],
    ink: ["#ffffff", "#ff9bd2", 34],
    tones: ["#ff6b6b", "#ffb14a", "#ffe86b", "#6be08c", "#63b8ff", "#b48cff"],
    feel: { warm: 0.2 },
    letters: (e, v, i) => [0, Math.sin(e.age * 4 - i * 0.6) * 8 * v],
    paint(g, e, at, palette, v) {
      const tones = moments.Rainbow.tones;
      for (let b = 0; b < 6; b++)
        for (let k = 0; k < 40; k++) {
          const p = k / 39;
          if (p > e.age / 0.85) break;
          const a = Math.PI + p * Math.PI,
            d = 640 - b * 44;
          put(
            g,
            "=",
            tones[b],
            50,
            540 + Math.cos(a) * d,
            800 + Math.sin(a) * d,
            v * 0.85 * (0.8 + 0.2 * Math.sin(e.age * 5 + k * 0.6 + b)),
            a + Math.PI / 2,
          );
        }
    },
  },
  Vines: {
    shape: [0.4, 1.6, 2],
    ink: ["#d3f5b8", "#5fae4e", 24],
    feel: { warm: 0.2 },
    paint(g, e, at, palette, v) {
      for (let i = 0; i < 8; i++) {
        const r = dice(e, i, 131),
          inset = 30 + (i >> 1) * 88 + r(1) * 40,
          side = i % 2 ? 1080 - inset : inset,
          n = Math.min(24 + r(2) * 22, (e.age - r(3) * 0.35) * 26);
        let x = side;
        for (let k = 0; k < n; k++) {
          const y = 1940 - k * 37,
            bend = Math.sin(k * 0.42 + i * 2);
          x = side + bend * 58 + Math.sin(e.age * 1.4 + k * 0.2) * 6;
          put(
            g,
            Math.cos(k * 0.42 + i * 2) > 0.3
              ? "/"
              : Math.cos(k * 0.42 + i * 2) < -0.3
                ? "\\"
                : "|",
            "#5d9a4d",
            48,
            x,
            y,
            v * 0.9 * clear(y, 0.6),
          );
          if (k % 3 === 1) {
            const s = k % 2 ? 1 : -1,
              open = ease((n - k) / 5);
            put(
              g,
              s > 0 ? "b" : "d",
              k % 4 ? "#8fd077" : "#c6ea9f",
              56,
              x + s * 34,
              y - 8,
              v * open * clear(y, 0.6),
              s * 0.5,
              open,
            );
          }
        }
        if (n > 8)
          put(
            g,
            "*",
            tint("#ffb7cf", palette[0], 0.3),
            62,
            x,
            1940 - n * 37,
            v * clear(1940 - n * 37, 0.6),
            e.age,
          );
      }
    },
  },
  Butterflies: {
    shape: [0.4, 1.5, 2],
    ink: ["#ffe0f4", "#d38bff", 30],
    feel: { rose: 0.4 },
    letters: (e, v, i) => [
      Math.sin(e.age * 4 + i * 1.9) * 4 * v,
      Math.sin(e.age * 7 + i * 1.3) * 7 * v,
    ],
    paint(g, e, at, palette, v) {
      for (let i = 0; i < 17; i++) {
        const r = dice(e, i, 137),
          size = 46 + Math.floor(r(1) * 3) * 26,
          out = ease(e.age / 1.8);
        const x =
            mix(onScreen(at.x), r(2) * 1080, out) +
            Math.sin(e.age * 1.7 + i * 2) * 70,
          y =
            mix(at.y, 120 + r(3) * 1660, out) + Math.cos(e.age * 2.1 + i) * 60;
        const flap = 0.25 + 0.75 * Math.abs(Math.cos(e.age * 8 + i)),
          color = [palette[0], palette[1], palette[2], "#d9a4ff"][i % 4],
          a = v * clear(y, 0.6);
        put(
          g,
          "8",
          color,
          size,
          x - size * 0.3 * flap,
          y,
          a,
          -0.55,
          flap,
          1.15,
        );
        put(g, "8", color, size, x + size * 0.3 * flap, y, a, 0.55, flap, 1.15);
        put(g, "!", "#fff4fb", size, x, y, a, 0, 0.8, 0.9);
        put(g, "v", "#fff4fb", size, x, y - size * 0.5, a, 0, 0.6, 0.6);
      }
    },
  },
  Falling: {
    shape: [0.05, 0.9, 1.4],
    ink: ["#e7ecff", "#7f8fd0", 22],
    feel: { cold: 0.35, pull: 0.5 },
    letters: (e, v, i) => [
      0,
      -150 * Math.exp(-e.age * (5 - Math.min(3, i * 0.35))) * e.strength +
        v * 5 * i * 0.6,
    ],
    paint(g, e, at, palette, v) {
      const ink = tint("#b9c4ee", palette[2], 0.3);
      for (let i = 0; i < 58; i++) {
        const r = dice(e, i, 139),
          y = 2050 - ((r(1) * 2400 + e.age * (900 + r(2) * 1300)) % 2400),
          x = r(3) * 1080,
          n = 4 + Math.floor(r(4) * 7);
        for (let k = 0; k < n; k++)
          put(
            g,
            k < 3 ? "|" : ":",
            ink,
            i % 5 ? 32 : 52,
            x,
            y + k * 30,
            v * (1 - k / n) * 0.7 * clear(y),
          );
      }
    },
  },
  Flying: {
    shape: [0.35, 1.3, 1.9],
    ink: ["#ffffff", "#bfe0ff", 36],
    feel: { warm: 0.3 },
    letters: (e, v, i) => [0, -v * (13 + 9 * Math.sin(e.age * 3 - i * 0.5))],
    paint(g, e, at, palette, v) {
      const x0 = onScreen(at.x, 420),
        flap = Math.sin(e.age * 4.6) * 0.32,
        open = ease(e.age / 0.5),
        ink = tint("#f0f6ff", palette[2], 0.15);
      for (const s of [-1, 1])
        for (let row = 0; row < 4; row++)
          for (let k = 0; k < 11 - row * 2; k++) {
            const u = k / 10,
              lift = Math.sin(u * 2.1) * (250 + flap * 420) - u * 40;
            put(
              g,
              row === 0 ? "=" : s > 0 ? ")" : "(",
              row ? ink : "#ffffff",
              row ? 50 : 42,
              x0 + s * (60 + k * 40 * open),
              at.y - 110 - lift * open + row * (34 + 24 * u),
              v * (0.95 - row * 0.15),
              s * (0.5 - u * 0.9 - flap),
            );
          }
      for (let i = 0; i < 22; i++) {
        const r = dice(e, i, 149),
          p = loop(e.age / 2.6 + r(1));
        put(
          g,
          i % 2 ? "'" : "~",
          ink,
          42,
          r(2) * 1080 + Math.sin(p * 9 + i) * 50,
          300 + p * 1500,
          v * Math.sin(p * Math.PI) * 0.6 * clear(300 + p * 1500),
          Math.sin(p * 9 + i),
        );
      }
    },
  },
  Rush: {
    shape: [0.05, 0.8, 1],
    ink: ["#ffffff", "#6fe0ff", 26],
    punch: { kick: 0.9, split: 5 },
    letters: (e, v, i) => [Math.exp(-e.age * 7) * 130 * e.strength, 0],
    paint(g, e, at, palette, v) {
      for (let i = 0; i < 96; i++) {
        const r = dice(e, i, 151),
          a = r(1) * TAU,
          d = 170 + ((r(2) * 1100 + e.age * (1500 + r(3) * 1400)) % 1100);
        const y = 930 + Math.sin(a) * d;
        put(
          g,
          "-",
          i % 4 ? "#e8f4ff" : palette[i % 3],
          40,
          540 + Math.cos(a) * d,
          y,
          v * clamp((d - 170) / 260) * 0.85 * clear(y, 0.6),
          a,
          1 + d / 210,
          1,
        );
      }
    },
  },
  Spiral: {
    shape: [0.3, 1.3, 1.8],
    ink: ["#f1dcff", "#a56bff", 30],
    feel: { split: 3 },
    letters: (e, v, i) => [
      Math.cos(e.age * 4 + i * 0.8) * 10 * v,
      Math.sin(e.age * 4 + i * 0.8) * 13 * v,
    ],
    paint(g, e, at, palette, v) {
      for (let i = 0; i < 170; i++) {
        const arm = i % 2,
          d = 90 + i * 5.6,
          a = i * 0.105 + arm * Math.PI - e.age * 1.7;
        const y = 930 + Math.sin(a) * d * 1.05;
        put(
          g,
          ["o", "+", "·", "*", "~"][i % 5],
          palette[(i >> 2) % 3],
          28 + Math.floor(i / 34) * 8,
          540 + Math.cos(a) * d,
          y,
          v * ease((e.age * 260 - i) / 30) * 0.8 * clear(y),
          a,
        );
      }
    },
  },
  Bubbles: {
    shape: [0.35, 1.4, 1.9],
    ink: ["#dffaff", "#6fd6e8", 28],
    feel: { cold: 0.25 },
    letters: (e, v, i) => [
      Math.sin(e.age * 2 + i) * 4 * v,
      Math.sin(e.age * 2.4 + i * 0.9) * 11 * v,
    ],
    paint(g, e, at, palette, v) {
      for (let i = 0; i < 72; i++) {
        const r = dice(e, i, 157),
          p = loop(e.age / (1.7 + r(1) * 1.8) + r(2)),
          near = r(3) > 0.9,
          y = 2000 - p * 2100;
        put(
          g,
          r(3) > 0.6 ? "O" : r(3) > 0.25 ? "o" : "·",
          i % 3 ? "#a8ecf5" : tint("#ffffff", palette[1], 0.3),
          near ? 150 : 34 + Math.floor(r(4) * 4) * 16,
          r(5) * 1080 + Math.sin(p * 11 + i) * 34,
          y,
          v * (near ? 0.35 : 0.8) * clear(y) * clamp((1 - p) * 8),
          0,
          1 + Math.sin(e.age * 6 + i) * 0.06,
          1,
          near ? 8 : 0,
        );
      }
    },
  },
  Explosion: {
    shape: [0.02, 0.6, 1.5],
    ink: ["#fff3cf", "#ff7a1f", 56],
    feel: { warm: 0.5 },
    punch: { kick: 1.4, shake: 0.9, split: 9 },
    letters: (e, v, i, r) => {
      const out = Math.exp(-e.age * 5) * e.strength;
      return [(r(3) - 0.5) * 90 * out, (r(4) - 0.5) * 110 * out];
    },
    paint(g, e, at, palette, v) {
      const x0 = onScreen(at.x, 160);
      glowAt(
        g,
        { x: x0, y: at.y },
        1200,
        "#ffc46a90",
        "#c23c1240",
        Math.exp(-e.age * 3) * e.strength * 0.8,
      );
      for (let i = 0; i < 130; i++) {
        const r = dice(e, i, 163),
          a = r(1) * TAU,
          d = (1 - Math.exp(-e.age * (2.2 + r(2) * 2.6))) * (160 + r(3) * 900);
        const cool = clamp(e.age * 0.75 + r(4) * 0.35);
        put(
          g,
          ["#", "*", "%", "+", "@", "·"][i % 6],
          cool < 0.3
            ? "#fff0b8"
            : cool < 0.6
              ? "#ffab3d"
              : cool < 0.9
                ? "#f0501c"
                : "#7a3326",
          r(5) > 0.9 ? 92 : 30 + Math.floor(r(5) * 3) * 12,
          x0 + Math.cos(a) * d,
          at.y + Math.sin(a) * d + e.age * e.age * 90,
          v * (0.5 + r(6) * 0.5),
          a + e.age * 2,
        );
      }
      const ring = e.age * 1500;
      if (ring < 1300)
        for (let k = 0; k < 64; k++) {
          const a = (k * TAU) / 64;
          put(
            g,
            ")",
            "#ffe0b0",
            40,
            x0 + Math.cos(a) * ring,
            at.y + Math.sin(a) * ring,
            e.strength * (1 - ring / 1300) * 0.8,
            a,
          );
        }
    },
  },
  Music: {
    shape: [0.1, 1.3, 1.5],
    ink: ["#ffffff", "#ff7ad1", 34],
    punch: { kick: 0.7 },
    letters: (e, v, i) => [
      0,
      -Math.abs(Math.sin(e.age * 6.5 - i * 0.7)) * 24 * v,
    ],
    paint(g, e, at, palette, v) {
      for (let c = 0; c < 27; c++) {
        const r = dice(e, c, 167),
          beat = Math.abs(Math.sin(e.age * 6.5 + r(1) * 1.4)),
          h = (2 + 13 * beat * (0.35 + 0.65 * r(2))) * ease(e.age / 0.2);
        for (let k = 0; k < h; k++)
          for (const top of [0, 1]) {
            if (top && k > h * 0.55) continue;
            put(
              g,
              k > h - 1.2 ? "=" : "#",
              k < 5 ? palette[2] : k < 10 ? palette[0] : palette[1],
              40,
              20 + c * 40,
              top ? 30 + k * 38 : 1890 - k * 38,
              v * (top ? 0.45 : 0.9),
            );
          }
      }
    },
  },
  Echo: {
    shape: [0.05, 1.2, 1.8],
    ink: ["#e6e9ff", "#8d9bff", 26],
    feel: { hush: 0.3 },
    paint(g, e, at, palette, v) {
      const word = plain(at.text).toLowerCase();
      for (let k = 1; k <= 6; k++) {
        const b = e.age - k * 0.16;
        if (b < 0) break;
        for (const s of [-1, 1])
          put(
            g,
            word,
            k % 2 ? palette[2] : palette[1],
            120,
            onScreen(at.x, 300) + s * k * 16,
            at.y + s * (k * 118 + b * 16),
            v * 0.7 * (1 - k / 7.5),
            0,
            1 - k * 0.09,
            1 - k * 0.09,
            k > 3 ? 4 : 0,
          );
      }
    },
  },
  Shout: {
    shape: [0.02, 0.5, 1],
    ink: ["#ffffff", "#ff5d3a", 48],
    punch: { kick: 1.6, shake: 0.6, split: 7 },
    letters: (e, v, i, r, f) => [
      (r(f * 7 + 1) - 0.5) * 9 * v,
      (r(f * 9 + 2) - 0.5) * 12 * v,
    ],
    paint(g, e, at, palette, v) {
      const word = plain(at.text).toUpperCase(),
        x = onScreen(at.x, 300);
      for (let k = 0; k < 4; k++) {
        const p = (e.age - k * 0.14) / 0.9;
        if (p <= 0 || p >= 1) continue;
        const grow = 1 + p * 1.7;
        put(
          g,
          word,
          palette[k % 2],
          130,
          x,
          at.y - p * 40,
          e.strength * (1 - p) * 0.4,
          0,
          grow,
        );
        for (const s of [-1, 1])
          for (let j = -4; j <= 4; j++) {
            const a = j * 0.16,
              d = 220 + p * 620;
            put(
              g,
              s > 0 ? ")" : "(",
              "#ffe3d6",
              76,
              x + s * Math.cos(a) * d,
              at.y + Math.sin(a) * d,
              e.strength * (1 - p) * 0.8,
              s * a,
            );
          }
      }
    },
  },
  Whisper: {
    shape: [0.6, 1.3, 2],
    ink: ["#c9c3d6", "#8f86a8", 10],
    feel: { hush: 0.8, pull: 0.4 },
    letters: (e, v, i) => [Math.sin(e.age * 1.5 + i) * 2 * v, 0, 1 - 0.3 * v],
    paint(g, e, at, palette, v) {
      const word = plain(at.text).toLowerCase(),
        ink = tint("#c8bfe0", palette[2], 0.25);
      for (let i = 0; i < 40; i++) {
        const r = dice(e, i, 173),
          p = loop(e.age / (2.2 + r(1) * 1.4) + r(2));
        const y =
          at.y + (r(3) - 0.5) * 1100 * (0.2 + p) + Math.sin(p * 6 + i) * 20;
        put(
          g,
          word,
          ink,
          24 + Math.floor(r(4) * 3) * 8,
          onScreen(at.x, 200) + (r(5) - 0.5) * 1100 * (0.25 + p),
          y,
          v * Math.sin(p * Math.PI) * 0.7 * clear(y),
          (r(6) - 0.5) * 0.3,
        );
      }
    },
  },
  Kisses: {
    shape: [0.2, 1.2, 1.8],
    ink: ["#ffc4d2", "#ff3f74", 40],
    feel: { rose: 0.9 },
    letters: (e, v, i) => [0, Math.sin(e.age * 5 + i * 1.2) * 6 * v],
    paint(g, e, at, palette, v) {
      glowAt(g, at, 850, "#ff4f8050", "#8c1c4428", v);
      for (let i = 0; i < 44; i++) {
        const r = dice(e, i, 179),
          p = loop(e.age / (1.8 + r(1) * 1.5) + r(2)),
          y = at.y + 520 - p * 1500;
        put(
          g,
          ["x", "o", "<3", "xo", "x", "*"][i % 6],
          ["#ff5c8a", "#ffa3bd", "#e02a5c"][i % 3],
          46 + Math.floor(r(3) * 3) * 16,
          r(4) * 1080 + Math.sin(p * 7 + i) * 46,
          y,
          v * Math.sin(p * Math.PI) * 0.9 * clear(y, 0.6),
          Math.sin(e.age * 2 + i) * 0.35,
        );
      }
    },
  },
  Shadow: {
    shape: [0.6, 1.4, 1.9],
    ink: ["#a79fbd", "#2b1f44", 18],
    feel: { hush: 1, flicker: 0.25 },
    paint(g, e, at, palette, v) {
      const inner = mix(1100, 380, ease(e.age / 1.2) * e.strength);
      wash(
        g,
        540,
        930,
        1300,
        [
          [0, "#00000000"],
          [Math.min(0.9, inner / 1300), "#04020a66"],
          [1, "#020106f5"],
        ],
        v,
      );
      // Reaching shapes grow inward from every side.
      for (let i = 0; i < 40; i++) {
        const r = dice(e, i, 181),
          a = (i * TAU) / 40 + r(1) * 0.1,
          n = 5 + Math.floor(r(2) * 9),
          sway = Math.sin(e.age * 2 + i) * 0.05;
        for (let k = 0; k < n; k++) {
          const d = 1120 - (1120 - inner) * ease(e.age / 1.1) * (k / n) * 1.05;
          const y = 930 + Math.sin(a + sway * k) * d;
          put(
            g,
            ["#", "%", "#", ":", "."][Math.min(4, Math.floor((k / n) * 5))],
            k % 3 ? "#4b3f68" : "#6d5c93",
            60 - Math.floor((k / n) * 3) * 10,
            540 + Math.cos(a + sway * k) * d * 0.72,
            y,
            v * 0.8 * clear(y),
          );
        }
      }
    },
  },
  Ghost: {
    shape: [0.7, 1.5, 2.2],
    ink: ["#dfeeea", "#8fc9bd", 28],
    feel: { cold: 0.4, hush: 0.45, flicker: 0.15 },
    letters: (e, v, i) => [
      Math.sin(e.age * 1.8 + i * 0.7) * 7 * v,
      Math.sin(e.age * 1.3 + i * 0.5) * 9 * v,
      1 - v * (0.3 + 0.25 * Math.sin(e.age * 3 + i)),
    ],
    paint(g, e, at, palette, v) {
      const word = plain(at.text).toLowerCase();
      for (let k = 1; k < 8; k++) {
        const p = loop(e.age / 3.2 + k / 8);
        put(
          g,
          word,
          "#c5e6de",
          120,
          onScreen(at.x, 300) + Math.sin(e.age * 1.3 + k * 1.7) * 90 * p,
          at.y - 60 - p * 720,
          v * Math.sin(p * Math.PI) * 0.42,
          Math.sin(e.age + k) * 0.08,
          1 + p * 0.25,
          1 + p * 0.5,
          6,
        );
      }
      for (let i = 0; i < 26; i++) {
        const r = dice(e, i, 191),
          y = 1900 - loop(e.age / 5 + r(1)) * 1900;
        put(
          g,
          "~",
          "#7fa79f",
          60,
          r(2) * 1080,
          y,
          v * 0.4 * clear(y),
          1.4,
          1,
          1,
          3,
        );
      }
    },
  },
  Confetti: {
    shape: [0.06, 1.4, 1.7],
    ink: ["#fff6d8", "#ffcf4a", 36],
    feel: { warm: 0.4 },
    punch: { kick: 0.8 },
    letters: (e, v, i) => [
      0,
      -Math.abs(Math.sin(e.age * 5.5 + i * 0.5)) * 19 * v,
    ],
    paint(g, e, at, palette, v) {
      const tones = [...palette.slice(0, 3), "#ffd84d", "#7be495", "#ff8fc7"];
      for (let i = 0; i < 120; i++) {
        const r = dice(e, i, 193),
          side = i % 2 ? 1 : -1,
          b = Math.max(0, e.age - r(1) * 0.25);
        const x =
            540 +
            side * 560 -
            side * (1 - Math.exp(-b * 1.9)) * (150 + r(2) * 900) +
            Math.sin(b * 4 + i) * 24,
          y =
            1500 -
            (1 - Math.exp(-b * 2.4)) * (500 + r(3) * 1150) +
            b * b * (150 + r(4) * 90);
        put(
          g,
          ["=", "/", "[]", "*", "~", "#"][i % 6],
          tones[(i * 5) % 6],
          36 + Math.floor(r(5) * 3) * 12,
          x,
          y,
          v * 0.95 * clear(y, 0.5),
          b * (3 + r(6) * 5) + i,
          1,
          0.2 + 0.8 * Math.abs(Math.cos(b * 6 + i)),
        );
      }
    },
  },
  Royal: {
    shape: [0.25, 1.4, 1.8],
    ink: ["#ffe9a8", "#e0a526", 46],
    feel: { warm: 0.7 },
    punch: { kick: 0.7 },
    paint(g, e, at, palette, v) {
      const x = onScreen(at.x, 330),
        drop = ease(e.age / 0.45),
        y = at.y - 420 - (1 - drop) * 170;
      wash(
        g,
        x,
        y + 90,
        800,
        [
          [0, "#ffd76a5c"],
          [0.4, "#a86a1c2a"],
          [1, "#3a210800"],
        ],
        v,
      );
      for (let i = 0; i < 22; i++) {
        const a = (i * TAU) / 22 + e.age * 0.12;
        for (let k = 0; k < 6; k++)
          put(
            g,
            "-",
            "#e8b84a",
            40,
            x + Math.cos(a) * (330 + k * 44),
            y + 90 + Math.sin(a) * (300 + k * 44),
            v *
              drop *
              (1 - k / 7) *
              0.55 *
              clear(y + 90 + Math.sin(a) * (300 + k * 44)),
            a,
          );
      }
      [
        "o       o       o",
        "|\\     / \\     /|",
        "| \\   /   \\   / |",
        "|  \\ /     \\ /  |",
        "|   *       *   |",
        "|=======#=======|",
      ].forEach((row, k) =>
        put(
          g,
          row,
          k === 4 ? tint("#ff7a94", palette[0], 0.4) : "#ffdc7a",
          54,
          x,
          y - 60 + k * 56,
          v * drop,
        ),
      );
    },
  },
  Money: {
    shape: [0.15, 1.3, 1.6],
    ink: ["#d6ffc4", "#4fc26b", 34],
    feel: { warm: 0.2 },
    paint(g, e, at, palette, v) {
      for (let i = 0; i < 66; i++) {
        const r = dice(e, i, 197),
          near = r(1) > 0.88,
          y = ((r(2) * 2300 + e.age * (260 + r(3) * 420)) % 2300) - 190,
          gold = i % 4 === 0;
        put(
          g,
          gold ? "$" : i % 4 === 1 ? "[$]" : "$",
          gold ? "#ffd45e" : i % 3 ? "#7fdc8f" : "#3f9f5c",
          near ? 150 : 44 + Math.floor(r(4) * 3) * 16,
          r(5) * 1080 + Math.sin(e.age * 2.4 + i) * 50,
          y,
          v * (near ? 0.42 : 0.9) * clear(y),
          Math.sin(e.age * 2 + i) * 0.5,
          0.25 + 0.75 * Math.abs(Math.cos(e.age * 3 + i)),
          1,
          near ? 8 : 0,
        );
      }
    },
  },
  Diamond: {
    shape: [0.15, 1.3, 1.7],
    ink: ["#ffffff", "#a8e8ff", 48],
    feel: { cold: 0.2 },
    paint(g, e, at, palette, v) {
      for (let i = 0; i < 46; i++) {
        const r = dice(e, i, 199),
          x = r(1) * 1080,
          y = r(2) * 1900,
          t = loop(e.age * (0.5 + r(3) * 0.7) + r(4)),
          flash = Math.sin(t * Math.PI) ** 6,
          c = ["#ffffff", "#c9f3ff", tint("#fff0c0", palette[1], 0.3)][i % 3],
          a = v * clear(y, 0.55);
        put(g, "<>", c, 46, x, y, a * 0.4, 0, 0.8, 1.2);
        // A four-point glint made of two stretched strokes.
        put(g, "-", c, 60, x, y, a * flash, 0, 1 + flash * 3.2, 0.8);
        put(g, "|", c, 60, x, y, a * flash, 0, 0.8, 0.6 + flash * 2.4);
        stamp(g, halo("#d8f6ff"), x, y, a * flash * 0.8, 0, 1.4);
      }
    },
  },
  Neon: {
    shape: [0.05, 1.5, 1.4],
    ink: ["#ffd9f6", "#ff2fc4", 60],
    feel: { split: 1.6 },
    letters: (e, v, i, r) => [
      0,
      0,
      e.age < 0.55 && hash(Math.floor(e.age * 14) * 7 + e.seed) < 0.35
        ? 0.55
        : 1,
    ],
    paint(g, e, at, palette, v) {
      const steady =
        e.age < 0.55 && hash(Math.floor(e.age * 14) * 7 + e.seed) < 0.35
          ? 0.4
          : 1;
      const frames = [
        [at.left - 60, at.right + 60, 150, "#ff3fc8"],
        [at.left - 110, at.right + 110, 205, "#31e6ff"],
      ];
      frames.forEach(([l, r, h, c], n) => {
        l = Math.max(36 + n * -20, l);
        r = Math.min(1044 + n * 20, r);
        const cols = Math.max(2, Math.round((r - l) / 34)),
          a = v * steady * (n ? 0.75 : 1);
        for (let k = 0; k <= cols; k++)
          for (const s of [-1, 1]) {
            const x = mix(l, r, k / cols);
            put(g, "=", c, 50, x, at.y + s * h, a);
            if (k % 3 === 0)
              stamp(g, halo(c), x, at.y + s * h, a * 0.5, 0, 1.4);
          }
        for (let y = -h + 40; y < h - 20; y += 44)
          for (const x of [l, r]) put(g, "|", c, 56, x, at.y + y, a);
      });
      // A skyline of lit windows.
      for (let c = 0; c < 18; c++) {
        const tall = 4 + Math.floor(hash(e.seed + c * 13) * 9);
        for (let k = 0; k < tall; k++)
          put(
            g,
            hash(c * 31 + k * 7 + Math.floor(e.age * 1.5 + hash(c + k) * 9)) <
              0.5
              ? "[]"
              : "::",
            c % 3 ? "#7b4fd8" : k % 2 ? "#ff7fd8" : "#46cfe8",
            38,
            30 + c * 60,
            1890 - k * 48,
            v * 0.65,
          );
      }
    },
  },
  Fireworks: {
    shape: [0.1, 1.8, 1.6],
    ink: ["#fff4d0", "#ffb347", 44],
    feel: { warm: 0.3 },
    punch: { kick: 0.6 },
    paint(g, e, at, palette, v) {
      for (let n = 0; n < 7; n++) {
        const r = dice(e, n, 211),
          b = e.age - n * 0.36,
          x = 140 + r(1) * 800,
          y = n % 3 === 2 ? 1350 + r(2) * 260 : 200 + r(2) * 460;
        if (b < 0) continue;
        if (b < 0.25) {
          for (let k = 0; k < 6; k++)
            put(
              g,
              k ? ":" : "*",
              "#ffe9c0",
              36,
              x,
              mix(y + 700, y, ease(b / 0.25)) + k * 28,
              e.strength * (1 - k / 6),
            );
          continue;
        }
        const q = b - 0.25,
          color = [palette[0], palette[1], palette[2], "#ffd75e", "#c69bff"][
            n % 5
          ],
          a = v * clamp(1.5 - q * 1.05);
        stamp(g, halo(color), x, y, a * Math.exp(-q * 3), 0, 4);
        for (let k = 0; k < 30; k++) {
          const ang = (k * TAU) / 30,
            far = (1 - Math.exp(-q * 3.2)) * (k % 2 ? 300 : 200);
          for (let j = 0; j < 4; j++) {
            const d = far * (1 - j * 0.13);
            put(
              g,
              j ? "·" : "*",
              j ? color : "#ffffff",
              j ? 36 : 40,
              x + Math.cos(ang) * d,
              y + Math.sin(ang) * d + q * q * 120,
              a * (1 - j * 0.2),
            );
          }
        }
      }
    },
  },
  Holy: {
    shape: [0.8, 1.6, 2.2],
    ink: ["#fffbe6", "#ffe39a", 56],
    feel: { warm: 0.8 },
    letters: (e, v) => [0, -8 * v],
    paint(g, e, at, palette, v) {
      wash(
        g,
        540,
        -120,
        1700,
        [
          [0, "#fff3c890"],
          [0.4, "#d9a95c38"],
          [1, "#3a2a1200"],
        ],
        v,
      );
      for (let b = 0; b < 9; b++) {
        const a =
          Math.PI / 2 + (b - 4) * 0.16 + Math.sin(e.age * 0.5 + b) * 0.02;
        for (let k = 2; k < 24; k++) {
          const d = k * 74,
            y = -160 + Math.sin(a) * d;
          put(
            g,
            k % 5 ? "|" : ":",
            "#ffe9b0",
            62,
            540 + Math.cos(a) * d,
            y,
            v *
              (0.32 + 0.28 * Math.sin(e.age * 1.4 + b * 1.9)) *
              (1 - k / 26) *
              clear(y),
            a - Math.PI / 2,
          );
        }
      }
      const x = onScreen(at.x, 260);
      for (let k = 0; k < 34; k++) {
        const a = (k * TAU) / 34 + e.age * 0.4;
        put(
          g,
          "=",
          "#fff0b4",
          42,
          x + Math.cos(a) * 220,
          at.y - 205 + Math.sin(a) * 40,
          v * (0.65 + 0.35 * Math.sin(a)),
        );
      }
    },
  },
  Clock: {
    shape: [0.25, 1.5, 1.8],
    ink: ["#f3ead6", "#c9a86a", 24],
    feel: { faded: 0.4 },
    letters: (e, v, i) => [0, (Math.floor(e.age * 4 + i) % 2 ? -5 : 5) * v],
    paint(g, e, at, palette, v) {
      const ink = tint("#ead9b4", palette[1], 0.25),
        show = ease(e.age / 0.5);
      for (let k = 0; k < 60; k++) {
        const a = (k * TAU) / 60 - Math.PI / 2,
          y = 930 + Math.sin(a) * 490;
        if (k / 60 > e.age / 0.6) break;
        if (k % 5)
          put(
            g,
            "·",
            ink,
            44,
            540 + Math.cos(a) * 490,
            y,
            v * 0.7 * clear(y, 0.5),
          );
        else
          put(
            g,
            String(k / 5 || 12),
            ink,
            78,
            540 + Math.cos(a) * 455,
            930 + Math.sin(a) * 455,
            v * clear(y, 0.5),
          );
      }
      // The second hand ticks, the others race.
      const tick = Math.floor(e.age * 4) + ease(loop(e.age * 4) * 4);
      for (const [turn, n, ch] of [
        [tick / 15, 11, "|"],
        [e.age * 0.9 + hash(e.seed), 9, "#"],
        [e.age * 0.16 + hash(e.seed + 1), 6, "#"],
      ]) {
        const a = turn * TAU - Math.PI / 2;
        for (let k = 1; k <= n; k++)
          put(
            g,
            ch,
            ch === "|" ? palette[0] : ink,
            44,
            540 + Math.cos(a) * k * 36,
            930 + Math.sin(a) * k * 36,
            v * show * 0.8,
            a + Math.PI / 2,
          );
      }
    },
  },
  Eyes: {
    shape: [0.3, 1.5, 1.4],
    ink: ["#fff3e0", "#ffb84d", 26],
    feel: { hush: 0.5 },
    paint(g, e, at, palette, v) {
      for (let i = 0; i < 15; i++) {
        const r = dice(e, i, 223),
          b = e.age - r(1) * 0.7;
        if (b < 0) continue;
        const x = 120 + (i % 3) * 400 + (r(2) - 0.5) * 170,
          row = Math.floor(i / 3),
          y = [190, 440, 690, 1290, 1600][row] + (r(3) - 0.5) * 130,
          blink = 1 - Math.exp(-(((loop(b / 1.9 + r(4)) - 0.5) / 0.035) ** 2)),
          lid = Math.max(0.06, ease(b / 0.25) * blink),
          size = i % 4 ? 92 : 140,
          look =
            clamp((onScreen(at.x) - x) / 600 + 0.5) * 2 -
            1 +
            Math.sin(e.age * 1.7) * 0.25;
        const c = i % 3 ? "#f4e8d4" : palette[1],
          a = v * 0.95;
        put(g, "(", c, size, x - size * 0.5, y, a, 0, 1, lid);
        put(g, ")", c, size, x + size * 0.5, y, a, 0, 1, lid);
        put(
          g,
          "@",
          palette[0],
          size,
          x + look * size * 0.17,
          y,
          a,
          0,
          0.72,
          0.72 * lid,
        );
      }
    },
  },
  Chains: {
    shape: [0.08, 1.4, 1.3],
    ink: ["#d5dae2", "#7d8796", 14],
    feel: { cold: 0.35, hush: 0.4 },
    punch: { kick: 0.8, shake: 0.35 },
    letters: (e, v, i, r, f, n) => [
      ((n - 1) / 2 - i) * 7 * v,
      (r(f * 5 + 1) - 0.5) * 6 * v,
    ],
    paint(g, e, at, palette, v) {
      const lines = [
        [-60, 250, 1140, 760, 0],
        [1140, 210, -60, 700, 0.08],
        [-60, 1180, 1140, 1640, 0.14],
        [1140, 1160, -60, 1690, 0.2],
      ];
      for (const [x0, y0, x1, y1, late] of lines) {
        const a = Math.atan2(y1 - y0, x1 - x0),
          reach = ease((e.age - late) / 0.28),
          rattle =
            Math.sin(e.age * 40) *
            12 *
            Math.exp(-Math.max(0, e.age - late - 0.25) * 5);
        for (let k = 0; k < 23; k++) {
          const p = k / 22;
          if (p > reach) break;
          const x = mix(x0, x1, p),
            y = mix(y0, y1, p) + Math.sin(p * Math.PI) * 46 + rattle;
          put(
            g,
            k % 2 ? "=" : "O",
            k % 2 ? "#8892a2" : "#c9d1dc",
            k % 2 ? 62 : 82,
            x,
            y,
            v * 0.95,
            a,
            k % 2 ? 1 : 1.35,
            k % 2 ? 1 : 0.8,
          );
        }
      }
    },
  },
  Toxic: {
    shape: [0.3, 1.3, 1.9],
    ink: ["#d8ff7a", "#6fd31c", 40],
    corrupt: 0.07,
    feel: { flicker: 0.12 },
    letters: (e, v, i, r) => [
      Math.sin(e.age * 3 + i * 1.4) * 5 * v,
      v * (4 + 13 * r(3)) * Math.min(1, e.age),
    ],
    paint(g, e, at, palette, v) {
      wash(
        g,
        540,
        1950,
        1200,
        [
          [0, "#8ae21f70"],
          [0.4, "#3d7a1230"],
          [1, "#0c1c0400"],
        ],
        v,
      );
      for (let i = 0; i < 74; i++) {
        const r = dice(e, i, 227),
          p = loop(e.age / (1.5 + r(1) * 1.6) + r(2)),
          y = 1930 - p * (500 + r(3) * 1100),
          pop = p > 0.9;
        put(
          g,
          pop ? "*" : ["o", "O", "%", "~", "o"][i % 5],
          i % 3 ? "#a6ea3c" : "#5fae20",
          42 + Math.floor(r(4) * 3) * 18,
          r(5) * 1080 + Math.sin(p * 8 + i) * 34,
          y,
          v * (1 - p * 0.55) * 0.85 * clear(y),
          0,
          pop ? 1.4 : 0.6 + p * 0.6,
        );
      }
      for (let c = 0; c < 14; c++) {
        const r = dice(e, c, 229),
          n = Math.min(3 + r(1) * 9, e.age * 6);
        for (let k = 0; k < n; k++)
          put(
            g,
            k > n - 1 ? "O" : "|",
            "#8fdc2c",
            46,
            mix(at.left, at.right, (c + 0.5) / 14),
            at.y + 70 + k * 38,
            v * 0.8,
          );
      }
    },
  },
  Glitch: {
    shape: [0.02, 0.9, 0.9],
    ink: ["#f4f4ff", "#00e5ff", 20],
    corrupt: 0.18,
    feel: { split: 6, flicker: 0.4 },
    punch: { split: 12, kick: 0.5 },
    letters: (e, v, i, r, f) => [
      (r(f * 3 + 1) < 0.2 ? (r(f * 3 + 2) - 0.5) * 70 : 0) * v,
      0,
    ],
    paint(g, e, at, palette, v) {
      const f = Math.floor(e.age * 9),
        words = ["ERROR", "null", "0x00", "NaN", "undefined", "???", "FAIL"];
      for (let i = 0; i < 26; i++) {
        const r = (k) => hash(e.seed * 233 + i * 41 + f * 7 + k);
        const y = r(1) * 1920;
        if (r(2) < 0.35) continue;
        const a = v * clear(y, 0.85);
        g.globalAlpha = clamp(a * 0.3);
        g.fillStyle = ["#00e5ff", "#ff2bd6", "#f4f4ff"][i % 3];
        g.fillRect(r(3) * 1000 - 80, y, 60 + r(4) * 420, 5 + r(5) * 26);
        put(
          g,
          words[Math.floor(r(6) * 7)],
          ["#59f0ff", "#ff62df", "#ffffff"][i % 3],
          i % 5 ? 38 : 78,
          r(7) * 1000,
          y + 30,
          a * 0.85,
        );
      }
    },
  },
  Binary: {
    shape: [0.2, 1.4, 1.5],
    ink: ["#c9ffd9", "#29e07a", 34],
    corrupt: 0.08,
    feel: {},
    paint(g, e, at, palette, v) {
      const f = Math.floor(e.age * 10);
      for (let c = 0; c < 28; c++) {
        const r = dice(e, c, 239),
          head = ((r(1) * 60 + e.age * (13 + r(2) * 17)) % 62) - 2,
          n = 10 + Math.floor(r(3) * 9);
        for (let k = 0; k < n; k++) {
          const row = Math.floor(head) - k,
            y = row * 38 + 10;
          if (row < 0 || row > 50) continue;
          put(
            g,
            hash(c * 97 + row * 13 + (k ? row % 3 : f)) < 0.5 ? "0" : "1",
            k ? (k < 5 ? "#3fe08a" : "#1f8a55") : "#eafff2",
            40,
            20 + c * 39,
            y,
            v * (1 - k / n) * 0.95 * clear(y),
          );
        }
      }
    },
  },
};
