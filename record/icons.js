// Small still pictures of everything in the word library, for buttons.
import { library } from "./lexicon.js";
import { modelOf, modelsReady, raster } from "./mesh.js";
import {
  drawPicture,
  hasPicture,
  loadPictures,
  picturesReady,
} from "./pictures.js";
export { loadPictures as loadIcons };
import { surface } from "./space.js";

// Entries that only change the scene still need a face.
const faces = {
  Hands: "👋",
  "Hands Up": "🎉",
  Lighthouse: "⚓",
  City: "🌃",
  Neon: "💡",
  Dark: "🌙",
};
const light = {
  sun: [-0.44, 0.68, 0.58],
  key: [0.86, 0.82, 0.74],
  fill: [0.5, 0.53, 0.6],
  low: [0.12, 0.11, 0.13],
  lamp: [1, 0.8, 0.5],
  rim: 0.14,
  snow: 0,
  lit: 1,
};
const done = new Map();
export function iconOf(name, size = 64) {
  const key = name + size,
    c = surface(size, size),
    g = c.getContext("2d");
  let pic = done.get(key);
  if (!pic) {
    pic = surface(size, size);
    const e = library[name],
      art = e?.pictures[0] ?? faces[name],
      m = e?.models[0] && modelOf(e.models[0]),
      p = pic.getContext("2d");
    if (m && !e.pictures.length) {
      const r = raster(m, {
          px: size,
          yaw: 0.7,
          sp: 0.42,
          cp: 0.91,
          look: light,
        }),
        q = surface(r.w, r.h),
        d = q.getContext("2d").createImageData(r.w, r.h);
      d.data.set(r.data);
      q.getContext("2d").putImageData(d, 0, 0);
      const f = Math.min(size / r.w, size / r.h) * 1.1;
      p.drawImage(
        q,
        (size - r.w * f) / 2,
        (size - r.h * f) / 2,
        r.w * f,
        r.h * f,
      );
    } else if (hasPicture(art))
      drawPicture(
        { g: p, c: { warm: "#ffc46e", cream: "#fff6e8" } },
        art,
        size / 2,
        size / 2,
        size * 0.94,
      );
    // Before the sheets arrive this is only a stand-in.
    if (picturesReady() && modelsReady()) done.set(key, pic);
  }
  g.drawImage(pic, 0, 0);
  c.className = "icon";
  return c;
}
