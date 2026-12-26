// Particles and light that follow the typing cursor. A particle remembers when
// it left, so its birthplace comes from the same timing that types the words.
import { clamp, ease, hash, mix, tint, sprite } from "./glyphs.js";
import { shape, dot } from "./weather.js";
import { cycle } from "./looks.js";
const TAU = Math.PI * 2;
const screen = (g) => (g.globalCompositeOperation = "screen");
const solid = (g) => (g.globalCompositeOperation = "source-over");
function core(g, color, x, y, r, a) {
  g.globalAlpha = clamp(a);
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, Math.max(0.3, r), 0, TAU);
  g.fill();
}
// rate: particles a second. burst: how many leave when a word lands.
// v: spread of speed. up: lift. fall: gravity. paint(g, p) draws one.
// p: x, y, u (0 to 1 through its life), r(k) random, s size, ink, t, n.
const trails = {
  Sparkles: {
    rate: 60,
    life: 1.3,
    burst: 20,
    v: 150,
    up: 44,
    fall: 60,
    paint(g, p) {
      const a = (1 - p.u) * (0.55 + 0.45 * Math.sin(p.t * 17 + p.n));
      const c = p.n % 3 ? "#ffffff" : p.ink;
      core(g, c, p.x, p.y, (1 + 2.6 * p.r(5)) * p.s, a);
      if (p.n % 6 === 0) {
        shape(
          g,
          "glint",
          p.x,
          p.y,
          (13 + 15 * p.r(6)) * p.s,
          0,
          tint(p.ink, "#ffffff", 0.6),
          a,
        );
        dot(g, p.ink, p.x, p.y, 34 * p.s, a * 0.8);
      }
    },
  },
  Snowflakes: {
    rate: 34,
    life: 2.1,
    burst: 13,
    v: 95,
    up: 6,
    fall: 62,
    sway: 26,
    paint(g, p) {
      const a = Math.sin(Math.min(1, p.u * 5) * 1.57) * (1 - p.u);
      if (p.n % 3) core(g, "#f2f8ff", p.x, p.y, (1.6 + 2.8 * p.r(5)) * p.s, a);
      else
        shape(
          g,
          "flake",
          p.x,
          p.y,
          (13 + 13 * p.r(6)) * p.s,
          p.t + p.n,
          "#e6f3ff",
          a,
          1,
          1.6,
        );
      if (p.n % 5 === 0) dot(g, "#bfe0ff", p.x, p.y, 30 * p.s, a * 0.7);
    },
  },
  Fire: {
    rate: 95,
    life: 0.75,
    burst: 18,
    v: 44,
    up: 210,
    fall: -160,
    paint(g, p) {
      const c =
        p.u < 0.2
          ? "#ffe08a"
          : p.u < 0.5
            ? "#ff9a2e"
            : p.u < 0.8
              ? "#ff5216"
              : "#b3230c";
      if (p.n % 5)
        dot(
          g,
          c,
          p.x,
          p.y,
          mix(70, 14, p.u) * (0.6 + 0.6 * p.r(5)) * p.s,
          0.75 * (1 - p.u),
        );
      else core(g, "#ffe7a8", p.x, p.y, 2.4 * p.s, 1 - p.u);
    },
  },
  Embers: {
    rate: 42,
    life: 1.9,
    burst: 16,
    v: 80,
    up: 120,
    fall: -34,
    sway: 30,
    paint(g, p) {
      const a = (1 - p.u) * (0.6 + 0.4 * Math.sin(p.t * 12 + p.n));
      dot(g, p.n % 2 ? "#ff8a2e" : "#ff5a22", p.x, p.y, 24 * p.s, a);
      core(g, "#ffe2a6", p.x, p.y, (1.2 + 2 * p.r(5)) * p.s, a);
    },
  },
  Smoke: {
    rate: 26,
    life: 2,
    burst: 7,
    v: 34,
    up: 74,
    fall: -20,
    sway: 20,
    paint(g, p) {
      dot(
        g,
        tint(p.ink, "#aab2c8", 0.6),
        p.x,
        p.y,
        mix(34, 170, p.u) * p.s,
        0.42 * (1 - p.u) * Math.min(1, p.u * 6),
      );
    },
  },
  Petals: {
    rate: 17,
    life: 2.4,
    burst: 9,
    v: 120,
    up: 46,
    fall: 62,
    sway: 40,
    paint(g, p) {
      solid(g);
      shape(
        g,
        "petal",
        p.x,
        p.y,
        (13 + 12 * p.r(5)) * p.s,
        p.t * 2 + p.n,
        ["#ffbdd3", "#ff93b8", "#ffe2ec"][p.n % 3],
        1 - p.u ** 2,
        0.3 + 0.7 * Math.abs(Math.cos(p.t * 3 + p.n)),
      );
      screen(g);
    },
  },
  Hearts: {
    rate: 11,
    life: 1.7,
    burst: 8,
    v: 110,
    up: 125,
    fall: -10,
    sway: 18,
    paint(g, p) {
      const size = (11 + 14 * p.r(5)) * p.s * ease(p.u * 7),
        c = ["#ff5d8c", "#ff9ab9", "#f03f74"][p.n % 3];
      dot(g, c, p.x, p.y, size * 2.4, 0.5 * (1 - p.u));
      solid(g);
      shape(g, "heart", p.x, p.y, size, Math.sin(p.n) * 0.4, c, 1 - p.u ** 2);
      screen(g);
    },
  },
  Bubbles: {
    rate: 15,
    life: 1.9,
    burst: 9,
    v: 80,
    up: 105,
    fall: -26,
    sway: 20,
    paint(g, p) {
      const r = (6 + 20 * p.r(5)) * p.s * (0.5 + 0.5 * ease(p.u * 4)),
        a = 1 - p.u ** 3;
      g.globalAlpha = 0.85 * a;
      g.strokeStyle = p.ink;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(p.x, p.y, r, 0, TAU);
      g.stroke();
      core(g, "#ffffff", p.x - r * 0.35, p.y - r * 0.35, r * 0.16, a);
    },
  },
  Confetti: {
    rate: 20,
    life: 1.7,
    burst: 26,
    v: 330,
    up: 215,
    fall: 520,
    paint(g, p) {
      solid(g);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.t * 5 + p.n);
      g.scale(1, Math.cos(p.t * 9 + p.n));
      g.globalAlpha = 1 - p.u ** 3;
      g.fillStyle = ["#ff5f7e", "#ffd35c", "#58e0c0", "#6aa9ff", "#c58bff"][
        p.n % 5
      ];
      const w = (7 + 7 * p.r(5)) * p.s;
      g.fillRect(-w, -w * 0.45, 2 * w, w * 0.9);
      g.restore();
      screen(g);
    },
  },
  Stars: {
    rate: 20,
    life: 1.5,
    burst: 12,
    v: 170,
    up: 60,
    fall: 130,
    paint(g, p) {
      const a = 1 - p.u,
        size = (10 + 18 * p.r(5)) * p.s;
      dot(g, p.ink, p.x, p.y, size * 2, a * 0.7);
      shape(g, "glint", p.x, p.y, size * 1.2, p.t * 1.4 + p.n, "#ffffff", a);
    },
  },
  Code: {
    rate: 22,
    life: 1.5,
    burst: 12,
    v: 150,
    up: 60,
    fall: 95,
    paint(g, p) {
      const s = sprite(
          "{}();=<>+*01#&"[p.n % 14],
          p.n % 3 ? p.ink : "#ffffff",
          40,
        ),
        k = (0.45 + 0.6 * p.r(5)) * p.s;
      g.save();
      g.translate(p.x, p.y);
      g.rotate((p.r(6) - 0.5) * 3 * p.u);
      g.globalAlpha = 1 - p.u;
      g.drawImage(
        s,
        (-s.width / 2) * k,
        (-s.height / 2) * k,
        s.width * k,
        s.height * k,
      );
      g.restore();
    },
  },
  Notes: {
    rate: 9,
    life: 1.9,
    burst: 6,
    v: 95,
    up: 120,
    fall: -14,
    sway: 30,
    paint(g, p) {
      const k = (0.75 + 0.6 * p.r(5)) * p.s,
        a = 1 - p.u ** 2;
      dot(g, p.ink, p.x, p.y, 40 * k, a * 0.5);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(Math.sin(p.t * 3 + p.n) * 0.3);
      g.scale(k, k);
      g.globalAlpha = a;
      g.fillStyle = g.strokeStyle = tint(p.ink, "#ffffff", 0.4);
      g.lineWidth = 3.4;
      g.beginPath();
      g.ellipse(-7, 14, 8, 6, -0.4, 0, TAU);
      if (p.n % 2) g.ellipse(17, 10, 8, 6, -0.4, 0, TAU);
      g.fill();
      g.beginPath();
      g.moveTo(0, 13);
      g.lineTo(0, -16);
      if (p.n % 2) {
        g.lineTo(24, -20);
        g.lineTo(24, 9);
      } else g.quadraticCurveTo(14, -10, 11, 0);
      g.stroke();
      g.restore();
    },
  },
  "Pixie Dust": {
    rate: 130,
    life: 1.7,
    burst: 30,
    v: 62,
    up: -4,
    fall: 74,
    sway: 14,
    paint(g, p) {
      const c = ["#ffe6a3", "#fff8df", "#ffd06a", p.ink][p.n % 4];
      core(
        g,
        c,
        p.x,
        p.y,
        (0.8 + 1.7 * p.r(5)) * p.s,
        (1 - p.u) * (0.4 + 0.6 * Math.sin(p.t * 21 + p.n * 2) ** 2),
      );
      if (p.n % 17 === 0)
        dot(g, "#ffd987", p.x, p.y, 36 * p.s, 0.7 * (1 - p.u));
    },
  },
  // These draw the path itself instead of loose particles.
  Comet: {
    path(g, { points, ink }) {
      g.lineCap = "round";
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1],
          b = points[i],
          u = 1 - i / points.length;
        for (const [w, c, k] of [
          [74, ink, 0.18],
          [30, ink, 0.4],
          [9, "#ffffff", 0.8],
        ]) {
          g.globalAlpha = k * u;
          g.strokeStyle = c;
          g.lineWidth = w * u * b.s + 0.5;
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.stroke();
        }
      }
    },
    rate: 26,
    life: 0.9,
    burst: 10,
    v: 90,
    up: 0,
    fall: 60,
    paint(g, p) {
      core(g, "#ffffff", p.x, p.y, (1 + 2 * p.r(5)) * p.s, 1 - p.u);
      dot(g, p.ink, p.x, p.y, 22 * p.s, 0.8 * (1 - p.u));
    },
  },
  Rainbow: {
    path(g, { points, t }) {
      g.lineCap = "round";
      g.lineJoin = "round";
      [
        "#ff5573",
        "#ff9d4d",
        "#ffe065",
        "#5fe39a",
        "#5ab4ff",
        "#b98aff",
      ].forEach((c, n) => {
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1],
            b = points[i],
            u = 1 - i / points.length;
          const y = (p, k) =>
            p.y + ((n - 2.5) * 17 + Math.sin(t * 7 - k * 0.4) * 9) * p.s;
          g.globalAlpha = 0.72 * u;
          g.strokeStyle = c;
          g.lineWidth = 15 * b.s;
          g.beginPath();
          g.moveTo(a.x, y(a, i - 1));
          g.lineTo(b.x, y(b, i));
          g.stroke();
        }
      });
    },
    rate: 14,
    life: 1.1,
    burst: 10,
    v: 130,
    up: 60,
    fall: 60,
    paint(g, p) {
      shape(g, "glint", p.x, p.y, 15 * p.s, p.n, "#ffffff", 1 - p.u);
    },
  },
  Electric: {
    path(g, { tip, t, ink, hit }) {
      const f = Math.floor(t * 18);
      g.lineJoin = "round";
      for (let j = 0; j < 5; j++) {
        const r = (k) => hash(f * 91 + j * 17 + k);
        if (r(1) > 0.5 + 0.5 * hit) continue;
        const w = r(2) * TAU,
          far = (110 + 210 * r(3)) * (0.7 + 0.6 * hit) * tip.s;
        for (const [wide, c, a] of [
          [9, ink, 0.4],
          [2.6, "#ffffff", 0.95],
        ]) {
          g.globalAlpha = a;
          g.strokeStyle = c;
          g.lineWidth = wide;
          g.beginPath();
          g.moveTo(tip.x, tip.y);
          for (let k = 1; k <= 7; k++) {
            const d = (far * k) / 7,
              off = (r(k + 10) - 0.5) * 52 * tip.s;
            g.lineTo(
              tip.x + Math.cos(w) * d - Math.sin(w) * off,
              tip.y + Math.sin(w) * d + Math.cos(w) * off,
            );
          }
          g.stroke();
        }
      }
    },
    rate: 40,
    life: 0.5,
    burst: 16,
    v: 330,
    up: 30,
    fall: 420,
    paint(g, p) {
      core(g, p.n % 2 ? "#ffffff" : p.ink, p.x, p.y, 2.6 * p.s * (1 - p.u), 1);
    },
  },
};
export const trailNames = Object.keys(trails);

const own = (table, name) => (Object.hasOwn(table, name) ? table[name] : null);
// find(te) tells where the cursor was at te: { x, y, s, ink } or null.
// landed: when recent words began.
export function trail(
  g,
  mode,
  { t, i, tip, ink, find, landed, hit, level, front },
) {
  const kind = own(
    trails,
    mode === "Mixed" ? cycle(trailNames, i >> 1, 71) : mode,
  );
  if (!kind || !(level > 0)) return;
  g.save();
  screen(g);
  if (level < 1) g.globalAlpha = level;
  // Most of it stays behind the words so they can be read.
  if (kind.path && front === (kind === trails.Electric)) {
    const points = [{ ...tip }];
    for (let k = 1; k <= 24; k++) {
      const at = find(t - k * 0.026);
      if (
        !at ||
        Math.hypot(at.x - points.at(-1).x, at.y - points.at(-1).y) > 420
      )
        break;
      points.push(at);
    }
    kind.path(g, { points, tip, ink, t, hit });
  }
  const born = (te, n, from, push) => {
    if (hash(n * 7 + 3) > 0.8 !== front) return;
    const age = t - te,
      u = age / kind.life;
    if (u < 0 || u >= 1) return;
    const r = (k) => hash(n * 61 + k * 7 + 11),
      w = r(1) * TAU,
      v = kind.v * (0.25 + r(2)) * push,
      s = from.s;
    // Air slows them down soon after they leave.
    const gone = (1 - Math.exp(-age * 2.6)) / 2.6;
    kind.paint(g, {
      n,
      r,
      u,
      t,
      s: Math.max(0.42, s) * (0.8 + 0.2 * level),
      ink: from.ink ?? ink,
      x:
        from.x +
        (Math.cos(w) * v * gone + (r(3) - 0.5) * 24) * s +
        (kind.sway ?? 0) * Math.sin(age * 2.4 + n) * u,
      y:
        from.y +
        (Math.sin(w) * v * gone -
          (kind.up ?? 0) * gone * (0.6 + 0.8 * r(4)) +
          (r(5) - 0.5) * 96 +
          0.5 * kind.fall * age * age) *
          s,
    });
  };
  const step = 1 / kind.rate;
  for (
    let n = Math.max(0, Math.ceil((t - kind.life) / step));
    n * step <= t;
    n++
  ) {
    const te = n * step,
      from = find(te);
    if (!from) continue;
    // A resting cursor only smolders.
    if (from.still && hash(n * 3 + 1) > 0.24) continue;
    born(te, n, from, 1);
  }
  for (const te of landed) {
    if (t - te > kind.life) continue;
    const from = find(te + 0.001),
      seed = Math.round(te * 997);
    if (from)
      for (let j = 0; j < kind.burst; j++) born(te, seed + j * 131, from, 2.3);
  }
  g.restore();
}

// Light carried by the cursor. o: tip, ink, t, hit, a, top, h, beat.
const lights = {
  Glow(g, o) {
    dot(g, o.ink, o.x, o.y, (430 + 190 * o.hit) * o.s, o.a);
    dot(g, "#ffffff", o.x, o.y, (130 + 60 * o.hit) * o.s, o.a * 0.6);
  },
  "Star Flare"(g, o) {
    lights.Glow(g, { ...o, a: o.a * 0.7 });
    const long = (330 + 470 * o.hit + 30 * Math.sin(o.t * 5)) * o.s;
    for (const [turn, k, wide] of [
      [0, 1, 1],
      [Math.PI / 2, 0.55, 1],
      [Math.PI / 4, 0.3, 0.7],
      [-Math.PI / 4, 0.3, 0.7],
    ])
      for (const [c, w, a] of [
        [o.ink, 26, 0.5],
        ["#ffffff", 7, 0.95],
      ]) {
        g.save();
        g.translate(o.x, o.y);
        g.rotate(turn + 0.05 * Math.sin(o.t));
        g.globalAlpha = clamp(o.a * a);
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(-long * k, 0);
        g.quadraticCurveTo(0, w * wide * 0.5, long * k, 0);
        g.quadraticCurveTo(0, -w * wide * 0.5, -long * k, 0);
        g.fill();
        g.restore();
      }
  },
  Halo(g, o) {
    lights.Glow(g, { ...o, a: o.a * 0.45 });
    for (let n = 0; n < 3; n++) {
      const r = (86 + n * 34 + 46 * o.hit) * o.s;
      g.globalAlpha = o.a * (0.75 - n * 0.2);
      g.strokeStyle = n ? o.ink : "#ffffff";
      g.lineWidth = 3;
      g.beginPath();
      const from = o.t * (n % 2 ? -1.7 : 1.3) + n;
      g.arc(o.x, o.y, r, from, from + 4.4);
      g.stroke();
    }
  },
  Pulse(g, o) {
    // A ring leaves on every beat.
    for (let n = 0; n < 2; n++) {
      const p = ((o.beat % 1) + 1) % 1,
        u = (p + n) / 2,
        r = (40 + 520 * ease(u)) * o.s;
      g.globalAlpha = o.a * (1 - u) ** 1.4;
      g.strokeStyle = o.ink;
      g.lineWidth = 2 + 13 * (1 - u);
      g.beginPath();
      g.arc(o.x, o.y, r, 0, TAU);
      g.stroke();
    }
    lights.Glow(g, { ...o, a: o.a * 0.6 });
  },
  "Light Beam"(g, o) {
    const m = g.createLinearGradient(o.x - 170, 0, o.x + 170, 0);
    m.addColorStop(0, o.ink + "00");
    m.addColorStop(0.5, o.ink + "a0");
    m.addColorStop(1, o.ink + "00");
    g.globalAlpha = o.a * (0.62 + 0.38 * o.hit);
    g.fillStyle = m;
    g.beginPath();
    g.moveTo(o.x - 40, o.top);
    g.lineTo(o.x + 40, o.top);
    g.lineTo(o.x + 170, o.y + 60 * o.s);
    g.lineTo(o.x - 170, o.y + 60 * o.s);
    g.fill();
    g.save();
    g.translate(o.x, o.y + 66 * o.s);
    g.scale(1, 0.2);
    dot(g, o.ink, 0, 0, 400 * o.s, o.a);
    g.restore();
    lights.Glow(g, { ...o, a: o.a * 0.45 });
  },
  "Laser Scan"(g, o) {
    for (const [w, c, a] of [
      [44, o.ink, 0.2],
      [12, o.ink, 0.6],
      [3, "#ffffff", 1],
    ]) {
      g.globalAlpha = o.a * a * (0.7 + 0.3 * o.hit);
      g.fillStyle = c;
      g.fillRect(o.x - w / 2, o.top, w, o.h);
      g.globalAlpha *= 0.6;
      g.fillRect(0, o.y - w / 4, 1080, w / 2);
    }
    lights.Glow(g, { ...o, a: o.a * 0.6 });
  },
  "God Rays"(g, o) {
    for (let j = 0; j < 14; j++) {
      const w = j * 0.449 + o.t * 0.12 + Math.sin(o.t * 0.5 + j) * 0.12,
        far = (520 + 420 * hash(j)) * (0.85 + 0.3 * o.hit),
        open = 0.035 + 0.05 * hash(j * 3);
      const m = g.createRadialGradient(o.x, o.y, 20, o.x, o.y, far);
      m.addColorStop(0, tint(o.ink, "#ffffff", 0.35) + "78");
      m.addColorStop(1, o.ink + "00");
      g.globalAlpha = o.a * (0.45 + 0.4 * Math.sin(o.t * 1.3 + j * 2));
      g.fillStyle = m;
      g.beginPath();
      g.moveTo(o.x, o.y);
      g.lineTo(o.x + Math.cos(w - open) * far, o.y + Math.sin(w - open) * far);
      g.lineTo(o.x + Math.cos(w + open) * far, o.y + Math.sin(w + open) * far);
      g.fill();
    }
    lights.Glow(g, { ...o, a: o.a * 0.7 });
  },
  Candle(g, o) {
    const f = 0.8 + 0.13 * Math.sin(o.t * 11) + 0.1 * Math.sin(o.t * 17.3 + 1);
    dot(g, "#ff9a3c", o.x, o.y - 20 * o.s, 640 * f * o.s, o.a * 0.95);
    dot(g, "#ffd98c", o.x, o.y - 46 * o.s, 200 * f * o.s, o.a);
  },
  Prism(g, o) {
    ["#ff4d6d", "#ffb347", "#6bff9c", "#4dc3ff", "#b36bff"].forEach((c, n) => {
      const w = o.t * 0.9 + (n * TAU) / 5,
        d = (90 + 60 * o.hit) * o.s;
      dot(
        g,
        c,
        o.x + Math.cos(w) * d,
        o.y + Math.sin(w) * d * 0.7,
        330 * o.s,
        o.a * 0.8,
      );
    });
  },
  Spotlight(g, o) {
    // Everything away from the cursor sinks into the dark.
    solid(g);
    const r = (430 + 90 * o.hit) * Math.max(0.6, Math.min(1.3, o.s));
    const m = g.createRadialGradient(o.x, o.y, r * 0.35, o.x, o.y, r * 1.9);
    m.addColorStop(0, "#02020600");
    m.addColorStop(1, "#020206e6");
    g.globalAlpha = clamp(o.a);
    g.fillStyle = m;
    g.fillRect(0, o.top, 1080, o.h);
    screen(g);
    dot(g, "#fff3d9", o.x, o.y, r * 1.25, o.a * 0.4);
  },
};
export const lightNames = Object.keys(lights);
export function light(g, mode, o) {
  const paint = own(
    lights,
    mode === "Mixed" ? cycle(lightNames, o.i >> 1, 83) : mode,
  );
  if (!paint || !(o.a > 0.01)) return;
  g.save();
  g.beginPath();
  g.rect(0, o.top, 1080, o.h);
  g.clip();
  screen(g);
  paint(g, o);
  g.restore();
}
