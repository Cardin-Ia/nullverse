import { expression } from "./syntax.js";
export { expression } from "./syntax.js";
import { events, emotionLayer } from "./emotions.js";
import { tracking, tapeOverlay } from "./tape.js";
import { lightField } from "./atmosphere.js";
import { atmosphere } from "./atmosphere.js";
const clamp = (x) => Math.min(1, Math.max(0, x));
export function current(cues, t) {
  return cues.findLastIndex((q) => q.t <= t);
}
const ease = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
function crashPanel(g, dt) {
  const pulse = 1 - ease((dt - 0.56) / 0.26);
  g.save();
  g.globalAlpha = pulse;
  g.fillStyle = "#09070bd9";
  g.fillRect(0, 0, 1080, 1920);
  g.translate(540, 930);
  g.rotate(0.065);
  g.translate(-455, -156);
  g.fillStyle = "#21131c";
  g.strokeStyle = "#ff514f";
  g.lineWidth = 3;
  g.fillRect(0, 0, 910, 312);
  g.strokeRect(0, 0, 910, 312);
  g.font = '500 39px "IBM Plex Mono"';
  g.fillStyle = "#ff795b";
  g.fillText("×  PROCESS INTERRUPTED", 56, 88);
  g.fillStyle = "#ffeade";
  g.font = '500 54px "IBM Plex Mono"';
  g.fillText(dt < 0.4 ? "Signal lost_" : "Restoring…", 56, 182);
  g.fillStyle = "#ff4131";
  g.fillRect(56, 240, 800 * ease(dt / 0.7), 9);
  g.restore();
}
export function typed(q, t, end, lang, syntax = "Calls", index = 0) {
  const tokens = expression(q.text, lang, q.syntax || syntax, index);
  const parts = [];
  let position = 0,
    elapsed = 0,
    wi = 0;
  for (let j = 0; j < tokens.length; j++) {
    const w = q.words?.[j];
    if (!w || t < w.start) break;
    const { lead, value, tail, role } = tokens[j];
    wi = j;
    elapsed = t - w.start;
    const until = Math.min(end, q.words[j + 1]?.start ?? end, w.end);
    const span = Math.max(0.001, until - w.start);
    const progress = clamp(elapsed / (span * 0.78));
    const chars = Array.from(value);
    let distance = 1 + chars.length * progress;
    if (w.letters?.length === chars.length) {
      const phase = elapsed / span;
      const k = w.letters.findLastIndex((at) => at <= phase);
      const a = w.letters[k],
        b = w.letters[k + 1] ?? 1;
      distance = 1 + k + clamp((phase - a) / Math.max(0.001, b - a));
    }
    const count = Math.min(chars.length, Math.floor(distance));
    const finish = progress >= 1 && count === chars.length ? tail : "";
    parts.push([3, lead], [role, chars.slice(0, count).join("")], [3, finish]);
    position += lead.length + Math.min(chars.length, distance) + finish.length;
  }
  return { parts, position, wi, elapsed };
}
const mix = (a, b, f) => a + (b - a) * f;
function camera(q, t, end, lang, syntax, index) {
  const frame = typed(q, t, end, lang, syntax, index);
  return { ...frame, x: Math.min(-356, 255 - 78 * frame.position) };
}
function ink(g, parts, x, y, palette, split) {
  for (const [role, s] of parts) {
    if (!s) continue;
    if (split > 0.5) {
      g.save();
      g.globalAlpha *= 0.42;
      g.fillStyle = "#28eaff";
      g.fillText(s, x - split, y - 2);
      g.fillStyle = "#ff2556";
      g.fillText(s, x + split, y + 2);
      g.restore();
    }
    g.fillStyle = role === 3 ? "#fff2e9" : palette[role];
    g.fillText(s, x, y);
    x += Array.from(s).length * 78;
  }
  return x;
}
let texture, softLayer;
function grain() {
  if (texture) return texture;
  texture = document.createElement("canvas");
  texture.width = texture.height = 180;
  const g = texture.getContext("2d");
  let seed = 81;
  for (let i = 0; i < 6000; i++) {
    seed = (seed * 16807) % 2147483647;
    g.fillStyle = i % 2 ? "#fff" : "#000";
    g.fillRect(seed % 180, Math.floor(seed / 180) % 180, 1, 1);
  }
  return texture;
}
export function draw(
  canvas,
  t,
  {
    cues,
    duration,
    lang,
    syntax = "Mixed",
    motion,
    palette,
    grid,
    crash,
    glow: emphasis = true,
    effects = "Cinema",
  },
) {
  const g = canvas.getContext("2d", { willReadFrequently: true });
  const i = Math.max(0, current(cues, t)),
    q = cues[i],
    age = t - q.t,
    next = cues[i + 1],
    end = next?.t ?? duration;
  const quiet = motion === "Restrained",
    snap = motion === "Beat Snap",
    fault = motion === "Editor Crash";
  const frame = camera(q, t, end, lang, syntax, i);
  const beat = 60 / grid.bpm,
    phase = (((t - grid.origin) % beat) + beat) % beat;
  const dt = t - (cues[crash]?.t ?? cues.at(-1).t);
  const tension = fault ? ease((dt + 1.6) / 1.6) * (1 - ease(dt / 0.8)) : 0;
  const accent = i === cues.length - 1 || i % 4 === 2;
  const hit =
    age < 0 || quiet
      ? 0
      : Math.exp(-frame.elapsed * 8) *
        ((snap && frame.wi % 2 === 0) || (frame.wi === 0 && accent) ? 1 : 0);
  const fx = effects !== "Off",
    prism = effects === "Prism",
    tape = effects === "Tape";
  const pulses = fx && emphasis ? events(cues, i, t) : [];
  const power = pulses.length ? Math.exp(-pulses[0].age * 4.6) : 0;
  const vcr = tape ? tracking(t) : null;
  const split = prism ? 4 + power * 9 : tape ? 2.6 + vcr.burst * 9 : 0;
  const flare = fx ? Math.min(1, hit + tension * 0.7 + power * 0.95) : 0;
  // Move through a shared text plane. The next baseline arrives at the vocal onset.
  const lastStart = q.words?.at(-1)?.start ?? q.t;
  const window = Math.max(
    0.001,
    Math.min(0.52, beat * 0.76, (end - q.t) * 0.38, (end - lastStart) * 0.56),
  );
  const slide = next ? ease(1 - (end - t) / window) : 0;
  const arc = Math.sin(slide * Math.PI);
  const x = mix(frame.x, -356, slide);
  const tilt = quiet
    ? 0
    : snap
      ? mix(i % 2 ? 0.058 : -0.1, i % 2 ? -0.1 : 0.058, slide)
      : -0.072 + 0.049 * Math.sin(0.86 * t) + tension * 0.13;
  const zoom =
    (quiet
      ? 0.77
      : snap
        ? mix(frame.wi % 2 ? 1.08 : 0.93, 0.93, slide)
        : 1 + 0.027 * Math.sin(t * 1.4)) +
    (1 - slide) *
      (0.105 * hit + (snap && accent ? 0.07 * Math.exp(-phase * 12) : 0)) +
    0.12 * tension -
    arc * (quiet ? 0.08 : 0.27) -
    (i === cues.length - 1 ? 0.12 * ease(age / 1.5) : 0);
  const bg = g.createLinearGradient(0, 0, 800, 1920);
  bg.addColorStop(0, palette[3]);
  bg.addColorStop(0.55, "#100c12");
  bg.addColorStop(1, "#040509");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1080, 1920);
  atmosphere(g, t, effects, power, pulses[0]?.effect);
  g.save();
  lightField(g, t, effects);
  for (const pulse of pulses) emotionLayer(g, pulse);
  if (pulses.length) {
    const mask = g.createLinearGradient(0, 750, 0, 1130);
    mask.addColorStop(0, "#09081000");
    mask.addColorStop(0.5, "#0908107a");
    mask.addColorStop(1, "#09081000");
    g.fillStyle = mask;
    g.fillRect(0, 750, 1080, 380);
  }
  g.translate(540 + Math.sin(t * 139) * tension * 11 + (vcr?.jitter ?? 0), 940);
  g.rotate(tilt + 0.055 * arc);
  const impact = quiet ? 1 : 1 + 0.052 * power;
  g.scale(zoom * impact, zoom * impact);
  const step = 238;
  const glow = g.createLinearGradient(-900, 0, 900, 0);
  glow.addColorStop(0, "#ff431900");
  glow.addColorStop(0.55, "rgba(255,67,22," + (0.1 + flare * 0.45) + ")");
  glow.addColorStop(1, "#ff990000");
  g.fillStyle = glow;
  g.fillRect(-1000, -88, 2000, 176);
  g.font = '500 130px "IBM Plex Mono"';
  g.textBaseline = "middle";
  for (let k = Math.max(0, i - 4); k <= i; k++) {
    const depth = i - k + slide,
      y = -depth * step;
    const parts =
      k === i
        ? frame.parts
        : expression(cues[k].text, lang, cues[k].syntax || syntax, k).flatMap(
            (p) => [
              [3, p.lead],
              [p.role, p.value],
              [3, p.tail],
            ],
          );
    let cursor;
    if (depth > 0) {
      // Sample the text plane at lower resolution for optical falloff.
      if (!softLayer) {
        softLayer = document.createElement("canvas");
        softLayer.width = 400;
        softLayer.height = 44;
      }
      const b = softLayer.getContext("2d");
      b.clearRect(0, 0, 400, 44);
      b.save();
      b.scale(0.2, 0.2);
      b.font = g.font;
      b.textBaseline = "middle";
      ink(b, parts, x + 1000, 110, palette, 0);
      b.restore();
      g.save();
      g.globalAlpha = ease(depth) / (1 + 1.8 * depth);
      g.drawImage(softLayer, -1000, y - 110, 2000, 220);
      g.restore();
    }
    if (k === i) {
      g.save();
      g.globalAlpha = 1 - ease(depth);
      if (power > 0.05) {
        const tail = parts.slice(-3),
          before = parts.slice(0, -3);
        const edge = ink(g, before, x, y, palette, 0);
        g.shadowColor =
          pulses[0]?.effect === "Blood"
            ? "#ff0929"
            : pulses[0]?.effect === "Tears" ||
                effects === "Storm" ||
                effects === "Rain"
              ? "#90cfff"
              : "#ff922b";
        g.shadowBlur = power * 48;
        cursor = ink(g, tail, edge, y, palette, split);
      } else cursor = ink(g, parts, x, y, palette, split);
      g.restore();
    }
    if (k === i) {
      g.save();
      const cx = mix(cursor + 6 - (x - frame.x), -350, slide);
      g.shadowColor = "#ff3616";
      g.shadowBlur = fx ? 48 + flare * 54 : 0;
      g.fillStyle = "#ff352b";
      g.globalAlpha = 0.9 + 0.1 * Math.cos(t * 11);
      g.fillRect(cx, -74, 43, 148);
      if (flare > 0.08) {
        g.globalAlpha = flare;
        g.fillRect(cx - 430, -2, 860, 4);
      }
      g.restore();
    }
  }
  g.restore();
  if (fx) {
    g.save();
    g.scale(2, 2);
    g.translate(-Math.floor(t * 24) % 180, (-Math.floor(t * 24) * 37) % 180);
    g.globalAlpha = tape ? 0.093 : 0.035;
    g.fillStyle = g.createPattern(grain(), "repeat");
    g.fillRect(0, 0, 740, 1160);
    g.restore();
    if (vcr) tapeOverlay(g, vcr);
    const shade = g.createRadialGradient(540, 940, 340, 540, 940, 1090);
    shade.addColorStop(0, "#00000000");
    shade.addColorStop(1, "#000000a8");
    g.fillStyle = shade;
    g.fillRect(0, 0, 1080, 1920);
  }
  if (fault && dt >= 0 && dt < 0.82) crashPanel(g, dt);
}
