// Record mode, one frame at a time. Everything here follows from the clock, the
// song, the settings and a seed, so a frame can be drawn alone and the preview,
// a seek and the export all show the same picture.
import { levels } from "../sound.js";
import {
  TAU,
  blend,
  clamp,
  dark,
  ease,
  fade,
  hash,
  light,
  mix,
  near,
  place,
  settle,
  shelf,
  soft,
  surface,
  textSeed,
  view,
  wrap,
} from "./space.js";
import { study } from "./song.js";
import { turns } from "./spins.js";
import { tones } from "./tones.js";
import { camera } from "./camera.js";
import {
  arm,
  deck,
  page,
  platter,
  post,
  records,
  road,
  shine,
} from "./vinyl.js";
import { backdrop } from "./room.js";
import { planner, spiral } from "./way.js";
import { sets } from "./sets/index.js";
import { resolve } from "./director.js";
import { resolve2 } from "./read.js";
import { live } from "./live.js";
import { tidy } from "./settings.js";
import { sleeve } from "./cover.js";
import {
  effects,
  effectsAmong,
  effectsBase,
  effectsBehind,
  effectsFront,
  effectsOver,
} from "./effects.js";
import { objects } from "./objects.js";
import {
  among,
  coverOf,
  ground as weatherOn,
  sky as weatherOver,
  skies,
  skyNow,
} from "./weathering.js";
import { layoutFor, lyricsOver, signsIn } from "./words.js";
import { finish } from "../scenography.js";

// ---- What a set looks like on this record, worked out once
const plans = new Map();
export function planOf(set, seed) {
  const key = set.name + "|" + seed;
  let p = plans.get(key);
  if (!p) {
    const way = spiral(set.way),
      kit = planner(way, (textSeed(set.name) % 997) + seed * 31);
    set.plan(kit, way);
    p = { ...kit, way };
    if (plans.size > 60) plans.clear();
    plans.set(key, p);
  }
  return p;
}
// When every piece wakes, for this song. Kept beside the song itself.
const wakes = new WeakMap();
function wakeTimes(plan, song) {
  let m = wakes.get(plan);
  if (!m) wakes.set(plan, (m = new Map()));
  let list = m.get(song.key);
  if (!list) {
    if (m.size > 8) m.clear();
    list = plan.list.map((o) => {
      const at =
        o.at === undefined
          ? song.when(o.s - 0.012)
          : mix(song.opened, song.arrive, o.at);
      // Lights reach the near side of the street first.
      return at + (o.late ?? 0) + 0.35 * o.r1;
    });
    m.set(song.key, list);
  }
  return list;
}

const wordsFrom = new Map();
function typeWords(cues, set) {
  const key = set.name + cues.map((q) => q.text).join("\n");
  let out = wordsFrom.get(key);
  if (!out) {
    const count = new Map();
    for (const q of cues)
      for (const raw of q.text.toLowerCase().match(/[a-z']+/g) ?? []) {
        const w = raw.replace(/'/g, "");
        if (
          w.length > 2 &&
          w.length < 9 &&
          !/^(the|and|you|that|this|with|for|but|are|was|not|your|its|all|from)$/.test(
            w,
          )
        )
          count.set(w, (count.get(w) ?? 0) + 1);
      }
    out = [...count]
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
      .slice(0, 14)
      .map(([w]) => w);
    // The set's own words fill what a short lyric leaves open.
    for (const w of set.talk)
      if (out.length < 12 && !out.includes(w)) out.push(w);
    if (wordsFrom.size > 40) wordsFrom.clear();
    wordsFrom.set(key, out);
  }
  return out;
}

export function spinAt(t, song, speed, grid) {
  if (speed === "33⅓ rpm") return (t * TAU * (100 / 3)) / 60;
  // Very quick or slow songs count every other or half beat.
  const per = turns[speed] ?? 32,
    b = (t - grid.origin) / song.beat;
  // Each beat nudges it along, so the turn itself keeps time.
  const nudge = 0.1 * Math.sin(TAU * b) * -0.5;
  return ((b + nudge) / per) * TAU;
}

let pad, master;
export function drawRecord(canvas, t, state) {
  const W = canvas.width,
    H = canvas.height,
    detail = state.detail ?? 1,
    out = canvas.getContext("2d");
  state = { ...state, record: tidy(state.record) };
  const scene = state.record.v === 2 ? live : still;
  if (detail >= 1) return scene(out, W, H, t, state);
  // A smaller picture blown up keeps slow devices moving.
  const w = Math.max(2, Math.round(W * detail)),
    h = Math.max(2, Math.round(H * detail));
  pad ??= surface(w, h);
  if (pad.width !== w || pad.height !== h) ((pad.width = w), (pad.height = h));
  const S = scene(pad.getContext("2d"), w, h, t, state);
  out.imageSmoothingQuality = "low";
  out.drawImage(pad, 0, 0, W, H);
  return S;
}
const pickFor = (want, o) => (want.v === 2 ? resolve2 : resolve)(want, o);
// What the song is like and what was picked for it, without drawing.
export function reading(state) {
  const { cues, duration, grid, sound, kind } = state,
    want = tidy(state.record),
    song = study({
      sound,
      cues,
      duration,
      grid,
      kind,
      arc: want.v === 2,
    });
  return { song, want, pick: pickFor(want, { state, song }) };
}
// A moment that shows the world at its fullest, for covers and thumbnails.
export function best(state) {
  const { song } = reading(state),
    { peak } = song;
  return Math.min(
    song.arrive - 0.2,
    Math.max(
      song.opened + 0.42 * (song.arrive - song.opened),
      peak.from + Math.min(3, 0.4 * (peak.to - peak.from)),
    ),
  );
}

export function sceneOf(t, state, W, H) {
  const { cues, duration, grid } = state,
    want = state.record;
  const song = study({
    sound: state.sound,
    cues,
    duration,
    grid,
    kind: state.kind,
    arc: want.v === 2,
  });
  const cover = sleeve(state.cover);
  const pick = pickFor(want, { state, song, cover });
  const set = sets[pick.set],
    seed = want.seed ?? 0,
    plan = planOf(set, seed);
  const layout = layoutFor(want.lyrics, W, H, want);
  const c = tones(set, {
    theme: pick.theme,
    hour: pick.hour,
    palette: state.palette,
    cover: state.swatch,
    custom: want.colors,
  });
  const part = song.partAt(t),
    partIndex = song.parts.indexOf(part),
    now = pick.parts[partIndex],
    was = pick.parts[partIndex - 1] ?? now;
  const level = song.partLevel(t),
    kick = song.kick(t),
    snare = song.snare(t),
    hat = song.hat(t);
  const dropAge = song.dropAge(t),
    drop =
      part.type === "drop"
        ? (part === song.peak ? 1 : 0.85) *
          (0.55 + 0.45 * Math.exp(-dropAge / 6))
        : 0,
    build =
      part.type === "build"
        ? clamp((t - part.from) / (part.to - part.from))
        : 0;
  const act = (name) => song.acts.level(name, t);
  // ---- The story: it opens, the traveller leaves, arrives, everyone sleeps.
  const { short } = song;
  const down = ease(t / (1.15 * short)),
    open = clamp((t - song.open) / (song.opened - song.open)),
    s = song.trip(t),
    arrived = ease((t - song.arrive) / (0.8 * short));
  const last = duration - song.arrive,
    asleep = clamp((t - song.arrive - last * 0.18) / (last * 0.66));
  const progress = clamp(t / duration);
  const beats = song.beats(t);
  const dim =
    0.8 * act("alone") +
    0.6 * act("dark") * (0.6 + 0.4 * hash(Math.floor(t * 14)));
  const rest = 1 - 0.62 * asleep;
  const lamps = clamp(
    rest *
      (0.74 + 0.3 * level + 0.5 * act("lights") + 0.16 * drop) *
      mix(0.55, 1, clamp(pick.glow)) *
      (1 - Math.min(0.88, dim)) *
      (0.9 + 0.16 * kick) *
      (part.type === "build"
        ? 1 -
          0.32 * ease(build) * (Math.floor(beats * (build > 0.5 ? 4 : 2)) % 2)
        : 1),
  );
  const S = {
    t,
    W,
    H,
    layout,
    song,
    pick,
    set,
    plan,
    way: plan.way,
    seed,
    c,
    backdrop: pick.backdrop,
    record: pick.record,
    arm: pick.arm,
    body: pick.body,
    weather: now.weather,
    before: was.weather,
    objects: pick.objects,
    words: typeWords(cues, set),
    type: want.type !== false,
    // A slow device showing a preview leaves out what few would miss.
    lean: (state.detail ?? 1) < 0.7,
    picture: cover?.picture ?? null,
    pictureKey: cover?.key ?? "none",
    part,
    level,
    drop,
    dropAge,
    build,
    kick,
    snare,
    hat,
    bass: song.bass(t),
    voice: song.voice(t),
    energy: song.energy(t),
    beat: beats,
    act,
    s,
    down,
    open: ease(open),
    arrived,
    asleep,
    keep: 1 - 0.12 * asleep,
    progress,
    lamps,
    roomLights:
      (0.35 + 0.65 * ease((t + 0.4) / (3 * short))) *
      (1 - 0.5 * act("dark")) *
      (1 - 0.25 * asleep),
    busy: clamp(
      (0.1 + 0.95 * level * level) * pick.glow +
        0.55 * act("lights") -
        0.6 * act("alone"),
    ),
    flash: clamp(kick * (0.12 + 0.5 * drop) + Math.exp(-dropAge * 2.4) * 0.9),
    moon: clamp(0.92 + 0.2 * act("night") - 0.45 * act("dark")),
    gust: act("wind") * (0.7 + 0.3 * Math.sin(t * 2.3)),
    sway: Math.sin(t * 1.25) + 0.4 * Math.sin(t * 2.1 + 1),
    go: clamp((t - song.depart + 0.5 * short) / 0.5) * (1 - 0.85 * arrived),
    strength: (want.strength ?? 1) * pick.punch,
    fxNow: now.effects,
  };
  S.wordKey = S.words.join();
  S.bands = state.sound?.getChannelData
    ? levels(state.sound, t)
    : Float32Array.from({ length: 32 }, (_, i) => {
        // Nobody can hear a linked song, so the bars dance to the beat grid.
        const w = i / 31,
          own = 0.5 + 0.5 * Math.sin(t * (1.3 + 2.1 * hash(i * 7)) + i);
        return clamp(
          level *
            (0.25 +
              0.3 * own +
              0.55 * kick * (1 - w) +
              0.5 * snare * Math.sin(Math.PI * w) +
              0.5 * hat * w),
        );
      });
  S.hop = kick * (0.035 + 0.1 * level + 0.06 * act("dance")) * S.strength;
  // Pictures of the town appear one after another as the story opens.
  S.early = (from, span) =>
    settle(
      clamp((t - song.opened + (1 - from) * 0.6 * short) / (span * short)),
    );
  S.blink = (r) => +((((beats * 0.5 + r * 2) % 1) + 1) % 1 < 0.5);
  S.fx = (name) => (now.effects.includes(name) ? 1 : 0);
  // Pace of the trip, for engines, sails and steps.
  S.speed = clamp(
    ((song.trip(t + 0.15) - song.trip(t - 0.15)) *
      (song.arrive - song.depart)) /
      0.3 /
      2.4,
  );
  S.partIndex = partIndex;
  S.skies = skyNow(S);
  S.cover = coverOf(S);
  S.wet = Math.max(0, ...S.skies.map(([n, a]) => (skies[n].wet ?? 0) * a));
  return S;
}

function still(g, W, H, t, state) {
  const S = sceneOf(t, state, W, H),
    want = state.record,
    { song, layout, set, way, plan, c } = S;
  S.g = g;
  S.base = layout.k;
  const spin = -(
    spinAt(t, song, want.spin, state.grid) -
    spinAt(song.depart, song, want.spin, state.grid)
  );
  const cam = camera(S.pick.parts, {
    ...S,
    part: S.part,
    before: song.parts[S.partIndex - 1] ?? S.part,
    beats: S.beat,
    beat: song.beat,
    age: t - S.part.from,
    length: S.part.to - S.part.from,
    index: S.partIndex,
    level: S.level,
  });
  const strength = S.strength;
  cam.near =
    1 +
    (cam.near - 1) * mix(0.5, 1, strength) +
    0.03 * S.act("dance") * S.kick +
    0.012 * S.kick * S.level * strength;
  // Hits shake the table.
  const jolt =
    (Math.exp(-S.dropAge * 5) * 0.9 +
      0.55 * S.act("boom") * Math.exp(-age(song, "boom", t) * 6) +
      0.3 * S.act("storm")) *
    strength *
    (S.fx("Shake") ? 1.7 : 0.55);
  const w = way.at(S.s),
    yaw = cam.yaw;
  const heroAngle = w.a + spin + yaw;
  const hx = Math.cos(heroAngle) * w.r,
    hz = Math.sin(heroAngle) * w.r;
  const k = layout.k * cam.near,
    sp = Math.sin(cam.pitch);
  // Looking at the traveller moves the whole table the other way.
  const cx =
      layout.cx +
      cam.x * layout.k -
      hx * k * cam.aim +
      (layout.mx - layout.cx) * cam.aim * 0.9 +
      jolt * layout.k * 0.02 * Math.sin(t * 61),
    cy =
      layout.cy +
      cam.y * layout.k -
      hz * sp * k * cam.aim +
      (layout.my - layout.cy) * cam.aim * 0.9 +
      jolt * layout.k * 0.016 * Math.sin(t * 53 + 1) +
      0.05 * k * S.act("fall") * 0.4;
  g.save();
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
  g.imageSmoothingQuality = "low";
  if (cam.roll) {
    g.translate(layout.mx, layout.my);
    g.rotate(cam.roll);
    g.scale(1 + Math.abs(cam.roll) * 1.6, 1 + Math.abs(cam.roll) * 1.6);
    g.translate(-layout.mx, -layout.my);
  }
  const v = (S.v = view(g, { cx, cy, k, pitch: cam.pitch, yaw, spin }));
  S.polar = (r, a) => {
    const at = a + v.turn;
    return {
      x: Math.cos(at) * r,
      z: Math.sin(at) * r,
      turn: at + Math.PI / 2,
      y: 0,
    };
  };
  S.spot = (u) => {
    const p = way.at(u),
      q = S.polar(p.r, p.a);
    return { ...q, turn: p.dir + v.turn, r: p.r, a: p.a };
  };
  // A fixed place on the record, beside something in the middle.
  S.spotAt = (r, a) => S.polar(r, a);
  const hero = {
    ...S.spot(S.s),
    y: 0.11 * S.act("fly") + 0.012 * S.act("dance") * S.kick,
    rise: 1,
  };
  S.hero = hero;

  backdrop(S);
  weatherOver(S, false);
  effectsBehind(S);
  const items = [];
  const push = (z, f) => items.push([z, items.length, f]);
  objects(S, push);
  // Things behind the turntable come first.
  items.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const back = items.filter((i) => i[0] < -1.02);
  for (const [, , f] of back) f();
  const ahead = items.filter((i) => i[0] >= -1.02);
  items.length = 0;
  deck(S);
  platter(S);
  road(S);
  shine(S);
  weatherOn(S);
  set.base?.(S);
  effectsBase(S);

  // ---- The town
  const wake = wakeTimes(plan, song);
  // The arm hangs over some of it. Nothing may poke through.
  const armLine = [place(v, post.x, post.z), null];
  const tip = arm(S, push);
  armLine[1] = [tip.x, tip.z];
  const limits = (x, z, half) => {
    let most = 9;
    const lx = Math.abs(x - hero.x);
    if (S.open >= 1 && z > hero.z - 0.02 && lx < 0.2 + half) {
      // Leave a clear view of the traveller.
      const room = Math.max(0.03, ((z - hero.z) * v.sp) / v.cp - 0.02);
      most = mix(room, 9, ease((lx - 0.09 - half) / 0.11) ** 3);
    }
    const [a, b] = armLine,
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      f = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)),
      d = Math.hypot(x - a[0] - dx * f, z - a[1] - dz * f);
    if (d < 0.17 && S.down > 0.9)
      most = Math.min(
        most,
        mix(mix(0.2, 0.035, f), 9, ease((d - 0.07) / 0.1) ** 3),
      );
    return most;
  };
  const under = [];
  plan.list.forEach((o, i) => {
    const tw = wake[i];
    if (t < tw) return;
    let rise = settle((t - tw) / 0.95);
    if (S.asleep > 0) {
      // Bedtime runs from the rim to the middle.
      const mine = clamp((S.asleep - (0.95 - o.r) * 0.75) / 0.26);
      rise *= 1 - (o.stay ? 0 : 0.42 * ease(mine));
    }
    rise *= 1 - 0.55 * S.act("fall") * (0.5 + 0.5 * o.r2);
    if (rise < 0.012) return;
    const at = o.a + v.turn,
      x = Math.cos(at) * o.r,
      z = Math.sin(at) * o.r;
    const X = v.X(x),
      Y = v.Y(0, z);
    if (X < -0.25 * k || X > W + 0.25 * k || Y < -0.1 * k || Y > H + 0.6 * k)
      return;
    const hop = 1 + S.hop * (0.5 + 0.9 * o.r4) * (o.heavy ? 0.35 : 1);
    const p = {
      x,
      z,
      y: 0,
      turn: at + Math.PI / 2 + (o.turn ?? 0),
      rise: rise * hop,
      up: rise,
      age: t - tw,
    };
    if (o.tall) {
      // Low in front, tall behind, so the middle is never hidden.
      const back = mix(0.17, 1, ease((0.3 - z) / 0.95));
      p.h = Math.min(
        o.h * back * (0.94 + 0.1 * S.level),
        limits(x, z, o.w / 2),
      );
    } else {
      const h = o.h ?? 0.1,
        most = limits(x, z, 0.03);
      if (most < h) p.rise *= Math.max(0.12, most / h);
      p.h = h;
    }
    if (set.under) under.push(() => set.under(S, o, p));
    push(z + (o.near ?? 0), () => set.pieces[o.kind](S, o, p));
  });
  for (const f of under) f();
  set.center?.(S, push);
  if (S.open >= 1) set.hero(S, push, hero);
  set.live?.(S, push);
  signsIn(S, push, state);
  among(S, push);
  effectsAmong(S, push);
  for (const i of ahead) push(i[0], i[2]);
  items.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [, , f] of items) f();
  set.front?.(S);
  effectsFront(S);
  effectsOver(S);
  weatherOver(S, true);
  veil(S);
  g.restore();
  tear(S);

  grade(S, state, W, H);
  lyricsOver(S, state, W, H);
  return S;
}
const age = (song, name, t) => {
  const list = song.acts.recent(name, t, 4);
  return list.length ? t - list.at(-1).t : 9;
};

// The small type that lies over everything.
function print(S) {
  const { g, W, H, layout } = S;
  const size = Math.max(5, Math.round(layout.k * 0.0385)),
    w = Math.ceil(W / 2 / 60) * 60 + 60,
    h = Math.ceil(H / 3 / 60) * 60 + 60;
  const sheet = shelf("print" + [w, h, size].join("|"), () => {
    const q = surface(w, h),
      p = q.getContext("2d");
    page(p, w, h, size, "#ffffff", 1, [], 61);
    return q;
  });
  g.globalCompositeOperation = "soft-light";
  g.globalAlpha = 0.34;
  for (let y = 0; y < H; y += h)
    for (let x = 0; x < W; x += w) g.drawImage(sheet, x, y);
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
}
// A bad signal: strips of the picture slip sideways.
function tear(S) {
  const { g, W, H, t } = S,
    a = S.act("glitch");
  if (a < 0.05) return;
  const n = Math.floor(t * 18);
  for (let j = 0; j < 9; j++) {
    const y = Math.floor(hash(n * 7 + j) * H),
      h = Math.max(2, Math.floor(H * 0.035 * hash(n * 3 + j))),
      dx = (hash(n * 11 + j) - 0.5) * W * 0.12 * a;
    g.drawImage(g.canvas, 0, y, W, h, dx, y, W, h);
  }
}
// Air, warmth and the dark corners of the room.
function veil(S) {
  const { g, W, H, c, layout } = S;
  if (S.type) print(S);
  const sun = S.act("sun");
  if (sun > 0.01 || c.night < 0.9) {
    g.globalCompositeOperation = "soft-light";
    const m = g.createLinearGradient(0, 0, W * 0.6, H);
    m.addColorStop(0, sun > 0.01 ? "#ffc46b" : c.air);
    m.addColorStop(1, fade(c.air, 0));
    g.globalAlpha = clamp(0.3 * (1 - c.night) + 0.6 * sun);
    g.fillStyle = m;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "source-over";
  }
  g.globalAlpha = 1;
  const x = layout.cx,
    y = layout.cy,
    far = Math.hypot(W, H) * 0.62;
  const shade = g.createRadialGradient(
    x,
    y,
    layout.k * 0.9,
    x,
    y,
    Math.max(far, layout.k * 1.6),
  );
  const deep =
    0.62 * (0.45 + 0.55 * c.night) + 0.2 * S.act("alone") + 0.2 * S.act("dark");
  shade.addColorStop(0, "#00000000");
  shade.addColorStop(1, fade("#04030a", clamp(deep)));
  g.fillStyle = shade;
  g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);
}
// The Studio's screen finishes work on a 1080 by 1920 page.
export function grade(S, state, W, H) {
  const look = S.pick.finish;
  if (!look || look === "Clean") return;
  master ??= surface(1080, 1920);
  const m = master.getContext("2d"),
    h = Math.min(1920, (1080 * H) / W),
    y = 960 - h / 2;
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.globalAlpha = 1;
  m.globalCompositeOperation = "source-over";
  m.clearRect(0, 0, 1080, 1920);
  m.drawImage(S.g.canvas, 0, 0, W, H, 0, y, 1080, h);
  finish(m, look, S.t, h, 0.85, {
    at: {
      x: (S.v.X(S.hero.x) / W) * 1080,
      y: y + (S.v.Y(0, S.hero.z) / H) * h,
      s: 1,
    },
    hit: S.kick * 0.8,
    beat: S.beat,
  });
  S.g.globalAlpha = 1;
  S.g.drawImage(master, 0, y, 1080, h, 0, 0, W, H);
}
export { near, wrap, light, dark, blend, soft, records, effects };
