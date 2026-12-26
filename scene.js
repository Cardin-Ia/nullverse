import { drawRecord } from "./record/stage.js";
import { tokens as compose, keyAt, consoleFX } from "./direction.js";
export { expression } from "./syntax.js";
import { setting, air, finish, impactAt, impactFrame } from "./scenography.js";
import { events, emotionLayer, mood, grade, inkWord } from "./emotions.js";
import { tracking, tapeOverlay } from "./tape.js";
import { atmosphere, foreground } from "./atmosphere.js";
import { clamp, ease, mix, hash, tint, faded } from "./glyphs.js";
import { pose } from "./motion.js";
import { interlude, interludeAt } from "./interlude.js";
import { editorView } from "./editor.js";
import { weather } from "./weather.js";
import { trail, light } from "./cursor.js";
import { languageAt, motionAt, sceneAt, paletteAt } from "./looks.js";
// The same lines are asked for many times a frame, so remember them.
const composed = new Map();
function format(q, lang, syntax, i) {
  const key = [
    lang,
    syntax,
    i,
    q.voice,
    q.syntax,
    q.code,
    q.accents && JSON.stringify(q.accents),
    q.felt && JSON.stringify(q.felt),
    q.text,
  ].join("\u0001");
  let out = composed.get(key);
  if (!out) {
    if (composed.size > 4000) composed.clear();
    composed.set(key, (out = compose(q, lang, syntax, i)));
  }
  return out;
}
export function current(cues, t) {
  return cues.findLastIndex((q) => q.t <= t);
}
function crashPanel(g, dt) {
  const pulse = 1 - ease((dt - 0.56) / 0.26);
  g.save();
  g.globalAlpha = pulse;
  g.fillStyle = "#09070bd9";
  g.fillRect(0, 0, 1080, 1920);
  g.translate(540, 930);
  g.rotate(0.065);
  g.translate(-455, -156);
  g.fillStyle = "#21131c";
  g.strokeStyle = "#ff514f";
  g.lineWidth = 3;
  g.fillRect(0, 0, 910, 312);
  g.strokeRect(0, 0, 910, 312);
  g.font = '500 39px "IBM Plex Mono"';
  g.fillStyle = "#ff795b";
  g.fillText("×  PROCESS INTERRUPTED", 56, 88);
  g.fillStyle = "#ffeade";
  g.font = '500 54px "IBM Plex Mono"';
  g.fillText(dt < 0.4 ? "Signal lost_" : "Restoring…", 56, 182);
  g.fillStyle = "#ff4131";
  g.fillRect(56, 240, 800 * ease(dt / 0.7), 9);
  g.restore();
}
// Sung timing covers letters and digits. Code punctuation rides along.
function spread(letters, chars) {
  let k = -1;
  const out = chars.map((ch) => {
    if (/[\p{L}\p{N}]/u.test(ch)) k++;
    return letters[Math.max(0, k)];
  });
  return k === letters.length - 1 && letters[0] === 0 ? out : null;
}
export function typed(q, t, end, lang, syntax = "Calls", index = 0) {
  const tokens = format(q, lang, syntax, index);
  const parts = [];
  let position = 0,
    elapsed = 0,
    wi = 0;
  for (let j = 0; j < tokens.length; j++) {
    const w = q.words?.[j];
    if (!w || t < w.start) break;
    const { lead, value, tail, role } = tokens[j];
    wi = j;
    elapsed = t - w.start;
    const until = Math.min(end, q.words[j + 1]?.start ?? end, w.end);
    const span = Math.max(0.001, until - w.start);
    const progress = clamp(elapsed / (span * 0.78));
    const chars = Array.from(value);
    let distance = 1 + chars.length * progress;
    const letters = w.letters && spread(w.letters, chars);
    if (letters) {
      const phase = elapsed / span;
      const k = letters.findLastIndex((at) => at <= phase);
      const a = letters[k],
        b = letters[k + 1] ?? 1;
      distance = 1 + k + clamp((phase - a) / Math.max(0.001, b - a));
    }
    const count = Math.min(chars.length, Math.floor(distance));
    const finish = progress >= 1 && count === chars.length ? tail : "";
    parts.push([3, lead], [role, chars.slice(0, count).join("")], [3, finish]);
    position += lead.length + Math.min(chars.length, distance) + finish.length;
  }
  const joined = parts
    .map((v) => v[1])
    .join("")
    .replace(/\n[^\n]*$/, (s) => (parts.at(-1)?.[1]?.endsWith(s) ? "" : s));
  const rows = joined.split("\n");
  if (rows.length > 1) position = Array.from(rows.at(-1)).length;
  return { parts, position, wi, elapsed, row: rows.length - 1 };
}
// When the shared plane starts traveling to the next baseline.
function travel(cues, i, end, beat) {
  const q = cues[i],
    lastStart = q.words?.at(-1)?.start ?? q.t;
  return Math.max(
    0.001,
    Math.min(0.52, beat * 0.76, (end - q.t) * 0.38, (end - lastStart) * 0.56),
  );
}
function camera(q, t, end, lang, syntax, index) {
  const frame = typed(q, t, end, lang, syntax, index);
  return { ...frame, x: Math.min(-356, 255 - 78 * frame.position) };
}
function rowsOf(parts) {
  const rows = [[]];
  for (const [role, s] of parts) {
    const fragments = s.split("\n");
    fragments.forEach((v, i) => {
      if (i) rows.push([]);
      if (v) rows.at(-1).push([role, v]);
    });
  }
  return rows;
}
function ink(g, parts, x, y, colors, split) {
  for (const [role, s] of parts) {
    if (!s) continue;
    if (split > 0.5) {
      g.save();
      g.globalAlpha *= 0.42;
      g.fillStyle = "#28eaff";
      g.fillText(s, x - split, y - 2);
      g.fillStyle = "#ff2556";
      g.fillText(s, x + split, y + 2);
      g.restore();
    }
    g.fillStyle = colors[role];
    g.fillText(s, x, y);
    x += Array.from(s).length * 78;
  }
  return x;
}
let texture, softLayer;
function grain() {
  if (texture) return texture;
  texture = document.createElement("canvas");
  texture.width = texture.height = 180;
  const g = texture.getContext("2d");
  let seed = 81;
  for (let i = 0; i < 6000; i++) {
    seed = (seed * 16807) % 2147483647;
    g.fillStyle = i % 2 ? "#fff" : "#000";
    g.fillRect(seed % 180, Math.floor(seed / 180) % 180, 1, 1);
  }
  return texture;
}
function portrait(
  canvas,
  t,
  {
    cues,
    duration,
    lang: language,
    syntax = "Mixed",
    motion: movement,
    palette: fixed,
    theme,
    grid,
    crash,
    glow: emphasis = true,
    effects: scenery = "Cinema",
    world = "Studio",
    custom,
    view = "Close-up",
    weather: sky = "None",
    trail: tail = "None",
    light: lamp = "None",
    screen = "Clean",
    impact = "Off",
    viewHeight = 1920,
    intensity = 1,
    keys,
    intro,
    ending,
    title,
    watermark,
    hints,
    breaks: fill = true,
    kind,
    sound,
    rangeStart = 0,
    rangeEnd = duration,
  },
) {
  const g = canvas.getContext("2d", { willReadFrequently: true });
  const i = Math.max(0, current(cues, t)),
    q = cues[i],
    age = t - q.t,
    next = cues[i + 1],
    end = next?.t ?? duration;
  const breaks = cues[crash] ? crash : cues.length - 1;
  const motion = q.motion || motionAt(movement, i, breaks);
  const key = keyAt(keys, t);
  const lang = (k) => languageAt(language, k);
  const quiet = motion === "Restrained",
    snap = motion === "Beat Snap",
    fault = movement === "Editor Crash" || movement === "Mixed";
  // Scenery and color dissolve from the previous line's look.
  const effects = q.effect || sceneAt(scenery, i),
    wasEffects = cues[i - 1]?.effect || sceneAt(scenery, Math.max(0, i - 1)),
    mood0 = paletteAt(theme, Math.max(0, i - 1), fixed),
    mood1 = paletteAt(theme, i, fixed);
  const settle = ease(age / Math.min(0.9, Math.max(0.05, end - q.t)));
  const palette =
    mood0 === mood1 ? mood1 : mood1.map((c, k) => tint(mood0[k], c, settle));
  const looks =
    effects === wasEffects && mood0 === mood1
      ? [[effects, mood1, 1]]
      : [
          [wasEffects, mood0, 1 - settle],
          [effects, mood1, settle],
        ];
  const share = (name) =>
    effects === wasEffects
      ? +(effects === name)
      : (effects === name) * settle + (wasEffects === name) * (1 - settle);
  const scenes = (paint) => {
    for (const [name, colors, level] of looks)
      if (level > 0) faded(level, () => paint(name, colors));
  };
  const frame = camera(q, t, end, lang(i), syntax, i);
  const beat = 60 / grid.bpm,
    phase = (((t - grid.origin) % beat) + beat) % beat;
  const dt = t - (cues[crash]?.t ?? cues.at(-1).t);
  const tension = fault ? ease((dt + 1.6) / 1.6) * (1 - ease(dt / 0.8)) : 0;
  const accent = i === cues.length - 1 || i % 4 === 2;
  const hit =
    age < 0 || quiet
      ? 0
      : Math.exp(-frame.elapsed * 8) *
        ((snap && frame.wi % 2 === 0) || (frame.wi === 0 && accent) ? 1 : 0);
  const fx = effects !== "Off",
    prism = share("Prism"),
    tape = share("Tape");
  const pulses = fx && emphasis ? events(cues, i, t) : [];
  for (const e of pulses) e.strength *= intensity;
  const feel = mood(pulses);
  const accentHit = impactAt(pulses, q.impact || impact);
  if (/Burst|Blast|Shock|Shatter|Punch/.test(accentHit?.kind))
    feel.kick += accentHit.amount * 1.5;
  if (accentHit?.kind === "Iris") feel.pull += accentHit.amount * 0.56;
  if (quiet) feel.kick = feel.shake = feel.pull = 0;
  const power = Math.min(1, feel.kick);
  // Long stretches without lyrics clear the old lines and fill the screen.
  const gap = fill && fx && intensity ? interludeAt(cues, duration, t) : null;
  const rest0 = gap ? 1 - gap.level : 1;
  const vcr = tape > 0 || feel.tape > 0.02 ? tracking(t) : null;
  const wear = mix(feel.tape * 0.55, 1, tape);
  const split =
    feel.split +
    prism * (4 + power * 9) +
    tape * (2.6 + (vcr?.burst ?? 0) * 9) +
    (1 - prism - tape) * wear * 2.2;
  const flare = fx ? Math.min(1, hit + tension * 0.7 + power * 0.6) : 0;
  const colors = [...palette.slice(0, 3), "#fff2e9"].map((c) =>
    pulses.length ? grade(c, feel) : c,
  );
  // Move through a shared text plane. The next baseline arrives at the vocal onset.
  const window = travel(cues, i, end, beat);
  const slide = next ? ease(1 - (end - t) / window) : 0;
  const arc = Math.sin(slide * Math.PI);
  const x = mix(frame.x, -356, slide);
  // Four beats a swing, or eight when those would come too fast.
  const time = { t, beat, phase };
  time.bar = (t - grid.origin) / (beat * (beat < 0.45 ? 2 : 1));
  const here = pose(motion, {
    ...time,
    i,
    age,
    length: end - q.t,
    wi: frame.wi,
  });
  const there = slide
    ? pose(next?.motion || motionAt(movement, i + 1, breaks), {
        ...time,
        i: i + 1,
        age: 0,
        length: (cues[i + 2]?.t ?? duration) - end,
      })
    : here;
  const at = (k) => mix(here[k], there[k], slide);
  const tilt = intensity * at("tilt") + tension * 0.13;
  const zoom =
    at("zoom") +
    (1 - slide) *
      (0.105 * hit + (snap && accent ? 0.07 * Math.exp(-phase * 12) : 0)) +
    0.12 * tension -
    arc * at("arc") -
    (i === cues.length - 1 ? 0.12 * ease(age / 1.5) : 0);
  const step = 238;
  const rest = quiet
    ? 0
    : Math.sin(Math.PI * clamp(age / Math.max(0.1, end - q.t)));
  const wide = i % 4 === 3 && i > 1 ? rest * 0.31 : 0;
  const scale =
    (viewHeight < 850 ? 0.83 : 1) *
    Math.max(
      0.43,
      (1 + (zoom - 1 - wide + 0.015 * Math.sin(t * 1.9)) * intensity) *
        key.zoom *
        (1 + 0.052 * feel.kick) *
        (1 - 0.15 * feel.pull),
    );

  const angle = tilt + 0.055 * arc + feel.shake * 0.021 * Math.sin(t * 47);
  const desiredX =
    540 +
    key.x +
    intensity * at("x") +
    Math.sin(t * 139) * tension * 11 +
    (vcr?.jitter ?? 0) * wear +
    feel.shake * 26 * Math.sin(t * 61 + 1);
  const desiredY =
    940 +
    key.y +
    intensity * (at("y") + rest * 66 * Math.sin(i * 2.35)) +
    feel.shake * 20 * Math.sin(t * 53);
  // Keep the moving caret in frame, even on wide crops with strong keyframes.
  const caret = mix(frame.x + 78 * frame.position + 6, -350, slide);
  const px = Math.min(
    975 - Math.cos(angle) * scale * caret,
    Math.max(84 - Math.cos(angle) * scale * caret, desiredX),
  );
  const py =
    960 +
    Math.max(-viewHeight * 0.18, Math.min(viewHeight * 0.18, desiredY - 960));
  const tiltOf = motion === "Macro Track" || quiet ? 0 : here.tilt;
  const ed =
    view === "3D Editor"
      ? editorView({
          cues,
          i,
          t,
          end,
          slide,
          frame,
          viewHeight,
          title,
          motion,
          intensity,
          tokensOf: (k) => format(cues[k], lang(k), syntax, k),
          langOf: lang,
          paletteOf: (k) => paletteAt(theme, k, fixed),
          tilt:
            intensity * tiltOf * 0.6 +
            tension * 0.13 +
            feel.shake * 0.021 * Math.sin(t * 47),
          zoom:
            key.zoom *
            (tiltOf || motion !== "Macro Track"
              ? 1 + (at("zoom") - 1) * 0.55 * intensity
              : 1) *
            (1 + 0.045 * hit + 0.052 * feel.kick) *
            (1 - 0.15 * feel.pull),
          x:
            key.x +
            intensity * at("x") * 0.5 +
            Math.sin(t * 139) * tension * 11 +
            (vcr?.jitter ?? 0) * wear +
            feel.shake * 26 * Math.sin(t * 61 + 1),
          y:
            key.y +
            intensity * at("y") * 0.5 +
            feel.shake * 20 * Math.sin(t * 53),
        })
      : null;
  // Where a place in line k is on screen, for whatever follows the cursor.
  const locate = ed
    ? ed.locate
    : (k, row, col) => {
        const u = scale * (x + 78 * col),
          v = -scale * (i - k + slide) * step;
        return {
          x: px + Math.cos(angle) * u - Math.sin(angle) * v,
          y: py + Math.sin(angle) * u + Math.cos(angle) * v,
          s: scale,
        };
      };
  const tip = ed
    ? ed.tip
    : {
        x: px + Math.cos(angle) * scale * caret,
        y: py + Math.sin(angle) * scale * caret,
        s: scale,
      };
  const bg = g.createLinearGradient(0, 0, 800, 1920);
  // The room takes on the feeling too, far below the brightness of the type.
  const room = (c) => {
    c = tint(c, "#06131f", feel.cold * 0.6);
    c = tint(c, "#2b0710", feel.red * 0.75);
    c = tint(c, "#2a1016", feel.rose * 0.45);
    c = tint(c, "#2c2118", feel.faded * 0.65);
    c = tint(c, "#24160d", feel.warm * 0.5);
    return tint(c, "#020306", feel.hush * 0.85);
  };
  bg.addColorStop(0, room(palette[3]));
  bg.addColorStop(0.55, room("#100c12"));
  bg.addColorStop(1, room("#040509"));
  g.fillStyle = bg;
  g.fillRect(0, 0, 1080, 1920);
  setting(g, world, t, viewHeight, palette, i, title, custom);
  g.save();
  g.globalAlpha = Math.min(1, intensity);
  if (intensity) {
    scenes((name, colors) => atmosphere(g, t, name, colors, feel.hush));
    for (const [name, tones, level] of looks) {
      g.save();
      g.globalAlpha *= level;
      air(g, name, t, viewHeight, tones);
      g.restore();
    }
  }
  g.restore();
  // Snow, rain, fire and the like fall behind the words, a little in front.
  const beatHit = Math.max(hit, 0.5 * Math.exp((-phase / beat) * 5));
  const air2 = {
    t,
    top: 960 - viewHeight / 2,
    h: viewHeight,
    dense: Math.max(0.4, viewHeight / 1920),
    level: Math.min(1, intensity * 1.2),
    palette,
    hit: quiet ? 0 : beatHit,
    beat: (t - grid.origin) / beat,
    beatLength: beat,
  };
  weather(g, sky, { ...air2, front: false }, i, settle);
  for (const pulse of pulses) {
    // Matter leaves from where the word was sung. Once the line moves on, the
    // anchor stays in the room instead of racing off with the text plane.
    const k = pulse.line,
      line = cues[k],
      until = cues[k + 1]?.t ?? duration;
    const parts = format(line, lang(k), syntax, k);
    const still = Math.min(
      t,
      until - (cues[k + 1] ? travel(cues, k, until, beat) : 0),
    );
    const before = camera(
      line,
      Math.max(line.t, still),
      until,
      lang(k),
      syntax,
      k,
    ).x;
    const token = parts[pulse.word];
    if (!token) continue;
    const prefix =
      parts
        .slice(0, pulse.word)
        .map((p) => p.lead + p.value + p.tail)
        .join("") + token.lead;
    const at0 = before + 78 * Array.from(prefix.split("\n").at(-1)).length;
    const span = Array.from(token.value).length * 78;
    const rise = (i - k + slide) * step * 0.55;
    const place = (x) => px + x * scale * Math.cos(angle);
    const mid = at0 + span / 2;
    const spot = ed && k <= i ? ed.word(k, pulse.word) : null;
    emotionLayer(
      g,
      pulse,
      spot
        ? { ...spot, text: line.text.match(/\S+/gu)?.[pulse.word] ?? "" }
        : {
            x: place(mid),
            y: py + mid * scale * Math.sin(angle) - rise,
            left: place(at0),
            right: place(at0 + span),
            text: line.text.match(/\S+/gu)?.[pulse.word] ?? "",
          },
      paletteAt(theme, k, fixed),
    );
  }
  if (pulses.length && !ed) {
    const shield = Math.max(...pulses.map((e) => e.env * e.strength));
    const mask = g.createLinearGradient(0, 750, 0, 1130);
    mask.addColorStop(0, "#09081000");
    mask.addColorStop(0.5, "#0908107a");
    mask.addColorStop(1, "#09081000");
    g.save();
    g.globalAlpha = Math.min(1, shield * 1.4);
    g.fillStyle = mask;
    g.fillRect(0, 750, 1080, 380);
    g.restore();
  }
  interlude(g, gap, t, {
    sound,
    grid,
    palette,
    viewHeight,
    cues,
    title,
    kind,
    amount: Math.min(1, intensity * 1.2),
  });
  // Particles and light around the cursor. A song's own past places them.
  const follow = {
    ...air2,
    ...tip,
    i,
    a: rest0 * Math.min(1, intensity * 1.15) * (gap ? 1 - gap.level : 1),
    ink: ed ? ed.color : colors[(frame.wi + 2) % 3],
    hit: quiet ? 0 : Math.max(beatHit, Math.exp(-frame.elapsed * 7)),
  };
  if (lamp !== "Spotlight") light(g, lamp, follow);
  let wake;
  if (tail !== "None" && intensity) {
    // Where the cursor was at an earlier moment.
    const seen = new Map();
    const find = (te) => {
      const k = Math.max(0, current(cues, te)),
        c = cues[k];
      if (te < c.t || k < i - 3) return null;
      const id = Math.round(te * 1000);
      if (seen.has(id)) return seen.get(id);
      const stop = cues[k + 1]?.t ?? duration,
        f = typed(c, te, stop, lang(k), syntax, k),
        w = c.words?.[f.wi];
      const last = Math.min(w?.end ?? stop, c.words?.[f.wi + 1]?.start ?? stop);
      const spot = {
        ...locate(k, f.row, f.position),
        ink: ed ? ed.inkAt(k, f.wi) : colors[(f.wi + 2) % 3],
        still: !f.parts.length || te > last + 0.05,
      };
      seen.set(id, spot);
      return spot;
    };
    const landed = [];
    for (let k = i; k >= Math.max(0, i - 2); k--)
      for (const w of cues[k].words ?? [])
        if (w.start <= t && t - w.start < 2.4) landed.push(w.start);
    wake = (front) =>
      trail(g, tail, {
        front,
        t,
        i,
        tip,
        ink: follow.ink,
        find,
        landed: landed.slice(-9),
        hit: follow.hit,
        level: follow.a,
      });
  }
  wake?.(false);
  if (ed) {
    ed.paint(g, {
      alpha: rest0 * (q.stop && t >= q.stop ? 0 : 1),
      flare,
      pulses,
      split,
      glow: fx ? Math.min(1.2, intensity) : 0,
    });
    ed.caret(g, rest0, flare);
  } else {
    g.save();
    g.translate(px, py);
    g.rotate(angle);
    g.scale(scale, scale);
    const glow = g.createLinearGradient(-900, 0, 900, 0);
    glow.addColorStop(0, "#ff431900");
    glow.addColorStop(
      0.55,
      "rgba(255,67,22," +
        (0.1 + flare * 0.45) * (1 - 0.8 * Math.max(feel.hush, feel.cold)) +
        ")",
    );
    glow.addColorStop(1, "#ff990000");
    g.fillStyle = glow;
    g.globalAlpha = rest0;
    g.fillRect(-1000, -88, 2000, 176);
    g.globalAlpha = 1;
    g.font = '500 130px "IBM Plex Mono"';
    g.textBaseline = "middle";
    for (let k = Math.max(0, i - 4); k <= i; k++) {
      const depth = i - k + slide,
        y = -depth * step;
      const parts =
        k === i
          ? frame.parts
          : format(cues[k], lang(k), syntax, k).flatMap((p) => [
              [3, p.lead],
              [p.role, p.value],
              [3, p.tail],
            ]);
      let cursor;
      const kept =
        !gap || k > gap.after ? 1 : q.stop && t >= q.stop ? 0 : gap.kept;
      if (depth > 0 && kept > 0.004) {
        // Sample the text plane at lower resolution for optical falloff.
        if (!softLayer) {
          softLayer = document.createElement("canvas");
          softLayer.width = 400;
          softLayer.height = 44;
        }
        const b = softLayer.getContext("2d");
        b.clearRect(0, 0, 400, 44);
        b.save();
        b.scale(0.2, 0.2);
        b.font = g.font;
        b.textBaseline = "middle";
        ink(
          b,
          rowsOf(parts).findLast((line) =>
            line.some(([, str]) => /[\p{L}\p{N}]/u.test(str)),
          ) || parts,
          x + 1000,
          110,
          colors,
          0,
        );
        b.restore();
        g.save();
        g.globalAlpha = (kept * ease(depth)) / (1 + 1.8 * depth);
        g.drawImage(softLayer, -1000, y - 110, 2000, 220);
        g.restore();
      }
      if (k === i) {
        g.save();
        g.globalAlpha = kept * (1 - ease(depth));
        // A frightened line loses signal for a few frames at a time.
        if (feel.flicker > 0.02) {
          const f = Math.floor(t * 12);
          g.globalAlpha *=
            1 - feel.flicker * (hash(f * 97 + 5) < 0.16 ? 0.5 : 0.14 * hash(f));
        }
        if (feel.hush) g.globalAlpha *= 1 - 0.28 * feel.hush;
        cursor = x;
        const lines = rowsOf(parts);
        if (lines.length > 1) {
          const tail = parts.at(-1)[1].includes("\n") ? lines.pop() : null;
          for (
            let h = Math.max(0, lines.length - 3);
            h < lines.length - 1;
            h++
          ) {
            const text = lines[h].map((v) => v[1]).join("");
            g.save();
            const titleOverlap =
              intro === "Title" && viewHeight < 850 && t - rangeStart < 1.25;
            g.globalAlpha *=
              0.75 * (titleOverlap ? ease((t - rangeStart - 0.6) / 0.65) : 1);
            g.fillStyle = colors[2];
            g.font = '500 70px "IBM Plex Mono"';
            g.fillText(text, -372, y - (lines.length - h - 1) * 149, 764);
            g.restore();
          }
          // Preserve word highlights inside a block or custom template.
          let remaining = lines
            .at(-1)
            .map((v) => v[1])
            .join("").length;
          const row = [];
          for (
            let j = parts.length - 1 - (tail ? 1 : 0);
            j >= 0 && remaining > 0;
            j--
          ) {
            const [role, s] = parts[j],
              piece = s.slice(-remaining);
            row.unshift([role, piece, Math.floor(j / 3)]);
            remaining -= piece.length;
          }
          for (const [role, piece, index] of row) {
            const e = pulses.find((e) => e.line === i && e.word === index);
            cursor = e
              ? inkWord(g, [[role, piece]], cursor, y, colors, e, split, kept)
              : ink(g, [[role, piece]], cursor, y, colors, split);
          }
          if (tail) ink(g, tail, -372, y + 166, colors, 0);
        } else
          for (let j = 0; j < parts.length; j += 3) {
            const word = parts.slice(j, j + 3),
              e = pulses.find((e) => e.line === i && e.word === j / 3);
            cursor = e
              ? inkWord(g, word, cursor, y, colors, e, split, kept)
              : ink(g, word, cursor, y, colors, split);
          }
        if (
          hints &&
          age >= 0 &&
          frame.elapsed < 0.35 &&
          frame.parts.length &&
          q.words[frame.wi]?.end - q.words[frame.wi]?.start > 0.5
        ) {
          const token = format(q, lang(i), syntax, i)[frame.wi]?.value || "";
          const shown = frame.parts.at(-2)?.[1] || "";
          if (token.length > shown.length) {
            g.globalAlpha = 0.28;
            g.fillStyle = colors[1];
            g.fillText(token.slice(shown.length), cursor + 54, y);
          }
        }
        g.restore();
      }
      if (k === i) {
        g.save();
        const cx = mix(cursor + 6 - (x - frame.x), -350, slide);
        g.shadowColor = "#ff3616";
        g.shadowBlur = fx ? (48 + flare * 54) * (1 - 0.6 * feel.hush) : 0;
        g.fillStyle = "#ff352b";
        g.globalAlpha = rest0 * (0.9 + 0.1 * Math.cos(t * 11));
        g.fillRect(cx, -74, 43, 148);
        if (flare > 0.08) {
          g.globalAlpha = rest0 * flare;
          g.fillRect(cx - 430, -2, 860, 4);
        }
        g.restore();
      }
    }
    g.restore();
  }
  wake?.(true);
  if (lamp === "Spotlight") light(g, lamp, follow);
  weather(g, sky, { ...air2, front: true }, i, settle);
  scenes((name, colors) => foreground(g, t, name, colors, feel.hush));
  if (feel.flicker > 0.02) {
    // Displaced scan strips. Narrow, brief and never across the whole frame.
    const f = Math.floor(t * 12);
    for (let j = 0; j < 5; j++) {
      const r = (k) => hash(f * 131 + j * 17 + k);
      if (r(1) > feel.flicker * 0.55) continue;
      const h = 6 + r(2) * 46,
        y = 640 + r(3) * 560;
      g.drawImage(g.canvas, 0, y, 1080, h, (r(4) - 0.5) * 70, y, 1080, h);
    }
  }
  if (fx) {
    g.save();
    g.scale(2, 2);
    g.translate(-Math.floor(t * 24) % 180, (-Math.floor(t * 24) * 37) % 180);
    g.globalAlpha = mix(0.035, 0.093, wear);
    g.fillStyle = g.createPattern(grain(), "repeat");
    g.fillRect(0, 0, 740, 1160);
    g.restore();
    if (vcr) tapeOverlay(g, vcr, wear);
    const shade = g.createRadialGradient(
      540,
      940,
      340 - 120 * feel.hush,
      540,
      940,
      1090 - 260 * feel.hush,
    );
    shade.addColorStop(0, "#00000000");
    shade.addColorStop(1, "rgba(0,0,0," + (0.66 + 0.26 * feel.hush) + ")");
    g.fillStyle = shade;
    g.fillRect(0, 0, 1080, 1920);
  }
  g.globalAlpha = 1;
  impactFrame(g, accentHit, viewHeight, colors[0]);
  if (fault && dt >= 0 && dt < 0.82) crashPanel(g, dt);
  g.save();
  if (q.stop && t >= q.stop && !gap?.level) {
    g.fillStyle = bg;
    g.fillRect(0, 0, 1080, 1920);
  } else if (age >= 0)
    consoleFX(
      g,
      q.trick,
      age - (q.delay || 0),
      q,
      cues[i - 1],
      colors[0],
      intensity * rest0,
    );
  // Finishes react to the caret, the beat and the words that land.
  finish(g, screen, t, viewHeight, intensity, {
    at: tip,
    hit: quiet
      ? 0
      : clamp(Math.max(hit, power, 0.5 * Math.exp((-phase / beat) * 5))),
    beat: (t - grid.origin) / beat,
  });
  const elapsed = t - rangeStart,
    left = rangeEnd - t;
  if (watermark) {
    g.font = '500 32px "IBM Plex Mono"';
    g.fillStyle = "#fff9";
    const y = Math.min(1200, 960 + viewHeight * 0.39);
    g.fillText("NV / Nullverse", 74, y);
    // The maker sits centered under the word "Nullverse".
    const before = g.measureText("NV / ").width,
      name = g.measureText("Nullverse").width;
    g.save();
    g.textAlign = "center";
    g.font = '500 22px "IBM Plex Mono"';
    g.fillText("by Cardin Ia", 74 + before + name / 2, y + 31);
    g.restore();
  }
  if (intro === "Title" && elapsed < 1.25) {
    // Keep the first syllable clear even if there is no instrumental intro.
    const gap = cues[0].t - rangeStart,
      wideTitle = viewHeight < 850,
      offset = gap < 1.25 ? -Math.min(455, viewHeight * 0.31) : 0;
    g.globalAlpha = 1 - ease((elapsed - 0.6) / 0.65);
    g.translate(540, 960 + offset - 20 * ease(elapsed / 1.25));
    if (wideTitle) g.scale(0.68, 0.68);
    g.rotate(-0.05);
    g.fillStyle = "#06060be8";
    g.beginPath();
    g.roundRect(-477, wideTitle ? -76 : -128, 954, wideTitle ? 128 : 184, 15);
    g.fill();
    g.font = '500 40px "IBM Plex Mono"';
    g.fillStyle = colors[0];
    if (!wideTitle) g.fillText("> nowPlaying(", -442, -72);
    g.font = '500 80px "IBM Plex Mono"';
    g.fillStyle = colors[3];
    const text = title || "Untitled";
    g.fillText(text, -442, 20, 824);
    g.fillStyle = "#ff3956";
    g.fillRect(-424 + Math.min(g.measureText(text).width, 824), -44, 34, 75);
  }
  if (ending === "Crash" && left < 0.82) crashPanel(g, 0.82 - left);
  if (ending === "Shutdown" && left < 1.35)
    consoleFX(g, "Terminal Shutdown", 1.35 - left, q, null, colors[0], 1);
  if (
    (intro === "Fade" && elapsed < 0.7) ||
    (ending === "Fade" && left < 0.8)
  ) {
    g.fillStyle = "#06060a";
    g.globalAlpha =
      1 -
      ease(
        Math.min(
          intro === "Fade" ? elapsed / 0.7 : 1,
          ending === "Fade" ? left / 0.8 : 1,
        ),
      );
    g.fillRect(0, 0, 1080, 1920);
  }
  g.restore();
}

let master, loopFrame;
export function draw(canvas, t, state) {
  if (state.record?.on) return void drawRecord(canvas, t, state);
  if (!master) {
    master = document.createElement("canvas");
    master.width = 1080;
    master.height = 1920;
  }
  const dest = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height,
    sh = Math.min(1920, (1080 * h) / w);
  const copy = (src) =>
    dest.drawImage(src, 0, (1920 - sh) / 2, 1080, sh, 0, 0, w, h);
  state = { ...state, viewHeight: sh };
  portrait(master, t, state);
  copy(master);
  const left = (state.rangeEnd ?? state.duration) - t;
  if (state.ending === "Loop" && left >= 0 && left < 0.45) {
    loopFrame ??= master.cloneNode();
    portrait(loopFrame, state.rangeStart || 0, { ...state, ending: "None" });
    dest.globalAlpha = 1 - ease(left / 0.45);
    copy(loopFrame);
    dest.globalAlpha = 1;
  }
}
