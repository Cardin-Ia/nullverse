// The picture chat apps show for a shared song: its title beside a real frame.
import { draw } from "./scene.js";
import { best } from "./record/stage.js";
import { coverReady } from "./record/cover.js";
import { propsFor } from "./record/props.js";

// A finished line from the first half, with a few words already behind it.
export function moment({ cues, duration }) {
  const early = cues.slice(0, Math.max(3, Math.ceil(cues.length / 2)));
  const count = (q) => q.text.match(/\S+/gu)?.length ?? 0;
  let i = early.findLastIndex((q) => count(q) >= 3 && count(q) <= 7);
  if (i < 0) i = Math.max(0, early.findLastIndex(count));
  const q = cues[i],
    end = cues[i + 1]?.t ?? duration;
  return Math.max(
    q.t,
    Math.min(q.words?.at(-1)?.end ?? end, end - 0.6, duration),
  );
}
// Words that fit the width, at most three lines.
function wrap(g, text, width) {
  const lines = [""];
  for (const word of text.split(/\s+/)) {
    const next = (lines.at(-1) + " " + word).trim();
    if (!lines.at(-1) || g.measureText(next).width <= width)
      lines[lines.length - 1] = next;
    else lines.push(word);
  }
  return lines;
}
const surface = (w, h) =>
  Object.assign(document.createElement("canvas"), { width: w, height: h });
export async function songCard(title, state, cover) {
  await document.fonts.load('700 72px "Space Grotesk"');
  const spun = !!state.record?.on;
  // A record has its own framing, so it is drawn to fit the space.
  const frame = surface(1080, spun ? 972 : 1920);
  if (spun) {
    if (state.cover) await coverReady(state.cover);
    await propsFor(state);
    draw(frame, best(state), {
      ...state,
      record: { ...state.record, lyrics: "Hidden" },
    });
  } else draw(frame, moment(state), state);
  const c = surface(1200, 630),
    g = c.getContext("2d");
  const [hot, , , deep] = state.palette;
  g.fillStyle = "#0b0a10";
  g.fillRect(0, 0, 1200, 630);
  const wash = g.createLinearGradient(0, 0, 900, 630);
  wash.addColorStop(0, deep);
  wash.addColorStop(1, "#0b0a10");
  g.fillStyle = wash;
  g.fillRect(0, 0, 1200, 630);
  // The sung line runs through y 940 of the frame. Its left side dissolves.
  const side = surface(700, 630),
    k = side.getContext("2d");
  k.drawImage(frame, 0, spun ? 0 : 454, 1080, 972, 0, 0, 700, 630);
  const edge = k.createLinearGradient(0, 0, 190, 0);
  edge.addColorStop(0, "#0000");
  edge.addColorStop(1, "#000");
  k.globalCompositeOperation = "destination-in";
  k.fillStyle = edge;
  k.fillRect(0, 0, 700, 630);
  g.drawImage(side, 500, 0);
  const art = cover ? new Image() : null;
  if (art) art.src = cover;
  const shown = await art?.decode().then(
    () => true,
    () => false,
  );
  let size = shown ? 60 : 72,
    lines;
  do {
    g.font = `700 ${size}px "Space Grotesk"`;
    lines = wrap(g, title, 430);
    size -= 4;
  } while (
    size > 32 &&
    (lines.length > (shown ? 3 : 4) ||
      lines.some((l) => g.measureText(l).width > 430))
  );
  size += 4;
  lines = lines.slice(0, shown ? 3 : 5);
  g.textBaseline = "middle";
  const step = size * 1.12,
    top = shown ? 372 : 315 - ((lines.length - 1) * step) / 2;
  g.fillStyle = hot;
  if (shown) {
    const w = Math.min(art.naturalWidth, art.naturalHeight);
    g.save();
    g.beginPath();
    g.roundRect(56, 52, 250, 250, 18);
    g.clip();
    g.drawImage(
      art,
      (art.naturalWidth - w) / 2,
      (art.naturalHeight - w) / 2,
      w,
      w,
      56,
      52,
      250,
      250,
    );
    g.restore();
  } else g.fillRect(56, top - size * 0.5 - 34, 64, 8);
  g.fillStyle = "#fff";
  lines.forEach((l, k) => g.fillText(l, 56, top + k * step, 430));
  const logo = new Image();
  logo.src = "./nullverse.svg";
  const marked = await logo.decode().then(
    () => true,
    () => false,
  );
  if (marked) g.drawImage(logo, 56, 549, 52, 52);
  const x = marked ? 120 : 56;
  g.font = '700 28px "Space Grotesk"';
  g.fillStyle = "#fff";
  g.fillText("Nullverse", x, 565);
  const middle = x + g.measureText("Nullverse").width / 2;
  g.font = '400 18px "Space Grotesk"';
  g.fillStyle = "#ffffffb3";
  g.textAlign = "center";
  g.fillText("by Cardin Ia", middle, 591);
  return c.toDataURL("image/jpeg", 0.86).split(",")[1];
}
