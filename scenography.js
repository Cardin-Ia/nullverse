// All geometry is in the editor's 1080-wide world. The visible window varies
// with aspect ratio. Keep frame marks relative to its edges.
import { hash, clamp, ease } from "./glyphs.js";
import { finishes, impacts } from "./finishes.js";
import { worlds } from "./worlds.js";
const tau = 2 * Math.PI;
function line(g, x, y, u, v) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(u, v);
  g.stroke();
}
function ring(g, x, y, w, h = w, angle = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, angle, 0, tau);
  g.stroke();
}
function corners(g, x, y, w, h, size) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const u = x + a * w,
        v = y + b * h;
      g.beginPath();
      g.moveTo(u - size * a, v);
      g.lineTo(u, v);
      g.lineTo(u, v - size * b);
      g.stroke();
    }
}
function glow(g, x, y, r, color) {
  const v = g.createRadialGradient(x, y, 0, x, y, r);
  v.addColorStop(0, color);
  v.addColorStop(1, color.slice(0, 7) + "00");
  g.fillStyle = v;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function setting(g, world, t, h, palette, i, title, custom) {
  const top = 960 - h / 2,
    bottom = top + h;
  if (worlds[world]) {
    g.save();
    worlds[world](g, { t, top, h, c: palette, i, title, custom });
    g.restore();
    return;
  }
  const [red, blue, green] = palette;
  g.save();
  g.font = '500 22px "IBM Plex Mono"';
  g.lineWidth = 2;
  g.fillStyle = blue + "a0";
  g.strokeStyle = blue + "50";
  if (world === "Blueprint") {
    g.fillStyle = "#092949ac";
    g.fillRect(0, top, 1080, h);
    const offset = (t * 8) % 60;
    for (let j = -1; j < 34; j++) {
      g.strokeStyle = j % 4 === 0 ? "#8ddfff32" : "#8ddfff16";
      line(g, 0, top + 60 * j + offset, 1080, top + 60 * j + offset);
      line(g, 60 * j, top, 60 * j, bottom);
    }
    g.strokeStyle = "#a6eaff82";
    g.fillStyle = "#c3edffad";
    g.strokeRect(46, top + 45, 988, h - 90);
    for (let j = 0; j < 33; j++)
      line(
        g,
        46 + 30 * j,
        bottom - 45,
        46 + 30 * j,
        bottom - (j % 5 ? 55 : 70),
      );
    g.fillText(
      "FIG. " + String(i + 1).padStart(3, "0") + "   /   TYPE STUDY",
      72,
      top + 92,
    );
    g.translate(800, top + h * 0.29);
    g.rotate(t * 0.12);
    g.globalAlpha = 0.42;
    for (let k = 0; k < 4; k++) {
      g.strokeRect(-146, -146, 292, 292);
      g.rotate(Math.PI / 8);
    }
    ring(g, 0, 0, 146);
    ring(g, 0, 0, 208);
  } else if (world === "Orbital") {
    const y = 960 - h * (h < 850 ? 0.31 : 0.19);
    glow(g, 780, y, 640, blue + "3a");
    for (let n = 0; n < 190; n++) {
      g.fillStyle = n % 9 === 0 ? green + "92" : "#d4e8ff52";
      const x = (hash(n * 23) * 1080 + t * ((n % 4) + 1)) % 1080,
        v = top + hash(n * 177) * h;
      g.fillRect(x, v, 2.5, 2.5);
      if (n % 13 === 0) {
        line(g, x - 8, v, x + 8, v);
        line(g, x, v - 8, x, v + 8);
      }
    }
    g.translate(h < 850 ? 825 : 720, y);
    g.rotate(-0.42);
    if (h < 850) g.scale(0.73, 0.73);
    for (let j = 0; j < 5; j++) {
      const r = 195 + 103 * j,
        a = t / (2 + j) + j * 4;
      ring(g, 0, 0, r, r * 0.38);
      g.fillStyle = j % 2 ? blue : red;
      g.beginPath();
      g.arc(Math.cos(a) * r, Math.sin(a) * r * 0.38, 5 + j, 0, tau);
      g.fill();
    }
    const planet = g.createRadialGradient(-38, -48, 10, 0, 0, 104);
    planet.addColorStop(0, blue + "9e");
    planet.addColorStop(0.76, "#0b1020");
    planet.addColorStop(1, "#050914");
    g.fillStyle = planet;
    g.beginPath();
    g.arc(0, 0, 104, 0, tau);
    g.fill();
    g.stroke();
  } else if (world === "Film Lab") {
    g.fillStyle = "#100a08ad";
    g.fillRect(0, top, 1080, h);
    glow(g, 40, top + h * 0.3, 780, "#ec672533");
    for (const x of [0, 1018]) {
      g.fillStyle = "#050505ce";
      g.fillRect(x, top, 62, h);
      for (let y = top - 82 + ((t * 33) % 82); y < bottom; y += 82) {
        g.fillStyle = "#f3cf9266";
        g.beginPath();
        g.roundRect(x + 14, y, 34, 49, 6);
        g.fill();
      }
    }
    g.fillStyle = "#ffcb89b2";
    g.fillText(
      "NV  /  35MM     " + String(Math.floor(t * 24)).padStart(5, "0"),
      105,
      bottom - 54,
    );
    g.strokeStyle = "#ffdba787";
    corners(g, 540, 960, 448, h / 2 - 40, 24);
  } else if (world === "Terminal") {
    g.fillStyle = "#01140fc9";
    g.fillRect(0, top, 1080, h);
    g.fillStyle = green + "26";
    g.fillRect(0, top, 1080, 90);
    g.fillStyle = green;
    g.fillText(">_   " + (title || "untitled").slice(0, 36), 54, top + 56);
    g.fillText("UTF-8   /   LN " + (i + 1), 775, top + 56);
    g.strokeStyle = green + "37";
    line(g, 86, top + 90, 86, bottom);
    for (let k = -6; k < 7; k++) {
      g.fillStyle = green + (k === 0 ? "bb" : "4d");
      g.fillText(
        String((i + k + 1 + 1000) % 1000).padStart(3, "0"),
        22,
        952 + 132 * k,
      );
    }
    g.fillStyle = green + "9d";
    g.fillText(">  STREAM   " + t.toFixed(2) + "s", 46, bottom - 40);
  } else if (world === "Signal") {
    g.fillStyle = "#060d14d9";
    g.fillRect(0, top, 1080, h);
    for (let j = 0; j < 19; j++)
      line(g, 45 + j * 55, top + 50, 45 + j * 55, bottom - 50);
    for (let j = 0; j < 20; j++)
      line(
        g,
        45,
        top + 50 + (j * (h - 100)) / 19,
        1035,
        top + 50 + (j * (h - 100)) / 19,
      );
    g.fillStyle = blue;
    g.fillText("CH 01     /     PHASE", 68, top + 89);
    for (let j = 0; j < 4; j++) {
      g.strokeStyle = j % 2 ? red + "69" : blue + "93";
      g.beginPath();
      for (let x = 46; x < 1036; x += 3) {
        const u = x * 0.009 + t * 1.25 + j * 0.33;
        g.lineTo(
          x,
          960 + h * 0.25 + Math.sin(u) * Math.sin(u * 2.5 + t) * h * 0.085,
        );
      }
      g.stroke();
    }
  }
  g.restore();
}
export function air(g, name, t, h, colors) {
  const level = g.globalAlpha,
    y0 = 960 - h / 2,
    [a, b, c] = colors;
  g.save();
  if (name === "Light Leaks") {
    g.globalCompositeOperation = "screen";
    glow(
      g,
      60 + 240 * Math.sin(t * 0.93),
      960 + h * 0.37 * Math.cos(t * 0.5),
      610,
      "#ff53187d",
    );
    glow(
      g,
      1090 + 160 * Math.sin(t * 0.82),
      960 + h * 0.35 * Math.sin(t * 0.7),
      510,
      b + "69",
    );
  } else if (name === "Warp") {
    g.translate(540, 960);
    g.rotate(t * 0.09);
    for (let j = 0; j < 144; j++) {
      const p = (hash(j * 27) + t * 0.42) % 1,
        r = 66 + p * p * 1100,
        u = j * 2.4;
      g.strokeStyle = j % 3 ? b : a;
      g.globalAlpha = level * 0.45 * Math.sin(p * Math.PI);
      g.lineWidth = 1 + p * 3;
      line(
        g,
        Math.cos(u) * r,
        Math.sin(u) * r,
        Math.cos(u) * r * (1 + p * 0.23),
        Math.sin(u) * r * (1 + p * 0.23),
      );
    }
  } else if (name === "Data Fall") {
    g.font = '500 23px "IBM Plex Mono"';
    for (let j = 0; j < 27; j++) {
      const x = j * 41 + 7,
        y = y0 + ((hash(j * 38) * h + t * (74 + hash(j) * 150)) % (h + 450));
      for (let k = 0; k < 16; k++) {
        g.fillStyle = k ? c : b;
        g.globalAlpha = level * (1 - k / 16) * (k ? 0.21 : 0.51);
        g.fillText(
          "01{}+=/#"[Math.floor(hash(j * 48 + k + Math.floor(t * 2)) * 8)],
          x,
          y - k * 30,
        );
      }
    }
  } else if (name === "Contours") {
    for (let j = 0; j < 31; j++) {
      g.strokeStyle = j % 4 ? b + "49" : a + "63";
      g.beginPath();
      for (let x = 0; x <= 1080; x += 9) {
        const v = x / 178 + j * 0.047;
        g.lineTo(
          x,
          960 +
            h * (0.07 + 0.014 * j) +
            h * 0.078 * Math.sin(v + t * 0.7) +
            h * 0.039 * Math.sin(v * 2.8 - t),
        );
      }
      g.stroke();
    }
  } else if (name === "Shutters") {
    g.translate(540, 960);
    g.rotate(-0.39);
    for (let j = -11; j <= 11; j++) {
      const y = j * 130 + Math.sin(t * 0.61) * 124;
      const m = g.createLinearGradient(0, y, 0, y + 85);
      m.addColorStop(0, "#ffcb8600");
      m.addColorStop(0.12, "#ffd9a12a");
      m.addColorStop(1, "#ffe2b300");
      g.fillStyle = m;
      g.fillRect(-1200, y, 2400, 85);
    }
  }
  g.restore();
}
export function finish(g, screen, t, h, amount, live) {
  if (!amount || screen === "Clean") return;
  g.save();
  const y = 960 - h / 2;
  g.globalAlpha = clamp(amount);
  if (finishes[screen]) {
    g.beginPath();
    g.rect(0, y, 1080, h);
    g.clip();
    finishes[screen](g, { t, y, h, a: clamp(amount), ...live });
  } else if (screen === "Noir" || screen === "Sepia") {
    g.globalCompositeOperation = "color";
    g.fillStyle = screen === "Noir" ? "#888888" : "#b68656";
    g.fillRect(0, y, 1080, h);
  } else if (screen === "CRT") {
    g.fillStyle = "#00000048";
    for (let j = y; j < y + h; j += 7) g.fillRect(0, j, 1080, 2);
    g.fillStyle = "#b9ffe412";
    g.fillRect(0, y + ((t * 95) % h), 1080, 22);
  } else if (screen === "Duotone") {
    g.globalCompositeOperation = "color";
    const m = g.createLinearGradient(230, 730, 851, 1120);
    m.addColorStop(0, "#1c8dff");
    m.addColorStop(1, "#fd395c");
    g.fillStyle = m;
    g.fillRect(0, y, 1080, h);
  } else if (screen === "Split Lens") {
    g.globalAlpha *= 0.32;
    for (const side of [-1, 1]) {
      const start = side < 0 ? y : y + h * 0.78;
      g.drawImage(
        g.canvas,
        30,
        start,
        1020,
        h * 0.22,
        0,
        start,
        1080,
        h * 0.22,
      );
    }
  }
  g.restore();
}
// Trigger once on the word clock. Avoid repeated hits on adjacent syllables.
export function impactAt(pulses, mode) {
  if (mode === "Off") return null;
  const map = {
    Fracture: "Shatter",
    Explosion: "Glyph Blast",
    Lightning: "Burst",
    Anger: "Slash",
    Quake: "Shockwave",
    Collision: "Burst",
    Panic: "Slash",
    Rupture: "Slice",
    Euphoria: "Halo",
    Heartbeat: "Halo",
    Devotion: "Halo",
    Grief: "Iris",
    Void: "Iris",
    Regret: "Iris",
    Tears: "Iris",
    Rebirth: "Halo",
    Defiance: "Zoom Punch",
    Rush: "Speed Lines",
    Glitch: "Negative",
    Blood: "Ink",
  };
  const e = pulses.find(
    (p) => p.age < 0.44 && (mode !== "Auto" || map[p.effect]),
  );
  if (
    !e ||
    pulses.some(
      (p) =>
        p.age > e.age &&
        p.age - e.age < 0.85 &&
        (mode !== "Auto" || map[p.effect]),
    )
  )
    return null;
  return {
    kind: mode === "Auto" ? map[e.effect] : mode,
    amount: e.strength * (1 - ease(e.age / 0.44)),
    seed: e.seed,
  };
}
export function impactFrame(g, hit, h, color) {
  if (!hit || hit.amount <= 0) return;
  g.save();
  g.translate(540, 960);
  const strength = clamp(hit.amount),
    a = 1 - strength;
  g.globalAlpha = strength;
  if (impacts[hit.kind])
    impacts[hit.kind](g, { a, s: strength, h, seed: hit.seed, color });
  else if (hit.kind === "Iris") {
    g.fillStyle = "#020208ef";
    g.beginPath();
    g.rect(-541, -961, 1082, 1922);
    g.ellipse(0, 0, 590 + a * 300, 143 + a * h * 0.48, 0, 0, tau);
    g.fill("evenodd");
  } else if (hit.kind === "Slash") {
    g.rotate(-0.22);
    g.fillStyle = "#fb384db0";
    for (const side of [-1, 1]) {
      g.fillRect(-900, (174 + a * 315) * side, 1800, 16);
      g.fillRect(-900, (202 + a * 315) * side, 1800, 4);
    }
  } else if (hit.kind === "Halo") {
    g.strokeStyle = color;
    g.lineWidth = 3;
    for (let n = 0; n < 4; n++) {
      g.globalAlpha = strength * (1 - n * 0.22);
      ring(g, 0, 0, 275 + 310 * a + n * 34, 136 + 280 * a + n * 15, -0.09);
    }
  } else if (hit.kind === "Burst") {
    for (let j = 0; j < 86; j++) {
      const angle = j * 2.4,
        b = 270 + hash(j * 27 + hit.seed) * 370 + 230 * a;
      g.lineWidth = 1 + hash(j) * 6;
      g.strokeStyle = j % 3 ? color : "#fff7e7";
      line(
        g,
        Math.cos(angle) * b,
        Math.sin(angle) * b * 0.65,
        Math.cos(angle) * 1200,
        Math.sin(angle) * 900,
      );
    }
  }
  g.restore();
}
