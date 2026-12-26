// What "Mixed" stands for on each line. Seeded by position, so preview,
// seeking, shared links and export always agree.
import { hash } from "./glyphs.js";
import { palettes } from "./colors.js";

export const languages = [
  "JavaScript",
  "TypeScript",
  "Python",
  "Ruby",
  "Java",
  "C",
  "HTML",
  "Assembly",
];
export const motions = [
  "Macro Track",
  "Beat Snap",
  "Push In",
  "Pull Back",
  "Orbit",
  "Handheld",
  "Whip Pan",
  "Crane",
  "Drop",
  "Pendulum",
  "Pulse",
  "Dutch Tilt",
  "Dolly Zoom",
  "Corkscrew",
  "Aftershock",
  "Float",
  "Rack Slide",
  "Heartbeat Cam",
  "Stair Step",
  "Slingshot",
];
export const scenes = [
  "Cinema",
  "Prism",
  "Tape",
  "Rain",
  "Smoke",
  "Embers",
  "Storm",
  "Aurora",
  "Snow",
  "Fireflies",
  "Bokeh",
  "Warp",
  "Light Leaks",
  "Data Fall",
  "Contours",
  "Shutters",
];
// Mixed keeps its first six, so songs that already use it look the same.
export const themes = [
  "Rose",
  "Glacier",
  "Amber",
  "Orchid",
  "Terminal",
  "Paper",
];

function shuffled(list, pass, seed) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(hash(seed + pass * 131 + i * 17) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
// Every option appears once per pass and never twice in a row.
export function cycle(list, n, seed) {
  const pass = Math.floor(n / list.length),
    order = shuffled(list, pass, seed);
  if (pass && order[0] === shuffled(list, pass - 1, seed).at(-1))
    [order[0], order[1]] = [order[1], order[0]];
  return order[n % list.length];
}
export const languageAt = (mode, i) =>
  mode === "Mixed" ? cycle(languages, i, 11) : mode;
// The crash belongs to the line picked in the editor. It needs a build-up.
export const motionAt = (mode, i, crash) =>
  mode !== "Mixed"
    ? mode
    : i === crash
      ? "Editor Crash"
      : cycle(motions, i, 23);
// Scenery and color hold for two lines and take turns changing.
export const sceneAt = (mode, i) =>
  mode === "Mixed" ? cycle(scenes, i >> 1, 37) : mode;
export const paletteAt = (theme, i, fixed) =>
  theme === "Mixed" ? palettes[cycle(themes, (i + 1) >> 1, 53)] : fixed;
