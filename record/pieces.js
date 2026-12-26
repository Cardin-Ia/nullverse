// The box of toys. Every set builds its town from these. A piece is a function
// of the scene S, its own entry o in the plan, and the spot p where it stands
// right now. rise runs from 0 (lying in the groove) to 1 (standing).
import {
  TAU,
  ball,
  blend,
  box,
  clamp,
  cone,
  contact,
  dark,
  ease,
  fade,
  glow,
  hash,
  keep,
  light,
  mix,
  poly,
  pool,
  rod,
  roof,
  soft,
  stream,
  surface,
  tube,
  wrap,
} from "./space.js";

// A spot next to another one, in its own directions.
export const part = (p, along, across, y = 0, turn = 0) => {
  const c = Math.cos(p.turn),
    s = Math.sin(p.turn);
  return {
    ...p,
    x: p.x + c * along - s * across,
    z: p.z + s * along + c * across,
    y: (p.y ?? 0) + y,
    turn: p.turn + turn,
  };
};

// ---- Walls full of windows, painted once per look
export function facade(c, look) {
  const { cols, rows, seed = 1, kind = "city", warm = 0.6, sign = 0 } = look;
  const key =
    "facade" + c.key + kind + cols + "x" + rows + ":" + seed + sign + warm;
  return keep(key, () => {
    const cw = 13,
      ch = kind === "low" ? 15 : 16,
      w = cols * cw + 6,
      h = rows * ch + 8,
      r = stream(seed * 131 + cols * 17 + rows);
    const base = surface(w, h),
      lit = surface(w, h),
      more = surface(w, h),
      b = base.getContext("2d"),
      l = lit.getContext("2d"),
      m = more.getContext("2d");
    const wash = b.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, blend(c.body, c.wall, 0.12));
    wash.addColorStop(0.75, c.body);
    wash.addColorStop(1, blend(c.body, c.warm, 0.2 * c.night));
    b.fillStyle = wash;
    b.fillRect(0, 0, w, h);
    // Edges are drawn in short marks, not in one line.
    for (let x = 0; x < w; x += 6) {
      b.fillStyle = fade(c.line, 0.25 + 0.6 * r());
      b.fillRect(x, 0, 4.4, 1.7);
    }
    for (let y = 0; y < h; y += 7) {
      b.fillStyle = fade(c.line, 0.1 + 0.4 * r());
      b.fillRect(0, y, 1.3, 5);
      b.fillStyle = fade(c.line, 0.1 + 0.4 * r());
      b.fillRect(w - 1.3, y, 1.3, 5);
    }
    const strips = [];
    if (sign) {
      const n = cols > 4 && r() > 0.5 ? 2 : 1;
      for (let i = 0; i < n; i++)
        strips.push([
          Math.floor(r() * (cols - 1)) + (i ? 1 : 0),
          sign === 1 ? c.b : sign === 2 ? c.a : c.warm,
        ]);
    }
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const X = 3 + x * cw + 2.5,
          Y = 5 + y * ch + 2,
          strip = strips.find((s) => s[0] === x && y > 0 && y < rows * 0.82);
        if (strip) {
          l.fillStyle = strip[1];
          l.fillRect(X - 1.5, Y - 1, cw - 3, ch - 2.5);
          l.fillStyle = fade("#ffffff", 0.35);
          l.fillRect(X, Y, cw - 6, 2);
          continue;
        }
        const roll = r();
        b.fillStyle = fade(blend(c.line, c.wall, 0.6), 0.1 + 0.1 * r());
        b.fillRect(X, Y, cw - 5, ch - 6);
        const tone =
          r() < warm
            ? r() < 0.45
              ? "#fff3d6"
              : c.glass
            : r() < 0.7
              ? "#f2f5ff"
              : r() < 0.5
                ? c.b
                : c.a;
        const g = roll < 0.52 ? l : roll < 0.9 ? m : null;
        if (!g) continue;
        g.fillStyle = tone;
        g.globalAlpha = 0.55 + 0.45 * r();
        g.fillRect(X, Y, cw - 5, ch - 6);
        g.globalAlpha = 1;
      }
    return { base, lit, more, mixed: [base] };
  });
}
// Walls with their windows lit this much, in fine steps. One picture is far
// quicker to stand up than two, and a town has hundreds of walls.
const steps = 14;
function lamplit(f, on) {
  const n = Math.round(clamp(on) * steps);
  return (f.mixed[n] ??= (() => {
    const q = surface(f.base.width, f.base.height),
      g = q.getContext("2d");
    g.drawImage(f.base, 0, 0);
    g.globalAlpha = n / steps;
    g.drawImage(f.lit, 0, 0);
    return q;
  })());
}
// A block of flats or a tower, whatever its height asks for.
export function tower(S, o, p) {
  const { v, c } = S,
    h = p.h * p.rise;
  if (h < 0.004) return;
  const look = (o.look ??= {
    cols: 3 + Math.floor(o.r1 * 3),
    seed: 1 + Math.floor(o.r2 * 5),
    sign: o.r3 < 0.34 ? 1 : o.r3 < 0.52 ? 2 : 0,
    warm: o.r4 < 0.5 ? 0.75 : 0.45,
  });
  const floor = 0.0265,
    rows = clamp(p.h / floor / 16) * 16;
  // Few sizes, so towers share pictures. The top of the wall is always whole.
  const size =
    rows <= 2 ? 2 : rows <= 4 ? 4 : rows <= 7 ? 7 : rows <= 11 ? 11 : 16;
  const f = facade(c, { ...look, rows: size, sign: size > 4 ? look.sign : 0 });
  const crop = clamp(h / (size * floor + 0.012));
  const own = clamp(
    S.lamps * (0.75 + 0.5 * o.r5) + S.flash * (o.r2 > 0.4 ? 0.7 : 0.2),
  );
  box(v, p, o.w, o.d, h, {
    tex: lamplit(f, own),
    crop,
    solid: false,
    top: blend(blend(c.body, c.wall, 0.12), "#dfe8fa", 0.85 * S.cover),
    edge: S.lean ? null : fade(c.line, 0.2 * clamp(S.lamps + 0.25)),
    over: null,
  });
  const extra = clamp(S.busy * 1.15 - 0.15 * o.r1 + S.voice * 0.3 * o.r4) * own;
  if (extra > (S.lean ? 0.45 : 0.05))
    box(v, p, o.w, o.d, h, {
      tex: f.more,
      texAlpha: extra,
      crop,
      solid: false,
      top: null,
    });
  if (size > 7 && o.r5 > 0.62 && p.rise > 0.6) {
    const X = v.X(p.x),
      Y = v.Y(h + 0.012, p.z);
    rod(v, [p.x, h, p.z], [p.x, h + 0.035, p.z], 0.003, fade(c.line, 0.4));
    glow(
      v.g,
      "#ff3b30",
      X,
      Y - v.k * 0.02,
      v.k * 0.045,
      v.k * 0.045,
      own * (0.35 + 0.65 * Math.max(S.kick, S.blink(o.r3))),
    );
  }
}
// The lights of a building smeared down the shiny vinyl toward us.
export function smear(S, color, x, z, w, h, alpha) {
  const { v } = S;
  if (alpha < (S.lean ? 0.22 : 0.02)) return;
  const s = keep("smear" + color, () => {
    const q = surface(32, 96),
      g = q.getContext("2d");
    for (let i = 0; i < 96; i += 3) {
      const a = (1 - i / 96) ** 1.6;
      g.fillStyle = fade(color, a * (0.45 + 0.55 * hash(i * 7)));
      const n = 5 + 9 * hash(i * 3 + 1);
      g.fillRect(16 - n, i, n * 2, 1.7);
    }
    return q;
  });
  const g = v.g;
  g.save();
  g.globalCompositeOperation = "lighter";
  g.globalAlpha *= clamp(alpha);
  g.drawImage(s, v.X(x) - (w * v.k) / 2, v.Y(0, z), w * v.k, h * v.k);
  g.restore();
}

// ---- Homes
export function house(S, o, p) {
  const { v, c } = S,
    e = p.rise,
    size = o.size ?? 1,
    w = (o.w ?? 0.1) * size,
    d = (o.d ?? 0.075) * size,
    h = (o.h ?? 0.05) * size * e,
    on = clamp(o.on ?? S.lamps);
  if (e < 0.03) return;
  const wallColor = c.see(o.color ?? "#d9c7a8");
  const tex = keep("home" + c.key + wallColor + (o.style ?? ""), () => {
    const q = surface(84, 48),
      g = q.getContext("2d");
    const m = g.createLinearGradient(0, 0, 0, 48);
    m.addColorStop(0, dark(wallColor, 0.35));
    m.addColorStop(1, wallColor);
    g.fillStyle = m;
    g.fillRect(0, 0, 84, 48);
    g.fillStyle = fade("#000000", 0.16);
    for (let y = 5; y < 48; y += 6) g.fillRect(0, y, 84, 1.4);
    g.fillStyle = "#1a1216";
    g.fillRect(36, 18, 13, 30);
    g.fillRect(9, 14, 17, 17);
    g.fillRect(58, 14, 17, 17);
    return q;
  });
  const lit = keep("homelit" + c.glass, () => {
    const q = surface(84, 48),
      g = q.getContext("2d");
    g.fillStyle = c.glass;
    g.fillRect(9, 14, 17, 17);
    g.fillRect(58, 14, 17, 17);
    g.fillStyle = blend(c.warm, "#ffffff", 0.15);
    g.fillRect(38, 20, 9, 28);
    g.fillStyle = "#00000088";
    g.fillRect(16.8, 14, 1.6, 17);
    g.fillRect(65.8, 14, 1.6, 17);
    g.fillRect(9, 22, 17, 1.4);
    g.fillRect(58, 22, 17, 1.4);
    return q;
  });
  box(v, p, w, d, h, { tex, solid: false, top: null });
  if (on > 0.02)
    box(v, p, w, d, h, { tex: lit, texAlpha: on, solid: false, top: null });
  roof(v, p, w, d, h, (o.peak ?? 0.04) * size * e, {
    color: c.see(o.roof ?? "#a3322c", 0.25),
    lines: "#00000030",
    snow: Math.max(o.snow ?? 0, S.cover),
    gable: dark(wallColor, 0.3),
  });
  if (o.chimney !== false && e > 0.5) {
    const q = part(p, w * 0.27, -d * 0.12, h + 0.012 * size);
    box(v, q, 0.013 * size, 0.013 * size, 0.034 * size * e, {
      color: c.see("#7b4a42"),
      top: S.cover > 0.4 ? c.see("#ffffff") : undefined,
    });
    if (o.smoke !== false && on > 0.2)
      puff(S, q.x, q.z, h + 0.05 * size, 0.9 * on, o.r1 ?? 0.3);
  }
}
// Slow round clouds from a chimney, a stall or an engine.
export function puff(
  S,
  x,
  z,
  y,
  amount,
  seed = 0,
  color = "#cfc8e6",
  rise = 0.17,
) {
  const { v, t } = S,
    g = v.g;
  const s = soft(color);
  for (let j = 0; j < 6; j++) {
    const u = wrap(t * 0.24 + j / 6 + seed, 1),
      r = (0.012 + 0.034 * u) * v.k;
    g.globalAlpha = clamp(
      amount * 0.34 * Math.sin(Math.PI * Math.min(1, u * 1.1)),
    );
    g.drawImage(
      s,
      v.X(x + 0.03 * u * Math.sin(t * 0.7 + seed * 9 + j) + S.gust * u * 0.12) -
        r,
      v.Y(y + rise * u, z) - r,
      r * 2,
      r * 2,
    );
  }
  g.globalAlpha = 1;
}

// ---- Street furniture
export function lamp(S, o, p) {
  const { v, c } = S,
    h = (o.h ?? 0.075) * p.rise,
    color = o.color ?? c.warm;
  if (p.rise < 0.05) return;
  rod(v, [p.x, 0, p.z], [p.x, h, p.z], 0.0045, c.see("#6d6a80"));
  const on = clamp(S.lamps * (0.8 + 0.35 * S.kick)) * (o.on ?? 1);
  const X = v.X(p.x),
    Y = v.Y(h, p.z);
  v.g.fillStyle = blend("#4a4458", light(color, 0.5), on);
  v.g.beginPath();
  v.g.arc(X, Y, v.k * 0.0075, 0, TAU);
  v.g.fill();
  glow(v.g, color, X, Y, v.k * 0.05, v.k * 0.05, on * 0.8 * c.night);
  pool(v, color, p.x, p.z, 0.11, on * 0.3 * c.night);
}
export function sign(S, o, p) {
  const { v, c } = S,
    h = (o.h ?? 0.13) * p.rise,
    color = o.color === "a" ? c.a : o.color === "b" ? c.b : (o.color ?? c.a);
  if (p.rise < 0.1) return;
  rod(v, [p.x, 0, p.z], [p.x, h, p.z], 0.006, c.see("#5a5568"));
  board(
    S,
    p.x,
    p.z,
    h,
    o.text ?? "OPEN",
    color,
    o.size ?? 0.03,
    S.lamps * (0.75 + 0.4 * S.kick),
  );
}
// Bent glass letters, always turned to the viewer.
export function board(S, x, z, y, text, color, size, on, frame = true) {
  const { v } = S,
    g = v.g;
  const s = keep("neon" + text + color + frame, () => {
    const probe = surface(4, 4).getContext("2d");
    probe.font = '600 40px "IBM Plex Mono"';
    const w = Math.ceil(probe.measureText(text).width) + 44,
      q = surface(w, 84),
      k = q.getContext("2d");
    k.font = probe.font;
    k.textAlign = "center";
    k.textBaseline = "middle";
    if (frame) {
      k.fillStyle = "#07060ccc";
      k.beginPath();
      k.roundRect(8, 10, w - 16, 64, 10);
      k.fill();
      k.strokeStyle = color;
      k.lineWidth = 3;
      k.shadowColor = color;
      k.shadowBlur = 9;
      k.stroke();
    }
    k.shadowColor = color;
    k.shadowBlur = 14;
    k.fillStyle = color;
    k.fillText(text, w / 2, 44);
    k.shadowBlur = 0;
    k.fillStyle = light(color, 0.65);
    k.globalAlpha = 0.85;
    k.fillText(text, w / 2, 44);
    return q;
  });
  const H = size * v.k * 2,
    W = (H * s.width) / s.height;
  g.save();
  g.globalAlpha *= 0.25 + 0.75 * clamp(on);
  g.drawImage(s, v.X(x) - W / 2, v.Y(y, z) - H, W, H);
  g.restore();
  glow(
    g,
    color,
    v.X(x),
    v.Y(y, z) - H / 2,
    W * 0.9,
    H * 1.5,
    0.3 * clamp(on) * S.c.night,
    0,
  );
}

// ---- Things that grow
export function pine(S, o, p) {
  const { v, c } = S,
    e = p.rise,
    h = (o.h ?? 0.12) * e;
  if (e < 0.04) return;
  const color = c.see(o.color ?? "#2f6b4a"),
    lean = (S.gust * 0.012 + S.sway * 0.004) * (0.6 + (o.r1 ?? 0.5));
  tube(v, p.x, p.z, 0, 0.007, h * 0.22, c.see("#5a3d2a"), { top: null });
  const r = h * 0.36,
    snow = Math.max(o.snow ?? 0, S.cover);
  for (let n = 0; n < 3; n++)
    cone(
      v,
      p.x + lean * n,
      p.z,
      h * (0.16 + n * 0.23),
      r * (1 - n * 0.24),
      h * 0.42,
      blend(color, "#000000", 0.18 - n * 0.08),
      {
        snow,
        lean,
      },
    );
  if (o.lights && S.lamps > 0.1) {
    for (let j = 0; j < 9; j++) {
      const a = hash(j * 7 + Math.floor((o.r2 ?? 0) * 999)),
        y = h * (0.2 + 0.7 * (j / 9));
      const on = 0.5 + 0.5 * Math.sin(S.beat * Math.PI + j * 2.1);
      glow(
        v.g,
        [c.a, c.warm, c.b][j % 3],
        v.X(p.x + (a - 0.5) * r * 1.5 * (1 - j / 10)),
        v.Y(y, p.z),
        v.k * 0.012,
        v.k * 0.012,
        S.lamps * (0.4 + 0.6 * on),
      );
    }
  }
}
export function tree(S, o, p) {
  const { v, c } = S,
    e = p.rise,
    h = (o.h ?? 0.11) * e;
  if (e < 0.04) return;
  const leaf = c.see(o.color ?? "#4a8a4e", o.lit ?? 0.1),
    r = h * (o.spread ?? 0.34),
    sway = (S.gust * 0.02 + S.sway * 0.006) * h * 6;
  const top = [p.x + sway * 0.6, h * 0.62, p.z];
  rod(v, [p.x, 0, p.z], top, 0.011 * (h / 0.11), c.see("#5b4030"));
  rod(
    v,
    [p.x, h * 0.35, p.z],
    [p.x + r * 0.6, h * 0.62, p.z],
    0.006 * (h / 0.11),
    c.see("#5b4030"),
  );
  for (let j = 0; j < 6; j++) {
    const a = j * 2.4 + (o.r1 ?? 0) * 6,
      q = j ? r * 0.62 : 0;
    ball(
      v,
      top[0] + Math.cos(a) * q,
      p.z + Math.sin(a) * q * 0.4,
      h * (0.68 + 0.16 * Math.sin(a * 1.7)) + (j ? 0 : r * 0.35),
      r * (j ? 0.62 : 0.74),
      blend(leaf, j % 2 ? "#ffffff" : "#000000", 0.07),
      { shade: 0.5, shine: 0.25 },
    );
  }
  if (S.cover > 0.05) {
    v.g.globalAlpha = S.cover;
    ball(v, top[0], p.z, h * 0.98, r * 0.6, "#eef4ff", {
      squash: 0.6,
      shade: 0.2,
    });
    v.g.globalAlpha = 1;
  }
}
export function bare(S, o, p) {
  const { v, c } = S,
    e = p.rise,
    h = (o.h ?? 0.13) * e;
  if (e < 0.05) return;
  const color = c.see(o.color ?? "#3a2c38"),
    r = stream(Math.floor((o.r1 ?? 0.4) * 9999));
  const grow = (x, y, a, l, w, n) => {
    const X = x + Math.sin(a) * l + S.sway * 0.0016 * (4 - n),
      Y = y + Math.cos(a) * l;
    rod(v, [x, y, p.z], [X, Y, p.z], w, color);
    if (!n) return;
    const m = n > 1 ? 3 : 2;
    for (let j = 0; j < m; j++)
      grow(
        X,
        Y,
        a + (j - (m - 1) / 2) * 0.75 + (r() - 0.5) * 0.5,
        l * (0.55 + r() * 0.25),
        w * 0.6,
        n - 1,
      );
  };
  grow(p.x, 0, 0.05 * (r() - 0.5), h * 0.42, 0.01 * (h / 0.13), 3);
}
export function palm(S, o, p) {
  const { v, c } = S,
    e = p.rise,
    h = (o.h ?? 0.17) * e,
    g = v.g;
  if (e < 0.05) return;
  const lean = ((o.r1 ?? 0.5) - 0.5) * 0.07 + S.sway * 0.006 + S.gust * 0.02;
  const X = v.X(p.x),
    Y = v.Y(0, p.z),
    X1 = v.X(p.x + lean),
    Y1 = v.Y(h, p.z);
  g.strokeStyle = c.see("#8a6a48");
  g.lineWidth = Math.max(1, v.k * 0.009);
  g.beginPath();
  g.moveTo(X, Y);
  g.quadraticCurveTo(X, (Y + Y1) / 2, X1, Y1);
  g.stroke();
  const leaf = c.see(o.color ?? "#3f8f58", 0.05);
  for (let j = 0; j < 9; j++) {
    const a = (j / 9) * TAU + (o.r2 ?? 0),
      l = v.k * 0.062 * (h / 0.17),
      dx = Math.cos(a) * l,
      dy = Math.sin(a) * l * 0.45 + l * 0.38 + S.sway * v.k * 0.002;
    g.strokeStyle = blend(leaf, j % 2 ? "#ffffff" : "#000000", 0.12);
    g.lineWidth = Math.max(1, v.k * 0.0075);
    g.beginPath();
    g.moveTo(X1, Y1);
    g.quadraticCurveTo(
      X1 + dx * 0.6,
      Y1 + dy * 0.1 - l * 0.4,
      X1 + dx,
      Y1 + dy,
    );
    g.stroke();
  }
}
export function cactus(S, o, p) {
  const { v, c } = S,
    h = (o.h ?? 0.1) * p.rise,
    g = v.g;
  if (p.rise < 0.05) return;
  const color = c.see(o.color ?? "#4d8a5b"),
    w = Math.max(1.5, v.k * 0.017 * (h / 0.1 + 0.3)),
    X = v.X(p.x),
    Y = (y) => v.Y(y, p.z);
  const draw = (tone, wide, dx) => {
    g.strokeStyle = tone;
    g.lineWidth = wide;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(X + dx, Y(0));
    g.lineTo(X + dx, Y(h));
    const s = v.k * 0.026;
    g.moveTo(X + dx, Y(h * 0.4));
    g.lineTo(X + dx - s, Y(h * 0.4));
    g.lineTo(X + dx - s, Y(h * 0.72));
    if ((o.r1 ?? 0) > 0.4) {
      g.moveTo(X + dx, Y(h * 0.55));
      g.lineTo(X + dx + s * 0.9, Y(h * 0.55));
      g.lineTo(X + dx + s * 0.9, Y(h * 0.86));
    }
    g.stroke();
  };
  draw(dark(color, 0.35), w, 0);
  draw(light(color, 0.12), w * 0.45, w * 0.16);
  g.lineCap = "butt";
}
export function rock(S, o, p) {
  const { v, c } = S,
    r = (o.size ?? 0.04) * clamp(p.rise);
  if (r < 0.004) return;
  const color = c.see(o.color ?? "#6b6476"),
    n = 7,
    s = Math.floor((o.r1 ?? 0.3) * 999);
  const rim = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU,
      q = r * (0.75 + 0.45 * hash(s + i));
    return [p.x + Math.cos(a) * q, 0, p.z + Math.sin(a) * q];
  });
  const h = r * (o.tall ?? 0.9),
    top = rim.map(([x, , z], i) => [
      mix(p.x, x, 0.45),
      h * (0.8 + 0.4 * hash(s + i + 40)),
      mix(p.z, z, 0.45),
    ]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      mid = Math.sin(((i + 0.5) / n) * TAU);
    if (mid < -0.35) continue;
    poly(
      v,
      [rim[i], rim[j], top[j], top[i]],
      blend(
        dark(color, 0.5),
        light(color, 0.1),
        clamp(0.5 + 0.5 * Math.cos(((i + 0.5) / n) * TAU)),
      ),
    );
  }
  poly(
    v,
    top,
    S.cover > 0.3 ? blend(color, "#eef4ff", S.cover) : light(color, 0.18),
  );
}

// ---- People and animals, a few strokes each
export function person(S, x, z, o = {}) {
  const { v, c, t } = S,
    g = v.g,
    h = (o.h ?? 0.05) * v.k,
    X = v.X(x),
    Y = v.Y(o.y ?? 0, z);
  if (h < 1.5) return;
  const see = o.raw ? (q) => q : (q) => c.see(q, o.lit ?? 0.3);
  const walk = o.walk ? Math.sin(t * (o.pace ?? 7) + (o.r1 ?? 0) * 9) : 0,
    dance = o.dance ?? 0,
    side = o.face ?? 1;
  g.save();
  g.translate(X, Y - dance * h * 0.22);
  if (o.lean) g.rotate(o.lean);
  g.scale(side, 1);
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = see(o.legs ?? "#2b3350");
  g.lineWidth = h * 0.13;
  g.beginPath();
  if (o.sit) {
    g.moveTo(0, -h * 0.28);
    g.lineTo(h * 0.24, -h * 0.26);
    g.lineTo(h * 0.26, 0);
  } else {
    g.moveTo(-h * 0.02, -h * 0.42);
    g.lineTo(h * 0.14 * walk - h * 0.05, 0);
    g.moveTo(h * 0.02, -h * 0.42);
    g.lineTo(-h * 0.14 * walk + h * 0.05, 0);
  }
  g.stroke();
  const base = o.sit ? h * 0.18 : 0;
  g.fillStyle = see(o.coat ?? "#c7a13a");
  g.beginPath();
  g.roundRect(-h * 0.14, -h * 0.78 + base, h * 0.28, h * 0.42, h * 0.1);
  g.fill();
  g.strokeStyle = g.fillStyle;
  g.lineWidth = h * 0.09;
  const up = Math.max(o.wave ?? 0, dance);
  g.beginPath();
  g.moveTo(h * 0.1, -h * 0.7 + base);
  g.lineTo(
    h * (0.24 + 0.05 * up),
    -h * mix(0.46, 1.02, up) + base + h * 0.05 * Math.sin(t * 9) * up,
  );
  g.moveTo(-h * 0.1, -h * 0.7 + base);
  g.lineTo(
    -h * (0.2 + 0.06 * dance),
    -h * mix(0.46 + 0.04 * walk, 1.02, dance) + base,
  );
  g.stroke();
  g.fillStyle = see(o.skin ?? "#e9b98f");
  g.beginPath();
  g.arc(0, -h * 0.9 + base, h * 0.115, 0, TAU);
  g.fill();
  g.fillStyle = see(o.hair ?? "#2a1a1c");
  g.beginPath();
  g.arc(0, -h * 0.925 + base, h * 0.122, Math.PI * 0.95, TAU * 1.02);
  g.fill();
  if (o.hat) {
    g.fillStyle = see(o.hat);
    g.beginPath();
    g.moveTo(-h * 0.14, -h * 0.95 + base);
    g.lineTo(h * 0.14, -h * 0.95 + base);
    g.lineTo(0, -h * 1.16 + base);
    g.fill();
  }
  if (o.umbrella) {
    g.strokeStyle = see("#d8d3dd");
    g.lineWidth = h * 0.035;
    g.beginPath();
    g.moveTo(h * 0.2, -h * 0.55);
    g.lineTo(h * 0.06, -h * 1.38);
    g.stroke();
    g.fillStyle = see(o.umbrella, 0.5);
    g.beginPath();
    g.arc(h * 0.06, -h * 1.12, h * 0.44, Math.PI * 1.02, TAU * 0.99);
    g.quadraticCurveTo(h * 0.27, -h * 1.26, h * 0.06, -h * 1.14);
    g.quadraticCurveTo(-h * 0.2, -h * 1.26, -h * 0.37, -h * 1.1);
    g.fill();
  }
  g.restore();
}
// A crowd is one picture per dancer look, dropped many times.
export function dancer(S, x, z, h, up, look) {
  const { v, c } = S;
  const n = look % 6,
    s = keep("dancer" + c.key + n, () => {
      const q = surface(40, 64),
        fake = {
          ...S,
          t: n,
          v: { g: q.getContext("2d"), k: 44, X: () => 20, Y: () => 62 },
        };
      person(fake, 0, 0, {
        h: 1,
        dance: n % 3 ? 1 : 0.35,
        coat: [
          "#ff5d8f",
          "#4bd0e0",
          "#f3c14b",
          "#8e6bff",
          "#e9e6f2",
          "#57c98a",
        ][n],
        legs: ["#232743", "#33264a", "#1f2b33"][n % 3],
        hair: ["#1c1216", "#6b3f24", "#d9b06a"][(n * 2) % 3],
        lit: 0.45,
      });
      return q;
    });
  const H = h * v.k * 1.5,
    W = (H * 40) / 64;
  v.g.drawImage(s, v.X(x) - W / 2, v.Y(up, z) - H, W, H);
}

// ---- Traffic
export function wheels(S, p, l, w, r, color = "#0a0a10") {
  for (const a of [-0.3, 0.3]) {
    const q = part(p, l * a, w * 0.5 * (Math.cos(p.turn) >= 0 ? 1 : -1));
    ball(S.v, q.x, q.z, r * 0.85, r, color, { shade: 0.4, shine: 0.2 });
  }
}
export function car(S, p, o = {}) {
  const { v, c } = S,
    l = (o.l ?? 0.135) * (o.size ?? 1),
    w = (o.w ?? 0.066) * (o.size ?? 1),
    u = 0.025 * (o.size ?? 1),
    y = p.y ?? 0,
    paint = o.color ?? "#e9dcef";
  contact(v, p.x, p.z, l * 0.75, 0.75 * clamp(1 - y * 5));
  if (!y) wheels(S, p, l, w, u * 0.62);
  const lift = u * 0.55;
  box(v, { ...p, y: y + lift }, l, w, u, {
    color: paint,
    light: 0.25,
    top: light(paint, 0.35),
  });
  const cab = part({ ...p, y }, -l * 0.06, 0, lift + u);
  box(v, cab, l * 0.56, w * 0.86, u * 0.86, {
    color: "#1a1524",
    light: 0.18,
    top: light(paint, 0.5),
    edge: fade(paint, 0.5),
  });
}
// The beam of two headlights on the grooves, and the red behind.
export function beams(S, p, o = {}) {
  const { v, c } = S,
    g = v.g,
    reach = o.reach ?? 0.42,
    on = (o.on ?? 1) * (0.78 + 0.35 * S.kick),
    color = o.color ?? "#fff0cf";
  const s = keep("beam" + color, () => {
    const q = surface(160, 120),
      k = q.getContext("2d"),
      m = k.createRadialGradient(0, 60, 2, 0, 60, 158);
    m.addColorStop(0, fade(color, 0.95));
    m.addColorStop(0.3, fade(color, 0.5));
    m.addColorStop(0.7, fade(color, 0.14));
    m.addColorStop(1, fade(color, 0));
    k.fillStyle = m;
    k.beginPath();
    k.moveTo(0, 52);
    k.lineTo(160, 4);
    k.lineTo(160, 116);
    k.lineTo(0, 68);
    k.fill();
    // Soft edges.
    k.globalCompositeOperation = "destination-in";
    const e = k.createLinearGradient(0, 0, 0, 120);
    e.addColorStop(0, "#0000");
    e.addColorStop(0.3, "#000c");
    e.addColorStop(0.5, "#000");
    e.addColorStop(0.7, "#000c");
    e.addColorStop(1, "#0000");
    k.fillStyle = e;
    k.fillRect(0, 0, 160, 120);
    return q;
  });
  const lay = (mode, a) => {
    g.save();
    g.globalCompositeOperation = mode;
    g.globalAlpha *= clamp(a * on);
    g.translate(v.X(p.x), v.Y(0, p.z));
    g.scale(v.k, v.k * v.sp);
    g.rotate(p.turn);
    g.drawImage(s, 0.045, -reach * 0.36, reach, reach * 0.72);
    g.restore();
  };
  // Brings out the marks that are already on the record.
  lay("color-dodge", 0.9);
  lay("lighter", 0.42);
  const back = part(p, -0.1, 0);
  pool(v, o.tail ?? "#ff2a1f", back.x, back.z, 0.15, 0.75 * on, 0);
}
