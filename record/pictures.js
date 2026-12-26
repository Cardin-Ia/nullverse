// The pictures words turn into. One sheet holds them all, and it loads the first
// time Record mode opens.
import { TAU, clamp, keep, soft, surface } from "./space.js";
import { across, cell, order } from "./art/pictures.js";

let sheet = null,
  asked;
const slot = new Map(order.map((e, i) => [e, i]));
export const usePictures = (image) => (sheet = image);
export const picturesReady = () => !!sheet;
export const hasPicture = (e) => slot.has(e);
export const pictureUrl = () =>
  new URL("./art/pictures.webp", import.meta.url).href;
export function loadPictures() {
  return (asked ??= new Promise((done, fail) => {
    const i = new Image();
    i.onload = () => done(usePictures(i));
    i.onerror = () => {
      asked = undefined;
      fail(Error("The pictures did not load"));
    };
    i.src = pictureUrl();
  }));
}
// One picture on its own, in color or drained of it.
function cut(e, grey) {
  const i = slot.get(e);
  if (i === undefined || !sheet) return null;
  return keep(
    "pic" + i + grey,
    () => {
      const c = surface(cell, cell),
        g = c.getContext("2d");
      g.drawImage(
        sheet,
        (i % across) * cell,
        Math.floor(i / across) * cell,
        cell,
        cell,
        0,
        0,
        cell,
        cell,
      );
      if (grey) {
        g.globalCompositeOperation = "saturation";
        g.fillStyle = "#808080";
        g.fillRect(0, 0, cell, cell);
        g.globalCompositeOperation = "multiply";
        g.fillStyle = "#8d98a8";
        g.fillRect(0, 0, cell, cell);
        g.globalCompositeOperation = "destination-in";
        g.drawImage(
          sheet,
          (i % across) * cell,
          Math.floor(i / across) * cell,
          cell,
          cell,
          0,
          0,
          cell,
          cell,
        );
      }
      return c;
    },
    220,
  );
}
// size in pixels, x and y its middle.
export function drawPicture(S, e, x, y, size, o = {}) {
  const pic = cut(e, !!o.grey),
    { g } = S;
  if (size < 1) return;
  const was = g.globalAlpha;
  g.save();
  g.translate(x, y);
  if (o.tilt) g.rotate(o.tilt);
  g.scale(o.wide ?? 1, o.high ?? 1);
  g.globalAlpha = was * clamp(o.alpha ?? 1);
  if (pic) g.drawImage(pic, -size / 2, -size / 2, size, size);
  else {
    // Until the sheet arrives a lit token stands in.
    g.drawImage(soft(S.c.warm, 1), -size / 2, -size / 2, size, size);
    g.beginPath();
    g.arc(0, 0, size * 0.2, 0, TAU);
    g.fillStyle = S.c.cream;
    g.fill();
  }
  g.restore();
}
