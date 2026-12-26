// What stands where the moon stands. One for each world.
import {
  TAU,
  blend,
  clamp,
  dark,
  fade,
  glow,
  hash,
  keep,
  light,
  mix,
  soft,
  surface,
  wrap,
} from "./space.js";

// A moon that turns, with seas, craters and the same small type as the room.
export function moon(S, x, z, y, r = 0.158, o = {}) {
  const { v, c, g, t } = S,
    grow = 1 + 0.16 * S.act("night") + 0.018 * S.kick,
    R = r * grow * v.k,
    X = v.X(x),
    Y = v.Y(y, z) - R * 0.98;
  const base = o.color ?? c.cream,
    on = S.moon;
  glow(
    g,
    o.halo ?? blend(base, c.a, 0.25),
    X,
    Y,
    R * 3.1,
    R * 3.1,
    (0.3 + 0.18 * S.act("night") + 0.1 * S.kick) * on * (0.4 + 0.6 * c.night),
    0,
  );
  g.save();
  g.beginPath();
  g.arc(X, Y, R, 0, TAU);
  g.clip();
  const m = g.createRadialGradient(X - R * 0.25, Y - R * 0.3, R * 0.1, X, Y, R);
  m.addColorStop(0, light(base, 0.35));
  m.addColorStop(0.65, base);
  m.addColorStop(1, blend(base, c.wall, 0.42));
  g.fillStyle = m;
  g.fillRect(X - R, Y - R, 2 * R, 2 * R);
  // Seas and craters slide round the ball.
  const turn = t * 0.05;
  for (let j = 0; j < (o.craters ?? 19); j++) {
    const lat = (hash(j * 7 + 3) - 0.5) * 2.3,
      lon = wrap(hash(j * 13 + 5) * TAU + turn, TAU),
      face = Math.cos(lon) * Math.cos(lat);
    if (face < 0.05) continue;
    const px = X + Math.sin(lon) * Math.cos(lat) * R,
      py = Y + Math.sin(lat) * R,
      sea = j < 6,
      size = R * (sea ? 0.2 + 0.2 * hash(j * 3) : 0.05 + 0.09 * hash(j * 5));
    g.save();
    g.translate(px, py);
    g.rotate(Math.atan2(py - Y, px - X));
    g.scale(Math.max(0.15, face), 1);
    g.globalAlpha = sea ? 0.28 : 0.42;
    g.fillStyle = dark(base, 0.55);
    g.beginPath();
    g.arc(0, 0, size, 0, TAU);
    g.fill();
    if (!sea) {
      g.globalAlpha = 0.5;
      g.strokeStyle = light(base, 0.6);
      g.lineWidth = Math.max(0.6, R * 0.014);
      g.beginPath();
      g.arc(0, 0, size, 0.4, 3.4);
      g.stroke();
    }
    g.restore();
  }
  g.globalAlpha = 0.22;
  const type = keep("moontype", () => {
    const q = surface(200, 200),
      p = q.getContext("2d");
    p.font = '600 12px "IBM Plex Mono"';
    p.fillStyle = "#1a1420";
    for (let j = 0; j < 15; j++)
      for (let i = 0; i < 25; i++)
        p.fillText(
          "0o8c9e6bd%&"[Math.floor(hash(j * 40 + i) * 11)],
          i * 8,
          12 + j * 13.4,
        );
    return q;
  });
  g.drawImage(type, X - R, Y - R, 2 * R, 2 * R);
  g.restore();
  return { X, Y, R };
}
export function sun(S, x, z, y, r = 0.17, o = {}) {
  const { v, c, g, t } = S,
    R = r * (1 + 0.03 * S.kick + 0.12 * S.act("sun")) * v.k,
    X = v.X(x),
    Y = v.Y(y, z) - R;
  const color = o.color ?? "#ffb648",
    low = o.low ?? "#ff4f6d";
  glow(g, color, X, Y, R * 3.8, R * 3.8, 0.55 * S.moon, 0);
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * TAU + t * 0.12,
      l = R * (1.32 + 0.16 * (j % 2) + 0.2 * S.kick);
    g.strokeStyle = fade(color, 0.55);
    g.lineWidth = R * 0.055;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(X + Math.cos(a) * R * 1.14, Y + Math.sin(a) * R * 1.14);
    g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l);
    if (!o.bars) g.stroke();
  }
  g.lineCap = "butt";
  const m = g.createLinearGradient(0, Y - R, 0, Y + R);
  m.addColorStop(0, light(color, 0.35));
  m.addColorStop(0.5, color);
  m.addColorStop(1, low);
  g.save();
  g.beginPath();
  g.arc(X, Y, R, 0, TAU);
  g.clip();
  g.fillStyle = m;
  g.fillRect(X - R, Y - R, 2 * R, 2 * R);
  if (o.bars)
    for (let j = 0; j < 6; j++) {
      g.fillStyle = blend(c.wall, "#000000", 0.3);
      g.fillRect(
        X - R,
        Y + R * (0.05 + j * 0.17),
        2 * R,
        R * (0.02 + j * 0.017),
      );
    }
  g.restore();
  return { X, Y, R };
}
export { dark, soft, clamp, mix };
