// Puts the 3D models on the record: turned with it, lit by the scene, standing
// in their own shadow. Pictures of each angle are kept, so most frames only copy.
import { TAU, blend, clamp, glow, hash, mix, soft, surface } from "./space.js";
import { modelOf, raster } from "./mesh.js";

// ---- Pictures already made. Room is counted in pixels, not in pictures.
let kept = new Map(),
  spare = new Map();
const most = 13e6;
const space = new WeakMap([
  [kept, 0],
  [spare, 0],
]);
export function asideCast(work) {
  [kept, spare] = [spare, kept];
  try {
    return work();
  } finally {
    [kept, spare] = [spare, kept];
  }
}
export function forgetCast() {
  kept.clear();
  space.set(kept, 0);
}
function store(key, pic) {
  let used = space.get(kept) + pic.area;
  kept.set(key, pic);
  while (used > most && kept.size > 1) {
    const [k, p] = kept.entries().next().value;
    kept.delete(k);
    used -= p.area;
  }
  space.set(kept, used);
  return pic;
}
const paint = (r, data) => {
  const c = surface(r.w, r.h),
    g = c.getContext("2d"),
    d = g.createImageData(r.w, r.h);
  d.data.set(data);
  g.putImageData(d, 0, 0);
  return { c, x: r.x, y: r.y, w: r.w, h: r.h, area: r.w * r.h };
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const bold = (h, f) => {
  const v = rgb(h);
  return v.map((x) => x * f);
};
const looks = new Map();
// The light of the scene, worked out once for each set of colors.
export function lookOf(S) {
  const { c } = S,
    n = Math.round(c.night * 10) / 10,
    snow = Math.round(clamp((S.cover ?? 0) * 1.3) * 3) / 3,
    grey = Math.round((S.pick.grey ?? 0) * 4) / 4,
    key = [c.key, n, snow, grey].join("|");
  let look = looks.get(key);
  if (!look) {
    const day = [
        [0.86, 0.82, 0.74],
        [0.5, 0.53, 0.6],
        [0.12, 0.11, 0.13],
      ],
      moon = blend("#8f97e8", c.a, 0.22),
      warm =
        c.hour === "Sunset" ? "#ff9d62" : c.hour === "Dawn" ? "#ffb9b0" : null,
      late = [
        bold(warm ?? moon, warm ? 0.9 : 0.62),
        bold(
          blend(warm ? "#8a78c8" : "#6d63b8", c.wall, 0.24),
          warm ? 0.6 : 0.62,
        ),
        bold(c.b, 0.1),
      ];
    const f = c.hour === "Day" ? 0 : warm ? 0.62 : 1;
    const each = (i) =>
      day[i].map((v, j) => {
        const x = mix(v, late[i][j], f);
        return x;
      });
    const flat = (v) => {
      const l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11;
      return v.map((x) => mix(x, l, grey * 0.6));
    };
    look = {
      key,
      sun: [-0.44, 0.68, 0.58],
      fill: flat(each(1)),
      low: each(2),
      rim: 0.12 + 0.2 * n,
      snow,
      lit: 1,
      lamp: rgb(blend(c.glass, "#ffc46e", 0.45)),
    };
    const sun = flat(each(0));
    look = { ...look, key: sun, id: key };
    if (looks.size > 60) looks.clear();
    looks.set(key, look);
  }
  return look;
}
const step = (v, n) => Math.round(v * n) / n;
// size: how big its longest side is, in units of the record.
export function model(S, name, p, o = {}) {
  const m = modelOf(name),
    { g, v } = S;
  if (!m) return null;
  if (name === "cloud" || name === "cloud-small")
    return puffs(S, p, o.size ?? 0.1, o.seed ?? 0, 0.94 * (o.alpha ?? 1));
  const size = o.size ?? 0.1,
    px = size * v.k;
  if (px < 3) return null;
  const X = v.X(p.x),
    Y = v.Y(p.y ?? 0, p.z);
  if (X < -px * 1.2 || X > S.W + px * 1.2 || Y < -px || Y > S.H + px * 1.6)
    return null;
  const look = S.look,
    // Sizes come in steps, and the picture is scaled the rest of the way.
    big = 2 ** (Math.ceil(Math.log2(Math.min(px, 900)) * 2.5) / 2.5),
    turns = px < 34 ? 36 : px < 80 ? 60 : px < 170 ? 110 : 180,
    turn = (((p.turn ?? 0) - Math.PI / 2 + (o.face ?? 0)) / TAU) % 1,
    n = ((Math.round(turn * turns) % turns) + turns) % turns,
    fineTilt = px < 60 ? 12 : 26,
    tilt = step(Math.asin(v.sp), fineTilt),
    lift = o.up === undefined ? 1 : Math.max(0.1, step(o.up, 14)),
    pose = o.pose ?? 0,
    seed = o.seed ?? 0,
    tint = o.tint ? o.tint.join() : "";
  const base = [
    name,
    big.toFixed(0),
    tilt.toFixed(3),
    lift.toFixed(2),
    pose,
    look.id,
    o.dye ?? "",
    tint,
  ].join("~");
  const on = (o.lit ?? 0) * (m.panes ? 1 : 0),
    glows = on > 0.04,
    some = glows ? Math.max(0.17, Math.ceil(clamp(o.steady ?? on) * 6) / 6) : 0;
  const get = (kind) => {
    const at = (k) =>
      base + "~" + kind + (kind ? some + "~" + seed : "") + "~" + k;
    let pic = kept.get(at(n));
    if (pic) {
      kept.delete(at(n));
      kept.set(at(n), pic);
      return pic;
    }
    // A busy preview may borrow the angle beside this one for a moment.
    if (S.budget && S.budget.left <= 0)
      for (const d of [1, -1, 2, -2, 3, -3]) {
        pic = kept.get(at((n + d + turns) % turns));
        if (pic) return pic;
      }
    const from = S.budget ? performance.now() : 0,
      r = raster(m, {
        px: big,
        yaw: (n / turns) * TAU,
        sp: Math.sin(tilt),
        cp: Math.cos(tilt),
        look: glows ? { ...look, lit: some } : look,
        pose,
        dye: o.dye ? rgb(o.dye) : null,
        up: lift,
        lights: glows,
        seed,
      });
    // The body and its lit windows come from the same pass.
    if (glows)
      store(base + "~on" + some + "~" + seed + "~" + n, paint(r, r.glow));
    pic = kind ? kept.get(at(n)) : store(at(n), paint(r, r.data));
    if (kind && !kept.has(base + "~~" + n))
      store(base + "~~" + n, paint(r, r.data));
    if (S.budget) S.budget.left -= performance.now() - from;
    return pic;
  };
  const f = px / big,
    sx = f * (o.wide ?? 1),
    sy = f * (o.high ?? 1);
  const lay = (pic) =>
    g.drawImage(pic.c, X - pic.x * sx, Y - pic.y * sy, pic.w * sx, pic.h * sy);
  const was = g.globalAlpha;
  g.globalAlpha = was * (o.alpha ?? 1);
  if (o.lean) {
    g.save();
    g.translate(X, Y);
    g.rotate(o.lean);
    g.translate(-X, -Y);
  }
  // Wet ground gives everything back upside down.
  if (o.mirror > 0.02) {
    const pic = get("");
    g.save();
    g.globalAlpha = was * o.mirror * 0.4;
    g.translate(0, Y);
    g.scale(1, -0.8);
    g.drawImage(pic.c, X - pic.x * sx, -pic.y * sy, pic.w * sx, pic.h * sy);
    g.restore();
  }
  lay(get(""));
  if (glows) {
    const pic = get("on");
    g.globalAlpha =
      was * (o.alpha ?? 1) * clamp(0.4 + 0.65 * on) * (o.lamp ?? 1);
    lay(pic);
  }
  // Without the glow over the whole picture, windows shine by themselves.
  if (glows && !S.glows) {
    const pic = get("on"),
      b = 1.05;
    g.globalCompositeOperation = "screen";
    g.globalAlpha *= 0.3 * S.c.night;
    g.drawImage(
      pic.c,
      X - pic.x * sx * b,
      Y - pic.y * sy * 1.02,
      pic.w * sx * b,
      pic.h * sy * b,
    );
    g.globalCompositeOperation = "source-over";
  }
  if (o.lean) g.restore();
  g.globalAlpha = was;
  return {
    X,
    Y,
    top: Y - m.tall * lift * v.cp * px,
    m,
    px,
    yaw: (n / turns) * TAU,
  };
}
// A soft shadow that leans away from the light.
export function shadow(S, p, wide, tall = 0, a = 0.5) {
  const { g, v } = S,
    r = wide * v.k,
    long = tall * v.k * 0.42;
  g.save();
  g.globalAlpha = clamp(a * (0.62 + 0.38 * (1 - S.c.night * 0.4)));
  g.translate(v.X(p.x) + long * 0.42, v.Y(0, p.z) - long * 0.1);
  g.rotate(-0.12);
  g.drawImage(
    soft("#000000"),
    -r - long * 0.5,
    -r * v.sp,
    2 * r + long,
    2 * r * v.sp,
  );
  g.restore();
}
// Someone or something alive. act: which movement, u: how far along, in rounds.
export function actor(S, name, p, o = {}) {
  const m = modelOf(name);
  if (!m) return null;
  const [from, n] = m.acts?.[o.act] ?? m.acts?.idle ?? m.acts?.walk ?? [0, 1],
    u = o.u ?? 0,
    pose = from + (Math.floor((((u % 1) + 1) % 1) * n) % n);
  const hit = model(S, name, p, { ...o, pose });
  if (hit && hit.px > 20 && /^(ella|max)-/.test(name)) face(S, m, hit, pose, o);
  return hit;
}
// The people come without faces, so they get eyes and a mouth here. The four
// corners of the front of the head are found once and followed through poses.
const fronts = new Map();
function corners(m) {
  let c = fronts.get(m);
  if (c) return c;
  const p = m.poses[0],
    best = [null, null, null, null],
    s = [9, 9, -9, -9];
  for (let i = 0; i < m.v; i++) {
    const x = p[i * 3],
      y = p[i * 3 + 1],
      z = p[i * 3 + 2];
    if (
      y < 0.5 ||
      y > 0.8 + 0.12 * (m.tall - 1) + 0.02 ||
      z < 0.18 ||
      z > 0.27 ||
      Math.abs(x) > 0.27
    )
      continue;
    const q = [x + y * 1.5, -x + y * 1.5, x + 0 - y * 1.5, -x - y * 1.5];
    q.forEach((v, j) => {
      const now = j < 2 ? v < s[j] : -v > s[j];
      if (now) ((s[j] = j < 2 ? v : -v), (best[j] = i));
    });
  }
  fronts.set(m, (c = best.includes(null) ? [] : best));
  return c;
}
function face(S, m, hit, pose, o) {
  const c = corners(m);
  if (!c.length) return;
  const { g, v } = S,
    pts = m.poses[pose % m.poses.length],
    a = Math.cos(hit.yaw),
    b = Math.sin(hit.yaw),
    k = hit.px,
    see = (i) => {
      const x = pts[i * 3],
        y = pts[i * 3 + 1],
        z = pts[i * 3 + 2];
      return [
        hit.X + (x * a - z * b) * k * (o.wide ?? 1),
        hit.Y + ((x * b + z * a) * v.sp - y * v.cp) * k * (o.high ?? 1),
      ];
    },
    [ll, lr, ul, ur] = c.map(see),
    // Which way round the four points run tells whether they face us.
    turn =
      (lr[0] - ll[0]) * (ul[1] - ll[1]) - (lr[1] - ll[1]) * (ul[0] - ll[0]);
  if (turn > -0.012 * k * k) return;
  const at = (x, y) =>
      [0, 1].map((i) => mix(mix(ll[i], lr[i], x), mix(ul[i], ur[i], x), y)),
    wide = Math.hypot(lr[0] - ll[0], lr[1] - ll[1]) / (0.36 * k),
    shut =
      (S.t * 0.31 + (o.seed ?? 0) * 0.37 + m.v * 0.013) % 1 < 0.035 ||
      (o.act === "sit" && S.asleep > 0.5),
    r = 0.034 * k;
  const was = g.globalAlpha;
  g.globalAlpha = was * (o.alpha ?? 1);
  g.fillStyle = "#1b1420";
  for (const x of [0.24, 0.76]) {
    const [X, Y] = at(x, 0.52);
    g.beginPath();
    g.ellipse(
      X,
      Y,
      Math.max(0.5, r * 0.8 * wide),
      shut ? r * 0.2 : r * 1.3,
      0,
      0,
      TAU,
    );
    g.fill();
  }
  if (k > 60) {
    g.fillStyle = "#ffffff";
    if (!shut)
      for (const x of [0.24, 0.76]) {
        const [X, Y] = at(x, 0.6);
        g.beginPath();
        g.arc(X - r * 0.2, Y, r * 0.36, 0, TAU);
        g.fill();
      }
    const l = at(0.4, 0.23),
      n = at(0.5, (S.pick?.grey ?? 0) > 0.2 && o.act !== "cheer" ? 0.25 : 0.12),
      q = at(0.6, 0.23);
    g.strokeStyle = "#5a2a28";
    g.lineWidth = Math.max(1, r * 0.42);
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(...l);
    g.quadraticCurveTo(...n, ...q);
    g.stroke();
    g.lineCap = "butt";
  }
  g.globalAlpha = was;
}
// A real cloud: round puffs, lit from above, grey below.
export function puffs(S, p, size, seed = 0, a = 1) {
  const { g, v } = S,
    X = v.X(p.x),
    Y = v.Y(p.y ?? 0, p.z),
    k = size * v.k,
    grey = S.pick?.grey ?? 0,
    top = blend(
      blend("#ffffff", S.c.air, 0.2 + 0.25 * S.c.night),
      "#8d98a6",
      grey * 0.8,
    ),
    low = blend(blend(S.c.air, "#5b6184", 0.5), "#4c5560", grey);
  const w = Math.max(8, Math.ceil(k * 1.5)),
    big = Math.max(16, Math.round(2 ** (Math.ceil(Math.log2(w) * 2) / 2)));
  const key = "puff~" + [big, top, low, seed % 5].join("~");
  let pic = kept.get(key);
  if (!pic) {
    const c = surface(big, Math.ceil(big * 0.62)),
      q = c.getContext("2d"),
      h = c.height;
    const balls = Array.from({ length: 11 }, (_, i) => {
      const u = (i + 0.5) / 11,
        r =
          big *
          (0.09 +
            0.1 *
              Math.sin(Math.PI * u) *
              (0.6 + 0.7 * hash(i * 3 + (seed % 5) * 17)));
      return [
        big * (0.12 + 0.76 * u),
        h * 0.82 -
          r * 0.9 -
          big * 0.14 * Math.sin(Math.PI * u) * hash(i * 7 + (seed % 5) * 5),
        r,
      ];
    });
    q.fillStyle = "#ffffff";
    q.beginPath();
    for (const [x, y, r] of balls) {
      q.moveTo(x + r, y);
      q.arc(x, y, r, 0, TAU);
    }
    q.rect(big * 0.13, h * 0.62, big * 0.74, h * 0.18);
    q.fill();
    q.globalCompositeOperation = "source-atop";
    const m = q.createLinearGradient(0, h * 0.1, 0, h * 0.85);
    m.addColorStop(0, top);
    m.addColorStop(0.55, blend(top, low, 0.25));
    m.addColorStop(1, blend(top, low, 0.8));
    q.fillStyle = m;
    q.fillRect(0, 0, big, h);
    for (const [x, y, r] of balls)
      q.drawImage(soft(top), x - r * 1.05, y - r * 1.25, r * 1.9, r * 1.7);
    pic = store(key, { c, w: big, h, area: big * h });
  }
  const was = g.globalAlpha;
  g.globalAlpha = was * a;
  const W = k * 1.5,
    H = W * 0.62;
  g.drawImage(pic.c, X - W / 2, Y - H * 0.8, W, H);
  g.globalAlpha = was;
  return { X, Y, top: Y - H * 0.8, px: k, m: modelOf("cloud") };
}
export const people = [
  ..."abcdef".split("").map((x) => "ella-" + x),
  ..."abcdef".split("").map((x) => "max-" + x),
];
export { glow, hash };
