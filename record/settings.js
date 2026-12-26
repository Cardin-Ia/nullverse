// Everything Record mode remembers about a project, and how a stranger's file is
// checked before any of it is used.
import { palettes } from "../colors.js";
import { finishes } from "../finishes.js";
import { languages } from "../looks.js";
import { sets } from "./sets/index.js";
import { backdrops } from "./backdrops.js";
import { arms, bodies, records } from "./vinyl.js";
import { skies } from "./weathering.js";
import { allFx as effects } from "./fx.js";
import { things } from "./objects.js";
import { cameraNames } from "./camera.js";
import { hours } from "./tones.js";
import { codeStyles, lyricModes } from "./words.js";
import { moods } from "./director.js";
import { spins } from "./spins.js";
import { feelings, moodNames } from "./read.js";
import { strengths } from "./spell.js";
import { library } from "./lexicon.js";

export const themes = [
  "Set",
  "Cover",
  "Studio",
  ...Object.keys(palettes),
  "Custom",
];
// One value each. The Auto Director fills in whatever is not fixed.
export const single = {
  set: Object.keys(sets),
  backdrop: Object.keys(backdrops),
  theme: themes,
  hour: Object.keys(hours),
  record: Object.keys(records),
  body: Object.keys(bodies),
  arm: Object.keys(arms),
  weather: Object.keys(skies),
  camera: cameraNames,
  finish: [
    ...new Set([
      "Clean",
      "Noir",
      "Sepia",
      "Duotone",
      "CRT",
      "Split Lens",
      ...Object.keys(finishes),
    ]),
  ],
};
export const many = {
  effects: Object.keys(effects),
  objects: Object.keys(things),
};
export const choices = [...Object.keys(single), ...Object.keys(many)];

export const defaults = Object.freeze({
  on: false,
  fixed: {},
  seed: 0,
  lyrics: "Code",
  lang: "Python",
  style: "Docstrings",
  spin: "32 beats",
  strength: 1,
  title: false,
  cover: false,
  type: true,
  colors: null,
  kept: null,
  // ---- Second edition. Without v: 2 a project looks the way it always did.
  v: 1,
  mixed: true,
  onWords: "Normal",
  mood: null,
  season: "Auto",
  ear: null,
  pins: {},
  moments: [],
});
// What a new project starts with.
export const fresh = Object.freeze({ ...defaults, v: 2 });
export const seasons = ["Auto", "None", "Spring", "Summer", "Autumn", "Winter"];
export const wordStrengths = Object.keys(strengths);
export const momentKinds = ["object", "effect", "camera", "set", "tap"];
export const mostMoments = 400;
const groups = { set: sets, backdrop: backdrops, effects, objects: things };
// Whether something only exists in the second edition.
export const isFresh = (kind, name) =>
  !!groups[kind]?.[name]?.v || (kind === "camera" && name === "Story");
const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
function cleanPins(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw).slice(0, 600))
    if (
      /^\d{1,4}\.\d{1,3}$/.test(k) &&
      Array.isArray(v) &&
      typeof v[0] === "string" &&
      v[0].length < 80 &&
      (v[1] === "None" || Object.hasOwn(library, v[1]))
    )
      out[k] = [v[0], v[1]];
  return out;
}
const momentOk = {
  object: (n) => Object.hasOwn(library, n),
  effect: (n) => Object.hasOwn(effects, n),
  camera: (n) => cameraNames.includes(n),
  set: (n) => Object.hasOwn(sets, n),
  tap: (n) => typeof n === "string" && n.length < 40,
};
// Things put on the timeline or played live: when, what, and where on the record.
export function cleanMoments(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const m of raw.slice(0, mostMoments)) {
    if (
      !m ||
      !num(m.t, 0, 7200) ||
      !Object.hasOwn(momentOk, m.k) ||
      !momentOk[m.k](m.n)
    )
      continue;
    const q = { t: Math.round(m.t * 1000) / 1000, k: m.k, n: m.n };
    if (num(m.r, 0, 1) && num(m.a, -10, 10))
      ((q.r = Math.round(m.r * 1000) / 1000),
        (q.a = Math.round(m.a * 1000) / 1000));
    if (num(m.d, 0.2, 600)) q.d = Math.round(m.d * 100) / 100;
    out.push(q);
  }
  return out.sort((a, b) => a.t - b.t);
}
const color = /^#[0-9a-f]{6}$/i;
export const cleanColors = (v) =>
  Array.isArray(v) && v.length === 4 && v.every((c) => color.test(c))
    ? v.map((c) => c.toLowerCase())
    : null;
function cleanPicks(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const k in single) if (single[k].includes(raw[k])) out[k] = raw[k];
  for (const k in many)
    if (Array.isArray(raw[k]))
      out[k] = [...new Set(raw[k].filter((v) => many[k].includes(v)))].slice(
        0,
        8,
      );
  return out;
}
export function clean(raw) {
  const out = { ...defaults, fixed: {} };
  if (!raw || typeof raw !== "object") return out;
  out.on = raw.on === true;
  out.fixed = cleanPicks(raw.fixed);
  if (Number.isInteger(raw.seed) && raw.seed >= 0 && raw.seed < 1e6)
    out.seed = raw.seed;
  if (Object.hasOwn(lyricModes, raw.lyrics)) out.lyrics = raw.lyrics;
  if (languages.includes(raw.lang)) out.lang = raw.lang;
  if (codeStyles.includes(raw.style)) out.style = raw.style;
  if (spins.includes(raw.spin)) out.spin = raw.spin;
  if (Number.isFinite(raw.strength))
    out.strength = Math.min(
      1.6,
      Math.max(0.2, Math.round(raw.strength * 100) / 100),
    );
  for (const k of ["title", "cover"]) out[k] = raw[k] === true;
  out.type = raw.type !== false;
  out.colors = cleanColors(raw.colors);
  if (out.fixed.theme === "Custom" && !out.colors) delete out.fixed.theme;
  if (
    raw.kept &&
    typeof raw.kept.sig === "string" &&
    raw.kept.sig.length < 16
  ) {
    const kept = cleanPicks(raw.kept);
    if (
      Object.keys(kept).length === choices.length &&
      (Object.hasOwn(moods, raw.kept.mood) ||
        Object.hasOwn(feelings, raw.kept.mood))
    ) {
      out.kept = { ...kept, mood: raw.kept.mood, sig: raw.kept.sig };
      // What was known of the song when it was picked.
      if (typeof raw.kept.genre === "string")
        out.kept.genre = raw.kept.genre.slice(0, 60);
      if (typeof raw.kept.heard === "boolean") out.kept.heard = raw.kept.heard;
    }
  }
  // ---- Second edition
  out.mixed = raw.mixed !== false;
  if (Object.hasOwn(strengths, raw.onWords)) out.onWords = raw.onWords;
  if (moodNames.includes(raw.mood)) out.mood = raw.mood;
  if (seasons.includes(raw.season)) out.season = raw.season;
  if (raw.ear && num(raw.ear.energy, -1, 1) && num(raw.ear.mood, -1, 1))
    out.ear = {
      bpm: num(raw.ear.bpm, 40, 240) ? raw.ear.bpm : 0,
      energy: raw.ear.energy,
      mood: raw.ear.mood,
    };
  out.pins = cleanPins(raw.pins);
  out.moments = cleanMoments(raw.moments);
  // Anything new brings the new look with it.
  const f = out.fixed;
  if (
    raw.v === 2 ||
    out.moments.length ||
    Object.keys(out.pins).length ||
    out.mood ||
    isFresh("camera", f.camera) ||
    ["set", "backdrop"].some((k) => isFresh(k, f[k])) ||
    ["effects", "objects"].some((k) => f[k]?.some((n) => isFresh(k, n)))
  )
    out.v = 2;
  return out;
}
// Only what differs from a fresh start, to keep links short.
export function slim(s) {
  const out = {};
  for (const k in defaults) {
    if (
      k === "fixed"
        ? !Object.keys(s.fixed).length
        : JSON.stringify(s[k]) === JSON.stringify(defaults[k])
    )
      continue;
    out[k] = s[k];
  }
  return Object.keys(out).length ? out : null;
}
// The same settings object is used for many frames, so it is checked once.
const checked = new WeakMap();
export function tidy(raw) {
  if (!raw || typeof raw !== "object") return clean(raw);
  let out = checked.get(raw);
  if (!out) checked.set(raw, (out = clean(raw)));
  return out;
}
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
