// Everything Record mode remembers about a project, and how a stranger's file is
// checked before any of it is used.
import { palettes } from "../colors.js";
import { finishes } from "../finishes.js";
import { languages } from "../looks.js";
import { sets } from "./sets/index.js";
import { backdrops } from "./backdrops.js";
import { arms, bodies, records } from "./vinyl.js";
import { skies } from "./weathering.js";
import { effects } from "./effects.js";
import { things } from "./objects.js";
import { cameraNames } from "./camera.js";
import { hours } from "./tones.js";
import { codeStyles, lyricModes } from "./words.js";
import { moods } from "./director.js";
import { spins } from "./spins.js";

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
});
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
      Object.hasOwn(moods, raw.kept.mood)
    )
      out.kept = { ...kept, mood: raw.kept.mood, sig: raw.kept.sig };
  }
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
