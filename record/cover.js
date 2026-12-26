// The song's cover as a picture that can be painted onto a record. Loading takes
// a moment, so the first frames may still show the pinwheel.
import { textSeed } from "./space.js";
const covers = new Map();
const waiting = new Set();
export const onCover = (f) => waiting.add(f);
export function sleeve(url) {
  if (!url) return null;
  let c = covers.get(url);
  if (!c) {
    if (covers.size > 12) covers.delete(covers.keys().next().value);
    c = { key: "p" + textSeed(url), picture: null };
    covers.set(url, c);
    if (typeof Image !== "undefined") {
      const img = new Image();
      c.ready = new Promise((done) => {
        img.onload = () => {
          c.picture = img;
          done();
          for (const f of waiting) f();
        };
        img.onerror = () => done();
      });
      img.src = url;
    } else c.ready = Promise.resolve();
  }
  return c.picture ? c : null;
}
// An export waits for it, so its first frame already has the label.
export async function coverReady(url) {
  sleeve(url);
  await covers.get(url)?.ready;
}
