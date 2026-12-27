// The turntable: the record in all its styles, the platter it lies on, the body
// around it and the arm. Flat things are painted once from straight above and
// laid down by space.js.
import {
  TAU,
  blend,
  box,
  clamp,
  dark,
  ease,
  fade,
  flat,
  glow,
  hash,
  keep,
  light,
  mix,
  place,
  poly,
  rod,
  shelf,
  soft,
  stream,
  surface,
  textSeed,
  tube,
  wrap,
} from "./space.js";
import { lightOf } from "./cast.js";

const letters = "0123456789abcdefghkmnprstvxz=+*/<>(){}[]:.;_-";
// Text written round in rings, the way a groove runs. ink(r, a, n) gives a
// color and strength for each letter or nothing.
export function ringText(
  g,
  R,
  { from, to, step, size, words = [], seed = 1, ink },
) {
  g.font = "500 " + size.toFixed(1) + 'px "IBM Plex Mono"';
  g.textAlign = "center";
  g.textBaseline = "middle";
  const adv = size * 0.64;
  let n = seed * 977;
  for (let r = to; r > from; r -= step) {
    const count = Math.floor((TAU * r * R) / adv);
    let word = "",
      left = 0;
    for (let i = 0; i < count; i++) {
      n = (n + 1) | 0;
      if (!left) {
        const roll = hash(n * 3 + 11);
        if (words.length && roll < 0.018) {
          word = words[Math.floor(hash(n * 5) * words.length)];
          left = word.length;
        } else {
          word = letters[Math.floor(hash(n) * letters.length)];
          left = 1;
        }
      }
      const spoken = word.length > 1,
        ch = word[word.length - left];
      left--;
      const a = (i / count) * TAU,
        paint = ink(r, a, n, spoken);
      if (!paint) continue;
      g.globalAlpha = paint[1];
      g.fillStyle = paint[0];
      const s = Math.sin(a),
        k = Math.cos(a);
      g.setTransform(-s, k, -k, -s, R + k * r * R, R + s * r * R);
      g.fillText(ch, 0, 0);
    }
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
}
// The same rings as short dashes. Quick, and close to how the eye reads them.
export function ringDash(g, R, { from, to, step, width, seed = 1, ink }) {
  g.lineWidth = width;
  for (let r = to, n = seed * 331; r > from; r -= step, n++) {
    const parts = Math.max(6, Math.round(r * 26));
    for (let i = 0; i < parts; i++) {
      const a = (i / parts) * TAU + hash(n) * 3,
        paint = ink(r, wrap(a, TAU), n * 131 + i);
      if (!paint) continue;
      g.globalAlpha = paint[1];
      g.strokeStyle = paint[0];
      const l = R * (0.006 + 0.007 * hash(n * 7 + i));
      g.setLineDash([l, l * 0.55]);
      g.beginPath();
      g.arc(R, R, r * R, a, a + TAU / parts);
      g.stroke();
    }
  }
  g.setLineDash([]);
  g.globalAlpha = 1;
}
function square(q, picture, x, y, w) {
  const s = Math.min(picture.width, picture.height);
  q.drawImage(
    picture,
    (picture.width - s) / 2,
    (picture.height - s) / 2,
    s,
    s,
    x,
    y,
    w,
    w,
  );
}
// The paper in the middle. A cover turns into the label. Without one, a pinwheel.
function label(q, R, c, picture, r = 0.31) {
  q.save();
  q.beginPath();
  q.arc(R, R, r * R, 0, TAU);
  q.clip();
  if (picture) square(q, picture, R - r * R, R - r * R, 2 * r * R);
  else {
    q.fillStyle = blend(c.wall, "#0a0820", 0.4);
    q.fillRect(R - r * R, R - r * R, 2 * r * R, 2 * r * R);
    q.fillStyle = c.a;
    for (let j = 0; j < 3; j++) {
      q.save();
      q.translate(R, R);
      q.rotate((j * TAU) / 3);
      q.beginPath();
      q.moveTo(0, 0);
      q.quadraticCurveTo(
        r * R * 0.75,
        -r * R * 0.75,
        r * R * 1.05,
        r * R * 0.1,
      );
      q.quadraticCurveTo(r * R * 0.5, r * R * 0.28, 0, 0);
      q.fill();
      q.restore();
    }
  }
  q.restore();
  q.strokeStyle = fade("#ffffff", 0.18);
  q.lineWidth = R * 0.004;
  q.beginPath();
  q.arc(R, R, r * R, 0, TAU);
  q.stroke();
  q.fillStyle = "#0b0a10";
  q.beginPath();
  q.arc(R, R, R * 0.016, 0, TAU);
  q.fill();
}
const plate = (q, R, fill) => {
  q.fillStyle = fill;
  q.beginPath();
  q.arc(R, R, R * 0.998, 0, TAU);
  q.fill();
};
const grooves = (q, R, c, tone, strength, words) => {
  ringDash(q, R, {
    from: 0.33,
    to: 0.985,
    step: 0.0125,
    width: Math.max(0.7, R * 0.0034),
    ink: (r, a, n) => [tone, strength * (0.12 + 0.4 * hash(n) ** 2)],
  });
  ringText(q, R, {
    from: 0.34,
    to: 0.97,
    step: 0.05,
    size: Math.max(5, R * 0.026),
    words,
    ink: (r, a, n, spoken) =>
      spoken
        ? [light(tone, 0.4), strength * 0.95]
        : hash(n) < 0.45
          ? [tone, strength * 0.4]
          : null,
  });
};
// Every record the player owns. paint fills the disc. sheen is how much light
// slides over it, tint what shines through where the scene lets it.
export const records = {
  "Classic Black": {
    note: "deep black, quiet shine",
    fits: "Night Sad Hard",
    sheen: 0.5,
    paint(q, R, c, picture, words) {
      plate(q, R, "#08070c");
      grooves(q, R, c, blend(c.shelf, "#8d88a8", 0.5), 0.55, words);
      label(q, R, c, picture);
    },
  },
  Clear: {
    note: "see-through, light bends in it",
    fits: "Wonder Sad",
    sheen: 1,
    ground: 0.72,
    paint(q, R, c, picture, words) {
      const m = q.createRadialGradient(R, R, R * 0.3, R, R, R);
      m.addColorStop(0, fade(light(c.trim, 0.5), 0.3));
      m.addColorStop(0.8, fade(light(c.trim, 0.3), 0.2));
      m.addColorStop(0.97, fade("#ffffff", 0.5));
      m.addColorStop(1, fade("#ffffff", 0.8));
      plate(q, R, fade(c.wall, 0.55));
      plate(q, R, m);
      grooves(q, R, c, "#ffffff", 0.7, words);
      label(q, R, c, picture);
    },
  },
  Colored: {
    note: "pressed in the cover's color",
    fits: "Love Party Chill",
    sheen: 0.7,
    ground: 0.78,
    paint(q, R, c, picture, words) {
      const m = q.createRadialGradient(R, R, R * 0.2, R, R, R);
      m.addColorStop(0, blend(c.a, "#0a0812", 0.45));
      m.addColorStop(0.75, blend(c.a, "#0a0812", 0.6));
      m.addColorStop(1, blend(c.a, "#0a0812", 0.3));
      plate(q, R, m);
      grooves(q, R, c, light(c.a, 0.35), 0.9, words);
      label(q, R, c, picture);
    },
  },
  Marble: {
    note: "two colors swirled together",
    fits: "Chill Wonder",
    sheen: 0.7,
    ground: 0.74,
    paint(q, R, c, picture, words) {
      plate(q, R, blend(c.b, "#0a0812", 0.62));
      q.save();
      q.beginPath();
      q.arc(R, R, R * 0.998, 0, TAU);
      q.clip();
      q.lineCap = "round";
      for (let j = 0; j < 46; j++) {
        const a = hash(j * 5) * TAU,
          r = 0.25 + 0.75 * hash(j * 9);
        q.strokeStyle = fade(
          j % 3 ? blend(c.a, "#0a0812", 0.35) : light(c.b, 0.3),
          0.16 + 0.3 * hash(j),
        );
        q.lineWidth = R * (0.012 + 0.07 * hash(j * 13));
        q.beginPath();
        for (let i = 0; i < 26; i++) {
          const b = a + i * 0.08,
            d =
              r +
              0.07 * Math.sin(i * 0.5 + j) +
              0.03 * Math.sin(i * 1.3 + j * 2);
          q.lineTo(R + Math.cos(b) * d * R, R + Math.sin(b) * d * R);
        }
        q.stroke();
      }
      q.restore();
      grooves(q, R, c, "#ffffff", 0.4, words);
      label(q, R, c, picture);
    },
  },
  "Picture Disc": {
    note: "the whole cover pressed in",
    fits: "Love Night",
    sheen: 0.85,
    ground: 0.62,
    picture: true,
    paint(q, R, c, picture, words) {
      plate(q, R, blend(c.a, "#0a0812", 0.6));
      q.save();
      q.beginPath();
      q.arc(R, R, R * 0.998, 0, TAU);
      q.clip();
      if (picture) square(q, picture, 0, 0, 2 * R);
      else {
        for (let j = 0; j < 18; j++) {
          q.fillStyle = fade(j % 2 ? c.a : c.b, 0.5);
          q.beginPath();
          q.moveTo(R, R);
          q.arc(R, R, R, (j * TAU) / 18, ((j + 0.5) * TAU) / 18);
          q.fill();
        }
      }
      q.fillStyle = "#07060b3a";
      q.fillRect(0, 0, 2 * R, 2 * R);
      q.restore();
      grooves(q, R, c, "#ffffff", 0.42, words);
      q.fillStyle = "#0b0a10";
      q.beginPath();
      q.arc(R, R, R * 0.016, 0, TAU);
      q.fill();
    },
  },
  "Glow Grooves": {
    note: "the grooves light up with the bass",
    fits: "Party",
    sheen: 0.4,
    glow: true,
    paint(q, R, c, picture, words) {
      plate(q, R, "#050409");
      grooves(q, R, c, blend(c.b, "#8d88a8", 0.4), 0.5, words);
      label(q, R, c, picture);
    },
  },
  "Gold Record": {
    note: "for the hits",
    fits: "Hype",
    sheen: 1,
    ground: 0.8,
    paint(q, R, c, picture, words) {
      const m = q.createRadialGradient(R * 0.8, R * 0.7, R * 0.1, R, R, R);
      m.addColorStop(0, "#8f6a22");
      m.addColorStop(0.6, "#5f4212");
      m.addColorStop(1, "#b98a34");
      plate(q, R, m);
      grooves(q, R, c, "#ffe2a0", 0.75, words);
      label(q, R, c, picture);
    },
  },
  Splatter: {
    note: "paint thrown from the middle",
    fits: "Hard Party",
    sheen: 0.65,
    ground: 0.76,
    paint(q, R, c, picture, words) {
      plate(q, R, blend("#0b0912", c.wall, 0.3));
      q.save();
      q.beginPath();
      q.arc(R, R, R * 0.998, 0, TAU);
      q.clip();
      for (let j = 0; j < 420; j++) {
        const a = hash(j * 3) * TAU,
          d = 0.3 + 0.7 * Math.sqrt(hash(j * 7)),
          s = R * (0.003 + 0.02 * hash(j * 11) ** 3);
        q.fillStyle = fade([c.a, c.b, c.warm][j % 3], 0.75);
        q.save();
        q.translate(R + Math.cos(a) * d * R, R + Math.sin(a) * d * R);
        q.rotate(a);
        q.beginPath();
        q.ellipse(0, 0, s * (1.4 + 4 * hash(j * 17)), s, 0, 0, TAU);
        q.fill();
        q.restore();
      }
      q.restore();
      grooves(q, R, c, "#ffffff", 0.32, words);
      label(q, R, c, picture);
    },
  },
};

// Sizes snap to steps, so a slow zoom does not repaint anything.
const crisp = (k) => Math.max(40, Math.ceil((k * 1.12) / 60) * 60);
export function discPicture(S) {
  const R = crisp(S.base),
    { c, record, picture, words } = S;
  return shelf(
    "disc" + [record, c.key, R, S.pictureKey, S.wordKey].join("|"),
    () => {
      const q = surface(2 * R, 2 * R);
      records[record].paint(q.getContext("2d"), R, c, picture, words);
      return q;
    },
  );
}
// The land of a set, and the way through it, from above.
export function groundPicture(S) {
  const R = crisp(S.base);
  const own = S.lay ? "|" + S.lay.name : "";
  return shelf(
    "ground" + [S.set.name, S.c.key, R, S.wordKey].join("|") + own,
    () => {
      const q = surface(2 * R, 2 * R),
        g = q.getContext("2d");
      if (S.lay?.paint) S.lay.paint(g, R, S.c);
      else S.set.ground(g, R, S.c, S.words, S.way);
      return q;
    },
  );
}
export function pathPicture(S) {
  const R = crisp(S.base);
  const own = S.lay ? "|" + S.lay.name : "";
  return shelf(
    "path" + [S.set.name, S.c.key, R, S.wordKey].join("|") + own,
    () => {
      const q = surface(2 * R, 2 * R),
        g = q.getContext("2d");
      S.set.path(g, R, S.c, S.way, S.words);
      return q;
    },
  );
}
const lay = (g, picture, r = 1) => g.drawImage(picture, -r, -r, 2 * r, 2 * r);

// Record, land and way in one round picture, so a frame copies it once.
const pressed = [];
function pressing(disc, ground, way, cover) {
  const was = pressed.find(
    (x) =>
      x.disc === disc &&
      x.ground === ground &&
      x.way === way &&
      x.cover === cover,
  );
  if (was) return was.q;
  const n = ground.width,
    q = surface(n, n),
    g = q.getContext("2d");
  g.drawImage(disc, 0, 0, n, n);
  g.save();
  g.beginPath();
  g.arc(n / 2, n / 2, (n / 2) * 0.992, 0, TAU);
  g.clip();
  g.globalAlpha = cover;
  g.drawImage(ground, 0, 0, n, n);
  g.restore();
  g.globalAlpha = 0.62;
  g.drawImage(way, 0, 0, n, n);
  pressed.unshift({ disc, ground, way, cover, q });
  pressed.length = Math.min(pressed.length, 3);
  return q;
}
// A plan with ground of its own hides the paper label. Only the grooves show.
const landCover = (S) =>
  S.lay?.paint ? 1 : (records[S.record].ground ?? 1) * (S.set.cover ?? 1);
// The same picture for ground that is lifted out of the record.
export const landPicture = (S) =>
  pressing(discPicture(S), groundPicture(S), pathPicture(S), landCover(S));
// How bright the land is under a place, in a few steps, read once per picture.
const lands = new WeakMap(),
  fine = 40;
export function landLight(S) {
  const picture = landPicture(S);
  let map = lands.get(picture);
  if (map === undefined) {
    const q = surface(fine, fine),
      g = q.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(picture, 0, 0, fine, fine);
    const d = g.getImageData?.(0, 0, fine, fine)?.data;
    map = d
      ? Array.from({ length: fine * fine }, (_, i) =>
          lightOf(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]),
        )
      : null;
    lands.set(picture, map);
  }
  return (x, y) => {
    if (!map) return;
    const at = (v) =>
        Math.min(fine - 1, Math.max(0, Math.floor(((v + 1) / 2) * fine))),
      l = map[at(y) * fine + at(x)];
    return 2 ** (Math.round(Math.log2(l + 0.05) * 3) / 3) - 0.05;
  };
}
// Outline of the opening that eats across the record from the needle.
function hole(g, u, seed) {
  const reach = 0.02 + u * 2.35;
  g.beginPath();
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * TAU,
      j = i % 90;
    const rough =
      0.05 * Math.sin(a * 5 + seed) +
      0.035 * Math.sin(a * 11 + seed * 2) +
      0.03 * (hash(j * 7 + seed) - 0.5);
    const r = reach * (1 + rough * (0.5 + u));
    g.lineTo(0.5 + Math.cos(a) * r, 0.42 + Math.sin(a) * r);
  }
  g.closePath();
}
// Platter, record, the land on it and the light that slides over both.
export function platter(S) {
  const { g, v, c } = S,
    k = v.k;
  const rim = 1.045,
    deep = 0.055;
  // Shadow on the deck, then the side of the platter.
  flat(v, -deep, 0, () => {
    g.globalAlpha = 0.8;
    g.drawImage(soft("#000000"), -1.32, -1.26, 2.64, 2.64);
    g.globalAlpha = 1;
  });
  const X = v.cx,
    Y = v.cy,
    a = rim * k,
    b = a * v.sp,
    H = deep * k * v.cp;
  const m = g.createLinearGradient(X - a, 0, X + a, 0);
  m.addColorStop(0, dark(blend(c.trim, c.a, 0.45), 0.45));
  m.addColorStop(0.2, dark(blend(c.trim, c.a, 0.3), 0.72));
  m.addColorStop(0.75, dark(c.trim, 0.76));
  m.addColorStop(1, dark(blend(c.trim, c.b, 0.25), 0.5));
  g.fillStyle = m;
  g.beginPath();
  g.ellipse(X, Y + H, a, b, 0, 0, Math.PI);
  g.ellipse(X, Y, a, b, 0, Math.PI, 0);
  g.closePath();
  g.fill();
  // The row of dots a light picks out as they pass.
  const dots = 132,
    spin = v.wheel ?? v.turn;
  for (let i = 0; i < dots; i++) {
    const w = wrap((i / dots) * TAU + spin, TAU);
    if (w > Math.PI) continue;
    const s = Math.sin(w),
      x = Math.cos(w);
    const tone = x < 0.35 ? c.a : blend(c.a, "#f4f0ff", clamp((x - 0.35) * 5));
    g.globalAlpha =
      clamp(0.2 + 0.8 * s) *
      (0.45 + 0.4 * S.lamps + 0.35 * S.kick) *
      (i % 2 ? 1 : 0.55);
    g.fillStyle = tone;
    const wide = ((TAU * a) / dots) * 0.5 * Math.max(0.12, s);
    g.fillRect(X + x * a - wide / 2, Y + s * b + H * 0.24, wide, H * 0.52);
  }
  g.globalAlpha = 1;
  // Edge of the platter, catching light.
  g.lineWidth = Math.max(1, k * 0.0045);
  const e = g.createLinearGradient(X - a, 0, X + a, 0);
  e.addColorStop(0, blend(c.trim, c.a, 0.55));
  e.addColorStop(0.5, dark(c.trim, 0.5));
  e.addColorStop(1, light(blend(c.trim, c.b, 0.2), 0.1));
  g.strokeStyle = e;
  g.fillStyle = dark(c.trim, 0.86);
  g.beginPath();
  g.ellipse(X, Y, a, b, 0, 0, TAU);
  g.fill();
  g.stroke();

  const style = records[S.record],
    disc = discPicture(S);
  if (S.live)
    flat(v, 0, v.turn, () =>
      lay(g, pressing(disc, groundPicture(S), pathPicture(S), landCover(S))),
    );
  else flat(v, 0, v.turn, () => lay(g, disc));
  // The land comes in through a growing hole with a burning edge.
  if (S.open > 0.001 && !S.live) {
    const ground = groundPicture(S);
    flat(v, 0, v.turn, () => {
      const seed = 3 + (S.seed % 17),
        whole = S.open >= 1;
      g.save();
      g.beginPath();
      g.arc(0, 0, 0.992, 0, TAU);
      g.clip();
      if (!whole) {
        // The needle is fixed while the record turns, so the hole starts there.
        g.rotate(-v.turn + v.yaw);
        hole(g, S.open, seed);
        g.save();
        g.clip();
        g.rotate(v.turn - v.yaw);
      }
      g.globalAlpha = landCover(S);
      lay(g, ground);
      g.globalAlpha = 1;
      if (!whole) {
        g.restore();
        g.globalCompositeOperation = "lighter";
        for (const [w, al] of [
          [0.075, 0.16],
          [0.032, 0.34],
          [0.011, 0.95],
        ]) {
          g.globalAlpha = al * (1 - ease((S.open - 0.82) / 0.18));
          g.strokeStyle =
            w < 0.02 ? light(c.trim, 0.45) : blend(c.trim, c.a, 0.35);
          g.lineWidth = w;
          g.lineJoin = "round";
          hole(g, S.open, seed);
          g.stroke();
        }
      }
      g.restore();
    });
  }
  // Grooves that burn: each ring answers to its own band of the sound.
  if (style.glow || S.fx("Glow Grooves")) {
    // On any other record they only shimmer, and a lonely town stays dark.
    const full = style.glow ? 1 : 0.2 + 0.5 * S.level * S.pick.glow;
    flat(v, 0, v.turn, () => {
      g.globalCompositeOperation = "lighter";
      for (let j = 0; j < 17; j++) {
        const r = 0.31 + j * 0.0405,
          band = S.bands[Math.floor(j * 1.6)] ?? 0,
          on = 0.34 + 0.66 * band * (0.45 + 0.55 * S.kick);
        g.strokeStyle = j % 3 === 2 ? c.warm : j % 3 ? c.a : c.b;
        for (const [w, al] of [
          [0.02 + 0.016 * band, 0.2],
          [0.0045 + 0.004 * band, 0.9],
        ]) {
          g.globalAlpha = clamp(al * on * full);
          g.lineWidth = w;
          g.beginPath();
          g.arc(0, 0, r, 0, TAU);
          g.stroke();
        }
      }
    });
  }
  // Two wedges of light stay where the lamps are while the record turns by.
  const shine = (style.sheen ?? 0.5) * (0.5 + 0.5 * S.moon);
  const sheen = keep("sheen", () => {
    const q = surface(256, 256),
      p = q.getContext("2d");
    if (!p.createConicGradient) return q;
    const n = p.createConicGradient(0, 128, 128);
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * TAU,
        d = Math.max(0, Math.cos((a - 5.35) * 2)) ** 22 * (a > 4 ? 1 : 0.6);
      n.addColorStop(i / 24, "rgba(255,255,255," + (d * 0.55).toFixed(3) + ")");
    }
    p.fillStyle = n;
    p.beginPath();
    p.arc(128, 128, 126, 0, TAU);
    p.arc(128, 128, 38, 0, TAU, true);
    p.fill();
    return q;
  });
  flat(v, 0, v.yaw, () => {
    g.globalCompositeOperation = "color-dodge";
    // By day, and under a grey sky, there is no lamp to catch.
    g.globalAlpha = clamp(
      shine *
        (S.live
          ? 0.66 * mix(0.3, 1, c.night) * (1 - 0.8 * (S.pick.grey ?? 0))
          : 0.55),
    );
    lay(g, sheen);
    if (S.live) return;
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = clamp(shine * 0.13);
    lay(g, sheen);
  });
}

// Color from the town that wakes the marks in the grooves.
export function shine(S) {
  const { g, v, c } = S,
    on = S.lamps * S.keep * clamp(S.s * 3) * (1 - S.asleep) * c.night;
  if (on < 0.03) return;
  g.globalCompositeOperation = "color-dodge";
  // It lies beside the stretch of road that is already awake.
  for (let j = 0; j < 7; j++) {
    const s = S.s - 0.05 - 0.115 * j;
    if (s < 0) break;
    const p = S.spot(s),
      r = 0.36 - 0.02 * j,
      x = p.x * 0.74,
      z = p.z * 0.74 + 0.05;
    g.globalAlpha = clamp(
      (j % 3 === 2 ? 0.26 : 0.34) * on * (0.8 + 0.5 * S.kick),
    );
    g.drawImage(
      soft([c.b, c.warm, c.a][j % 3]),
      v.X(x) - r * v.k,
      v.Y(0, z) - r * v.k * v.sp,
      2 * r * v.k,
      2 * r * v.k * v.sp,
    );
  }
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
}
// The way so far, cut out of its picture up to the traveller.
export function road(S) {
  const { g, v, way } = S;
  if (S.s <= 0 || S.open < 0.6) return;
  const picture = pathPicture(S);
  const n = way.points.length - 1,
    end = clamp(S.s + 0.004) * n,
    last = Math.floor(end),
    half = way.width * 0.62;
  flat(v, 0, v.turn, () => {
    const edge = (sideways, i) => {
      const j = Math.min(n, i),
        p = way.points[j],
        q = way.points[Math.min(n, j + 1)],
        f = i === last ? end - last : 0;
      if (p.nx !== undefined)
        return g.lineTo(
          mix(p.x, q.x, f) + p.nx * sideways,
          mix(p.y, q.y, f) + p.ny * sideways,
        );
      const r = mix(p.r, q.r, f) + sideways,
        a = mix(p.a, q.a, f);
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    };
    g.save();
    g.beginPath();
    for (let i = 0; i <= last; i++) edge(half, i);
    for (let i = last; i >= 0; i--) edge(-half, i);
    g.closePath();
    g.globalAlpha = 0.35 + 0.65 * S.lamps + 0.14 * S.kick;
    if (S.live) {
      // Filled with the picture: far quicker than cutting it out.
      picture.paint ??= g.createPattern(picture, "no-repeat");
      const n = 2 / picture.width;
      picture.paint.setTransform(new DOMMatrix([n, 0, 0, n, -1, -1]));
      g.fillStyle = picture.paint;
      g.fill();
    } else {
      g.clip();
      lay(g, picture);
    }
    g.restore();
  });
}

// ---- The body of the turntable
export const bodies = {
  Midnight: {
    note: "dark lacquer",
    fits: "Night Sad Hard",
    color: (c) => blend(c.wall, "#07060d", 0.34),
  },
  Walnut: {
    note: "warm wood",
    fits: "Chill Love",
    wood: true,
    color: (c) => c.see("#6b3f24", 0.12),
  },
  Aluminum: {
    note: "brushed metal",
    fits: "Hype Hard",
    brushed: true,
    color: (c) => c.see("#a7abb8", 0.05),
  },
  White: {
    note: "gloss white",
    fits: "Wonder Love",
    color: (c) => c.see("#e9e6ec", 0.1),
  },
  Neon: { note: "edge lit", fits: "Party", color: () => "#0a0912", neon: true },
  Pink: {
    note: "bubblegum",
    fits: "Love",
    color: (c) => c.see("#ff8fc0", 0.1),
  },
};
export const reach = {
  l: -1.2,
  r: 1.36,
  b: -1.12,
  f: 1.17,
  h: 0.17,
  y: -0.055,
};
export function deck(S) {
  const { g, v, c } = S,
    body = bodies[S.body] ?? bodies.Midnight,
    base = body.color(c),
    { l, r, b, f, h, y } = reach;
  const R = Math.ceil(S.base / 60) * 60;
  const top = shelf(
    "deck" + [S.body, c.key, R, S.wordKey, S.soft].join("|"),
    () => {
      const w = (r - l) * R * 0.8,
        d = (f - b) * R * 0.8,
        q = surface(w, d),
        p = q.getContext("2d"),
        m = p.createLinearGradient(0, 0, w, d);
      m.addColorStop(0, light(base, 0.06));
      m.addColorStop(0.5, base);
      m.addColorStop(1, dark(base, 0.35));
      p.fillStyle = m;
      p.fillRect(0, 0, w, d);
      const n = stream(77);
      if (body.wood || body.brushed)
        for (let i = 0; i < 160; i++) {
          p.strokeStyle = fade(
            i % 2 ? "#000000" : "#ffffff",
            body.wood ? 0.07 : 0.05,
          );
          p.lineWidth = 1 + n() * (body.wood ? 4 : 1);
          const Y = n() * d;
          p.beginPath();
          p.moveTo(0, Y);
          p.bezierCurveTo(
            w * 0.3,
            Y + n() * 14 - 7,
            w * 0.6,
            Y + n() * 14 - 7,
            w,
            Y + n() * 8 - 4,
          );
          p.stroke();
        }
      page(
        p,
        w,
        d,
        Math.max(5, R * 0.03),
        light(base, 0.45),
        S.soft ? 0.1 : 0.34,
        S.words,
        5,
      );
      return q;
    },
  );
  const front = shelf(
    "front" + [S.body, c.key, R, S.wordKey, S.soft].join("|"),
    () => {
      const w = (r - l) * R * 0.8,
        d = h * R * 0.9,
        q = surface(w, d),
        p = q.getContext("2d"),
        m = p.createLinearGradient(0, 0, 0, d);
      m.addColorStop(0, light(base, 0.22));
      m.addColorStop(0.1, light(base, 0.05));
      m.addColorStop(1, dark(base, 0.45));
      p.fillStyle = m;
      p.fillRect(0, 0, w, d);
      page(
        p,
        w,
        d,
        Math.max(5, R * 0.03),
        light(base, 0.4),
        S.soft ? 0.1 : 0.3,
        S.words,
        9,
      );
      return q;
    },
  );
  const at = (x, z) => place(v, x, z);
  // Soft shadow on the desk.
  const [mx, mz] = at((l + r) / 2, f - 0.1);
  g.globalAlpha = 0.75;
  g.drawImage(
    soft("#000000"),
    v.X(mx) - 1.75 * v.k,
    v.Y(y - h, mz) - 0.42 * v.k,
    3.5 * v.k,
    0.95 * v.k,
  );
  g.globalAlpha = 1;
  const [cx, cz] = at((l + r) / 2, (b + f) / 2);
  box(v, { x: cx, z: cz, y: y - h, turn: v.yaw }, r - l, f - b, h, {
    tex: front,
    side: front,
    color: base,
    top: null,
  });
  // The top is a picture laid flat.
  g.save();
  g.translate(v.cx, v.cy - y * v.k * v.cp);
  g.scale(v.k, v.k * v.sp);
  g.rotate(v.yaw);
  g.drawImage(top, l, b, r - l, f - b);
  g.strokeStyle = body.neon ? c.a : fade(light(base, 0.5), 0.4);
  g.lineWidth = body.neon ? 0.012 : 0.005;
  g.strokeRect(l, b, r - l, f - b);
  // Speed buttons and the slider for the pitch.
  g.fillStyle = dark(base, 0.5);
  g.fillRect(1.13, 0.35, 0.1, 0.56);
  g.fillStyle = light(c.trim, 0.2);
  g.fillRect(1.115, 0.6 + 0.03 * Math.sin(S.t * 0.2), 0.13, 0.035);
  for (const [j, s] of ["33", "45"].entries()) {
    g.fillStyle = dark(base, 0.4);
    g.beginPath();
    g.roundRect(-1.12 + j * 0.13, 1.0, 0.1, 0.075, 0.015);
    g.fill();
    g.fillStyle = j ? fade(c.trim, 0.7) : c.b;
    g.font = '600 0.05px "IBM Plex Mono"';
    g.save();
    g.scale(0.01, 0.01);
    g.font = '600 5px "IBM Plex Mono"';
    g.textAlign = "center";
    g.fillText(s, (-1.07 + j * 0.13) * 100, 105.5);
    g.restore();
  }
  g.restore();
  if (body.neon) {
    const [ax, az] = at(l, f),
      [bx, bz] = at(r, f);
    g.save();
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 0.5 + 0.5 * S.kick;
    rod(v, [ax, y - h * 0.5, az], [bx, y - h * 0.5, bz], 0.01, c.a);
    g.restore();
    glow(
      g,
      c.a,
      v.X((ax + bx) / 2),
      v.Y(y - h, az),
      1.7 * v.k,
      0.2 * v.k,
      0.4 + 0.3 * S.kick,
      0,
    );
  }
  // The power lamp, breathing with the kick.
  const [px, pz] = at(-1.1, 0.82),
    PX = v.X(px),
    PY = v.Y(y + 0.02, pz);
  tube(v, px, pz, y, 0.042, 0.02, dark(c.trim, 0.55), {});
  g.fillStyle = light(c.a, 0.2 + 0.3 * S.kick);
  g.beginPath();
  g.ellipse(PX, PY, v.k * 0.024, v.k * 0.024 * v.sp, 0, 0, TAU);
  g.fill();
  glow(g, c.a, PX, PY, v.k * 0.15, v.k * 0.12, 0.6 + 0.4 * S.kick, 0);
}
// Lines of small type over any surface, a few words brighter than the rest.
export function page(
  p,
  w,
  h,
  size,
  color,
  strength,
  words,
  seed,
  often = 0.014,
  loud = 1.8,
) {
  p.font = "500 " + size.toFixed(1) + 'px "IBM Plex Mono"';
  p.textBaseline = "middle";
  p.textAlign = "left";
  const adv = p.measureText("m").width || size * 0.6,
    cols = Math.ceil(w / adv);
  for (let y = 0, n = seed * 1009; y * size * 1.32 < h; y++) {
    let line = "";
    const marks = [];
    while (line.length < cols) {
      n++;
      if (words.length && hash(n * 3) < often) {
        const word = words[Math.floor(hash(n * 7) * words.length)];
        marks.push([line.length + 1, word]);
        line += " " + " ".repeat(word.length) + " ";
      } else line += letters[Math.floor(hash(n) * letters.length)];
    }
    p.fillStyle = color;
    p.globalAlpha = strength * (0.4 + 0.35 * hash(y * 31 + seed));
    p.fillText(line, 0, (y + 0.5) * size * 1.32);
    p.globalAlpha = Math.min(1, strength * loud);
    for (const [x, word] of marks)
      p.fillText(word, x * adv, (y + 0.5) * size * 1.32);
  }
  p.globalAlpha = 1;
}

// ---- The arm
export const arms = {
  "S-Curve": { note: "curved tube", fits: "Night Sad Love", curve: 1 },
  Straight: { note: "straight and thin", fits: "Hard Wonder", curve: 0 },
  Chrome: { note: "polished S", fits: "Hype", curve: 1, color: "#d9deea" },
  Wood: {
    note: "wooden wand",
    fits: "Chill Love",
    curve: 0.35,
    color: "#a5673c",
    wide: 1.35,
  },
  Neon: { note: "a line of light", fits: "Party", curve: 1, neon: true },
};
export const post = { x: 1.03, z: -0.66, h: 0.2 };
const long = 0.94;
// Where the needle touches the record, given how far out it is.
export function needle(r) {
  const D = Math.hypot(post.x, post.z),
    a = (D * D + r * r - long * long) / (2 * D),
    h = Math.sqrt(Math.max(0, r * r - a * a)),
    ux = post.x / D,
    uz = post.z / D;
  return [ux * a - uz * h, uz * a + ux * h];
}
// Pieces of the arm, each with its own depth so the town can pass between.
export function arm(S, push) {
  const { v, c, g } = S,
    kind = arms[S.arm] ?? arms["S-Curve"];
  // Rests beside the record, swings over, lands, then follows the song inward.
  const rest = [1.06, 0.3],
    r = mix(0.93, 0.4, ease(S.progress) * 0.35 + S.progress * 0.65),
    [nx, nz] = needle(r);
  const swing = S.down,
    tx = mix(rest[0], nx, swing),
    tz = mix(rest[1], nz, swing);
  const lift = 0.05 * (1 - ease((swing - 0.75) / 0.25)) + 0.004 * S.kick;
  const [ax, az] = place(v, post.x, post.z),
    [bx, bz] = place(v, tx, tz);
  const color = kind.color ? c.see(kind.color, 0.35) : c.trim;
  const dx = bx - ax,
    dz = bz - az,
    L = Math.hypot(dx, dz) || 1,
    px = -dz / L,
    pz = dx / L;
  const N = 14,
    path = Array.from({ length: N + 1 }, (_, i) => {
      const u = i / N,
        bend =
          kind.curve *
          (0.075 * Math.sin(u * Math.PI) - 0.055 * Math.sin(u * TAU));
      return [
        ax + dx * u + px * bend,
        mix(post.h + 0.015, 0.05 + lift, ease(u) * 0.45 + u * 0.55),
        az + dz * u + pz * bend,
      ];
    });
  const wide = 0.021 * (kind.wide ?? 1);
  for (let i = 0; i < N; i++) {
    const a = path[i],
      b = path[i + 1];
    push((a[2] + b[2]) / 2 + 0.02, () => {
      const line = (w, tone, dy) => {
        g.strokeStyle = tone;
        g.lineWidth = Math.max(1, w * v.k);
        g.beginPath();
        g.moveTo(v.X(a[0]), v.Y(a[1], a[2]) + dy);
        g.lineTo(v.X(b[0]), v.Y(b[1], b[2]) + dy);
        g.stroke();
      };
      g.lineCap = "round";
      if (kind.neon) {
        g.globalCompositeOperation = "lighter";
        line(wide * 2.6, fade(c.b, 0.16 + 0.16 * S.kick), 0);
        line(wide, c.b, 0);
        line(wide * 0.4, "#ffffff", 0);
        g.globalCompositeOperation = "source-over";
      } else {
        line(wide * 1.25, dark(color, 0.62), v.k * 0.003);
        line(wide, color, 0);
        line(wide * 0.36, light(color, 0.55), -v.k * 0.0035);
      }
      g.lineCap = "butt";
    });
  }
  // Shadow under the head, the head itself, the lift and the needle.
  const tail = path[N - 1],
    tip = path[N],
    turn = Math.atan2(tip[2] - tail[2], tip[0] - tail[0]);
  push(tip[2] + 0.05, () => {
    if (swing > 0.5) {
      g.globalAlpha = 0.6;
      g.drawImage(
        soft("#000000"),
        v.X(tip[0]) - 0.1 * v.k,
        v.Y(0, tip[2]) - 0.05 * v.k,
        0.2 * v.k,
        0.1 * v.k,
      );
      g.globalAlpha = 1;
    }
    box(
      v,
      { x: tip[0], y: tip[1] - 0.018, z: tip[2], turn },
      0.115,
      0.066,
      0.032,
      {
        color: dark(color, 0.12),
        light: 0.2,
        top: light(color, 0.05),
        edge: fade(light(color, 0.5), 0.7),
      },
    );
    const q = [
      tip[0] + Math.cos(turn) * 0.045 - Math.sin(turn) * -0.034,
      tip[1] + 0.012,
      tip[2] + Math.sin(turn) * 0.045 + Math.cos(turn) * -0.034,
    ];
    rod(
      v,
      q,
      [
        q[0] + 0.055 * Math.cos(turn - 0.9),
        q[1] + 0.012,
        q[2] + 0.055 * Math.sin(turn - 0.9),
      ],
      0.006,
      light(color, 0.3),
    );
    if (S.down >= 1)
      glow(
        g,
        c.a,
        v.X(tip[0]),
        v.Y(0, tip[2]),
        v.k * 0.09,
        v.k * 0.05,
        0.25 + 0.45 * S.kick,
        0,
      );
  });
  // The post it hangs from, with its glass foot.
  push(az - 0.02, () => {
    const metal = kind.neon ? dark(c.trim, 0.3) : color;
    tube(v, ax, az, reach.y, 0.15, 0.03, dark(metal, 0.45), {
      shine: 0.35,
      top: dark(metal, 0.35),
    });
    tube(v, ax, az, reach.y + 0.03, 0.1, 0.05, dark(metal, 0.3), {
      shine: 0.5,
      r1: 0.075,
    });
    tube(
      v,
      ax,
      az,
      reach.y + 0.08,
      0.036,
      post.h - reach.y - 0.1,
      dark(metal, 0.12),
      { shine: 0.4 },
    );
  });
  push(az + 0.03, () => {
    const metal = kind.neon ? dark(c.trim, 0.3) : color;
    tube(v, ax, az, post.h - 0.03, 0.052, 0.075, metal, {
      shine: 0.5,
      top: light(metal, 0.3),
    });
    tube(v, ax, az, post.h + 0.045, 0.034, 0.05, dark(metal, 0.1), {
      shine: 0.5,
    });
    tube(v, ax, az, post.h + 0.095, 0.05, 0.02, light(metal, 0.1), {
      shine: 0.5,
    });
  });
  // What sits on top belongs to the set.
  push(az + 0.04, () => S.set.sky.draw(S, ax, az, post.h + 0.115));
  return { x: tip[0], z: tip[2] };
}
export const wordSeed = textSeed;
