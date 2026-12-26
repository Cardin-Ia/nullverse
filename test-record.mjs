// Checks for Record mode: every entry in every list draws, the same moment always
// gives the same picture, and settings survive files and links.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { styles } from "./syntax.js";

// A canvas that writes down what it is told instead of painting it.
const ink = createHash.bind(null, "sha1");
let count = 0;
class Matrix {
  constructor(m = [1, 0, 0, 1, 0, 0]) {
    [this.a, this.b, this.c, this.d, this.e, this.f] = m;
  }
}
function context(canvas) {
  const values = {},
    tell = (...a) => canvas.log.push(a.map(plain).join(","));
  const plain = (v) => {
    if (typeof v === "number") {
      assert.ok(Number.isFinite(v), `a canvas was given ${v}`);
      return Math.round(v * 1e3) / 1e3;
    }
    return v && typeof v === "object"
      ? v.log
        ? "canvas" + v.width + "x" + v.height
        : Array.isArray(v)
          ? v.map(plain).join(" ")
          : (v.id ?? "object")
      : String(v);
  };
  const stops = (...a) => ({
    id: "gradient " + a.map(plain).join(" "),
    addColorStop(at, color) {
      assert.ok(at >= 0 && at <= 1, "a gradient stop outside 0 to 1");
      assert.ok(!/NaN|undefined/.test(color), "a broken color: " + color);
      this.id += plain(at) + color;
    },
  });
  const known = {
    canvas,
    getContextAttributes: () => ({}),
    measureText: (s) => ({
      width:
        String(s).length *
        0.6 *
        (parseFloat(/([\d.]+)px/.exec(values.font ?? "10px")?.[1]) || 10),
      actualBoundingBoxAscent: 8,
      actualBoundingBoxDescent: 2,
    }),
    createLinearGradient: stops,
    createRadialGradient: stops,
    createConicGradient: stops,
    createPattern: () => ({ id: "pattern", setTransform() {} }),
    getTransform: () => new Matrix(),
    getImageData: (x, y, w, h) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4).fill(120),
    }),
    createImageData: (w, h) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    }),
    putImageData() {},
    isPointInPath: () => false,
  };
  return new Proxy(known, {
    get: (o, k) =>
      k in o
        ? o[k]
        : k in values
          ? values[k]
          : canPaint.has(k)
            ? (...a) => (count++, tell(k, ...a))
            : undefined,
    set: (o, k, v) => {
      assert.ok(
        !/NaN|undefined/.test(String(v?.id ?? v)),
        `${String(k)} was set to ${v}`,
      );
      values[k] = v;
      tell(k, v);
      return true;
    },
  });
}
const canPaint = new Set(
  `save restore scale rotate translate transform setTransform resetTransform clearRect fillRect strokeRect
  beginPath closePath moveTo lineTo bezierCurveTo quadraticCurveTo arc arcTo ellipse rect roundRect fill stroke
  clip fillText strokeText drawImage setLineDash`.split(/\s+/),
);
class Canvas {
  constructor(w = 300, h = 150) {
    Object.assign(this, { width: w, height: h, log: [] });
  }
  getContext() {
    return (this.g ??= context(this));
  }
}
globalThis.document ??= {
  createElement: () => new Canvas(),
  fonts: { check: () => true },
};
globalThis.OffscreenCanvas ??= Canvas;
globalThis.Path2D ??= class {
  constructor() {
    this.id = "path";
    for (const k of canPaint) this[k] = () => {};
    this.addPath = () => {};
  }
};
globalThis.DOMMatrix ??= Matrix;
globalThis.Image ??= class {};

const { drawRecord, reading, best } = await import("./record/stage.js");
const { list, sets } = await import("./record/sets/index.js");
const { backdrops } = await import("./record/backdrops.js");
const { records, bodies, arms } = await import("./record/vinyl.js");
const { skies } = await import("./record/weathering.js");
const { effects } = await import("./record/effects.js");
const { things } = await import("./record/objects.js");
const { triggers } = await import("./record/triggers.js");
const { cameraNames } = await import("./record/camera.js");
const { lyricModes, fileName } = await import("./record/words.js");
const { moods, remember, resolve } = await import("./record/director.js");
const { clean, slim, defaults, single, many, choices, themes } =
  await import("./record/settings.js");
const { palettes } = await import("./colors.js");
const { languages } = await import("./looks.js");
const { toHash, fromHash, pack, unpack } = await import("./sharelink.js");

// ---- Two made-up recordings: a hard dance track and a quiet one with no drums.
const rate = 8000;
function recording(seconds, voice) {
  const data = new Float32Array(seconds * rate);
  for (let i = 0; i < data.length; i++) data[i] = voice(i / rate, i);
  return {
    sampleRate: rate,
    duration: seconds,
    length: data.length,
    numberOfChannels: 1,
    getChannelData: () => data,
  };
}
const beat = 60 / 128,
  spans = [
    [0, 0.05],
    [15, 0.3],
    [22.5, 0.5],
    [30, 1],
    [45, 0.12],
    [52.5, 0.55],
    [60, 1],
    [75, 0.06],
    [82, 0],
  ];
const loudAt = (t) => spans.findLast(([from]) => t >= from)[1];
const dance = recording(82, (t, i) => {
    const g = loudAt(t),
      since = t % beat,
      kick =
        g > 0.25
          ? Math.sin(2 * Math.PI * 55 * since) * Math.exp(-since * 14)
          : 0,
      half = (t + beat / 2) % beat;
    return (
      g *
      (0.7 * kick +
        0.12 * Math.sin(2 * Math.PI * 440 * t) +
        0.18 * (((i * 7919) % 200) / 100 - 1) * Math.exp(-half * 40))
    );
  }),
  quiet = recording(
    60,
    (t) =>
      0.12 *
      Math.sin(Math.PI * Math.min(1, t / 60)) *
      (Math.sin(2 * Math.PI * 220 * t) + 0.5 * Math.sin(2 * Math.PI * 330 * t)),
  );
const lines = (l) => l.map(([t, text]) => ({ t, text }));
const party = {
    sound: dance,
    duration: 82,
    grid: { bpm: 128, origin: 0 },
    title: "Hands Up.mp3",
    palette: palettes.Rose,
    cues: lines([
      [15, "Neon in the dark we are electric"],
      [22.5, "Turn it up"],
      [30, "Jump jump all night long"],
      [34, "Dance until the sunrise"],
      [38, "Jump jump all night long"],
      [45, "Breathe with me"],
      [60, "Jump jump all night long"],
      [66, "Dance until the sunrise"],
    ]),
  },
  sorrow = {
    sound: quiet,
    duration: 60,
    grid: { bpm: 66, origin: 0 },
    title: "Empty Chair",
    palette: palettes.Rose,
    cues: lines([
      [4, "I sit alone in this empty room"],
      [12, "Rain on the window and you are gone"],
      [20, "I cry every night since you left"],
      [30, "I miss you when the lights go low"],
      [44, "Nobody is coming home"],
    ]),
  };
const draw = (song, t, record = {}, w = 180, h = 320, extra = {}) => {
  const c = new Canvas(w, h);
  const S = drawRecord(c, t, {
    ...song,
    record: { on: true, ...record },
    ...extra,
  });
  return {
    S,
    sum: ink().update(c.log.join("\n")).digest("hex"),
    calls: c.log.length,
  };
};

const alike = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));

// ---- Every entry says what it is and when the Auto Director should want it.
const lists = { backdrops, records, bodies, arms, skies, effects, things };
for (const [where, entries] of Object.entries(lists))
  for (const [name, e] of Object.entries(entries)) {
    assert.ok(e.note?.length > 3, `${where}: ${name} needs a note`);
    if (name === "None") continue;
    for (const m of (e.fits ?? "").split(" ").filter(Boolean))
      assert.ok(m in moods, `${where}: ${name} fits an unknown mood, ${m}`);
  }
assert.equal(list.length, 18);
assert.equal(Object.keys(sets).length, 18);
for (const s of list) {
  assert.ok(
    s.note && (s.words || s.sure) && s.hand && (s.fits || s.own),
    `${s.name} is missing its description`,
  );
  for (const b of s.backdrops)
    assert.ok(b in backdrops, `${s.name} asks for ${b}`);
}
assert.equal(new Set(list.map((s) => s.hand + s.note)).size, 18);
for (const [name, x] of Object.entries(triggers)) {
  assert.equal(x.time.length, 3, name);
  assert.ok(x.says && (x.words || x.from.length), name);
}

// ---- Everything draws, with real numbers only.
for (const s of list)
  for (const t of [1, 33, 80])
    assert.ok(draw(party, t, { fixed: { set: s.name } }).calls > 200, s.name);
for (const k in single)
  for (const v of single[k]) {
    if (k === "set") continue;
    const colors =
      v === "Custom" ? ["#112233", "#445566", "#778899", "#aabbcc"] : null;
    draw(party, 33, { fixed: { [k]: v }, colors });
  }
for (const k in many)
  for (const v of many[k]) draw(party, 33, { fixed: { [k]: [v] } });
for (const mode in lyricModes)
  for (const [w, h] of [
    [180, 320],
    [320, 180],
    [240, 240],
    [240, 300],
  ])
    draw(party, 34, { lyrics: mode, title: true, cover: true }, w, h);
for (const lang of languages) draw(party, 34, { lang });
for (const style of [...styles, "Mixed"]) draw(party, 34, { style });
// Songs with no words, no sound, or neither still play.
for (const s of [
  { ...party, cues: [] },
  { ...party, sound: null },
  { ...party, sound: null, cues: [] },
  { ...party, duration: 3, cues: [], sound: null },
])
  for (const t of [0, 1, s.duration / 2, s.duration]) draw(s, t);

// ---- The same moment is the same picture, whatever was drawn before it.
{
  const first = draw(party, 33.4).sum;
  for (const t of [70, 2, 45.1, 33.3]) draw(party, t);
  assert.equal(draw(party, 33.4).sum, first);
  assert.notEqual(draw(party, 33.9).sum, first);
  // A copy of the song, as after closing and opening it, gives the same picks.
  const copy = {
    ...party,
    sound: { ...dance },
    cues: structuredClone(party.cues),
  };
  assert.equal(draw(copy, 33.4).sum, first);
  alike(
    reading({ ...copy, record: {} }).pick,
    reading({ ...party, record: {} }).pick,
  );
}

// ---- The story: empty at the start, full at the peak, home at the end.
{
  const start = draw(party, 0.5).S,
    drop = draw(party, 33).S,
    rest = draw(party, 48).S,
    end = draw(party, 81.5).S;
  assert.equal(start.s, 0);
  assert.equal(end.s, 1);
  assert.ok(end.arrived > 0.9 && end.asleep > 0.5);
  assert.equal(drop.part.type, "drop");
  assert.ok(drop.level > rest.level + 0.3 && drop.level > start.level + 0.3);
  let last = 0;
  for (let t = 0; t <= 82; t += 0.25) {
    const { s } = draw(party, t, { lyrics: "Hidden" }, 60, 60).S;
    assert.ok(s >= last, "the traveller never goes backward");
    last = s;
  }
  const { song } = reading({ ...party, record: {} });
  // One turn takes as many beats as chosen, give or take the camera's drift.
  const turn = (t, spin) =>
    draw(
      party,
      t,
      { spin, lyrics: "Hidden", fixed: { camera: "Steady" } },
      60,
      60,
    ).S.v.turn;
  for (const [spin, took] of [
    ["32 beats", 32 * beat],
    ["16 beats", 16 * beat],
    ["64 beats", 64 * beat],
    ["33⅓ rpm", 1.8],
  ])
    assert.ok(
      Math.abs(turn(30, spin) - turn(30 + took, spin) - 2 * Math.PI) < 0.3,
      spin,
    );
  assert.ok(song.kicks.length > 60);
  const on = [31, 32, 33, 34].map((b) => Math.round(b / beat) * beat);
  for (const t of on)
    assert.ok(
      song.kick(t + 0.03) > 2 * song.kick(t + beat * 0.8),
      "a kick at " + t,
    );
  const m = best({ ...party, record: {} });
  assert.ok(m > 25 && m < 82);
}

// ---- The Auto Director.
{
  const pick = (song, record = {}, more = {}) =>
    reading({ ...song, ...more, record: { on: true, ...record } }).pick;
  const a = pick(party),
    b = pick(sorrow);
  assert.notEqual(a.set, b.set);
  assert.ok(a.punch > b.punch + 0.4 && a.glow > b.glow);
  assert.ok(a.effects.length > b.effects.length);
  assert.ok(["Party", "Hype"].includes(a.mood) && b.mood === "Sad");
  assert.equal(b.weather, "Rain");
  for (const p of [a, b]) assert.match(p.why, /^[A-Z].+, because .+\.$/);
  // Shuffle moves on, and the same number always lands on the same answer.
  const seen = new Set(
    [0, 1, 2, 3, 4].map((seed) => pick(party, { seed }).set),
  );
  assert.ok(seen.size >= 4);
  alike(
    pick(party, { seed: 3 }),
    pick({ ...party, sound: { ...dance } }, { seed: 3 }),
  );
  // What is locked stays, through any shuffle.
  for (const seed of [0, 5, 9]) {
    const p = pick(party, {
      seed,
      fixed: {
        set: "Ocean",
        weather: "Snow",
        effects: ["Hearts"].filter((e) => e in effects),
      },
    });
    assert.equal(p.set, "Ocean");
    assert.equal(p.weather, "Snow");
    assert.ok(p.parts.every((x) => x.weather === "Snow"));
  }
  assert.equal(
    pick({
      ...party,
      cues: lines([
        [5, "Merry Christmas, Santa is here"],
        [20, "Jingle bells in the snow"],
      ]),
    }).set,
    "Christmas Wonderland",
  );
  // A saved project keeps its picks even if the lists change later.
  const want = clean({ on: true, seed: 2 }),
    state = { ...party, record: want },
    p = reading(state).pick,
    kept = clean({ ...want, kept: remember(want, state, p) });
  assert.ok(kept.kept);
  const again = reading({ ...party, record: kept }).pick;
  for (const k of choices) assert.deepEqual(again[k], p[k], k);
}

// ---- Settings: a round trip, and nothing from a stranger's file gets through.
{
  assert.equal(slim(clean(null)), null);
  assert.equal(slim(clean({})), null);
  const full = clean({
    on: true,
    seed: 7,
    lyrics: "Captions",
    lang: "Ruby",
    style: "Mixed",
    spin: "33⅓ rpm",
    strength: 0.75,
    title: true,
    cover: true,
    type: false,
    colors: ["#112233", "#445566", "#778899", "#AABBCC"],
    fixed: {
      set: "Ocean",
      theme: "Custom",
      weather: "Fog",
      effects: ["Lasers", "Strobe"],
      objects: [],
    },
  });
  assert.deepEqual(clean(slim(full)), full);
  assert.deepEqual(clean(JSON.parse(JSON.stringify(slim(full)))), full);
  assert.equal(full.colors[3], "#aabbcc");
  assert.deepEqual(full.fixed.objects, []);
  for (const bad of [
    5,
    "on",
    [],
    { on: 1 },
    { fixed: 3 },
    {
      fixed: {
        set: "__proto__",
        weather: "<img>",
        effects: "Lasers",
        objects: ["constructor", 4],
      },
    },
    {
      seed: -1,
      strength: "9",
      lang: "PHP",
      style: 7,
      spin: "fast",
      lyrics: "toString",
    },
    { colors: ["red", "#1", 3, null], fixed: { theme: "Custom" } },
    { kept: { sig: "x", mood: "constructor" } },
  ]) {
    const c = clean(bad);
    assert.deepEqual(Object.keys(c).sort(), Object.keys(defaults).sort());
    assert.equal(c.on, false);
    assert.deepEqual({ ...c, fixed: {} }, { ...defaults, fixed: {} });
    assert.ok(!("set" in c.fixed) && !("theme" in c.fixed));
  }
  assert.equal(clean({ strength: 99 }).strength, 1.6);
  assert.ok(themes.includes("Cover") && cameraNames.includes("Mixed"));
}

// ---- Links and hosted shares carry it. Old ones are untouched.
{
  const options = {
    lang: ["JavaScript"],
    syntax: ["Mixed", ...styles],
    motion: ["Macro Track"],
    effects: ["Cinema"],
    theme: ["Auto"],
    syntaxes: styles,
    accents: [],
    view: ["Close-up"],
    atmosphere: [],
    finish: [],
    impact: [],
    aspect: ["9:16"],
  };
  const project = {
    title: "After",
    duration: 19,
    bpm: 120,
    origin: 0,
    lang: "JavaScript",
    syntax: "Mixed",
    motion: "Macro Track",
    effects: "Cinema",
    theme: "Auto",
    glow: true,
    crash: "0",
    demo: true,
    cues: [{ t: 1, text: "Hello there" }],
    direction: {
      writing: "Creative",
      intensity: 1,
      ending: "Off",
      intro: "Off",
      keys: [],
    },
  };
  const old = await fromHash(await toHash(project), options);
  assert.ok(!old.direction || !("record" in old.direction));
  const record = slim(
    clean({
      on: true,
      seed: 4,
      fixed: {
        set: "Sakura Garden",
        effects: ["Hearts"].filter((e) => e in effects),
      },
    }),
  );
  const back = await fromHash(
    await toHash({ ...project, direction: { ...project.direction, record } }),
    options,
  );
  assert.deepEqual(back.direction.record, record);
  const evil = await fromHash(
    await toHash({
      ...project,
      direction: {
        ...project.direction,
        record: { on: "yes", fixed: { set: "<script>" }, seed: 1e9 },
      },
    }),
    options,
  );
  assert.ok(!("record" in evil.direction));
  const wordless = { ...project, cues: [] };
  await assert.rejects(fromHash(await toHash(wordless), options));
  const played = await fromHash(
    await toHash({ ...wordless, direction: { ...project.direction, record } }),
    options,
  );
  assert.equal(played.cues.length, 0);
  const packed = await unpack(
    await pack(
      { ...project, demo: false, direction: { ...project.direction, record } },
      new Uint8Array([1, 2, 3]),
    ),
    options,
  );
  assert.deepEqual((packed.project ?? packed).direction.record, record);
}
assert.equal(
  fileName("After You've Gone.mp3", "Python"),
  "after_youve_gone.py",
);
console.log(
  `Record mode checks passed (${count.toLocaleString("en")} strokes)`,
);
