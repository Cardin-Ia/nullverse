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
import { rain, discharge } from "./atmosphere.js";
import { plainWord, feelingOf } from "./feelings.js";
import { catalog } from "./catalog.js";
import { moments } from "./moments.js";

export const accents = ["Auto", ...Object.keys(catalog), "None"];
// What each accent expresses, for the word menu.
export const feelings = {
  Tears: "sadness",
  Fracture: "heartbreak",
  Heartbeat: "love",
};
const phrases = new Map([
  ["miss you", "Longing"],
  ["come home", "Longing"],
  ["wish you were here", "Longing"],
  ["need you", "Longing"],
  ["let me go", "Rupture"],
  ["walk away", "Rupture"],
  ["fell apart", "Rupture"],
  ["fall apart", "Rupture"],
  ["leave me", "Rupture"],
  ["its over", "Rupture"],
  ["never again", "Defiance"],
  ["stand tall", "Defiance"],
  ["wont give up", "Defiance"],
  ["fight back", "Defiance"],
  ["let you down", "Regret"],
  ["my fault", "Regret"],
  ["take it back", "Regret"],
  ["should have", "Regret"],
  ["cant breathe", "Panic"],
  ["losing control", "Panic"],
  ["freak out", "Panic"],
  ["feel nothing", "Void"],
  ["all alone", "Void"],
  ["fade away", "Void"],
  ["start again", "Rebirth"],
  ["born again", "Rebirth"],
  ["let go", "Rebirth"],
  ["rise up", "Rebirth"],
  ["new day", "Rebirth"],
  ["hold me", "Devotion"],
  ["by your side", "Devotion"],
  ["love you", "Devotion"],
  ["stay with me", "Devotion"],
  ["so alive", "Euphoria"],
  ["cloud nine", "Euphoria"],
  ["weigh me down", "Gravity"],
  ["let it drop", "Collision"],
  ["bass drops", "Collision"],
  ["youre gone", "Grief"],
  ["youve gone", "Grief"],
  ["lost you", "Grief"],
]);
export function accentFor(q, i, raw, words) {
  if (q.accents?.[i]) return q.accents[i];
  // Chosen by the optional AI check for this line.
  if (q.felt?.[i]) return q.felt[i];
  if (q.punch?.includes(i)) return "Glow";
  if (i > 0) {
    const tokens = words || q.text?.match(/\S+/g) || [];
    const last = tokens.slice(Math.max(0, i - 3), i + 1).map(plainWord);
    for (let n = last.length; n > 1; n--) {
      const match = phrases.get(last.slice(-n).join(" "));
      if (match) return match;
    }
  }
  return feelingOf(raw) || (/^[A-Z]{3,}\W*$|!$/.test(raw) ? "Glow" : "None");
}

// Seconds to build, to hold around a sung word, and to let go.
const shape = {
  Glow: [0.1, 0.5, 0.9],
  Tears: [0.4, 1.1, 2.1],
  Blood: [0.14, 1, 2],
  Fracture: [0.04, 0.35, 1.3],
  Heartbeat: [0.12, 1.1, 1.5],
  Lightning: [0.02, 0.2, 1.1],
  Petals: [0.45, 1.1, 2.3],
  Stars: [0.45, 1.2, 2.2],
  Anger: [0.03, 0.4, 1.1],
  Loneliness: [0.9, 1.4, 2.2],
  Fear: [0.18, 0.9, 1.3],
  Hope: [0.9, 1.3, 2.2],
  Nostalgia: [0.6, 1.5, 2],
};
export function envelope(effect, age, span) {
  const [build, rest, decay] =
    shape[effect] ?? moments[effect]?.shape ?? shape.Glow;
  const hold = Math.max(rest * 0.45, Math.min(rest * 1.8, span));
  if (age < 0) return 0;
  return ease(age / build) * (1 - ease((age - build - hold) / decay));
}
// Accents in play at t, newest first. A pure function of the cues, so the
// spacing rule below gives the same answer after a seek or during export.
export function events(cues, line, t) {
  const recent = [];
  scan: for (let k = line; k >= 0; k--) {
    const q = cues[k],
      tokens = q.text.match(/\S+/gu) || [];
    for (let j = (q.words?.length || 0) - 1; j >= 0; j--) {
      const w = q.words[j],
        age = t - w.start;
      if (age < 0) continue;
      if (age > 12) break scan;
      const effect = accentFor(q, j, tokens[j] || "", tokens);
      if (effect !== "None")
        recent.push({
          effect,
          age,
          span: Math.max(0.12, (w.end ?? w.start + 0.4) - w.start),
          seed: k * 919 + j * 53,
          line: k,
          word: j,
        });
    }
  }
  const active = [];
  recent.forEach((e, i) => {
    if (active.length === 3) return;
    const env = envelope(e.effect, e.age, e.span);
    if (e.age > 0.9 && env < 0.004) return;
    // Emotional words in quick succession share one swell instead of stacking.
    let strength = 1;
    for (const p of recent.slice(i + 1)) {
      const gap = p.age - e.age;
      if (gap > 3.2) break;
      strength *= p.effect === e.effect ? 0.66 : 0.82;
    }
    active.push({ ...e, strength: Math.max(0.38, strength), env });
  });
  return active;
}

const beatAt = (age, at, width) => Math.exp(-(((age - at) / width) ** 2));
// Two beats, a breath, then a softer pair.
export function pulse(age) {
  return (
    beatAt(age, 0.1, 0.075) +
    0.7 * beatAt(age, 0.36, 0.09) +
    0.62 * beatAt(age, 1.1, 0.085) +
    0.42 * beatAt(age, 1.36, 0.1) +
    0.3 * beatAt(age, 2.1, 0.1)
  );
}
// Everything the camera and grade need to know about the current feeling.
export function mood(active) {
  const m = {
    cold: 0,
    red: 0,
    warm: 0,
    rose: 0,
    faded: 0,
    hush: 0,
    pull: 0,
    shake: 0,
    kick: 0,
    split: 0,
    flicker: 0,
    tape: 0,
    glow: 0,
  };
  for (const e of active) {
    const v = e.env * e.strength,
      hit = Math.exp(-e.age * 5) * e.strength;
    const up = (k, x) => (m[k] = Math.max(m[k], x));
    const own = moments[e.effect];
    if (own) {
      for (const [k, x] of Object.entries(own.feel ?? {})) up(k, x * v);
      for (const [k, x] of Object.entries(own.punch ?? {})) up(k, x * hit);
    }
    if (e.effect === "Tears") up("cold", v * 0.85);
    if (e.effect === "Blood") up("red", v * 0.7);
    if (e.effect === "Fracture") {
      up("cold", v * 0.4);
      up("kick", hit * 0.7);
      up("split", hit * 7);
    }
    if (e.effect === "Heartbeat") {
      up("rose", v);
      up("kick", pulse(e.age) * v * 0.62);
    }
    if (e.effect === "Lightning") {
      up("cold", v * 0.6);
      up("kick", hit);
      up("split", hit * 9);
    }
    if (e.effect === "Anger") {
      // Three blows of falling weight.
      const blow =
        Math.exp(-e.age * 9) +
        (e.age > 0.2 ? 0.7 * Math.exp(-(e.age - 0.2) * 10) : 0) +
        (e.age > 0.43 ? 0.45 * Math.exp(-(e.age - 0.43) * 10) : 0);
      up("red", v);
      up("shake", blow * e.strength);
      up("kick", blow * 1.5 * e.strength);
      up("split", blow * 8 * e.strength);
    }
    if (e.effect === "Loneliness") {
      up("hush", v);
      up("cold", v * 0.5);
      up("pull", v);
    }
    if (e.effect === "Fear") {
      up("flicker", v);
      up("cold", v * 0.35);
      up("split", v * 2.4);
    }
    if (e.effect === "Hope") up("warm", v);
    if (e.effect === "Nostalgia") {
      up("faded", v);
      up("tape", v);
    }
    if (e.effect === "Petals") up("rose", v * 0.45);
    if (e.effect === "Glow") {
      up("glow", v);
      up("kick", hit * 0.8);
    }
  }
  return m;
}
// Grading happens in the ink itself. No flat color laid over the picture.
export function grade(color, m) {
  let c = color;
  if (m.cold) c = tint(c, "#8fb4d6", m.cold * 0.52);
  if (m.red) c = tint(c, "#e0364a", m.red * 0.34);
  if (m.rose) c = tint(c, "#ffb3a7", m.rose * 0.26);
  if (m.warm) c = tint(c, "#ffdca3", m.warm * 0.34);
  if (m.faded) c = tint(c, "#cbb79a", m.faded * 0.55);
  return c;
}

function light(g, x, y, r, stops, alpha) {
  if (!(alpha > 0.01)) return;
  const v = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, c] of stops) v.addColorStop(at, c);
  g.globalAlpha = Math.min(1, alpha);
  g.fillStyle = v;
  g.fillRect(0, Math.max(0, y - r), 1080, Math.min(1920, 2 * r));
}

const marks = {
  shards: ["{", "}", "[", "]", "(", ")", "<", ">", "/", "\\", ";", "|"],
  noise: "!#%&$*/\\<>?=+^~".split(""),
};
// Physical matter is typeset. `at` is where the sung word sits on screen.
const layers = {
  Tears(g, e, at, palette) {
    const color = tint("#a9d3f5", palette[2], 0.3),
      v = e.env * e.strength;
    rain(g, e.age + e.seed * 0.37, color, 0.62 * v, 0.03, false);
    // The word lets its own letters go. Each clings, stretches, then falls.
    const letters = Array.from(at.text.replace(/[^\p{L}\p{N}]/gu, "") || "...");
    const n = Math.min(9, letters.length + 2);
    for (let i = 0; i < n; i++) {
      const r = (k) => hash(e.seed * 31 + i * 19 + k);
      const b = e.age - 0.18 - r(1) * 1.15;
      if (b < 0) continue;
      const cling = ease(b / 0.5) * 34,
        fall = Math.max(0, b - 0.38),
        y = at.y + 62 + cling + fall * fall * (330 + r(2) * 260);
      const x = mix(at.left, at.right, (i + 0.5) / n) + Math.sin(b * 2 + i) * 4;
      const near = i % 4 === 3;
      const size = near ? 84 : 44 + Math.round(r(3) * 2) * 9;
      const a = ease(b / 0.25) * clamp(1.5 - b * 0.62) * v;
      const stretch = 1 + Math.min(1.5, fall * 1.7);
      const ch = letters[i % letters.length].toLowerCase();
      for (let k = 1; k < 8; k++)
        stamp(
          g,
          sprite(k < 3 ? "|" : k < 5 ? ":" : ".", color, 28),
          x,
          y - (size * 0.45 * stretch + k * 24) * Math.min(1, 0.25 + fall * 2),
          a * 0.55 * (1 - k / 8) * Math.min(1, fall * 4),
        );
      stamp(
        g,
        sprite(b > 1.35 ? "·" : ch, color, size, near ? 5 : 0),
        x,
        y,
        a * (near ? 0.5 : 0.92),
        0,
        1 - Math.min(0.3, fall * 0.3),
        stretch,
      );
    }
  },
  Blood(g, e, at) {
    const v = e.env * e.strength;
    light(
      g,
      at.x,
      at.y + 80,
      620,
      [
        [0, "#8d0a1e70"],
        [0.4, "#5a061433"],
        [1, "#20020700"],
      ],
      v,
    );
    // Syntax runs. Thick at the wound, thinner and brighter at the head.
    const n = 13;
    for (let i = 0; i < n; i++) {
      const r = (k) => hash(e.seed * 37 + i * 23 + k);
      const b = e.age - r(1) * 0.7;
      if (b < 0) continue;
      const reach = (90 + r(2) ** 2 * 620) * (1 - Math.exp(-b * (0.7 + r(3))));
      const x = Math.round(mix(at.left - 24, at.right + 24, (i + r(4)) / n));
      const size = 29 + Math.round(r(5) * 2) * 9,
        step = size * 0.8,
        rows = Math.floor(reach / step);
      const wide = r(6) > 0.68;
      for (let k = 0; k <= rows; k++) {
        const p = k / Math.max(1, rows),
          head = k === rows;
        const tick = Math.floor(e.age * 7 + r(7) * 9 + k * 0.31);
        const turn = hash(e.seed + i * 311 + k * 17 + tick * 7) < 0.1;
        const ch = head
          ? ";"
          : turn
            ? marks.noise[(tick + k * 5 + i) % marks.noise.length]
            : p < 0.16
              ? "#"
              : p < 0.4
                ? "|"
                : p < 0.72
                  ? "|"
                  : ":";
        const color = head ? "#ff5a66" : p < 0.3 ? "#a81129" : "#db1c38";
        const y = at.y + 58 + k * step;
        const a = v * (head ? 1 : 0.86 - 0.42 * p);
        stamp(g, sprite(ch, color, size), x, y, a, 0, 1, head ? 1.25 : 1.1);
        if (wide && p < 0.5)
          stamp(g, sprite("|", "#8d0d23", size), x + size * 0.42, y, a * 0.8);
      }
      if (rows > 1)
        stamp(g, halo("#ff2f45"), x, at.y + 58 + rows * step, v * 0.4, 0, 0.6);
    }
  },
  Fracture(g, e, at, palette) {
    const v = e.env * e.strength;
    // A seam opens through the line in slashes and underscores.
    const open = ease(e.age / 0.16),
      ink = tint("#dfe9f5", palette[2], 0.35);
    for (const side of [-1, 1]) {
      let x = at.x,
        y = at.y;
      for (let i = 0; i < 24; i++) {
        const r = hash(e.seed * 41 + i * 7 + side * 3);
        const lift = r < 0.36 ? -21 : r > 0.66 ? 21 : 0;
        x += side * 25;
        y += lift;
        if (i / 24 > open) break;
        const ch = !lift ? "_" : lift * side < 0 ? "/" : "\\";
        stamp(
          g,
          sprite(ch, ink, 34),
          x,
          y + (lift ? 0 : -9),
          v * (1 - i / 26) * 0.75,
        );
      }
    }
    // Broken brackets leave fast, then hang.
    for (let i = 0; i < 40; i++) {
      const r = (k) => hash(e.seed * 43 + i * 29 + k);
      const angle = r(1) * 6.283,
        travel =
          (1 - Math.exp(-e.age * (3.4 + r(2) * 2.4))) * (110 + r(3) * 620);
      const x = at.x + Math.cos(angle) * travel * 0.86 + (r(4) - 0.5) * 220;
      const y =
        at.y + Math.sin(angle) * travel + e.age * e.age * (18 + r(5) * 70);
      const depth = r(6),
        near = depth > 0.86;
      const size = near ? 92 : 22 + Math.round(depth * 4) * 9;
      const color = i % 4 ? ink : tint(palette[i % 3], "#ffffff", 0.2);
      stamp(
        g,
        sprite(
          marks.shards[i % 12],
          color,
          size,
          near ? 7 : depth < 0.2 ? 2 : 0,
        ),
        x,
        y,
        v * (near ? 0.4 : 0.35 + depth * 0.6) * clear(y, 0.55),
        (r(7) - 0.5) * 2 + (r(8) - 0.5) * 3.4 * (1 - Math.exp(-e.age * 2.2)),
      );
    }
  },
  Heartbeat(g, e, at, palette) {
    const v = e.env * e.strength,
      throb = pulse(e.age);
    const color = tint("#ff8f8a", palette[0], 0.4);
    light(
      g,
      at.x,
      at.y + 20,
      880,
      [
        [0, "#ff8a6a42"],
        [0.3, "#b43c4a26"],
        [1, "#4a122200"],
      ],
      v * (0.5 + 0.5 * Math.min(1, throb)),
    );
    // The trace a monitor would write, one character per column.
    const y0 = 1300,
      cols = 46,
      speed = 24;
    const headCol = (e.age * speed) % (cols + 14);
    for (let c = 0; c < cols; c++) {
      const behind = headCol - c;
      if (behind < 0) continue;
      const u = c % 23;
      const wave =
        u === 8
          ? ["/", -14]
          : u === 9
            ? ["\\", -14]
            : u === 11
              ? ["/", -26]
              : u === 12
                ? ["|", -62]
                : u === 13
                  ? ["\\", -40]
                  : u === 14
                    ? ["\\", 16]
                    : u === 15
                      ? ["/", 14]
                      : u === 18
                        ? ["-", -12]
                        : ["_", 0];
      const a = Math.exp(-behind * 0.05) * v;
      stamp(
        g,
        sprite(wave[0], color, 46),
        12 + c * 23.4,
        y0 + wave[1],
        a * (behind < 2 ? 1 : 0.85),
        0,
        1,
        u === 12 ? 1.9 : 1,
      );
      if (behind < 1.2)
        stamp(g, halo(color), 12 + c * 23.4, y0 + wave[1], v * 0.8, 0, 0.9);
    }
    for (let i = 0; i < 20; i++) {
      const r = (k) => hash(e.seed * 47 + i * 13 + k);
      const y = at.y + 520 - r(1) * 760 - e.age * (30 + r(2) * 60);
      stamp(
        g,
        sprite(
          i % 3 ? "·" : "+",
          color,
          24 + Math.round(r(3) * 2) * 9,
          r(3) > 0.8 ? 3 : 0,
        ),
        r(4) * 1080 + Math.sin(e.age + i) * 20,
        y,
        v * (0.25 + 0.4 * r(5)) * clear(y),
      );
    }
  },
  Lightning(g, e, at, palette) {
    const color = tint("#aab2ff", palette[2], 0.25);
    const top = at.x + (hash(e.seed + 2) - 0.5) * 520;
    const live = discharge(
      g,
      e.seed * 53 + 7,
      e.age,
      top,
      -30,
      at.x,
      at.y - 60,
      color,
      e.strength,
    );
    light(
      g,
      at.x,
      at.y - 260,
      1150,
      [
        [0, "#b9c2ff66"],
        [0.35, "#5d6bc02e"],
        [1, "#1a204800"],
      ],
      live * 0.8 + e.env * e.strength * 0.18,
    );
    // Charge crawls along the baseline.
    for (let i = 0; i < 18; i++) {
      const f = Math.floor(e.age * 16),
        r = hash(e.seed + i * 71 + f * 13);
      if (r > 0.5) continue;
      stamp(
        g,
        sprite(["~", "-", "=", "^"][Math.floor(r * 8)], color, 38),
        mix(at.left - 130, at.right + 130, hash(i * 7 + f)),
        at.y + (hash(i * 11 + f) - 0.5) * 170,
        e.env * e.strength * 0.7,
      );
    }
  },
  Petals(g, e, at, palette) {
    const v = e.env * e.strength;
    const inks = [
      tint("#f0a3b4", palette[0], 0.25),
      tint("#c9647f", palette[0], 0.35),
      tint("#f7d2d2", palette[1], 0.2),
    ];
    for (let i = 0; i < 40; i++) {
      const r = (k) => hash(e.seed * 59 + i * 17 + k);
      const z = r(1),
        near = z > 0.86,
        b = e.age + r(2) * 2.4;
      const y = -140 + r(3) * 1750 + b * (70 + z * 120);
      const x =
        r(4) * 1240 - 80 + b * 34 + Math.sin(b * (1 + z) + i) * (34 + z * 46);
      const turn = Math.cos(b * (1.3 + r(5) * 1.6) + i);
      stamp(
        g,
        sprite(
          ["()", "(", "~", ")", "()", "'"][i % 6],
          inks[i % 3],
          near ? 112 : 34 + Math.round(z * 3) * 11,
          near ? 9 : z < 0.15 ? 2 : 0,
        ),
        x,
        y,
        v * (near ? 0.38 : 0.45 + z * 0.55) * clear(y),
        Math.sin(b * 0.8 + i) * 1.1 + 0.5,
        0.25 + 0.75 * Math.abs(turn),
        1,
      );
    }
  },
  Stars(g, e, at, palette) {
    const v = e.env * e.strength;
    const ink = tint("#f4efdf", palette[1], 0.3),
      cool = tint("#cfdcff", palette[2], 0.3);
    for (let i = 0; i < 118; i++) {
      const r = (k) => hash(e.seed * 61 + i * 19 + k);
      const z = r(1) ** 2.2;
      // Slow push into the field, center outward.
      const zoom = 1 + e.age * (0.012 + z * 0.045);
      const x = 540 + (r(2) - 0.5) * 1180 * zoom,
        y = 930 + (r(3) - 0.5) * 2040 * zoom;
      const wake = ease((e.age - r(4) * 0.9) / 0.6);
      const twinkle =
        0.55 + 0.45 * Math.sin(e.age * (1.6 + r(5) * 3) + r(6) * 6.3);
      const a = v * wake * twinkle * clear(y, 0.85);
      const color = i % 3 ? ink : cool;
      if (z < 0.07) {
        // Pixels too distant to resolve as type.
        g.globalAlpha = clamp(a * 0.85);
        g.fillStyle = color;
        g.fillRect(x, y, 2.5, 2.5);
        continue;
      }
      stamp(
        g,
        sprite(
          z > 0.72 ? "*" : z > 0.34 ? "+" : "·",
          color,
          24 + Math.round(z * 4) * 9,
        ),
        x,
        y,
        a * (0.45 + z * 0.55),
      );
      if (z > 0.62)
        stamp(g, halo(color), x, y, a * 0.5 * twinkle, 0, 0.7 + z * 0.5);
    }
    // One long exposure crosses the frame as the word opens.
    const p = (e.age - 0.35) / 0.95;
    if (p > 0 && p < 1 && e.strength > 0.8) {
      const x0 = -60 + 760 * ease(p) + hash(e.seed) * 260,
        y0 = 210 + 330 * ease(p);
      for (let k = 0; k < 16; k++)
        stamp(
          g,
          sprite(k ? (k < 6 ? "-" : "·") : "*", ink, 26),
          x0 - k * 21,
          y0 - k * 9.2,
          v * Math.sin(p * Math.PI) * (1 - k / 16) * 0.8,
          0.41,
        );
    }
  },
  Anger(g, e, at) {
    const v = e.env * e.strength,
      hit = Math.exp(-e.age * 6);
    light(
      g,
      at.x,
      at.y,
      1300,
      [
        [0, "#ff243c6b"],
        [0.3, "#a3081f55"],
        [0.75, "#4205101f"],
        [1, "#1e020700"],
      ],
      (hit * 0.75 + v * 0.32) * e.strength,
    );
    // Whole rows of the buffer fail, away from the lyric.
    const f = Math.floor(e.age * 14);
    for (let row = 0; row < 15; row++) {
      const r = (k) => hash(e.seed * 67 + row * 101 + f * 7 + k);
      if (r(1) > 0.34 + v * 0.42) continue;
      let y = 60 + ((row + r(2)) / 15) * 1800;
      if (Math.abs(y - 930) < 190) y += y < 930 ? -230 : 230;
      const size = 24 + Math.round(r(3) * 2) * 10,
        from = r(4) * 900 - 120,
        n = 5 + Math.floor(r(5) * 19);
      for (let k = 0; k < n; k++)
        stamp(
          g,
          sprite(
            marks.noise[Math.floor(hash(e.seed + row * 53 + k * 7 + f) * 15)],
            k % 5 ? "#c01a30" : "#ff5a63",
            size,
          ),
          from + k * size * 0.66,
          y,
          v * (0.3 + 0.5 * r(6)),
        );
    }
  },
  Loneliness(g, e, at, palette) {
    // Negative space: one cursor left on in an empty file.
    const v = e.env * e.strength,
      ink = tint("#9db0c6", palette[2], 0.35);
    const on = clamp(Math.sin(e.age * 3.4 + 1) * 5);
    stamp(g, sprite("_", ink, 64), 540, 1470, v * (0.12 + 0.6 * on));
    for (let i = 0; i < 5; i++) {
      const r = (k) => hash(e.seed * 71 + i * 13 + k);
      stamp(
        g,
        sprite(".", ink, 34),
        140 + r(1) * 800,
        1180 + r(2) * 560 + e.age * 9,
        v * 0.32,
      );
    }
  },
  Fear(g, e, at, palette) {
    const v = e.env * e.strength,
      f = Math.floor(e.age * 11),
      ink = tint("#9fb4b8", palette[2], 0.3);
    for (let row = 0; row < 9; row++) {
      const r = (k) => hash(e.seed * 73 + row * 37 + f * 11 + k);
      if (r(1) > 0.46) continue;
      const y = r(2) * 1900,
        from = r(3) * 1080 - 200,
        ch = ["-", "=", "_", ":", "|"][Math.floor(r(4) * 5)];
      for (let k = 0; k < 7 + r(5) * 24; k++)
        if (hash(row * 91 + k * 5 + f) > 0.25)
          stamp(
            g,
            sprite(ch, ink, 34),
            from + k * 21,
            y,
            v * (0.3 + 0.5 * r(6)) * clear(y, 0.7),
          );
    }
  },
  Hope(g, e, at, palette) {
    const v = e.env * e.strength,
      ink = tint("#ffdf9f", palette[1], 0.3);
    light(
      g,
      540,
      1980,
      1750,
      [
        [0, "#ffcf7f73"],
        [0.32, "#e58a4238"],
        [0.7, "#7a3a2414"],
        [1, "#2a120c00"],
      ],
      v,
    );
    for (let i = 0; i < 92; i++) {
      const r = (k) => hash(e.seed * 79 + i * 23 + k);
      const z = r(1),
        near = z > 0.93;
      const b = e.age - r(2) * 1.6;
      if (b < 0) continue;
      const y = 2010 - r(3) * 1150 - (b * 90 + b * b * 46) * (0.5 + z);
      const x = r(4) * 1080 + Math.sin(b * 1.1 + i) * 26;
      const a =
        v *
        ease(b / 0.7) *
        (0.35 + 0.65 * z) *
        clear(y) *
        (0.75 + 0.25 * Math.sin(b * 4 + i));
      if (z > 0.7 && !near) stamp(g, halo(ink), x, y, a * 0.5, 0, 0.5);
      stamp(
        g,
        near
          ? sprite("+", ink, 100, 9)
          : sprite(
              ["·", ".", "'", "+", ":", "·"][i % 6],
              ink,
              28 + Math.round(z * 3) * 9,
            ),
        x,
        y,
        near ? a * 0.32 : a,
        0,
        1,
        near ? 1 : 1.25,
      );
    }
  },
  Nostalgia(g, e, at) {
    const v = e.env * e.strength;
    light(
      g,
      820,
      260,
      1500,
      [
        [0, "#e8b98a47"],
        [0.45, "#8a5a4a26"],
        [1, "#2a1a1a00"],
      ],
      v * (0.9 + 0.1 * Math.sin(e.age * 9)),
    );
    // Print damage: hairs and flecks that last a frame or two.
    const f = Math.floor(e.age * 9);
    for (let i = 0; i < 12; i++) {
      const r = (k) => hash(e.seed * 83 + i * 29 + f * 3 + k);
      if (r(1) > 0.55) continue;
      stamp(
        g,
        sprite(
          ["|", "'", ".", "(", "·", ","][Math.floor(r(2) * 6)],
          "#e9d9bf",
          22,
          1,
        ),
        r(3) * 1080,
        r(4) * 1920,
        v * 0.5,
        r(5) - 0.5,
        1,
        1 + r(6) * 1.8,
      );
    }
  },
};
export function emotionLayer(g, e, at, palette) {
  const v = e.env * e.strength;
  if (!(v > 0.01)) return;
  g.save();
  if (moments[e.effect]) moments[e.effect].paint(g, e, at, palette, v);
  else layers[e.effect]?.(g, e, at, palette);
  g.restore();
}

// How the sung word itself carries the feeling. Drawn in the text plane.
const inks = {
  Tears: ["#b9dcf7", "#6fb2ea", 26],
  Blood: ["#ff3b50", "#c00a26", 30],
  Fracture: ["#eef4ff", "#8fb6ff", 16],
  Heartbeat: ["#ffc0a8", "#ff6a5a", 44],
  Lightning: ["#eef0ff", "#8d97ff", 40],
  Petals: ["#ffc9d3", "#f07f9d", 30],
  Stars: ["#fff3d6", "#ffd99a", 36],
  Anger: ["#ff4456", "#ff1230", 40],
  Loneliness: ["#8fa3b8", "#41566c", 0],
  Fear: ["#d5e3e2", "#7fa3a8", 14],
  Hope: ["#ffe9bd", "#ffc46b", 48],
  Nostalgia: ["#e9d3ae", "#c98f62", 26],
  Glow: [null, "#ff922b", 46],
};
const advance = 78;
export function inkWord(g, parts, x, y, colors, e, split, shown0 = 1) {
  const own = moments[e.effect];
  const v = e.env * e.strength,
    [tone, aura, reach] = inks[e.effect] ?? own?.ink ?? inks.Glow;
  const frame = Math.floor(e.age * 13);
  const swell =
    e.effect === "Heartbeat" ? 0.55 + 0.45 * Math.min(1, pulse(e.age)) : 1;
  const corrupt =
    e.effect === "Blood"
      ? 0.34 * Math.exp(-e.age * 5) + 0.05 * v
      : e.effect === "Anger"
        ? 0.42 * Math.exp(-e.age * 5.5) + 0.06 * v
        : e.effect === "Lightning"
          ? 0.3 * Math.exp(-e.age * 9)
          : (own?.corrupt ?? 0) * v;
  const start = x,
    total = parts.reduce((n, [, s]) => n + Array.from(s).length, 0);
  function pass(ghost) {
    x = start;
    let index = 0;
    for (const [role, s] of parts)
      for (const ch of Array.from(s)) {
        const r = (k) => hash(e.seed * 7 + index * 131 + k);
        const base = colors[role];
        let dx = 0,
          dy = 0,
          alpha = 1,
          shown = ch;
        if (corrupt && ch.trim() && r(frame * 17 + 1) < corrupt)
          shown = marks.noise[Math.floor(r(frame * 19 + 2) * 15)];
        if (e.effect === "Tears") {
          dy = v * (5 + 13 * r(3)) * Math.sin(Math.min(1.57, e.age * 1.4));
          dx = Math.sin(e.age * 1.7 + index) * 1.6 * v;
        } else if (e.effect === "Fear") {
          dx = (r(frame * 23 + 4) - 0.5) * 9 * v;
          dy = (r(frame * 29 + 5) - 0.5) * 11 * v;
          alpha = r(frame * 31 + 6) < 0.16 * v ? 0.35 : 1;
        } else if (e.effect === "Lightning" || e.effect === "Anger") {
          const kick = Math.exp(-e.age * 6) * e.strength;
          dx = (r(frame * 23 + 4) - 0.5) * 20 * kick;
          dy = (r(frame * 29 + 5) - 0.5) * 16 * kick;
        }
        if (own?.letters) {
          const [mx, my, seen = 1] = own.letters(e, v, index, r, frame, total);
          dx = mx;
          dy = my;
          alpha = seen;
        }
        const hue = own?.tones ? own.tones[index % own.tones.length] : tone;
        const ink = tone
          ? tint(base, hue, v * (role === 3 ? 0.55 : 0.86))
          : base;
        g.globalAlpha = shown0 * alpha * (ghost ? 0.36 : 1);
        if (ghost) {
          g.fillStyle = "#28eaff";
          g.fillText(shown, x + dx - split, y + dy - 2);
          g.fillStyle = "#ff2556";
          g.fillText(shown, x + dx + split, y + dy + 2);
        } else {
          g.fillStyle = ink;
          g.fillText(shown, x + dx, y + dy);
        }
        x += advance;
        index++;
      }
  }
  function render() {
    if (split > 0.6) pass(true);
    if (reach && v > 0.04) {
      g.shadowColor = aura;
      g.shadowBlur = reach * v * swell;
    }
    pass(false);
    g.shadowBlur = 0;
  }
  g.save();
  const width = total * advance;
  if (e.effect === "Fracture" && v > 0.03) {
    // The word parts along a jagged seam, holds, and settles back together.
    const gap = v * (0.35 + 0.65 * Math.exp(-e.age * 1.6));
    for (const side of [-1, 1]) {
      g.save();
      g.beginPath();
      const far = y + side * 130;
      g.moveTo(start - 40, far);
      for (let i = 0; i <= 8; i++)
        g.lineTo(
          start - 40 + ((width + 80) * i) / 8,
          y + (hash(e.seed * 11 + i) - 0.5) * 46,
        );
      g.lineTo(start + width + 40, far);
      g.closePath();
      g.translate(side * 17 * gap, side * 13 * gap);
      g.rotate(side * 0.012 * gap);
      g.clip();
      render();
      g.restore();
    }
  } else render();
  g.restore();
  return start + width;
}
