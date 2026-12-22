// A deterministic particle field, shared by seek, playback and export.
function noise(i) {
  const n = Math.sin(i * 42.71 + 0.13) * 43758.5453;
  return n - Math.floor(n);
}
let mist;
function plume() {
  if (mist) return mist;
  mist = document.createElement("canvas");
  mist.width = mist.height = 320;
  const c = mist.getContext("2d");
  for (let j = 0; j < 100; j++) {
    const x = 160 + Math.sin(j * 0.34) * 34 + (noise(j) - 0.5) * 85,
      y = 60 + j * 2,
      r = 32 + noise(j + 80) * 48;
    const v = c.createRadialGradient(x, y, 0, x, y, r);
    v.addColorStop(0, "#b8c3dc12");
    v.addColorStop(1, "#7185a500");
    c.fillStyle = v;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return mist;
}
export function atmosphere(g, t, effect, power, accent) {
  g.save();
  g.globalCompositeOperation = "screen";
  if (["Smoke", "Storm", "Embers"].includes(effect)) {
    for (let j = 0; j < 7; j++) {
      const phase = (t * (0.04 + 0.017 * noise(j)) + j / 7) % 1;
      g.save();
      g.translate(
        120 + noise(j + 9) * 860 + Math.sin(t * 0.52 + j) * 130,
        2450 - phase * 2900,
      );
      g.rotate(Math.sin(j + t * 0.34) * 0.7);
      g.globalAlpha =
        Math.sin(phase * Math.PI) * (effect === "Smoke" ? 0.64 : 0.31);
      g.drawImage(plume(), -670, -690, 1340, 1380);
      g.restore();
    }
  }
  if (effect === "Rain" || effect === "Storm") {
    const gust = effect === "Storm" ? 0.32 : 0.12;
    for (let j = 1; j <= 285; j++) {
      const depth = noise(j),
        y = ((noise(j + 8) * 2100 + (830 + depth * 1530) * t) % 2100) - 100;
      const x = ((noise(j + 2) * 1330 + 1400 - y * gust) % 1330) - 90;
      const length = 10 + depth * depth * 85;
      g.strokeStyle = "#94cbff";
      g.globalAlpha = 0.08 + depth * 0.33;
      g.lineWidth = 0.8 + depth ** 4 * 3;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - gust * length, y + length);
      g.stroke();
    }
  }
  if (effect === "Embers") {
    for (let j = 1; j <= 126; j++) {
      const r = noise(j) * 4 + 1,
        x = noise(j + 8) * 1080 + Math.sin(t * 1.7 + j) * 58,
        y = 1960 - ((noise(j + 5) * 2000 + t * (80 + 45 * r)) % 2000);
      g.globalAlpha =
        (0.55 + 0.38 * Math.sin(j * 4 + t * 5)) *
        Math.max(0, 1 - Math.abs(960 - y) / 1000);
      g.fillStyle = j % 2 ? "#ff7425" : "#ffce7b";
      g.beginPath();
      g.ellipse(
        x,
        y,
        r * 0.7,
        r * 1.55,
        Math.sin(t + j) * 0.55,
        0,
        Math.PI * 2,
      );
      g.fill();
    }
  }
  if (power > 0.01) {
    const v = g.createRadialGradient(645, 932, 8, 645, 932, 940);
    const cold =
      ["Tears", "Lightning", "Fracture"].includes(accent) ||
      effect === "Rain" ||
      effect === "Storm";
    const rose = ["Blood", "Petals", "Heartbeat"].includes(accent);
    v.addColorStop(0, rose ? "#ff98ae" : cold ? "#bcdfff" : "#ffdf99");
    v.addColorStop(0.23, rose ? "#b30736" : cold ? "#5785de" : "#fa481b");
    v.addColorStop(1, "#10000400");
    g.globalAlpha = power * 0.61;
    g.fillStyle = v;
    g.fillRect(0, 0, 1080, 1920);
  }
  g.restore();
}

export function lightField(g, t, fx) {
  if (!["Snow", "Fireflies", "Aurora", "Bokeh"].includes(fx)) return;
  g.save();
  g.globalCompositeOperation = "screen";
  if (fx === "Aurora") {
    for (let j = 0; j < 3; j++) {
      const color = ["#44ffc9", "#6079ff", "#d761ff"][j];
      const v = g.createLinearGradient(0, 300, 0, 1750);
      v.addColorStop(0, color + "00");
      v.addColorStop(0.4, color + "99");
      v.addColorStop(1, color + "00");
      g.fillStyle = v;
      for (let i = 0; i < 190; i++) {
        const x = 6 * i,
          y =
            870 +
            j * 190 +
            210 * Math.sin(t * 0.81 + i * 0.026 + j * 1.8) +
            110 * Math.cos(i * 0.071 + t * 0.41);
        g.globalAlpha = 0.22 + 0.13 * Math.sin(i * 0.24 + t);
        g.fillRect(x, y - 690, 7, 690);
      }
    }
  } else {
    const snow = fx === "Snow",
      bokeh = fx === "Bokeh";
    for (let i = 0; i < (snow ? 175 : bokeh ? 28 : 68); i++) {
      const z = noise(i + 31);
      const x = noise(i) * 1250 - 85 + Math.sin(t * 0.9 + i) * 65;
      const y =
        ((noise(i + 19) * 2250 + t * (100 + z * 245) * (snow ? 1 : 0.3)) %
          2250) -
        150;
      const radius = bokeh ? 24 + z * 105 : 1 + z * 5;
      g.globalAlpha = (0.6 + 0.35 * Math.sin(i + t * 2)) * (bokeh ? 0.19 : 0.8);
      const color = bokeh
        ? ["#ff6a94", "#95afff", "#ffb977"][i % 3]
        : snow
          ? "#e4f6ff"
          : "#fcff88";
      g.fillStyle = color;
      if (!snow) {
        g.shadowBlur = bokeh ? 26 : 22;
        g.shadowColor = color;
      }
      g.beginPath();
      g.arc(x, snow ? y : 1920 - y, radius, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}
