// Checks for the second edition of Record mode: the full world, words that turn
// into things, mixed effects, the Auto Director, moments and old projects.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Canvas, ink, strokes } from "./test-canvas.mjs";
import { songs } from "./fixtures-record.mjs";
import { styles } from "./syntax.js";

const { drawRecord, reading } = await import("./record/stage.js");
const { list } = await import("./record/sets/index.js");
const { worlds, canHave } = await import("./record/worlds.js");
const { heightOf, parse, worldOf } = await import("./record/world.js");
const { layoutNames, layoutOf } = await import("./record/layouts.js");
const { partsOf, modelFor } = await import("./record/things.js");
const { modelNames, modelOf, unpackModels } = await import("./record/mesh.js");
const { hasPicture, usePictures } = await import("./record/pictures.js");
const { allFx, isCalm, moreFx } = await import("./record/fx.js");
const { effects } = await import("./record/effects.js");
const { shows } = await import("./record/shows.js");
const { entryNames, finds, library } = await import("./record/lexicon.js");
const { remember2 } = await import("./record/read.js");
const { clean, fresh, slim } = await import("./record/settings.js");
const { skies } = await import("./record/weathering.js");
const { things } = await import("./record/objects.js");
const { palettes } = await import("./colors.js");
const { fromHash, toHash } = await import("./sharelink.js");

const file = readFileSync(new URL("./record/art/models.bin", import.meta.url));
unpackModels(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
usePictures(new Canvas(2048, 2048));

const cuesOf = (lines, every = 6) =>
  lines.map((text, i) => ({ t: 3 + i * every, text }));
const plain = {
  duration: 240,
  sound: null,
  grid: { bpm: 120, origin: 0 },
  title: "A Long Song",
  palette: palettes.Rose,
  cues: cuesOf(
    Array.from({ length: 38 }, (_, i) => `line number ${i} goes by`),
  ),
};
const draw = (t, record = {}, song = plain, w = 90, h = 160, extra = {}) => {
  const c = new Canvas(w, h);
  const S = drawRecord(c, t, {
    ...song,
    ...extra,
    record: { ...fresh, on: true, ...record },
  });
  // Soft light goes to the small canvas of the glow, so it is read on its own.
  const m = new Canvas(w, h);
  if (S.mist?.length) {
    const g = S.g;
    S.g = m.getContext("2d");
    S.g.globalAlpha = 1;
    S.g.globalCompositeOperation = "source-over";
    for (const f of S.mist) f();
    S.g = g;
  }
  const sum = ink().update([...c.log, "mist", ...m.log].join("\n"));
  return { S, log: c.log, sum: sum.digest("hex") };
};

// ---- What the lists promise.
assert.ok(list.length >= 34);
assert.ok(Object.keys(allFx).length >= 40);
assert.ok(Object.keys(moreFx).length >= 24);
assert.ok(entryNames.length >= 200, entryNames.length + " words");
for (const [n, e] of Object.entries(library)) {
  assert.ok(e.words.length && e.words[0], n + " has no words");
  assert.ok(
    e.pictures.length || e.models.length || e.wonders.length,
    n + " shows nothing",
  );
  // Pictures are for the menus only. On stage a word builds something, or the
  // light, the weather and the people answer.
  for (const p of e.pictures) assert.ok(hasPicture(p), `${n}: no picture ${p}`);
  for (const p of partsOf(e)) assert.ok(modelFor(p.name), `${n}: ${p.name}`);
  assert.ok(partsOf(e).length || e.wonders.length, n + " has no answer");
  for (const m of e.models) assert.ok(modelOf(m), `${n}: no model ${m}`);
  for (const w of e.wonders) assert.ok(w in shows, `${n}: no show ${w}`);
  assert.ok(e.pull >= 0 && e.pull <= 3, n);
}
assert.ok(modelNames().length > 100);

// ---- Nothing that draws a frame can reach the pictures.
{
  const seen = new Set(),
    walk = (url) => {
      if (seen.has(url.pathname)) return;
      seen.add(url.pathname);
      const text = readFileSync(url, "utf8");
      for (const [, from] of text.matchAll(
        /(?:from|import)\s*\(?\s*["'](\.[^"']+\.js)["']/g,
      ))
        walk(new URL(from, url));
    };
  for (const f of ["record/stage.js", "encode.js", "card.js"])
    walk(new URL(f, import.meta.url));
  assert.ok([...seen].some((f) => f.endsWith("/record/shows.js")));
  for (const f of seen) {
    assert.ok(!/\/pictures\.js$|\/icons\.js$/.test(f), "on stage: " + f);
    assert.ok(
      !/\p{Extended_Pictographic}/u.test(
        !f.includes("/record/") || f.endsWith("lexicon.js")
          ? ""
          : readFileSync(f, "utf8").replace(/[©®™♥]/g, ""),
      ),
      "a drawn emoji in " + f,
    );
  }
}

// ---- Plans: many kinds, none of them everywhere, and something large to know
// each set by.
{
  const kinds = {};
  for (const set of list) {
    const lay = layoutOf(set, 0),
      w = worldOf(set, 0, []);
    kinds[lay.kind] = (kinds[lay.kind] ?? 0) + 1;
    assert.equal(lay.set, set.name);
    assert.ok(layoutNames.includes(lay.kind));
    assert.ok(lay.plots.length >= 4, set.name + " has no room for words");
    const heroes = w.list.filter((o) => o.hero),
      mid = w.list
        .filter((o) => o.layer === "mid")
        .map(heightOf)
        .sort((a, b) => a - b),
      usual = mid[mid.length >> 1];
    const top = Math.max(...heroes.map(heightOf));
    assert.ok(heroes.length >= 1 && heroes.length <= 3, set.name);
    assert.ok(
      top >= 2 * usual,
      `${set.name}: ${top.toFixed(2)} beside ${usual.toFixed(2)}`,
    );
  }
  assert.ok(Object.keys(kinds).length >= 6, JSON.stringify(kinds));
  assert.ok(Math.max(...Object.values(kinds)) <= 8, JSON.stringify(kinds));
}
// ---- Every world: twelve kinds of things in three depths, six that move and
// listen, a desk with three to six things, weather it can not have.
for (const { name } of list) {
  const w = worlds[name];
  assert.ok(w, name + " has no world");
  const [tall, mid, small, movers] = ["tall", "mid", "small", "movers"].map(
    (k) => parse(w[k]),
  );
  for (const [k, x] of Object.entries({ tall, mid, small }))
    assert.ok(x.length, `${name} has nothing ${k}`);
  const kinds = new Set(
    [...tall, ...mid, ...small, ...movers].map((x) => x.name),
  );
  assert.ok(kinds.size >= 12, `${name} has ${kinds.size} kinds of things`);
  const alive = movers.reduce((n, x) => n + x.n, 0);
  assert.ok(alive >= 6, `${name} has ${alive} things that move`);
  assert.ok(w.desk.length >= 3 && w.desk.length <= 6, name + " desk");
  for (const d of w.desk) assert.ok(d in things, `${name}: ${d}`);
  for (const n of w.never) assert.ok(n in skies, `${name}: weather ${n}`);
  assert.ok(w.walk && w.finale.length && w.feel.length === 2, name);
}
assert.ok(!canHave("Space", "Rain") && !canHave("Summer Beach", "Rain"));
assert.ok(!canHave("Christmas Wonderland", "Rain"));

// ---- Every set draws, full from the start, and never with weather it can not have.
for (const { name } of list) {
  const at = [5, 120, 236].map((t) => draw(t, { fixed: { set: name } }));
  assert.ok(at[0].S.full >= 0.6, `${name} is ${at[0].S.full} full at 5 s`);
  assert.ok(at[1].S.full >= at[0].S.full - 0.01, name + " shrinks");
  assert.equal(new Set(at.map((x) => x.sum)).size, 3, name);
  for (const sky of worlds[name].never)
    assert.ok(
      draw(20, { fixed: { set: name, weather: sky } }).S.skies.every(
        ([n]) => n !== sky,
      ),
      `${sky} over ${name}`,
    );
}
for (const season of ["Spring", "Summer", "Autumn", "Winter"])
  draw(9, { season, fixed: { set: "Autumn Town" } });
for (const n in things) draw(9, { fixed: { objects: [n] } });

// A made-up recording: quiet, then half a minute of drums, then quiet again.
const rate = 4000,
  data = new Float32Array(80 * rate);
for (let i = 0; i < data.length; i++) {
  const t = i / rate,
    g = t < 30 ? 0.12 : t < 55 ? 1 : 0.15,
    u = t % 0.5;
  data[i] =
    g *
    (0.2 * Math.sin(t * 1380) +
      0.7 * Math.sin(2 * Math.PI * 55 * u) * Math.exp(-u * 12));
}
const loud = {
  ...plain,
  duration: 80,
  sound: {
    sampleRate: rate,
    duration: 80,
    length: data.length,
    numberOfChannels: 1,
    getChannelData: () => data,
  },
  cues: cuesOf(["we move all night", "turn it up", "let it drop"], 12),
};
// ---- Every effect draws, and none flashes more than three times a second.
const flashes = (name) => {
  // How much of the picture is covered with something bright, frame by frame.
  let last = 0,
    up = false,
    worst = 0;
  const hits = [];
  for (let i = 0; i < 90; i++) {
    const t = 30.5 + i / 30,
      { log } = draw(
        t,
        {
          lyrics: "Hidden",
          mixed: false,
          fixed: { set: "Space", effects: [name] },
        },
        { ...loud, grid: { bpm: 178, origin: 0 } },
        45,
        80,
      );
    let alpha = 1,
      style = "",
      sum = 0;
    for (const l of log) {
      const [k, a, b, w, h] = l.split(",");
      if (k === "globalAlpha") alpha = +a;
      else if (k === "fillStyle") style = l.slice(10);
      else if (
        k === "fillRect" &&
        w >= 45 &&
        h >= 80 &&
        a <= 0 &&
        b <= 0 &&
        brightOf(style) > 0.55
      )
        sum += alpha;
    }
    if (sum > last + 0.08 && !up) {
      up = true;
      hits.push(t);
    } else if (sum < last - 0.02) up = false;
    last = sum;
  }
  for (const t of hits)
    worst = Math.max(worst, hits.filter((x) => x >= t && x < t + 1).length);
  return worst;
};
function brightOf(s) {
  const hex = /^#([0-9a-f]{6})/i.exec(s),
    c = hex
      ? [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16))
      : (/rgba?\(([^)]+)/
          .exec(s)?.[1]
          .split(/[ ,/]+/)
          .map(Number) ?? [0, 0, 0]),
    a = hex ? 1 : (c[3] ?? 1);
  return ((0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2]) / 255) * a;
}
const alone = (n) => ({ mixed: false, fixed: { effects: n ? [n] : [] } });
for (const n in allFx) {
  // Glass cracks for a second in every sixteen beats, so it is waited for.
  const at =
    n === "Shattered Glass"
      ? Array.from({ length: 28 }, (_, i) => 61 + i * 0.4)
      : [61, 61.3, 62.1];
  const seen = at.filter(
    (t) => draw(t, alone(n)).sum !== draw(t, alone(null)).sum,
  );
  if (allFx[n].v) assert.ok(seen.length, n + " draws nothing");
  if (n === "Shattered Glass")
    assert.ok(seen.length < at.length / 2, "the glass stays too long");
}
for (const n of [
  "Strobe",
  "Paparazzi",
  "Lightning Arcs",
  "VHS Tear",
  "Lens Flares",
]) {
  const n1 = flashes(n);
  assert.ok(n1 <= 3, n + " flashes " + n1 + " times a second");
  if (n === "Strobe") assert.ok(n1 > 0, "the flash check sees nothing");
}

// ---- Every word draws its thing when it is sung, and leaves cleanly.
for (const n of entryNames) {
  const word = library[n].words[0],
    song = {
      ...plain,
      duration: 30,
      cues: [
        { t: 4, text: word },
        { t: 24, text: "la la" },
      ],
    },
    fixed = { set: "Desert Highway", effects: [], weather: "Clear" },
    q = finds(word);
  assert.ok(
    q.some((x) => x.name === n),
    `"${word}" should be ${n}`,
  );
  const S = draw(5, { fixed }, song).S;
  assert.ok(
    S.spell.list.some((e) => e.name === n && Math.abs(e.t - 4) < 0.5),
    n,
  );
  assert.ok(S.wows.size || S.wordCount !== 0, n);
  const gone = draw(18, { fixed }, song).S;
  assert.ok(![...gone.wows.values()].some((x) => x.a > 0.02), n + " stays");
}

// ---- A line with five things shows all five, each at its own time.
{
  const text = "sweater in my hands at the beach in the rain by the fire",
    song = {
      ...plain,
      duration: 24,
      cues: [
        {
          t: 3,
          text,
          words: text.split(" ").map((w, i) => ({
            text: w,
            start: 3 + i * 0.6,
            end: 3.5 + i * 0.6,
          })),
        },
      ],
    },
    fixed = { set: "Lonely Room", effects: [] },
    S = draw(4, { fixed }, song).S,
    got = Object.fromEntries(S.spell.list.map((e) => [e.name, e.t]));
  for (const [n, i] of [
    ["Sweater", 0],
    ["Hands", 3],
    ["Beach", 6],
    ["Rain", 9],
    ["Fire", 12],
  ]) {
    assert.ok(Math.abs(got[n] - (3 + i * 0.6)) < 0.05, n);
    const w = library[n].wonders[0];
    if (!w) continue;
    const at = (t) => draw(t, { fixed }, song).S.wow(w);
    assert.ok(at(3 + i * 0.6 - 0.1) < 0.05, n + " is early");
    assert.ok(at(3 + i * 0.6 + 0.8) > 0.5, n + " is missing");
  }
  // Less for Subtle, more for Maximum.
  const many = (onWords) =>
    draw(4, { fixed, onWords }, song).S.spell.list.length;
  assert.ok(many("Subtle") < many("Normal"));
  assert.ok(many("Normal") <= many("Maximum"));
}
// ---- Phrases, plurals, "not" and repeats.
{
  const one = (s) => finds(s);
  assert.ok(
    one("I hate the beach").some((x) => x.name === "Beach" && x.negated),
  );
  assert.ok(one("no more rain").some((x) => x.name === "Rain" && x.negated));
  assert.ok(one("the beach").every((x) => !x.negated));
  assert.ok(one("sweaters").some((x) => x.name === "Sweater"));
  assert.ok(one("fall in love").some((x) => x.name === "Fall In Love"));
  const song = {
      ...plain,
      cues: cuesOf(["fire fire", "again", "set it on fire", "fire"], 10),
    },
    e = draw(5, {}, song).S.spell.list.filter((x) => x.name === "Fire");
  assert.deepEqual(
    e.map((x) => x.n),
    e.map((_, i) => i),
  );
  assert.ok(e.length >= 3);
  // Changed and removed by hand.
  const S = draw(5, { pins: { 0.0: ["fire", "Ocean"] } }, song).S;
  void S;
  const pin = (name) =>
    draw(5, { pins: { "0.0": ["fire", name] } }, song).S.spell.list.filter(
      (x) => x.line === 0 && x.word === 0,
    );
  assert.equal(pin("Snow")[0].name, "Snow");
  assert.equal(pin("None").length, 0);
}

// ---- The Auto Director, song by song.
for (const s of songs) {
  const song = {
      duration: s.lines.length * 4 + 8,
      sound: null,
      grid: { bpm: 120, origin: 0 },
      kind: "Pop",
      songType: "Auto",
      title: s.title,
      genre: s.genre,
      cues: cuesOf(s.lines, 4),
    },
    pick = (more = {}) =>
      reading({
        ...song,
        record: { ...fresh, on: true, ear: s.ear ?? null, ...more },
      }).pick,
    p = pick();
  if (s.sets) assert.ok(s.sets.includes(p.set), `${s.name} got ${p.set}`);
  if (s.moods) assert.ok(s.moods.includes(p.mood), `${s.name} is ${p.mood}`);
  assert.ok(!s.not.includes(p.set), `${s.name} got ${p.set}`);
  if (s.weak) assert.ok(p.read.weak, s.name + " should be unsure");
  assert.ok(p.top.length >= 3 && p.top[0] === p.set, s.name);
  assert.ok(p.why.length > 20, s.name);
  assert.ok(canHave(p.set, p.weather), `${p.weather} over ${p.set}`);
  // Never more than a few at once, and more at the drop than in a verse.
  for (const x of p.parts) assert.ok(x.effects.length <= 3, s.name);
  assert.deepEqual(pick(), p);
  // The mood can be set by hand and is kept.
  if (s.genre && /hip/i.test(s.genre)) assert.match(p.why, /it is hip-hop/);
  const sad = pick({ mood: "Sad" });
  assert.equal(sad.mood, "Sad");
}
assert.ok(songs.length >= 20);

// ---- The kind of music may arrive after the first pick.
{
  const s = songs.find((x) => x.name === "humble pie rap"),
    song = {
      duration: 80,
      sound: null,
      grid: { bpm: 120, origin: 0 },
      title: s.title,
      cues: cuesOf(s.lines, 4),
    },
    on = (genre, more) =>
      reading({
        ...song,
        genre,
        record: { ...fresh, on: true, v: 2, ...more },
      }).pick;
  const first = on("", {}),
    kept = remember2({ ...fresh }, { ...song, genre: "" }, first);
  assert.ok(!s.sets.includes(first.set));
  // What was kept without it is given up, what was kept with it stands, and so
  // does a choice by hand.
  assert.equal(on("", { kept }).set, first.set);
  assert.ok(s.sets.includes(on(s.genre, { kept }).set));
  const { genre, heard, ...older } = kept;
  void [genre, heard];
  assert.equal(on(s.genre, { kept: older }).set, first.set);
  assert.equal(on(s.genre, { kept, fixed: { set: "Ocean" } }).set, "Ocean");
  const again = clean({ ...fresh, on: true, v: 2, kept });
  assert.deepEqual(again.kept, kept);
}

// ---- Mixed effects: calm in the verse, big at the drop.
{
  const song = loud,
    p = reading({ ...song, record: { ...fresh, on: true } }).pick,
    of = (type) => p.parts.filter((x) => x.type === type);
  assert.ok(of("drop").length && p.parts.length > 2);
  const drop = of("drop")[0].effects,
    calm = p.parts.find((x) => x.type !== "drop" && x.type !== "build").effects;
  assert.notDeepEqual(drop, calm);
  assert.ok(drop.length > 1 && drop.length <= 3);
  assert.ok(drop.some((n) => !isCalm(n)) && calm.every(isCalm));
  const kept = reading({
    ...song,
    record: { ...fresh, on: true, fixed: { effects: ["Hearts"] } },
  }).pick;
  assert.ok(kept.parts.every((x) => x.effects.includes("Hearts")));
}

// ---- The same moment is the same picture, whatever was drawn before it.
{
  const song = {
      ...plain,
      cues: cuesOf(["my sweater", "fire in the rain"], 9),
    },
    record = {
      moments: [
        { t: 4, k: "object", n: "Balloon", r: 0.5, a: 1 },
        { t: 5, k: "effect", n: "Confetti Pop", d: 3 },
        { t: 5.2, k: "tap", n: "x", r: 0.4, a: 2 },
        { t: 14, k: "set", n: "Space" },
        { t: 16, k: "camera", n: "Orbit", d: 4 },
      ],
    };
  for (const t of [5.4, 13, 17]) {
    const first = draw(t, record, song).sum;
    for (const o of [200, 2, 9.3, 14.1]) draw(o, record, song);
    assert.equal(draw(t, record, song).sum, first);
    assert.equal(
      draw(t, structuredClone(record), structuredClone(song)).sum,
      first,
    );
  }
  assert.equal(draw(17, record, song).S.set.name, "Space");
  assert.notEqual(draw(5.4, record, song).sum, draw(5.4, {}, song).sum);
}

// ---- Everything placed by hand survives files and links.
{
  const record = clean({
    ...fresh,
    on: true,
    onWords: "Maximum",
    mood: "Dreamy",
    season: "Winter",
    ear: { bpm: 171, energy: 0.4, mood: -0.2 },
    pins: { 0.1: ["there", "Moon"], 1.0: ["x", "None"] },
    moments: [
      { t: 4, k: "object", n: "Balloon", r: 0.5, a: 1 },
      { t: 5.123, k: "effect", n: "Confetti Pop", d: 3 },
      { t: 6, k: "tap", n: "Oak", r: 0.4, a: 2 },
    ],
  });
  assert.deepEqual(clean(JSON.parse(JSON.stringify(slim(record)))), record);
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
        record: slim(record),
      },
    },
    options = {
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
    },
    back = await fromHash(await toHash(project), options);
  assert.deepEqual(clean(back.direction.record), record);
  // Nothing strange gets through.
  const bad = clean({
    on: true,
    v: 2,
    onWords: "constructor",
    mood: "<b>",
    season: 4,
    ear: { bpm: 1e9, energy: 7 },
    pins: { 0.1: ["a", "__proto__"], x: ["a", "Moon"], 3: 4 },
    moments: [{ t: -1 }, { t: 1, k: "toString", n: "a" }, null, 7],
  });
  assert.deepEqual(bad, clean({ on: true, v: 2 }));
}

// ---- Old projects: no mark of the second edition, so the first one draws them.
{
  const old = clean({ on: true, fixed: { set: "Sakura Garden" } });
  assert.equal(old.v, 1);
  assert.ok(
    !drawRecord(new Canvas(90, 160), 9, { ...plain, record: old }).live,
  );
  for (const more of [
    { fixed: { set: "Cloud Kingdom" } },
    { fixed: { effects: ["Aurora Ribbons"] } },
    { mood: "Sad" },
    { moments: [{ t: 1, k: "effect", n: "Confetti Pop" }] },
  ])
    assert.equal(clean({ on: true, ...more }).v, 2);
}
// ---- Glass breaks on a breaking lyric and is gone at once; Mixed never picks it.
{
  const { mixFor } = await import("./record/fx.js"),
    { spellOf, casting } = await import("./record/spell.js"),
    parts = ["intro", "drop", "verse", "drop", "build", "drop"].map((type) => ({
      type,
    }));
  for (const mine of ["Hard", "Sad", "Hype"])
    for (let seed = 0; seed < 12; seed++)
      assert.ok(
        !mixFor(parts, {
          mine,
          seed,
          mood: { energy: 0.8, grey: 0.4 },
          themes: parts.map(() => ({ anger: 1, dark: 1, sad: 1 })),
          songPeak: parts[3],
          about: ["dark", "anger"],
        })
          .flat()
          .includes("Shattered Glass"),
      );
  const breaks = (text) =>
    casting({ t: 5.2 }, spellOf([{ t: 4.2, text }], { onWords: "Normal" })).has(
      "shatter",
    );
  assert.ok(breaks("shattered"));
  assert.ok(breaks("you broke my heart"));
  assert.ok(!breaks("heartache"));
  assert.ok(!breaks("pieces"));
  const moments = [{ t: 8, k: "effect", n: "Shattered Glass", d: 4 }],
    cost = (t, more) => {
      const from = strokes();
      draw(t, { fixed: { set: "Night Drive" }, ...more });
      return strokes() - from;
    };
  for (const t of [8.3, 9.6]) cost(t, { moments });
  assert.ok(cost(8.3, { moments }) > cost(8.3, {}), "it cracks");
  assert.equal(cost(9.6, { moments }), cost(9.6, {}), "and is gone");
}

console.log(
  `Live record checks passed (${strokes().toLocaleString("en")} strokes)`,
);
