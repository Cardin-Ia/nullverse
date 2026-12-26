import { sets } from "./sets/index.js";
export const resolve = (want) => ({
  set: "Night Drive",
  backdrop: sets[want.fixed?.set ?? "Night Drive"].backdrops[0],
  theme: "Set",
  hour: sets[want.fixed?.set ?? "Night Drive"].hour,
  record: "Classic Black",
  arm: "S-Curve",
  body: "Midnight",
  weather: sets[want.fixed?.set ?? "Night Drive"].weather ?? "None",
  effects: sets[want.fixed?.set ?? "Night Drive"].effects ?? [],
  objects: [],
  camera: "Steady",
  finish: "Clean",
  ...want.fixed,
  ...{},
});
