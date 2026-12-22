export const accents = [
  "Auto",
  "Glow",
  "Tears",
  "Blood",
  "Fracture",
  "Heartbeat",
  "Lightning",
  "Petals",
  "Stars",
  "None",
];
const vocabulary = {
  Tears:
    "tear tears tearful rain cry cries crying sad sadness sorrow drown lonely alone goodbye blue weep weeping miss missed",
  Blood:
    "blood bloody bleeding bleed bled cut scar scars wound wounded pain hurts hurt knife crimson red",
  Fracture:
    "break breaks broke broken heartbreak shattered shatter glass crack cracks falling lost loss crash",
  Heartbeat:
    "heart heartbeat hearts love loved loving kiss kisses pulse breathe breathing alive forever",
  Lightning:
    "lightning electric shock scream screams rage thunder storm angry burn burning fire fight explode",
  Petals:
    "rose roses flower flowers blossom bloom spring beautiful beauty tender soft gentle",
  Stars:
    "stars star sky dream dreams dreaming moon night heaven shine sparkle light lights",
  Glow: "never gone die dead falling stay hope home warmth forever",
};
const lookup = new Map();
for (const [effect, phrase] of Object.entries(vocabulary))
  for (const word of phrase.split(" "))
    if (!lookup.has(word)) lookup.set(word, effect);
export function accentFor(q, i, raw) {
  if (q.accents?.[i]) return q.accents[i];
  if (q.punch?.includes(i)) return "Glow";
  return (
    lookup.get(raw.toLowerCase().replace(/[^a-z]/g, "")) ||
    (/^[A-Z]{3,}\W*$|!$/.test(raw) ? "Glow" : "None")
  );
}
function noise(i) {
  let n = Math.sin(4.7 + i * 12.17) * 39137.29;
  return n - Math.floor(n);
}
export function events(cues, line, t) {
  const active = [];
  for (let k = line; k >= 0 && k >= line - 3; k--) {
    const q = cues[k],
      tokens = q.text.match(/\S+/gu) || [];
    for (let j = (q.words?.length || 0) - 1; j >= 0; j--) {
      const age = t - q.words[j].start;
      if (age < 0) continue;
      if (age > 1.55) break;
      const effect = accentFor(q, j, tokens[j] || "");
      if (effect !== "None")
        active.push({ effect, age, seed: k * 919 + j * 53 });
      if (active.length === 3) return active;
    }
  }
  return active;
}
function drop(g, x, y, r, blood) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.beginPath();
  g.moveTo(0, -2.3);
  g.bezierCurveTo(0.03, -1.4, 1, -0.6, 1, 0.15);
  g.bezierCurveTo(1, 1.5, -1, 1.5, -1, 0.15);
  g.bezierCurveTo(-1, -0.6, -0.03, -1.4, 0, -2.3);
  const v = g.createRadialGradient(0.22, 0.45, 0.02, 0, 0, 1.8);
  v.addColorStop(0, blood ? "#bf001c" : "#d3f5ff");
  v.addColorStop(0.52, blood ? "#740219" : "#3383ca7a");
  v.addColorStop(1, blood ? "#fe1644" : "#e5ffff");
  g.fillStyle = v;
  g.fill();
  g.strokeStyle = blood ? "#f62243" : "#8fdfff";
  g.lineWidth = 0.045;
  g.stroke();
  g.fillStyle = "#fff9";
  g.beginPath();
  g.ellipse(-0.47, -0.2, 0.09, 0.34, 0.35, 0, Math.PI * 2);
  g.fill();
  g.restore();
}
export function emotionLayer(g, { effect, age: a, seed }) {
  if (effect === "Glow") return;
  const r = (i) => noise(seed + i),
    fade = Math.min(1, (1.55 - a) * 1.55);
  const x = 705 + r(1) * 120,
    y = 990;
  g.save();
  g.globalAlpha = fade;
  if (effect === "Tears" || effect === "Blood") {
    const red = effect === "Blood";
    for (let i = 0; i < (red ? 48 : 9); i++) {
      const b = a - r(i + 2) * 0.25;
      if (b < 0) continue;
      const dx =
        x + (r(i + 18) - 0.5) * (red ? 100 + Math.min(1, b * 5) * 1050 : 650);
      const dy =
        y +
        70 +
        b * b * (550 + r(i + 25) * 520) -
        (red ? b * 720 * r(i + 3) : 0);
      if (red && i >= 6) {
        g.fillStyle = i % 3 ? "#d1082b" : "#85001d";
        g.beginPath();
        g.ellipse(
          dx,
          dy,
          2 + r(i) * 10,
          3 + r(i) * 18,
          r(i) * 4,
          0,
          Math.PI * 2,
        );
        g.fill();
      } else {
        const size = 6 + r(i + 32) * 19;
        const trail = g.createLinearGradient(0, 1020, 0, Math.max(1021, dy));
        trail.addColorStop(0, red ? "#be001500" : "#99ddff00");
        trail.addColorStop(1, red ? "#cd031dda" : "#77cbff88");
        g.fillStyle = trail;
        g.fillRect(dx - size * 0.18, 1020, size * 0.36, Math.max(0, dy - 1020));
        drop(g, dx, dy, size, red);
      }
    }
  } else if (effect === "Fracture" || effect === "Lightning") {
    const electric = effect === "Lightning";
    g.globalAlpha = fade * Math.exp(-a * (electric ? 4 : 1.6));
    g.strokeStyle = electric ? "#dad5ff" : "#cbf0ff";
    g.shadowColor = "#977fff";
    g.shadowBlur = electric ? 16 : 2;
    for (let i = 0; i < 9; i++) {
      const ang = i * 0.698 + r(i) * 0.36;
      g.beginPath();
      g.moveTo(x, y);
      const offset = electric ? Math.floor(a * 16) * 70 : 0;
      for (let j = 1; j <= 13; j++) {
        const d = j * (26 + r(i + 25) * 52);
        const jag = (r(i * 29 + j + offset) - 0.5) * (electric ? 88 : 39);
        const xx = x + Math.cos(ang) * d + jag,
          yy = y + Math.sin(ang) * d;
        g.lineTo(xx, yy);
        if (j % 4 === 0) {
          g.lineTo(
            xx + 90 * Math.cos(ang + 0.48),
            yy + 90 * Math.sin(ang + 0.48),
          );
          g.moveTo(xx, yy);
        }
      }
      g.lineWidth = electric ? 2 + r(i) * 4 : 1.4;
      g.stroke();
    }
  } else if (effect === "Heartbeat") {
    g.translate(x, y);
    g.strokeStyle = "#ff447b";
    g.lineWidth = 6;
    g.shadowColor = "#ff125b";
    g.shadowBlur = 22;
    for (let i = 0; i < 2; i++) {
      const b = a - i * 0.23;
      if (b < 0) continue;
      g.save();
      g.globalAlpha = fade * Math.exp(-b * 3.6);
      g.scale(1 + 5 * b, 1 + 5 * b);
      g.beginPath();
      g.moveTo(0, 109);
      g.bezierCurveTo(-202, -32, -45, -138, 0, -52);
      g.bezierCurveTo(45, -138, 202, -32, 0, 109);
      g.stroke();
      g.restore();
    }
  } else {
    for (let i = 0; i < 24; i++) {
      const angle = r(i + 3) * 6.283,
        d = (1 - Math.exp(-3 * a)) * (135 + r(i + 44) * 750);
      g.save();
      g.translate(
        x + d * Math.cos(angle),
        y + d * Math.sin(angle) + a * a * 230,
      );
      g.rotate(angle + a * 3);
      if (effect === "Petals") {
        g.fillStyle = i % 2 ? "#ff99b8" : "#e84e85";
        g.scale(0.35 + Math.abs(Math.sin(i + a * 3)), 1);
        g.beginPath();
        g.moveTo(0, 20);
        g.bezierCurveTo(-40, -5, -10, -38, 0, -17);
        g.bezierCurveTo(23, -34, 23, -3, 0, 20);
        g.fill();
      } else {
        g.fillStyle = "#fff3b8";
        g.shadowColor = "#ffd279";
        g.shadowBlur = 16;
        const size = 3 + 14 * Math.abs(Math.sin(a * 5 + i));
        g.fillRect(-size, -1, size * 2, 2);
        g.fillRect(-1, -size, 2, size * 2);
      }
      g.restore();
    }
  }
  g.restore();
}
