import { expression } from "./syntax.js";
export const tricks = [
  "None",
  "Memory Leak",
  "404",
  "Null Pointer",
  "Syntax Error",
  "Backspace",
  "Stack Overflow",
  "Debug Mode",
  "Merge Conflict",
  "Infinite Loop",
  "Terminal Shutdown",
];
import { cycle } from "./looks.js";
import { feelingOf } from "./feelings.js";
const states = {
  Grief: "heart.breaks",
  Regret: "time.rewinds",
  Panic: "breath.stops",
  Devotion: "love.stays",
  Longing: "you.return",
  Void: "signal.lost",
  Defiance: "walls.fall",
  Euphoria: "joy.rises",
  Rebirth: "dawn.breaks",
  Rupture: "we.split",
  Gravity: "gravity.pulls",
  Collision: "worlds.collide",
  Fear: "fear.grows",
  Hope: "light.returns",
  Tears: "eyes.fill",
  Anger: "anger.burns",
};
export const writingAt = (voice, i) =>
  voice === "Mixed"
    ? cycle(["Creative", "Literal", "Emotional"], i, 81)
    : voice;
export function tokens(q, lang, syntax, i) {
  const words = q.text.match(/\S+/gu) || [],
    n = words.length,
    mode = writingAt(q.voice, i) || "Creative",
    style = q.syntax || syntax;
  if (!n) return [];
  const python = lang === "Python",
    ruby = lang === "Ruby",
    comment =
      python || ruby
        ? "# "
        : lang === "Assembly"
          ? "; "
          : lang === "HTML"
            ? "<!-- "
            : "// ";
  if (q.code) {
    const [prefix, suffix, ...more] = q.code.split("{words}");
    if (suffix != null && !more.length)
      return words.map((value, j) => ({
        lead: j ? " " : prefix,
        value,
        tail: j === n - 1 ? suffix : "",
        role: [2, 0, 1][j % 3],
      }));
    const text = q.code.replaceAll("{words}", q.text);
    // Keep the supplied word count and the audio clock even for freeform display text.
    const letters = Array.from(text);
    return words.map((_, j) => ({
      lead: "",
      value: letters
        .slice(
          Math.floor((j * letters.length) / n),
          Math.floor(((j + 1) * letters.length) / n),
        )
        .join(""),
      tail: "",
      role: [2, 0, 1][j % 3],
    }));
  }
  if (mode === "Literal" && !q.syntax)
    return words.map((value, j) => ({
      value,
      lead: j ? " " : comment,
      tail: j === n - 1 && lang === "HTML" ? " -->" : "",
      role: 2,
    }));
  const sad =
    /\b(gone|crying|lost|sad|blue|never|alone|without|goodbye|miss|broken)\b/i.test(
      q.text,
    );
  const loop = /\b(always|again|still|forever|keep|every)\b/i.test(q.text);
  let chosen = style;
  if (style === "Mixed") {
    if (/^(if|unless|when)\b/i.test(q.text)) chosen = "Conditionals";
    else if (/^(say|said|says|tell|whisper)\b/i.test(q.text))
      chosen = "Strings";
    else if (/\b(or|and)\b/i.test(q.text) && n >= 6) chosen = "Logic";
    else if (loop && n >= 5) chosen = "Loops";
    else if (/^(back|return|come back)\b/i.test(q.text)) chosen = "Returns";
    else if (n < 3) chosen = "Comments";
  }
  const out = expression(q.text, lang, chosen, i);
  if (mode === "Emotional" && !q.syntax) {
    const verb = loop ? "while" : "if",
      condition =
        words
          .map((w, j) => states[q.accents?.[j] || q.felt?.[j] || feelingOf(w)])
          .find(Boolean) ||
        (sad ? "heart.breaks" : loop ? "memory.active" : "heart.beats");
    const [open, close] =
      lang === "HTML"
        ? ["<section>", "</section>"]
        : lang === "Assembly"
          ? [".memory:", "ret"]
          : python
            ? [verb + " " + condition + ":", "pass"]
            : ruby
              ? [verb + " " + condition, "end"]
              : [verb + " (" + condition + ") {", "}"];
    out[0].lead = open + "\n  " + out[0].lead;
    out[n - 1].tail += "\n" + close;
  }
  return out;
}
export function keyAt(keys, t) {
  if (!keys?.length) return { zoom: 1, x: 0, y: 0 };
  const b = keys.find((k) => k.t > t),
    a = keys.findLast((k) => k.t <= t) || { zoom: 1, x: 0, y: 0, t: 0 };
  if (!b) return a;
  let f = (t - a.t) / (b.t - a.t);
  f = f * f * (3 - 2 * f);
  return Object.fromEntries(
    ["zoom", "x", "y"].map((k) => [k, a[k] + (b[k] - a[k]) * f]),
  );
}
export function consoleFX(g, fx, t, q, prev, color, power) {
  if (!fx || fx === "None" || t < 0 || !power) return;
  const code = q.text.replace(/\s+/g, "_"),
    word = code.split("_").at(-1),
    blink = Math.sin(33 * t);
  g.save();
  g.globalAlpha = Math.min(power, 1) * Math.min(1, t * 10);
  g.font = '500 42px "IBM Plex Mono"';
  g.fillStyle = color;
  g.shadowColor = color;
  g.shadowBlur = 12;
  function line(text, y, x = 115) {
    g.fillText(text, x, y, 860);
  }
  const stack = (prefix, count) => {
    for (let j = 0; j < count; j++) {
      g.globalAlpha *= 0.84;
      line(prefix + code, 800 - j * 73, 60 + j * 17);
    }
  };
  switch (fx) {
    case "Memory Leak":
      stack(
        "alloc " + Math.floor(t * 32) + " / ",
        Math.min(12, Math.floor(t * 6)),
      );
      break;
    case "404":
    case "Null Pointer":
    case "Backspace": {
      const cut = Math.max(0, word.length - Math.floor(t * 12));
      const last =
        fx === "404"
          ? "404 · " + word + " not found"
          : fx === "Null Pointer"
            ? "null"
            : "";
      g.fillStyle = "#0b090fee";
      g.fillRect(0, 820, 1080, 240);
      g.fillStyle = color;
      g.font = '500 92px "IBM Plex Mono"';
      line((cut ? word.slice(0, cut) : last) + (blink > 0 ? "▌" : ""), 966);
      break;
    }
    case "Syntax Error":
      g.strokeStyle = "#ff3744";
      g.lineWidth = 6;
      g.beginPath();
      for (let j = 180; j < 890; j += 12) g.lineTo(j, 1052 + (j % 24 ? 8 : 0));
      g.stroke();
      line("SyntaxError · " + word, 1140);
      break;
    case "Stack Overflow":
      stack("↳ ", Math.min(11, Math.floor(t * 12)));
      if (t > 0.83) line("RangeError · stack overflow", 1130);
      break;
    case "Debug Mode":
      line("watch  " + word + " = " + t.toFixed(3), 1150);
      line("▶ breakpoint", 750);
      break;
    case "Merge Conflict":
      g.fillStyle = "#ff6581";
      line("<<<<<<< " + (prev?.text || "HEAD"), 746);
      g.fillStyle = "#86fbd5";
      line(">>>>>>> " + q.text, 1160);
      break;
    case "Infinite Loop":
      line("while (true) {", 753);
      line("} // iteration " + (1 + Math.floor(t * 4)), 1163);
      break;
    case "Terminal Shutdown":
      g.globalAlpha = Math.min(1, t * 1.7);
      g.fillStyle = "#060609";
      g.fillRect(0, 0, 1080, 1920);
      g.fillStyle = color;
      line("> " + (t < 1 ? "exit 0" : blink > 0 ? "▌" : ""), 960);
      break;
  }
  g.restore();
}
