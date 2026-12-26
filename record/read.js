// The Auto Director, second edition. It hears the song on two axes, energy and
// how bright the mood is, reads the lines for what they are about, and picks a
// world where everything agrees: colors, sky, effects, camera, desk. What was
// chosen by hand always stands. The same song and settings give the same answer.
import { clamp, hash, mix, textSeed } from "./space.js";
import { finds, library } from "./lexicon.js";
import { listen } from "./ear.js";
import { list, sets } from "./sets/index.js";
import { worlds, canHave } from "./worlds.js";
import { backdrops } from "./backdrops.js";
import { arms, bodies, records } from "./vinyl.js";
import { skies } from "./weathering.js";
import { mixFor, allFx } from "./fx.js";

// at: where the mood sits (energy, brightness). for: what it is about. as: the
// name the parts lists of the first edition know it by.
export const feelings = {
  Sad: {
    at: [-0.5, -0.65],
    as: "Sad",
    for: "sad longing alone",
    says: "it sounds sad",
    grey: 0.34,
    punch: 0.6,
    glow: 0.62,
    finish: ["Anamorphic"],
    colors: ["Glacier", "Winter", "Ocean"],
    peak: "Rain",
  },
  Moody: {
    at: [-0.02, -0.38],
    as: "Sad",
    for: "cold coast touch quiet longing",
    says: "it sounds cool and moody",
    grey: 0.3,
    punch: 0.8,
    glow: 0.75,
    finish: ["Anamorphic", "8mm Film"],
    colors: ["Glacier", "Ocean", "Winter"],
  },
  Dark: {
    at: [0.5, -0.6],
    as: "Hard",
    for: "dark anger halloween rock",
    says: "it sounds dark and heavy",
    grey: 0.12,
    punch: 1.25,
    glow: 0.8,
    finish: ["Chromatic", "8mm Film"],
    colors: ["Inferno", "Rose", "Terminal"],
    peak: "Embers",
  },
  Hype: {
    at: [0.72, 0.08],
    as: "Hype",
    for: "power luxury street energy",
    says: "it sounds hyped",
    grey: 0,
    punch: 1.3,
    glow: 1.15,
    finish: ["Anamorphic", "VHS"],
    colors: ["Gold", "Inferno", "Rose"],
    peak: "Fireworks",
  },
  Party: {
    at: [0.78, 0.65],
    as: "Party",
    for: "party dance carnival",
    says: "it is made for dancing",
    grey: 0,
    punch: 1.35,
    glow: 1.25,
    finish: ["Bloom", "Chromatic"],
    colors: ["Candy", "Nightfall", "Orchid"],
    peak: "Confetti",
  },
  Romantic: {
    at: [-0.12, 0.58],
    as: "Love",
    for: "romance spring",
    says: "it sounds warm and romantic",
    grey: 0,
    punch: 0.75,
    glow: 1,
    finish: ["Bloom", "8mm Film"],
    colors: ["Rose", "Candy", "Amber"],
    peak: "Petals",
  },
  Dreamy: {
    at: [-0.2, 0.15],
    as: "Wonder",
    for: "dream space sky fantasy faith",
    says: "it sounds dreamy",
    grey: 0,
    punch: 0.8,
    glow: 1,
    finish: ["Bloom", "Anamorphic"],
    colors: ["Orchid", "Winter", "Glacier"],
    peak: "Shooting Stars",
  },
  Chill: {
    at: [-0.55, 0.3],
    as: "Chill",
    for: "cozy nature quiet home",
    says: "it is laid back",
    grey: 0.04,
    punch: 0.65,
    glow: 0.9,
    finish: ["VHS", "8mm Film"],
    colors: ["Amber", "Forest", "Orchid"],
    peak: "Fireflies",
  },
  Open: {
    at: [0.2, 0.05],
    as: "Night",
    for: "night road city",
    says: "it keeps a steady middle pace",
    grey: 0.05,
    punch: 1,
    glow: 1,
    finish: ["Anamorphic"],
    colors: ["Nightfall", "Orchid"],
    peak: "Stars",
  },
};
// What can be asked for by hand.
export const moodNames = [
  "Sad",
  "Hype",
  "Dreamy",
  "Romantic",
  "Dark",
  "Chill",
  "Party",
];

// ---- Genre: a hint, no more
const genres = [
  [/metal|hardcore/i, 0.85, -0.55, "rock:.6 anger:.4 dark:.3"],
  [/punk|emo/i, 0.65, -0.25, "rock:.6 youth:.3"],
  [/hip.?hop|rap|trap|drill/i, 0.48, -0.05, "street:.45 power:.3"],
  [
    /house|techno|trance|edm|electro|dance|dubstep|drum/i,
    0.72,
    0.38,
    "dance:.6 party:.3 neon:.15",
  ],
  [/lo.?fi|ambient|chill/i, -0.6, 0.2, "cozy:.5 quiet:.4"],
  [/k-?pop|j-?pop|anime/i, 0.5, 0.45, "youth:.4 happy:.2"],
  [/reggaeton|latin|afro/i, 0.55, 0.5, "dance:.4 summer:.35"],
  [/reggae/i, 0.05, 0.55, "summer:.5"],
  [/country|americana/i, 0.08, 0.28, "country:.8 road:.2"],
  [/r&b|soul/i, -0.12, 0.1, "romance:.25 night:.15"],
  [/singer|songwriter|folk|acoustic|emotional/i, -0.38, -0.12, "quiet:.3"],
  [/holiday|christmas/i, 0.05, 0.6, "christmas:1.4"],
  [/gospel|christian|worship/i, 0.05, 0.4, "faith:1"],
  [/jazz|blues/i, -0.35, 0.05, "night:.3 quiet:.2"],
  [/classical|soundtrack|piano/i, -0.4, 0, "quiet:.3 dream:.2"],
  [/rock/i, 0.45, -0.08, "rock:.9"],
  [/alternative|indie/i, 0.0, -0.15, "youth:.1"],
  [/pop/i, 0.25, 0.28, "youth:.1"],
];
// Where each kind of music is at home. The first sets are its own, the second
// ones suit it too, and any other place needs a song that is really about it.
const families = [
  [
    /hip.?hop|rap|trap|drill|grime/i,
    "hip-hop",
    "Court and Block, Jersey Club Block Party",
    "Skate Park, Night Drive, Rooftop Summer Night, Neon Cyberpunk",
    1.35,
  ],
  [
    /metal|hardcore/i,
    "metal",
    "Emo Basement Show, Wasteland Embers",
    "Haunted Night, Mountain Cabin Storm, Neon Cyberpunk, Subway Late Night",
    1,
  ],
  [
    /punk|\bemo\b|grunge/i,
    "punk rock",
    "Emo Basement Show, Skate Park",
    "Wasteland Embers, Subway Late Night, Y2K Bedroom, Overcast Coast",
    0.9,
  ],
  [
    /house|techno|trance|edm|electro|dance|dubstep|drum.?(&|n|and).?bass|club/i,
    "dance music",
    "House Warehouse Rave, Festival, Neon Cyberpunk, Jersey Club Block Party",
    "Night Drive, Retro Arcade, Rooftop Summer Night, Space, Cloud Kingdom, Summer Beach, Y2K Bedroom, Carnival, Rainy Tokyo Street",
    0.7,
  ],
  [
    /lo.?fi|ambient|chill/i,
    "slow, easy music",
    "Chill Lofi, Rainy Tokyo Street, Cloud Kingdom",
    "Autumn Town, Lonely Room, Overcast Coast, Space, Underwater City, Sakura Garden, Forest Campfire, Anime Rooftop Sunset, Subway Late Night, Snow Village",
    0.6,
  ],
  [
    /reggaeton|latin|afro|reggae/i,
    "summer music",
    "Summer Beach, Rooftop Summer Night, Festival",
    "Carnival, Jersey Club Block Party, Court and Block, Night Drive, Ocean",
    0.7,
  ],
  [
    /country|americana|bluegrass/i,
    "country",
    "Desert Highway, Forest Campfire, Autumn Town",
    "Drive-In Cinema, Mountain Cabin Storm, Overcast Coast, Lonely Room, Summer Beach, Snow Village",
    0.8,
  ],
  [
    /r&b|soul|funk/i,
    "R&B",
    "Night Drive, Subway Late Night, Rooftop Summer Night, Rainy Tokyo Street",
    "Neon Cyberpunk, Lonely Room, Chill Lofi, Overcast Coast, Y2K Bedroom, Court and Block, Anime Rooftop Sunset, Drive-In Cinema",
    0.45,
  ],
  [
    /singer|songwriter|folk|acoustic/i,
    "a songwriter's song",
    "Lonely Room, Overcast Coast, Autumn Town, Forest Campfire",
    "Chill Lofi, Mountain Cabin Storm, Rainy Tokyo Street, Subway Late Night, Snow Village, Sakura Garden, Ocean, Cathedral of Light, Desert Highway, Anime Rooftop Sunset, Drive-In Cinema",
    0.45,
  ],
  [
    /gospel|christian|worship/i,
    "worship music",
    "Cathedral of Light, Cloud Kingdom",
    "Overcast Coast, Mountain Cabin Storm, Forest Campfire, Sakura Garden, Autumn Town, Ocean, Snow Village",
    0.9,
  ],
  [
    /jazz|blues/i,
    "jazz and blues",
    "Subway Late Night, Rainy Tokyo Street, Chill Lofi",
    "Night Drive, Lonely Room, Rooftop Summer Night, Autumn Town, Drive-In Cinema, Overcast Coast",
    0.6,
  ],
  [
    /k-?pop|j-?pop|anime/i,
    "pop",
    "Anime Rooftop Sunset, Y2K Bedroom, Retro Arcade, Neon Cyberpunk",
    "Sakura Garden, Festival, Night Drive, Rooftop Summer Night, Cloud Kingdom, Carnival, Rainy Tokyo Street, Summer Beach, Skate Park",
    0.4,
  ],
  [
    /rock/i,
    "rock",
    "Emo Basement Show, Desert Highway, Wasteland Embers, Skate Park",
    "Festival, Overcast Coast, Subway Late Night, Mountain Cabin Storm, Anime Rooftop Sunset, Night Drive, Lonely Room, Rainy Tokyo Street, Autumn Town, Drive-In Cinema, Forest Campfire, Rooftop Summer Night",
    0.4,
  ],
].map(([re, says, own, near, w]) => ({
  re,
  says,
  own: own.split(", "),
  near: near.split(", "),
  w,
}));
const familyOf = (g) => (g && families.find((f) => f.re.test(g))) || null;
const hint = (g) => {
  const hit = g && genres.find(([re]) => re.test(g));
  if (!hit) return null;
  return {
    e: hit[1],
    p: hit[2],
    themes: hit[3]
      .split(" ")
      .map((x) => x.split(":"))
      .map(([k, v]) => [k, +v]),
  };
};
// How a theme moves the two axes.
const lean = {
  sad: [-0.5, -0.9],
  longing: [-0.35, -0.6],
  cold: [-0.12, -0.55],
  quiet: [-0.7, -0.05],
  dark: [0.15, -0.75],
  anger: [0.75, -0.75],
  romance: [-0.1, 0.35],
  touch: [-0.1, 0.05],
  happy: [0.35, 0.95],
  party: [0.8, 0.65],
  dance: [0.85, 0.6],
  summer: [0.3, 0.75],
  energy: [0.75, 0.1],
  power: [0.65, 0.05],
  luxury: [0.45, 0.2],
  street: [0.35, -0.05],
  cozy: [-0.55, 0.4],
  dream: [-0.35, 0.15],
  nostalgia: [-0.25, -0.05],
  faith: [0, 0.35],
  hope: [0.05, 0.6],
  halloween: [0.1, -0.4],
  fire: [0.4, -0.1],
  storm: [0.25, -0.5],
  rain: [-0.3, -0.45],
  coast: [-0.1, -0.1],
  spring: [0, 0.6],
  christmas: [0, 0.6],
  freedom: [0.25, 0.55],
  youth: [0.25, 0.3],
  rock: [0.5, -0.1],
  autumn: [-0.25, -0.05],
  home: [-0.25, 0.1],
};
// Whole lines that turn the meaning round, whatever single words say.
const turnsOf = [
  [
    /\b(party'?s|party is) over\b|\bafter the party\b/i,
    "sad:1.6 quiet:1.2 longing:.6",
    "party dance happy",
  ],
  [
    /\b(without you|miss(ing)? you|wish you were|come back|gone now|let (me|you) go|it'?s over|all alone|on my own|by myself)\b/i,
    "longing:.9 sad:.6",
    "happy",
  ],
  [
    /\b(so|too|it'?s|gets?|getting) cold\b|\bcold (out|hands|night|outside)\b/i,
    "cold:.8",
    "summer happy",
  ],
  [/\b(can'?t (sleep|breathe|eat|feel))\b/i, "sad:.7 longing:.3", ""],
  [
    /\b(turn (it|the music) up|put your hands|let'?s go|make some noise|all night long)\b/i,
    "party:.8 energy:.5",
    "",
  ],
  [
    /\b(i hate|sick of|shut up|f+u+c+k|burn it|bow down|sit down)\b/i,
    "anger:.7 power:.3",
    "",
  ],
  [
    /\b(drive|driving|ride|riding|road|highway)\b.*\b(night|lights|city|dark)\b/i,
    "road:.8 night:.6",
    "",
  ],
  [/\b(blinding|neon|city|street) lights?\b/i, "night:.8 city:.7 neon:.5", ""],
  [/\b(piano|slow(ly)?|whisper|quiet|silence)\b/i, "quiet:.5", ""],
  // Looking at an old love from outside.
  [
    /\b(broke up|breaking up|broken heart|heart ?break|left me|moved on|over (you|me)|settled down|(you|you're|he's|she's|they're) married|someone (new|else|like you)|used to (love|be mine|hold|know)|never find|old (flame|lover|friend)|wish(ing|ed)? you (well|the best)|don'?t forget me|last goodbye)\b/i,
    "breakup:.8 longing:.7 sad:.6",
    "party",
  ],
];
const known = new WeakMap();
const parsed = new Map();
export function wordsOf(text, weight = 1) {
  const key = text + weight;
  let out = parsed.get(key);
  if (out) return out;
  // signs: which different words speak for a theme.
  out = { themes: {}, hits: [], signs: [] };
  const put = (k, v) => (out.themes[k] = (out.themes[k] ?? 0) + v);
  for (const f of finds(text)) {
    const e = library[f.name],
      pull = e.pull * weight;
    out.hits.push({
      name: f.name,
      pull,
      neg: f.negated,
      word: (text.match(/\S+/gu) ?? [])
        .slice(f.word, f.last + 1)
        .map((w) => w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "").toLowerCase())
        .join(" "),
    });
    if (!f.negated) {
      const word = out.hits.at(-1).word.replace(/(s|ing|ed)$/, "");
      for (const k of e.themes) out.signs.push([k, word]);
    }
    e.themes.forEach((k, i) => {
      const v = pull * (i ? 0.8 : 1);
      // A beach nobody wants is a cold one.
      if (f.negated && /summer|happy|party|romance|hope|dance/.test(k))
        (put("sad", v * 0.35), put("cold", v * 0.25));
      else put(k, v * (f.negated ? 0.6 : 1));
    });
  }
  let off = "";
  for (const [re, plus, minus] of turnsOf)
    if (re.test(text)) {
      for (const x of plus.split(" ")) {
        const [k, v] = x.split(":");
        put(k, v * weight);
        out.signs.push([k, text.toLowerCase()]);
      }
      off += " " + minus;
    }
  for (const k of off.trim().split(" "))
    if (k) out.themes[k] = Math.min(out.themes[k] ?? 0, 0.1);
  if (parsed.size > 4000) parsed.clear();
  parsed.set(key, out);
  return out;
}
const name = (s) =>
  (s ?? "")
    .replace(/\.(mp3|m4a|wav|aac|flac|ogg|mp4)$/i, "")
    .replace(/[([].*?[)\]]/g, " ");
// Themes of many lines. Saying a thing again counts, but less each time, and a
// long song does not shout louder than a short one.
function gather(lines, title) {
  const count = new Map(),
    themes = {},
    signs = {},
    hits = new Map();
  let n = 0;
  const take = (text, w) => {
    const k = text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ""),
      seen = count.get(k) ?? 0;
    count.set(k, seen + 1);
    const got = wordsOf(text, w),
      f = 1 / (1 + seen * 0.7);
    for (const [q, v] of Object.entries(got.themes))
      themes[q] = (themes[q] ?? 0) + v * f;
    for (const [q, word] of got.signs) (signs[q] ??= new Set()).add(word);
    for (const h of got.hits) {
      const x = hits.get(h.name) ?? { ...h, sum: 0, n: 0 };
      x.sum += h.pull * f;
      x.n++;
      hits.set(h.name, x);
    }
    n++;
  };
  if (title) take(name(title), 2.4);
  for (const l of lines) take(l, 1);
  // Half a dozen strong mentions fill a theme.
  const norm = 1 / Math.max(2.2, 1.15 * Math.sqrt(Math.max(1, n)));
  let told = 0;
  for (const k in themes) {
    themes[k] = 1.5 * Math.tanh(themes[k] * norm * 0.8);
    told += themes[k];
  }
  return {
    themes,
    signs,
    hits: [...hits.values()].sort((a, b) => b.sum - a.sum),
    told,
    lines: n,
  };
}

// ---- What the song is like
export function moodOf(song, state, want) {
  let mine = known.get(song);
  if (!mine) known.set(song, (mine = new Map()));
  const ear = want.ear ?? null,
    key = [
      state.genre,
      state.songType,
      state.title,
      JSON.stringify(ear),
      want.mood,
    ].join("|");
  let R = mine.get(key);
  if (R) return R;
  const { cues, grid } = state,
    sound = state.sound?.getChannelData ? state.sound : null,
    text = gather(
      cues.map((q) => q.text),
      state.title,
    ),
    T = text.themes,
    forced =
      state.songType && !["Auto", "None"].includes(state.songType)
        ? state.songType
        : "",
    g = hint(forced || state.genre);
  for (const [k, v] of g?.themes ?? [])
    T[k] = (T[k] ?? 0) + v * (forced ? 1.2 : 0.8);
  // Each witness has a say as large as what it knows.
  let e = 0,
    p = 0,
    we = 0.25,
    wp = 0.25;
  const say = (E, P, a, b) => (
    (e += E * a),
    (we += a),
    (p += P * b),
    (wp += b)
  );
  const heard = sound ? listen(sound) : ear;
  if (heard) say(heard.energy, heard.mood, 1.9, 0.75);
  if (g) say(g.e, g.p, forced ? 1.5 : 0.7, forced ? 0.9 : 0.5);
  let se = 0,
    sp = 0,
    all = 0;
  for (const [k, v] of Object.entries(T))
    if (lean[k]) ((se += v * lean[k][0]), (sp += v * lean[k][1]), (all += v));
  if (all)
    say(
      clamp(se / all, -1, 1) * 1.15,
      clamp(sp / all, -1, 1) * 1.35,
      Math.min(1.1, all * 0.42),
      Math.min(2, all * 0.8),
    );
  // 120 is what a song without sound starts with, so it says nothing.
  const bpm = sound || grid.bpm !== 120 ? grid.bpm : (ear?.bpm ?? 0);
  if (bpm) say(clamp((bpm - 108) / 50, -1, 1), 0, 0.35, 0);
  let energy = clamp(e / we, -1, 1),
    bright = clamp(p / wp, -1, 1);
  const known0 =
    (heard ? 1 : 0) + (g ? 0.3 : 0) + Math.min(1.3, text.told * 0.3);
  if (want.mood) [energy, bright] = feelings[want.mood].at;
  const score = Object.entries(feelings).map(([n, f]) => {
    const d = Math.hypot((energy - f.at[0]) * 0.9, bright - f.at[1]);
    return [
      n,
      1.05 -
        d +
        0.24 *
          Math.min(
            1.6,
            f.for.split(" ").reduce((s, k) => s + (T[k] ?? 0), 0),
          ),
    ];
  });
  const mood = want.mood ?? score.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  R = {
    energy,
    bright,
    themes: T,
    signs: text.signs,
    family: familyOf(forced || state.genre),
    hits: text.hits,
    heard: !!heard,
    byEar: !sound && !!ear,
    genre: forced || state.genre || "",
    bpm: Math.round(bpm),
    mood,
    known: known0,
    weak: known0 < 0.75 && !want.mood,
    lines: cues.length,
    asked: want.mood ?? null,
  };
  if (mine.size > 12) mine.clear();
  mine.set(key, R);
  return R;
}
// Some worlds only make sense when the song is about them: what it must speak of
// and what it costs when it does not.
const needs = {
  "Christmas Wonderland": [["christmas"], 1.9],
  "Haunted Night": [["halloween", "dark"], 0.8],
  "Snow Village": [["winter", "christmas", "snow", "cold"], 0.55],
  "Sakura Garden": [["spring", "romance"], 0.5],
  Space: [["space"], 0.8],
  "Desert Highway": [["desert", "country", "road"], 0.6],
  Carnival: [["carnival"], 0.8],
  Ocean: [["ocean"], 0.55],
  "Summer Beach": [["summer", "ocean"], 0.5],
  "Underwater City": [["ocean"], 0.9],
  "Night Drive": [["road", "night", "city", "neon"], 0.55],
  "Autumn Town": [["autumn", "home"], 0.45],
  "Mountain Cabin Storm": [["storm", "mountain", "forest", "cold"], 0.55],
  "Retro Arcade": [["arcade"], 0.7],
  // A memory alone is no film.
  "Drive-In Cinema": [["cinema"], 1.2],
  "Cathedral of Light": [["faith", "hope"], 0.55],
  "Cloud Kingdom": [["dream", "sky", "faith", "fantasy"], 0.35],
  "Overcast Coast": [["cold", "coast", "ocean", "longing", "rain"], 0.35],
  "Forest Campfire": [["forest", "nature", "country"], 0.5],
  "Wasteland Embers": [["fire", "anger", "dark"], 0.6],
  // Anger alone is no band.
  "Emo Basement Show": [["rock"], 1.3],
  "Neon Cyberpunk": [["future", "neon"], 0.3],
  "Anime Rooftop Sunset": [["sunset", "youth"], 0.25],
  "Skate Park": [["youth", "street"], 0.3],
  "Y2K Bedroom": [["youth", "nostalgia", "room"], 0.45],
  "Court and Block": [["street", "power", "luxury"], 0.3],
  "Rainy Tokyo Street": [["rain", "neon", "city"], 0.25],
};
// Quiet places for someone who is looking back.
const alone = {
  "Lonely Room": 1,
  "Overcast Coast": 1,
  "Rainy Tokyo Street": 0.85,
  "Subway Late Night": 0.8,
  "Autumn Town": 0.55,
  "Chill Lofi": 0.45,
  "Mountain Cabin Storm": 0.35,
};
// Everything that speaks for a set and against it, by name.
export function scoreOf(name, R) {
  const w = worlds[name],
    T = R.themes,
    { family } = R;
  let about = 0;
  w.themes.forEach(
    (k, i) => (about += Math.min(1.25, T[k] ?? 0) * (i < 3 ? 0.62 : 0.42)),
  );
  const dE = R.energy - w.feel[0],
    dP = R.bright - w.feel[1],
    near = 1.35 * (1 - Math.hypot(dE, dP * 1.15) / 1.15),
    // Bright and pink for a grey song, or the other way round, is never right.
    clash =
      2.2 * Math.max(0, Math.abs(dP) - 0.55) +
      1.4 * Math.max(0, Math.abs(dE) - 0.75);
  const [asks, cost] = needs[name] ?? [[], 0],
    own = !!family?.own.includes(name);
  // One word is an accident, two may be, three are what the song is about.
  const words = new Set(asks.flatMap((k) => [...(R.signs[k] ?? [])])).size,
    sure = own ? 1 : words > 2 ? 1 : words === 2 ? 0.7 : 0,
    has = asks.length
      ? sure * Math.min(1, Math.max(...asks.map((k) => T[k] ?? 0)) / 0.5)
      : 1;
  about =
    Math.min(1.9, about) *
    (asks.length && cost >= 0.5 ? mix(0.45, 1, sure) : 1);
  // A place far from this kind of music has to be earned by the words.
  const kind = !family
    ? 0
    : own
      ? family.w
      : family.near.includes(name)
        ? 0.1 * family.w
        : -0.8 * family.w * (1 - 0.75 * (words > 3 ? has : 0));
  // Someone left, and the song is not loud about it.
  const left = Math.min(
      1,
      1.1 * (T.breakup ?? 0) +
        0.5 * Math.min(T.longing ?? 0, 1) * Math.min(1, (T.sad ?? 0) + 0.3),
    ),
    soft = clamp((0.35 - R.energy) / 0.4),
    quiet = left * soft * (alone[name] ?? (w.feel[1] > 0.2 ? -0.6 : -0.15));
  // A song that names the day wants the day itself, not only its weather.
  const day =
    name === "Christmas Wonderland" ? 0.6 * Math.min(1, T.christmas ?? 0) : 0;
  // Soft rock is no basement show.
  const mild =
    name === "Emo Basement Show" ? 2.5 * Math.max(0, 0.35 - R.energy) : 0;
  const shut = cost * (1 - has);
  return {
    about,
    near,
    kind,
    quiet,
    day,
    clash: -clash,
    mild: -mild,
    shut: -shut,
    sum: about + near + kind + quiet + day - clash - mild - shut,
  };
}
export const worldScore = (name, R) => scoreOf(name, R).sum;
export const signature2 = (want, state) =>
  textSeed(
    [
      state.cues.map((q) => q.text).join("\n"),
      state.songType ?? "Auto",
      want.seed ?? 0,
      want.fixed?.set ?? "",
      want.mood ?? "",
      want.season ?? "",
      "2",
    ].join("|"),
  ).toString(36);

// A pick made before the kind of music or the preview was known is made again.
const stillGood = (want, state) =>
  want.kept?.sig === signature2(want, state) &&
  !(want.kept.genre === "" && state.genre) &&
  !(want.kept.heard === false && want.ear);
const seasonOf = (T) =>
  (T.winter ?? 0) + (T.christmas ?? 0) > 0.7
    ? "Winter"
    : (T.autumn ?? 0) > 0.45
      ? "Autumn"
      : (T.spring ?? 0) > 0.6
        ? "Spring"
        : (T.summer ?? 0) > 0.7
          ? "Summer"
          : "None";
const cache = new WeakMap();
export function resolve2(want, { state, song }) {
  let mine = cache.get(song);
  if (!mine) cache.set(song, (mine = new Map()));
  const key = [
    want.seed ?? 0,
    JSON.stringify(want.fixed ?? {}),
    want.kept ? JSON.stringify(want.kept) : "",
    state.genre ?? "",
    state.songType ?? "",
    state.title ?? "",
    want.mood,
    want.season,
    want.mixed,
    JSON.stringify(want.ear),
    !!state.cover,
  ].join("|");
  let pick = mine.get(key);
  if (!pick) {
    if (mine.size > 40) mine.clear();
    mine.set(key, (pick = choose(want, state, song)));
  }
  return pick;
}
function choose(want, state, song) {
  const fixed = want.fixed ?? {},
    n = want.seed ?? 0,
    R = moodOf(song, state, want),
    kept = stillGood(want, state) ? want.kept : null,
    mood = kept?.mood && feelings[kept.mood] ? kept.mood : R.mood,
    m = feelings[mood],
    T = R.themes;
  const salt =
      textSeed(state.cues.map((q) => q.text).join() + (state.title ?? "")) %
      9973,
    chance = (x, k) =>
      hash((textSeed(x + k) % 7919) + salt + n * 101) * (n ? 0.8 : 0.16);
  const order = list
    .map((s) => [s.name, worldScore(s.name, R)])
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const setName =
      fixed.set ?? kept?.set ?? order[n % Math.min(12, order.length)][0],
    set = sets[setName],
    world = worlds[setName];
  const fit = (e) => {
    const i = (e.fits ?? "").split(" ").indexOf(m.as);
    return i < 0 ? 0 : i ? 0.5 : 0.8;
  };
  const best = (names, score, k) =>
    names
      .map((x) => [x, score(x) + chance(x, k)])
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
  const from = (group, k, extra = () => 0) =>
    best(Object.keys(group), (x) => fit(group[x]) + extra(x), k);
  const t = (k) => Math.min(1, T[k] ?? 0),
    dull = R.bright < -0.15;
  const grey = clamp(
    Math.max(set.grey ?? 0, m.grey * (set.grey === 0 ? 0 : 1)),
  );
  const season =
    want.season && want.season !== "Auto" ? want.season : seasonOf(T);
  const auto = {
    set: setName,
    backdrop: from(
      backdrops,
      "room",
      (b) => [1.7, 1.25][set.backdrops.indexOf(b)] ?? -0.2,
    ),
    theme: best(
      ["Set", ...(n ? m.colors : [])],
      (x) => (x === "Set" ? 0.9 : 0.42),
      "colors",
    ),
    hour: best(
      ["Night", "Dawn", "Day", "Sunset"],
      (h) =>
        (h === set.hour ? 1.1 : 0) +
        (h === "Sunset"
          ? 0.7 * t("sunset") + 0.25 * t("romance") - (dull ? 0.3 : 0)
          : 0) +
        (h === "Dawn" ? 0.7 * t("morning") - (dull ? 0.4 : 0) : 0) +
        (h === "Day" ? 0.35 * t("summer") + 0.25 * t("happy") - 0.2 : 0) +
        (h === "Night" ? 0.45 * t("night") + 0.2 * t("dark") : 0),
      "hour",
    ),
    record: from(
      records,
      "vinyl",
      (r) =>
        (r === "Picture Disc" ? (state.cover ? 0.1 : -1) : 0) +
        (r === "Classic Black" && !n ? 0.3 : 0),
    ),
    // The turntable belongs to the light of the scene: no gloss white under a
    // night city, no pink under a sad song.
    body: from(bodies, "body", (b) => {
      const night = set.hour === "Night",
        warm = set.hour === "Sunset" || world.themes.includes("room");
      return {
        Midnight: (night ? 0.4 : -0.1) + (dull ? 0.3 : 0),
        Walnut: (warm ? 0.45 : 0) + (night ? 0.1 : 0) - 0.4 * grey,
        Aluminum: 0.35 * grey + (night ? -0.1 : 0.15),
        White:
          (night ? -0.9 : warm ? -0.35 : 0.1) - (dull ? 0.7 : 0) + 0.2 * grey,
        Neon: (night ? 0.1 : -0.5) + 0.5 * R.energy,
        Pink: (R.bright < 0.2 ? -0.9 : 0) - (night ? 0.3 : 0) - 2 * grey,
      }[b];
    }),
    arm: from(arms, "arm"),
    weather: best(
      Object.keys(skies).filter((w) => canHave(setName, w)),
      (w) =>
        (w === set.weather ? 1.05 : 0) +
        (w === "None" ? 0.62 : fit(skies[w]) * 0.35) +
        (w === "Rain" ? 0.9 * t("rain") + 0.15 * t("sad") : 0) +
        (w === "Storm" ? 0.9 * t("storm") : 0) +
        (w === "Snow" ? 0.6 * t("winter") + 0.5 * t("christmas") - 0.25 : 0) +
        (w === "Fog" ? 0.45 * t("cold") + 0.3 * t("coast") : 0) +
        (w === "Leaves" ? 0.8 * t("autumn") : 0) +
        (w === "Petals" ? 0.7 * t("spring") : 0) +
        (w === "Stars" ? 0.5 * t("space") + 0.2 * t("dream") : 0) +
        (w === "Embers" ? 0.7 * t("fire") : 0) +
        (/Confetti|Fireworks/.test(w) ? -0.6 : 0),
      "weather",
    ),
    effects: [],
    camera: "Story",
    finish: best(
      ["Clean", ...m.finish],
      (q) => (q === "Clean" ? 0.8 : 0.5),
      "finish",
    ),
  };
  // Four to six things on the desk, the sleeve among them when there is one.
  const desk = [...world.desk].sort(
    (a, b) =>
      hash((textSeed(a) % 997) + salt + n * 7) -
        hash((textSeed(b) % 997) + salt + n * 7) || (a < b ? -1 : 1),
  );
  auto.objects = [
    ...(state.cover ? ["Album Sleeve"] : []),
    ...(want.seed ? desk : world.desk),
  ].slice(0, 6);
  Object.assign(auto, kept);
  for (const k of ["sig", "genre", "heard"]) delete auto[k];
  delete auto.mood;
  const pick = {
    ...auto,
    ...fixed,
    auto,
    mood,
    grey,
    season,
    punch: m.punch,
    glow: m.glow,
    read: R,
    top: order.slice(0, 8).map(([x]) => x),
    sure: order[0][1],
  };
  if (!canHave(pick.set, pick.weather))
    pick.weather =
      set.weather && canHave(pick.set, set.weather) ? set.weather : "None";
  // ---- Part by part: the same world, in another state.
  const said = song.parts.map((p) => {
    const lines = state.cues
      .filter((q) => q.t >= p.from - 0.4 && q.t < p.to - 0.4)
      .map((q) => q.text);
    return {
      ...Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v * 0.4])),
      ...gather(lines, "").themes,
    };
  });
  const locked = fixed.effects ?? [],
    mixed = want.mixed !== false,
    fx = mixed
      ? mixFor(song.parts, {
          mood: { grey, energy: R.energy },
          mine: m.as,
          themes: said,
          seed: salt + n * 13,
          locked,
          songPeak: song.peak,
          about: world.themes,
        })
      : song.parts.map(() => locked);
  let bridge = 0;
  pick.parts = song.parts.map((p, i) => {
    let weather = pick.weather;
    if (!fixed.weather) {
      const q = said[i],
        may = (w) => canHave(pick.set, w);
      if (p === song.peak && m.peak && may(m.peak)) weather = m.peak;
      else if (p.type === "breakdown" && !bridge++)
        weather =
          [dull ? "Rain" : "Stars", dull ? "Fog" : "Dust Motes", "None"].find(
            (w) => may(w) && w !== pick.weather,
          ) ?? weather;
      else if ((q.storm ?? 0) > 0.8 && may("Storm")) weather = "Storm";
      else if ((q.rain ?? 0) > 0.7 && may("Rain")) weather = "Rain";
      else if (
        p.type === "intro" &&
        weather !== set.weather &&
        may("Dust Motes")
      )
        weather = "Dust Motes";
    }
    return {
      weather,
      effects: fx[i],
      camera: fixed.camera ?? pick.camera,
      type: p.type,
    };
  });
  if (!fixed.effects)
    pick.effects = auto.effects = [
      ...new Set(pick.parts[song.parts.indexOf(song.peak)].effects),
    ].filter((x) => allFx[x]);
  pick.why = why(pick, R, song, fixed, set);
  return pick;
}
const and = (a) =>
  a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
const near = (v, words) =>
  words[
    Math.min(
      words.length - 1,
      Math.max(0, Math.floor(((v + 1) / 2) * words.length)),
    )
  ];
// One line, made only of what really led to this pick.
function why(pick, R, song, fixed, set) {
  const w = worlds[pick.set],
    words = R.hits
      .filter(
        (h) =>
          !h.neg &&
          library[h.name].themes.some((k) => w.themes.includes(k)) &&
          h.sum >= (R.family ? 0.6 : 0.45),
      )
      .slice(0, 3)
      .map((h) => `“${h.word.replace(/^(i|a|the|my) /, "")}”`),
    because = [];
  // A loud song with a low mood is dark, not sad.
  const tint =
    R.energy > 0.15 && R.bright < -0.15
      ? "dark"
      : near(R.bright, ["dark", "sad", "moody", "warm", "bright"]);
  const parts = scoreOf(pick.set, R);
  if (R.asked) because.push(`you asked for ${R.asked.toLowerCase()}`);
  // The kind of music comes first when it weighed the most.
  const kind = parts.kind > 0.2 && R.family ? `it is ${R.family.says}` : "";
  if (kind && parts.kind >= parts.about * 0.6) because.push(kind);
  if (parts.quiet > 0.25) because.push("it is about someone who is gone");
  if (words.length) because.push(`the words say ${and([...new Set(words)])}`);
  if (kind && !because.includes(kind)) because.push(kind);
  if (!R.asked && !R.weak)
    because.push(
      `it sounds ${near(R.energy, ["very quiet", "calm", "relaxed", "driving", "high-energy"])} and ${tint}`,
    );
  if (R.bpm) because.push(`it runs at ${R.bpm} BPM`);
  else because.push("the tempo is unknown, so tap it in if you can");
  const withs = [
      pick.weather !== "None" ? pick.weather.toLowerCase() : "",
      pick.hour !== "Night" ? pick.hour.toLowerCase() + " light" : "",
      pick.season !== "None" ? pick.season.toLowerCase() + " colors" : "",
    ].filter(Boolean),
    head = `${fixed.set ? "Your pick, " : ""}${pick.set}${withs.length ? " with " + and(withs) : ""}`;
  if (R.weak)
    return `${head}. There is little to go on here (${R.lines ? "few telling words" : "no words"}, ${R.heard ? "short sound" : "no sound"}), so this is a neutral fit for ${near(R.energy, ["a quiet", "a calm", "a mid-tempo", "a driving", "a loud"])} song.`;
  void [song, set];
  return `${head}, because ${and(because)}.`;
}
export const remember2 = (want, state, pick) => ({
  ...pick.auto,
  mood: pick.mood,
  genre: state.genre ?? "",
  heard: !!(want.ear || state.sound),
  sig: signature2(want, state),
});
