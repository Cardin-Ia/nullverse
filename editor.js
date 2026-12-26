// The 3D Editor view: the whole song is one file in a code editor that hangs in
// space. Lines stay where they were typed, every word has its own color and the
// camera swings from close-ups to the full window. Letters are projected one by
// one, so the type stays sharp at any angle.
import { clamp, ease, hash, mix, tint, halo } from "./glyphs.js";
import { inkWord } from "./emotions.js";
import { inksOf } from "./colors.js";
const CELL = 78,
  ROW = 186,
  FAR = 1750;
export const editorFont = '600 130px "IBM Plex Mono"';
// Close, wide, and leaning either way. b > 0 brings the right side nearer.
const shots = [
  { z: 1, a: -0.19, b: 0.42, c: 0.1 },
  { z: 1.08, a: 0.02, b: -0.1, c: 0.05 },
  { z: 0.98, a: 0.16, b: -0.4, c: 0.08 },
  { z: 0.52, a: 0.18, b: -0.36, c: 0.14 },
  { z: 1.05, a: 0.05, b: -0.18, c: 0.05 },
  { z: 0.88, a: -0.15, b: 0.36, c: 0.1 },
  { z: 0.47, a: -0.19, b: 0.44, c: 0.18 },
  { z: 1.04, a: -0.05, b: 0.18, c: 0.04 },
  { z: 1, a: 0.14, b: -0.4, c: 0.08 },
];
const endings = {
  JavaScript: "js",
  TypeScript: "ts",
  Python: "py",
  Ruby: "rb",
  Java: "java",
  C: "c",
  HTML: "html",
  Assembly: "asm",
};
function naming(title, lang) {
  const words = (title || "untitled")
    .replace(/\.(mp3|wav|m4a|flac|ogg|aac|mp4)$/i, "")
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .toLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean);
  const short = [];
  for (const w of words)
    if (short.join("").length + w.length < 16 || !short.length)
      short.push(w.slice(0, 16));
    else break;
  const camel =
    short.map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w)).join("") ||
    "untitled";
  const snake = short.join("_") || "untitled";
  const head = {
    JavaScript: ["async function ", camel, "() {"],
    TypeScript: ["async function ", camel, "(): Song {"],
    Python: ["async def ", snake, "():"],
    Ruby: ["def ", snake, ""],
    Java: ["void ", camel, "() {"],
    C: ["void ", snake, "(void) {"],
    HTML: ['<main id="', short.join("-") || "untitled", '">'],
    Assembly: ["", snake, ":"],
  }[lang] ?? ["", camel, ""];
  return {
    file: (short.join("-") || "untitled") + "." + (endings[lang] ?? "txt"),
    name: head[1],
    head,
  };
}
// Rows of runs. A run keeps the word it belongs to and whether it was sung.
function runs(parts) {
  const rows = [[]];
  parts.forEach(([, s], n) => {
    s.split("\n").forEach((piece, i) => {
      if (i) rows.push([]);
      if (piece)
        rows
          .at(-1)
          .push({ s: piece, word: Math.floor(n / 3), sung: n % 3 === 1 });
    });
  });
  return rows;
}
const surfaces = {};
function layer(name, w, h) {
  const c = (surfaces[name] ??= document.createElement("canvas"));
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  const k = c.getContext("2d", { willReadFrequently: true });
  k.setTransform(1, 0, 0, 1, 0, 0);
  k.globalAlpha = 1;
  k.clearRect(0, 0, w, h);
  return k;
}
// Cues that open on one large word before the rest arrives.
function heroAt(cues, k) {
  const q = cues[k];
  if (!q?.words?.length) return 0;
  if (q.words.length === 1) return 1;
  const first = q.words[1].start - q.t;
  return k > 0 && k % 6 === 3 && first > 0.34 ? 1 : 0;
}

export function editorView(o) {
  const { cues, i, t, end, slide, frame, tokensOf, langOf, viewHeight, title } =
    o;
  const q = cues[i],
    age = t - q.t;
  const file = naming(title, langOf(0));
  // Where every cue starts in the file.
  const start = [],
    indent = [],
    sizes = [];
  let row = 1;
  const upto = Math.min(cues.length - 1, i + 1);
  for (let k = 0; k <= upto; k++) {
    const was = cues[k - 1];
    const sung = was?.words?.at(-1)?.end ?? was?.t;
    if (was && cues[k].t - sung > 2.6) row++;
    start[k] = row;
    indent[k] = hash(k * 37 + 5) > 0.62 && k && indent[k - 1] === 2 ? 4 : 2;
    sizes[k] = 1;
    for (const p of tokensOf(k))
      for (const s of [p.lead, p.value, p.tail])
        for (const ch of s) if (ch === "\n") sizes[k]++;
    row += sizes[k];
  }
  const inks = (k) => inksOf(o.paletteOf(k));
  const inkAt = (k, j) => {
    const list = inks(k);
    return list[(k * 2 + j) % list.length];
  };
  const spot = (k, r, col) => [(indent[k] + col) * CELL, (start[k] + r) * ROW];

  // The camera.
  const base = viewHeight < 850 ? 0.66 : viewHeight < 1250 ? 0.84 : 1;
  const calm = o.motion === "Restrained",
    plain = o.motion === "Macro Track";
  const bend =
    (calm ? 0.2 : plain ? 1 : 0.6) * Math.min(1.25, 0.35 + o.intensity * 0.76);
  const shot = (k) => shots[k % shots.length];
  const length = Math.max(0.5, end - q.t);
  const p = ease(age / Math.min(3.2, length * 0.86));
  const A = shot(i),
    B = shot(i + 1);
  const heroHere = heroAt(cues, i),
    heroNext = heroAt(cues, i + 1);
  const leave = q.words?.[1]?.start ?? Infinity;
  const hero = mix(heroHere * (1 - ease((t - leave) / 0.34)), heroNext, slide);
  let z = mix(calm ? 0.86 : A.z, calm ? 0.86 : B.z, p);
  if (!plain && !calm) z = mix(z, 0.95, 0.5);
  const wordCells = (k) => Array.from(tokensOf(k)[0]?.value ?? "").length || 1;
  const cells = mix(wordCells(i), i < upto ? wordCells(i + 1) : 1, slide);
  z = mix(z, Math.min(1.9, 11.4 / (cells + 0.6)), hero);
  const drift = calm ? 0 : 1;
  const a =
    (mix(A.a, B.a, p) * bend + drift * 0.018 * Math.sin(t * 0.83)) *
      (1 - 0.85 * hero) +
    o.tilt;
  const b =
      (mix(A.b, B.b, p) * bend + drift * 0.05 * Math.sin(t * 0.52 + 1)) *
      (1 - 0.9 * hero),
    c = mix(A.c, B.c, p) * bend * (1 - hero);
  const scale = Math.max(0.24, z * base * o.zoom);
  // Start with the line's first letters in view, then follow the caret.
  const half = 540 / scale;
  const watch = (k, col, r) => {
    const [u, v] = spot(k, r, col);
    const left = spot(k, 0, 0)[0] + half * 0.6 - 60 / scale;
    const lead = u - half * 0.34;
    const soft = 170 / scale;
    // A smooth maximum of both, so following begins without a jolt.
    return [left + soft * Math.log(1 + Math.exp((lead - left) / soft)), v];
  };
  const typedCol = frame.position,
    typedRow = frame.row ?? 0;
  const here = watch(i, typedCol, typedRow),
    there = i < upto ? watch(i + 1, 0, 0) : here;
  const middle = (k) => (indent[k] + wordCells(k) / 2 + 0.2) * CELL;
  const camU = mix(
    mix(here[0], there[0], slide),
    mix(middle(i), i < upto ? middle(i + 1) : middle(i), slide),
    hero,
  );
  const camV = mix(here[1], there[1], slide);
  const [sa, ca, sb, cb, sc, cc] = [a, b, c].flatMap((v) => [
    Math.sin(v),
    Math.cos(v),
  ]);
  let ox = 540 + o.x,
    oy = 960 + viewHeight * 0.012 + o.y;
  const project = (u, v) => {
    const U = (u - camU) * scale,
      V = (v - camV) * scale;
    const X = U * ca - V * sa,
      Y = U * sa + V * ca;
    const depth = -X * sb - Y * sc * 0.9;
    const s = FAR / Math.max(FAR * 0.3, FAR + depth);
    return [ox + X * cb * s, oy + Y * cc * s, s];
  };
  // The caret hugs the last letter, then slips ahead as the next one lands.
  const hug = (col) => {
    const whole = Math.floor(col);
    return whole + ease((col - whole - 0.55) / 0.45);
  };
  const tipAt = (k, r, col) => {
    col = hug(col);
    const [u, v] = spot(k, r, col);
    const [x, y, s] = project(u + 4, v);
    return { x, y, s: s * scale };
  };
  const between = (from, to) => ({
    x: mix(from.x, to.x, slide),
    y: mix(from.y, to.y, slide),
    s: mix(from.s, to.s, slide),
  });
  const tipNow = () => {
    const from = tipAt(i, typedRow, typedCol);
    return slide > 0 && i < upto ? between(from, tipAt(i + 1, 0, 0)) : from;
  };
  let tip = tipNow();
  // The caret never leaves the picture, whatever the angle or keyframes do.
  const room = Math.min(viewHeight * 0.34, 520);
  ox += Math.min(0, 968 - tip.x) + Math.max(0, 96 - tip.x);
  oy += Math.min(0, 960 + room - tip.y) + Math.max(0, 960 - room - tip.y);
  tip = tipNow();
  const color = tint(
    inkAt(i, Math.max(0, frame.wi - 1)),
    inkAt(i, frame.wi),
    ease(frame.elapsed / 0.16),
  );
  const top = 960 - viewHeight / 2,
    bottom = top + viewHeight;

  // Puts one letter on the tilted page.
  function place(g, u, v, k = 1) {
    const [x, y, s] = project(u, v);
    if (x < -130 || x > 1210 || y < top - 130 || y > bottom + 130) return false;
    const [rx, ry] = project(u + 10, v),
      [dx, dy] = project(u, v + 10);
    g.setTransform(
      ((rx - x) / 10) * k,
      ((ry - y) / 10) * k,
      ((dx - x) / 10) * k,
      ((dy - y) / 10) * k,
      x * k,
      y * k,
    );
    return s > 0;
  }
  function letters(g, text, u, v, fill, k = 1, cell = CELL) {
    g.fillStyle = fill;
    for (const ch of text) {
      if (ch !== " " && place(g, u + cell / 2, v, k)) g.fillText(ch, 0, 0);
      u += cell;
    }
    return u;
  }
  function quad(g, u0, v0, u1, v1) {
    g.beginPath();
    for (const [u, v] of [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ])
      g.lineTo(...project(u, v));
    g.closePath();
  }
  const punct = (ch, k, j) =>
    /[.,:;]/.test(ch)
      ? "#dfe6f6"
      : /[()[\]{}<>]/.test(ch)
        ? inkAt(k, j + 3)
        : /["'`]/.test(ch)
          ? inkAt(k, j)
          : /[\p{L}\p{N}]/u.test(ch)
            ? inkAt(k, j + 4)
            : "#a9b4d0";

  function paint(g, { alpha, flare, pulses, glow, split }) {
    if (alpha <= 0.004) return;
    const others = 1 - hero;
    const focus = camV / ROW;
    const reach = 1150 / scale;
    // Long songs scroll like a real editor. The bars stay near the top.
    const scrolled = Math.max(0, focus - 11) * ROW;
    const accent = inks(i)[1];
    g.save();
    g.textAlign = "center";
    g.textBaseline = "middle";
    const flat = () => g.setTransform(1, 0, 0, 1, 0, 0);

    // The lit row takes the color of the word being typed.
    const lit = (v, level) => {
      if (level <= 0) return;
      quad(g, camU - reach, v - ROW / 2, camU + reach, v + ROW / 2);
      const m = g.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, 980);
      const hue = tint(color, "#7f9bd8", 0.45);
      m.addColorStop(0, tint(color, hue, 0.3) + "5e");
      m.addColorStop(0.35, hue + "36");
      m.addColorStop(1, hue + "1c");
      g.globalAlpha = alpha * level * (0.85 + 0.3 * flare);
      g.fillStyle = m;
      g.fill();
    };
    lit(spot(i, typedRow, 0)[1], 1 - slide);
    if (i < upto) lit(spot(i + 1, 0, 0)[1], slide);

    // Window: title, tabs, path, gutter.
    if (others > 0.01) {
      const lift = scrolled - ROW * 0.72;
      const bar = (v0, v1, fill, level) => {
        quad(g, -520, lift + v0, Math.max(2600, camU + reach), lift + v1);
        g.globalAlpha = alpha * others * level;
        g.fillStyle = fill;
        g.fill();
      };
      const near = clamp(1.25 - Math.max(0, focus - 11 - 3) * 0.2);
      if (project(camU, lift)[1] > top - 300) {
        bar(-520, -400, "#8fa6e6", 0.1 * near);
        bar(-400, -262, "#8fa6e6", 0.065 * near);
        bar(-262, -140, "#8fa6e6", 0.035 * near);
        g.globalAlpha = alpha * others * 0.62 * near;
        g.font = '500 56px "IBM Plex Mono"';
        const small = (s, u, v, fill) =>
          letters(g, s, u, lift + v, fill, 1, 34);
        small(file.file + " - Nullverse", 700, -460, "#aab4d6");
        const at = small(
          endings[langOf(0)].toUpperCase().slice(0, 2),
          -150,
          -331,
          inks(0)[1],
        );
        const more = small(file.file, at + 34, -331, "#e6ebff");
        small("x", more + 44, -331, "#9aa5c8");
        const next = small("{}", more + 170, -331, inks(0)[2]);
        small("lyrics.json", next + 30, -331, "#8c97bd");
        const src = small(
          "src  >  " + file.file + "  >  ",
          -150,
          -201,
          "#8c97bd",
        );
        small("f " + file.name, src, -201, inks(0)[0]);
        flat();
        quad(g, -190, lift - 403, more + 110, lift - 396);
        g.globalAlpha = alpha * others * near;
        g.fillStyle = accent;
        g.fill();
      }
      // Line numbers go on below the text, like an open file.
      const first = Math.max(1, Math.floor(focus - 11)),
        last = Math.ceil(focus + 9);
      g.font = '500 54px "IBM Plex Mono"';
      for (let n = first; n <= last; n++) {
        const now = Math.abs(n - focus) < 0.5;
        g.globalAlpha =
          alpha *
          others *
          (now ? 0.95 : 0.3 * clamp(1.3 - Math.abs(n - focus) / 10));
        letters(
          g,
          String(n).padStart(2, "0"),
          -178,
          n * ROW,
          now ? "#ffffff" : "#8d9ac4",
          1,
          33,
        );
      }
      flat();
      const a0 = project(-66, Math.max(0.4, first - 0.5) * ROW),
        a1 = project(-66, last * ROW);
      const m = g.createLinearGradient(a0[0], a0[1], a1[0], a1[1]);
      m.addColorStop(0, accent + "10");
      m.addColorStop(
        clamp((focus - first) / (last - first || 1)),
        accent + "c0",
      );
      m.addColorStop(1, accent + "00");
      g.strokeStyle = m;
      g.lineWidth = 3;
      g.globalAlpha = alpha * others * 0.8;
      g.beginPath();
      g.moveTo(a0[0], a0[1]);
      g.lineTo(a1[0], a1[1]);
      g.stroke();
    }

    // Lines already sung. The far ones fall out of focus.
    const third = layer("far", 360, 640);
    third.textAlign = "center";
    third.textBaseline = "middle";
    third.font = g.font = editorFont;
    const write = (parts, k, level) => {
      runs(parts).forEach((list, r) => {
        const v = (start[k] + r) * ROW,
          d = Math.abs(start[k] + r - focus);
        const dim = level / (1 + 0.17 * Math.max(0, d - 0.6));
        if (dim < 0.02 || d > 13) return;
        // Focus slides over instead of snapping between the two layers.
        const soft = ease((d - 1.7) / 1.4);
        for (const [target, k0, share] of [
          [g, 1, 1 - soft],
          [third, 1 / 3, soft],
        ]) {
          if (share < 0.02) continue;
          target.globalAlpha = Math.min(1, dim * share);
          let u = indent[k] * CELL;
          for (const run of list) {
            if (run.sung)
              u = letters(target, run.s, u, v, inkAt(k, run.word), k0);
            else
              for (const ch of run.s)
                u = letters(target, ch, u, v, punct(ch, k, run.word), k0);
          }
        }
      });
    };
    if (others > 0.01) {
      const head = Math.max(0, 1 - Math.max(0, focus - 10) * 0.5);
      if (head) {
        let u = 0;
        const d = focus;
        g.globalAlpha = (alpha * others * head * 0.66) / (1 + 0.17 * d);
        file.head.forEach((s, n) => {
          for (const ch of s)
            u = letters(
              g,
              ch,
              u,
              0,
              n === 1
                ? inks(0)[1]
                : /[(){}<>:"=]/.test(ch)
                  ? inks(0)[3]
                  : inks(0)[0],
            );
        });
      }
      for (let k = Math.max(0, i - 13); k < i; k++)
        write(
          tokensOf(k).flatMap((w) => [
            [3, w.lead],
            [0, w.value],
            [3, w.tail],
          ]),
          k,
          0.74 * alpha * others * (k < i - 11 ? 0.5 : 1),
        );
    }
    flat();
    g.globalAlpha = 1;
    g.imageSmoothingEnabled = true;
    g.drawImage(third.canvas, 0, 0, 1080, 1920);

    // The line being sung, with light spilling off the letters.
    const haze = layer("haze", 135, 240);
    haze.textAlign = "center";
    haze.textBaseline = "middle";
    haze.font = editorFont;
    const list = runs(frame.parts);
    const heat = alpha * mix(1, 0.8 * (1 - hero * 0.3), slide);
    list.forEach((line, r) => {
      const v = (start[i] + r) * ROW;
      let u = indent[i] * CELL;
      const minor = r !== typedRow;
      for (const run of line) {
        const e = pulses.find(
          (e) => e.line === i && e.word === run.word && run.sung,
        );
        const bright = (c) =>
          tint(c, "#ffffff", minor ? 0 : 0.34 * (1 - slide));
        g.globalAlpha = heat * (minor ? 0.72 : 1);
        haze.globalAlpha = minor ? 0.3 : 1;
        if (e) {
          letters(haze, run.s, u, v, inkAt(i, run.word), 1 / 8);
          g.save();
          g.font = editorFont;
          g.textAlign = "left";
          // Word effects draw in the page's own space around the word.
          if (place(g, u + (Array.from(run.s).length * CELL) / 2, v)) {
            const ink = bright(inkAt(i, run.word));
            u =
              inkWord(
                g,
                [[0, run.s]],
                (-Array.from(run.s).length * CELL) / 2,
                0,
                [ink, ink, ink, ink],
                e,
                split,
                heat,
              ) +
              u +
              (Array.from(run.s).length * CELL) / 2;
          } else u += Array.from(run.s).length * CELL;
          g.restore();
          g.textAlign = "center";
        } else if (run.sung) {
          letters(haze, run.s, u, v, inkAt(i, run.word), 1 / 8);
          u = letters(g, run.s, u, v, bright(inkAt(i, run.word)));
        } else
          for (const ch of run.s) {
            const c = punct(ch, i, run.word);
            letters(haze, ch, u, v, c, 1 / 8);
            u = letters(g, ch, u, v, bright(c));
          }
      }
    });
    flat();
    g.globalCompositeOperation = "screen";
    // Only the strip around the line has any light in it.
    const reachY = 380 + 190 * (list.length - 1),
      y0 = Math.max(0, tip.y - reachY),
      y1 = Math.min(1920, tip.y + reachY);
    g.globalAlpha = clamp(
      alpha * glow * (0.88 + 0.25 * flare) * (1 - 0.5 * slide),
    );
    g.drawImage(
      haze.canvas,
      0,
      y0 / 8,
      135,
      (y1 - y0) / 8,
      0,
      y0,
      1080,
      y1 - y0,
    );
    g.globalCompositeOperation = "source-over";
    g.restore();
  }
  // A thin bright bar with a glint, the source of all sparks.
  function caret(g, level, flare) {
    const idle = clamp((frame.elapsed - 0.9) * 2);
    const seen = level * (1 - idle * (0.35 + 0.35 * Math.sin(t * 6.4)));
    if (seen <= 0.01) return;
    const s = tip.s;
    g.save();
    g.globalCompositeOperation = "screen";
    g.globalAlpha = seen * 0.9;
    const r = (300 + 170 * flare) * s;
    g.drawImage(halo(color), tip.x - r, tip.y - r, 2 * r, 2 * r);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = seen;
    const at = (k, col, rr) => spot(k, rr, hug(col));
    const from = at(i, typedCol, typedRow),
      to = i < upto ? at(i + 1, 0, 0) : from;
    const u = mix(from[0], to[0], slide) + 8,
      v = mix(from[1], to[1], slide);
    quad(g, u, v - 80, u + 9, v + 80);
    g.fillStyle = "#ffffff";
    g.shadowColor = color;
    g.shadowBlur = 26;
    g.fill();
    g.shadowBlur = 0;
    const [gx, gy] = project(u + 4, v - 78);
    const long = (16 + 34 * flare + 5 * Math.sin(t * 9)) * Math.max(0.5, s);
    g.fillStyle = tint(color, "#ffffff", 0.75);
    g.globalAlpha = seen * 0.9;
    g.beginPath();
    for (let n = 0; n < 8; n++) {
      const w = (n * Math.PI) / 4,
        d = n % 2 ? long * 0.11 : long;
      g.lineTo(gx + Math.cos(w) * d, gy + Math.sin(w) * d);
    }
    g.fill();
    g.restore();
  }
  // Where a sung word sits on screen.
  function word(k, j) {
    let r = 0,
      col = 0;
    for (const [n, w] of tokensOf(k).entries()) {
      const step = (s) => {
        for (const ch of s)
          if (ch === "\n") {
            r++;
            col = 0;
          } else col++;
      };
      step(w.lead);
      if (n === j) {
        const a = tipAt(k, r, col),
          size = Array.from(w.value).length,
          b = tipAt(k, r, col + size),
          m = tipAt(k, r, col + size / 2);
        return { x: m.x, y: m.y, left: a.x, right: b.x };
      }
      step(w.value);
      step(w.tail);
    }
  }
  return { tip, color, paint, caret, word, locate: tipAt, inkAt };
}
