// The Auto Director. It listens to what the song is like, picks a world and
// everything around it, and says why. Choices made by hand always stand.
// Nothing here is drawn by chance: the same song, settings and shuffle number
// give the same answer.
import { kinds, lyricMood, odds } from "../genre.js";
import { formsOf } from "../feelings.js";
import { clamp, hash, textSeed } from "./space.js";
import { classic as list, sets } from "./sets/index.js";
import { backdrops } from "./backdrops.js";
import { arms, bodies, records } from "./vinyl.js";
import { skies } from "./weathering.js";
import { effects } from "./effects.js";
import { things } from "./objects.js";

// How each mood wants the scene. punch: how hard things bounce. glow: how many
// windows are lit. peak: the weather of the biggest part. big, calm: cameras.
export const moods = {
  Night: {
    says: "it feels like a late night",
    punch: 0.95,
    glow: 1,
    camera: ["Steady", "Mixed"],
    drop: "Drop Push",
    effects: 1,
    objects: 0,
    colors: ["Nightfall", "Orchid"],
    finish: ["Anamorphic", "8mm Film"],
  },
  Party: {
    says: "it is made for dancing",
    punch: 1.4,
    glow: 1.25,
    camera: ["Beat Punch", "Mixed"],
    drop: "Drop Push",
    peak: "Confetti",
    effects: 5,
    objects: 1,
    colors: ["Candy", "Nightfall", "Orchid"],
    finish: ["Chromatic", "Bloom", "Anamorphic"],
  },
  Hype: {
    says: "it sounds hyped",
    punch: 1.25,
    glow: 1.15,
    camera: ["Mixed", "Beat Punch"],
    drop: "Drop Push",
    peak: "Fireworks",
    effects: 4,
    objects: 1,
    colors: ["Gold", "Inferno", "Rose"],
    finish: ["Anamorphic", "VHS"],
  },
  Hard: {
    says: "it hits hard",
    punch: 1.3,
    glow: 0.8,
    camera: ["Beat Punch", "Mixed"],
    drop: "Drop Push",
    peak: "Storm",
    effects: 3,
    objects: 1,
    colors: ["Inferno", "Rose", "Terminal"],
    finish: ["Chromatic", "Glitch", "8mm Film"],
  },
  Sad: {
    says: "it sounds sad",
    punch: 0.5,
    glow: 0.45,
    camera: ["Steady", "Follow"],
    effects: 1,
    objects: 1,
    colors: ["Glacier", "Winter", "Ocean"],
    finish: ["Anamorphic"],
  },
  Love: {
    says: "it is a love song",
    punch: 0.7,
    glow: 0.95,
    camera: ["Orbit", "Steady"],
    effects: 2,
    objects: 2,
    colors: ["Rose", "Candy", "Amber"],
    finish: ["Bloom", "8mm Film"],
  },
  Chill: {
    says: "it is laid back",
    punch: 0.6,
    glow: 0.8,
    camera: ["Steady", "Orbit"],
    effects: 1,
    objects: 2,
    colors: ["Amber", "Forest", "Orchid"],
    finish: ["VHS", "8mm Film"],
  },
  Wonder: {
    says: "it sounds dreamy",
    punch: 0.7,
    glow: 0.95,
    camera: ["Orbit", "Steady"],
    peak: "Shooting Stars",
    effects: 2,
    objects: 1,
    colors: ["Orchid", "Winter", "Glacier"],
    finish: ["Bloom", "Anamorphic"],
  },
};
// Effects that wait for the big parts.
const loud = new Set([
  "Shockwaves",
  "Lasers",
  "Searchlights",
  "Strobe",
  "Fireworks",
  "Shake",
]);
const fit = (entry, mood) => {
  const i = (entry.fits ?? "").split(" ").indexOf(mood);
  return i < 0 ? 0 : i ? 0.62 : 1;
};

// ---- What the song is like
const heard = new WeakMap();
export function feel(song, { state }) {
  let f = heard.get(song);
  if (f && f.genre === state.genre && f.forced === state.songType) return f;
  const { cues, grid } = state,
    sound = state.sound?.getChannelData ? state.sound : null;
  const o = odds({
      sound,
      cues,
      genre: state.genre,
      bpm: sound ? grid.bpm : 0,
    }),
    m = lyricMood(cues);
  // A song type set by hand counts as heard.
  if (kinds.includes(state.songType))
    for (const k of kinds) o[k] = k === state.songType ? 0.85 : 0.03;
  const said = (name) =>
      clamp(
        (song.acts.count[name] ?? 0) /
          Math.max(2, Math.min(5, cues.length * 0.16)),
      ),
    // Without a drum on most beats, a quick count is a slow song counted double.
    calm =
      song.kicks &&
      song.kicks.length / song.duration < (grid.bpm / 60) * 0.35 &&
      grid.bpm > 104,
    bpm = calm ? grid.bpm / 2 : grid.bpm,
    fast = clamp((bpm - 95) / 45),
    slow = clamp((96 - bpm) / 28);
  // How much of the song is loud, and how far it drops.
  const long =
    song.parts.reduce(
      (s, p) => s + (p.type === "drop" ? p.to - p.from : 0),
      0,
    ) / song.duration;
  const kicks = song.kicks
    ? clamp((song.kicks.length / song.duration - 0.6) / 1.3)
    : 0.4;
  const drive = sound ? clamp(0.55 * kicks + 0.45 * fast) : 0.5 * fast;
  const score = {
    Night:
      0.46 + 0.4 * said("drive") + 0.3 * said("night") + 0.15 * said("lights"),
    Party:
      1.05 * o.Electronic +
      0.55 * o.Pop +
      0.5 * m.bright +
      0.35 * said("dance") +
      0.25 * said("party") +
      0.35 * drive -
      0.3 * slow,
    Hype:
      1.15 * o["Hip-Hop"] + 0.45 * m.rich + 0.2 * said("party") + 0.15 * drive,
    Hard:
      1.05 * o.Rock +
      0.9 * m.hard +
      0.3 * said("boom") +
      0.15 * drive -
      0.15 * slow,
    Sad:
      0.9 * o.Emotional +
      1.1 * m.sad +
      0.45 * said("alone") +
      0.4 * slow -
      0.45 * drive -
      0.4 * said("party"),
    Love:
      0.35 * o.Emotional +
      0.3 * o.Pop +
      0.95 * said("love") +
      0.25 * said("bloom") -
      0.3 * m.sad,
    Chill: 1.1 * o.Chill + 0.25 * slow + 0.15 * m.dreamy - 0.3 * drive,
    Wonder:
      0.35 * o.Chill +
      0.2 * o.Electronic +
      0.75 * m.dreamy +
      0.45 * said("stars") +
      0.35 * said("fly"),
  };
  const mood = Object.entries(score).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  // Every word once, with all the forms the triggers know it by.
  const words = new Map();
  for (const q of cues)
    for (const raw of q.text.match(/\S+/gu) ?? []) {
      const forms = formsOf(raw),
        w = words.get(forms[0]);
      if (w) w.n++;
      else if (forms.length) words.set(forms[0], { n: 1, forms });
    }
  f = {
    genre: state.genre,
    forced: state.songType,
    odds: o,
    lyric: m,
    score,
    mood,
    words,
    drive,
    slow,
    fast,
    long,
    said,
    bpm: Math.round(bpm),
    sung: cues.length,
  };
  heard.set(song, f);
  return f;
}
const kindSays = {
  Electronic: "electronic",
  Emotional: "emotional",
  "Hip-Hop": "like hip-hop",
  Rock: "like rock",
  Pop: "like pop",
  Chill: "calm",
};
const wordsOf = new Map();
function matches(set, f) {
  if (!wordsOf.has(set.name))
    wordsOf.set(set.name, new Set(set.words.split(/\s+/)));
  const mine = wordsOf.get(set.name),
    hits = [];
  const found = new Map();
  for (const { n, forms } of f.words.values()) {
    const w = forms.find((x) => mine.has(x));
    if (w) found.set(w, (found.get(w) ?? 0) + n);
  }
  hits.push(...found);
  return hits.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}
export function setScore(set, f) {
  const hits = matches(set, f),
    many = hits.reduce((s, [, n]) => s + n, 0);
  return (
    kinds.reduce((s, k) => s + f.odds[k] * (set.tags[k] ?? 0), 0) * 0.62 +
    0.75 * fit(set, f.mood) +
    0.22 * Math.min(4, hits.length) +
    0.07 * Math.min(6, many - hits.length) +
    // Some words leave no doubt.
    (set.sure && hits.some(([w]) => set.sure.split(" ").includes(w))
      ? 1.3
      : 0) +
    (set === list[0] ? 0.16 : 0)
  );
}
const vivid = (p) => {
  if (!p) return 0;
  return Math.max(
    ...p.slice(0, 3).map((h) => {
      const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      return (Math.max(...v) - Math.min(...v)) / 255;
    }),
  );
};
// What the choice depends on besides the sound itself. A project remembers its
// picks with this, so it opens the same after the sound was squeezed for a link.
export const signature = (want, state) =>
  textSeed(
    [
      state.cues.map((q) => q.text).join("\n"),
      state.songType ?? "Auto",
      want.seed ?? 0,
      want.fixed?.set ?? "",
    ].join("|"),
  ).toString(36);
export const remember = (want, state, pick) => ({
  ...pick.auto,
  mood: pick.mood,
  sig: signature(want, state),
});

const cache = new WeakMap();
export function resolve(want, { state, song }) {
  let mine = cache.get(song);
  if (!mine) cache.set(song, (mine = new Map()));
  const colors = state.swatch ?? null,
    key = [
      want.seed ?? 0,
      JSON.stringify(want.fixed ?? {}),
      want.kept ? JSON.stringify(want.kept) : "",
      state.genre ?? "",
      state.songType ?? "",
      colors?.join() ?? "",
    ].join("|");
  let pick = mine.get(key);
  if (!pick) {
    if (mine.size > 40) mine.clear();
    mine.set(key, (pick = choose(want, state, song, colors)));
  }
  return pick;
}
function choose(want, state, song, colors) {
  const fixed = want.fixed ?? {},
    n = want.seed ?? 0,
    f = feel(song, { state }),
    kept =
      want.kept && want.kept.sig === signature(want, state) ? want.kept : null;
  const mood = kept?.mood && moods[kept.mood] ? kept.mood : f.mood,
    m = moods[mood];
  // Songs that read alike still differ a little. Shuffling widens that.
  const salt =
      textSeed(
        state.cues.map((q) => q.text).join() + Math.round(song.duration),
      ) % 9973,
    chance = (name, k) =>
      hash((textSeed(name + k) % 7919) + salt + n * 101) * (n ? 0.95 : 0.3);
  const best = (names, score, k) =>
    names
      .map((name) => [name, score(name) + chance(name, k)])
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const from = (group, k, extra = () => 0) =>
    best(
      Object.keys(group).filter((name) => !group[name].v),
      (name) => 0.8 * fit(group[name], mood) + extra(name),
      k,
    );

  // Shuffle walks down the list of worlds that suit the song, best first.
  const order = list
    .map((s) => [s.name, setScore(s, f)])
    .sort((a, b) => b[1] - a[1]);
  const name = fixed.set ?? kept?.set ?? order[n % order.length][0],
    set = sets[name];
  const share = (act, most) => most * f.said(act);
  const auto = {
    set: name,
    backdrop: from(
      backdrops,
      "room",
      (b) => [1.1, 0.75, 0.6][set.backdrops.indexOf(b)] ?? 0,
    )[0][0],
    theme: best(
      [
        "Set",
        ...(vivid(colors) > 0.16 ? ["Cover"] : []),
        ...(n ? m.colors : []),
      ],
      (p) =>
        p === "Set" ? 0.72 + (set.own ? 0.6 : 0) : p === "Cover" ? 1.05 : 0.45,
      "colors",
    )[0][0],
    hour: best(
      ["Night", "Dawn", "Day", "Sunset"],
      (h) =>
        (h === set.hour ? 1 : 0) +
        (h === "Sunset"
          ? (mood === "Love" ? 0.85 : 0) + share("sun", 0.5)
          : 0) +
        (h === "Dawn"
          ? f.words.has("morning") ||
            f.words.has("sunrise") ||
            f.words.has("dawn")
            ? 0.8
            : 0
          : 0) +
        (h === "Day" ? share("sun", 0.4) - 0.2 : 0) +
        (h === "Night" ? share("night", 0.6) + (mood === "Sad" ? 0.3 : 0) : 0),
      "hour",
    )[0][0],
    record: from(
      records,
      "vinyl",
      (r) =>
        (r === "Picture Disc" ? (state.cover ? 0.25 : -1) : 0) +
        (r === "Classic Black" && !n ? 0.25 : 0),
    )[0][0],
    body: from(bodies, "body")[0][0],
    arm: from(arms, "arm")[0][0],
    weather: from(
      skies,
      "weather",
      (w) =>
        (w === set.weather ? 0.95 : 0) +
        (w === "None" ? (mood === "Sad" ? 0.3 : 0.62) : 0) +
        (w === "Rain" ? share("rain", 0.7) : 0) +
        (w === "Snow" ? share("snow", 0.7) - (set.snowy ? 0 : 0.5) : 0) +
        (w === "Storm" ? share("storm", 0.6) : 0) +
        (w === "Stars" ? share("stars", 0.4) : 0) +
        (w === "Petals" ? share("bloom", 0.5) : 0) +
        (w === "Embers" ? share("fire", 0.4) : 0) -
        (set.snowy && w !== "Snow" && w !== "None" && w !== "Aurora" ? 0.6 : 0),
    )[0][0],
    effects: from(effects, "fx", (e) => (set.effects?.includes(e) ? 0.7 : 0))
      .filter(([, v]) => v > 0.55)
      .slice(0, m.effects)
      .map(([e]) => e),
    camera:
      m.camera[
        Math.min(
          m.camera.length - 1,
          n ? Math.floor(hash(salt + n * 7) * m.camera.length) : 0,
        )
      ],
    finish: best(
      ["Clean", ...m.finish],
      (q) => (q === "Clean" ? 0.8 : 0.55),
      "finish",
    )[0][0],
  };
  const room = backdrops[fixed.backdrop ?? auto.backdrop];
  auto.objects = room?.open
    ? []
    : from(
        things,
        "things",
        (o) =>
          (set.objects?.includes(o) ? 0.6 : 0) +
          (o === "Album Sleeve" ? (state.cover ? 0.3 : -0.6) : 0) +
          (o === "Gift Boxes" && !set.objects?.includes(o) ? -1 : 0),
      )
        .filter(([, v]) => v > 0.5)
        .slice(0, Math.max(m.objects, set.objects ? 2 : 0))
        .map(([o]) => o);
  Object.assign(auto, kept);
  delete auto.sig;
  delete auto.mood;
  const pick = {
    ...auto,
    ...fixed,
    auto,
    mood,
    punch: m.punch,
    glow: m.glow,
    song: f,
  };
  // The mood shifts with the song: quiet parts stay quiet, the biggest one gets
  // everything. What was fixed by hand holds from start to end.
  pick.parts = song.parts.map((p) => {
    const lines = state.cues.filter(
        (q) => q.t >= p.from - 0.4 && q.t < p.to - 0.4,
      ),
      says = lines.length > 1 ? lyricMood(lines) : null,
      big = p.type === "drop";
    let weather = pick.weather;
    if (!fixed.weather && !set.snowy) {
      if (says && says.hard > 0.6 && mood !== "Hard" && says.sad < 0.4)
        weather = "Embers";
      else if (says && says.sad > 0.7 && mood !== "Sad" && mood !== "Party")
        weather = "Rain";
      if (
        p === song.peak &&
        m.peak &&
        ["None", "Dust Motes", "Stars", "Fireflies", "Embers", "Fog"].includes(
          weather,
        )
      )
        weather = m.peak;
    }
    const fx = fixed.effects
      ? pick.effects
      : pick.effects.filter(
          (e) => big || (!loud.has(e) && !["intro", "outro"].includes(p.type)),
        );
    const next = song.parts[song.parts.indexOf(p) + 1],
      push = big || (p.type === "build" && next?.type === "drop"),
      camera =
        fixed.camera ??
        (push && m.drop && song.parts.length > 2 ? m.drop : pick.camera);
    return { weather, effects: fx, camera };
  });
  pick.why = why(pick, set, f, song, fixed);
  return pick;
}
const and = (a) =>
  a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
function why(pick, set, f, song, fixed) {
  const top = Object.entries(f.odds).reduce((a, b) => (b[1] > a[1] ? b : a)),
    said = matches(set, f)
      .slice(0, 3)
      .map(([w]) => `“${w}”`),
    drops = song.parts.filter((p) => p.type === "drop").length;
  const because = [moods[pick.mood].says];
  if (said.length) {
    const sure = matches(set, f).some(([w]) =>
      set.sure?.split(" ").includes(w),
    );
    because[sure ? "unshift" : "push"](`the words say ${and(said)}`);
  }
  if (song.heard && top[1] > 0.3)
    because.push(`the sound is ${kindSays[top[0]]}`);
  because.push(`it runs at ${f.bpm} BPM`);
  if (song.heard && drops > 1 && f.drive > 0.5 && moods[pick.mood].punch > 0.9)
    because.push(`it drops ${drops} times`);
  const withs = [
    pick.weather !== "None" ? pick.weather.toLowerCase() : "",
    pick.hour !== "Night" ? pick.hour.toLowerCase() + " light" : "",
    pick.theme === "Cover" ? "your cover's colors" : "",
  ].filter(Boolean);
  return `${fixed.set ? "Around " : ""}${set.name}${withs.length ? " with " + and(withs) : ""}, because ${and(because.slice(0, 4))}.`;
}
