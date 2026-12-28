// Record mode, second edition: one frame. The record is a whole, living world
// from the first second. The song then lights it, fills it, holds its breath
// before the drop, and puts it to bed. stage.js still draws old projects the
// way they were. Like there, a frame follows from the clock and the settings.
import {
  TAU,
  addLight,
  blend,
  clamp,
  dark,
  ease,
  fade,
  flat,
  glow,
  hash,
  light,
  mix,
  place,
  pool,
  settle,
  surface,
  view,
  wrap,
} from "./space.js";
import { sceneOf, planOf, spinAt, grade } from "./stage.js";
import { camera } from "./camera.js";
import {
  landLight,
  arm,
  deck,
  pathPicture,
  platter,
  post,
  road,
  shine,
} from "./vinyl.js";
import { backdrop } from "./room.js";
import {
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
  fogLight,
  sky as weatherOver,
  skies,
  skyNow,
} from "./weathering.js";
import { lyricsOver, signsIn } from "./words.js";
import { fullness, moving, standing, worldOf } from "./world.js";
import { canHave } from "./worlds.js";
import { traveller } from "./traveller.js";
import { lookOf } from "./cast.js";
import { modelOf } from "./mesh.js";
import { group } from "./group.js";
import { layoutOf } from "./layouts.js";
import { lifted, moved, riseAt, terrain, upon, within } from "./terrain.js";
import { casting, sitesNow, spellAmong, spellOf } from "./spell.js";
import { shows } from "./shows.js";
import { library } from "./lexicon.js";
import { allFx } from "./fx.js";

// How far the words of the first edition's triggers still move the scene. The
// library does the showing now, so nothing dims because of one word.
const hush = {
  alone: 0.25,
  dark: 0.2,
  glitch: 0,
  fall: 0,
  lights: 0.6,
  boom: 0.6,
  storm: 0.3,
  rain: 0,
  snow: 0,
  smoke: 0,
  fire: 0,
  stars: 0,
  bloom: 0,
  party: 0,
  ocean: 0,
  love: 0,
  time: 0,
  sun: 0.3,
};
const lastOf = (list, k, t) => list.findLast?.((m) => m.k === k && m.t <= t);

// Everything that is true of this moment, on top of what stage.js works out.
export function liveScene(t, state, W, H) {
  const want = state.record,
    moments = want.moments ?? [],
    swap = lastOf(moments, "set", t);
  if (swap)
    state = {
      ...state,
      record: { ...want, fixed: { ...want.fixed, set: swap.n }, kept: null },
    };
  const S = sceneOf(t, state, W, H),
    { song, part, pick } = S,
    act = S.act;
  S.live = true;
  S.lay = layoutOf(S.set, S.seed);
  S.way = S.lay.way;
  S.swapAge = swap ? t - swap.t : 99;
  S.t = t;
  S.season = pick.season;
  S.act = (n) => act(n) * (hush[n] ?? 0.7);
  S.spell = spellOf(state.cues, want);
  const now = casting(S, S.spell);
  for (const m of moments) {
    if (m.t > t) break;
    if (m.k !== "object") continue;
    const u = t - m.t,
      stay = Math.min(m.d ?? 5, 6);
    if (u > stay + 1) continue;
    for (const w of library[m.n].wonders) {
      const a = 0.95 * ease(clamp(u / 0.2)) * (1 - ease(clamp(u - stay)));
      if (a > (now.get(w)?.a ?? 0.01))
        now.set(w, { a, o: { neg: false, n: 0, u } });
    }
  }
  S.wows = now;
  S.wow = (n) => now.get(n)?.a ?? 0;
  // ---- The held breath: the last beats before a drop almost stop.
  const hold = clamp(2 * song.beat, 0.55, 1.25);
  let lost = 0,
    held = 0;
  for (const d of song.drops) {
    if (d < 4 || song.parts.length < 3) continue;
    const u = t - (d - hold);
    if (u <= 0) continue;
    lost += Math.min(u, hold) * 0.9;
    if (t < d) held = ease(clamp(u / 0.25));
  }
  S.hush = Math.max(held, 0.75 * S.wow("hush"));
  S.clock = t - lost;
  S.dropping = Math.exp(-S.dropAge * 2.1) * (song.parts.length > 2 ? 1 : 0.5);
  const calm = 1 - 0.85 * held;
  for (const k of ["kick", "snare", "hat", "bass"]) S[k] *= calm;
  S.hop *= calm;
  // ---- Lights: some from the start, more with every step, all of them on the drop.
  const last = song.duration - song.arrive,
    lit = ease(S.progress * 2.1);
  S.asleep = clamp((t - song.arrive - last * 0.22) / (last * 0.62));
  S.open = 1;
  S.lamps = clamp(
    (0.46 +
      0.26 * lit +
      0.24 * S.level +
      0.2 * S.drop +
      0.25 * S.wow("lamps") +
      0.2 * S.wow("neon")) *
      mix(0.72, 1.08, clamp(pick.glow - 0.3)) *
      (0.92 + 0.14 * S.kick) *
      (1 - 0.72 * S.hush) *
      (1 - 0.5 * S.wow("dark")) +
      0.1,
  );
  // Which windows are lit does not follow every beat, only how bright they are.
  S.lampsOn = clamp(0.56 + 0.26 * lit + 0.12 * S.drop) * (1 - 0.6 * S.hush);
  S.busy = clamp(0.35 + 0.65 * S.level);
  S.early = () => 1;
  // At the very end the needle lifts.
  const up = ease(
    (t - (song.duration - Math.min(1.7, last * 0.3))) /
      Math.min(1.2, last * 0.22),
  );
  S.down = Math.min(ease(t / (0.8 * song.short) + 0.35), 1 - up);
  S.gust = Math.max(
    S.gust * 0.8,
    0.9 * S.wow("wind") * (0.7 + 0.3 * Math.sin(t * 2.3)),
  );
  // ---- Weather. Words bring their own through the shows, not through the sky.
  S.glows = !S.lean;
  S.skies = skyNow({ ...S, act: () => 0 }).filter(([n]) =>
    canHave(S.set.name, n),
  );
  if (S.wow("snow") > 0.05 && canHave(S.set.name, "Snow"))
    S.skies.push(["Snow", S.wow("snow") * 0.8]);
  if (S.wow("rain") > 0.05 && canHave(S.set.name, "Rain"))
    S.skies.push(["Rain", S.wow("rain") * 0.9]);
  S.cover = clamp(
    Math.max(
      coverOf({ ...S, act: () => 0 }),
      S.season === "Winter" && canHave(S.set.name, "Snow") ? 0.55 : 0,
      0.8 * S.wow("snow"),
      0.45 * S.wow("frost"),
    ),
  );
  S.wet = Math.max(0, ...S.skies.map(([n, a]) => (skies[n].wet ?? 0) * a));
  S.shiny = clamp(0.16 + 0.9 * S.wet);
  // ---- Effects, each easing in and out at the seams.
  const parts = pick.parts,
    i = S.partIndex,
    age = t - part.from,
    fast = part.type === "drop" ? 0.15 : 1.4,
    levels = new Map(),
    began = new Map();
  for (const n of parts[i].effects)
    levels.set(
      n,
      parts[i - 1]?.effects.includes(n) ? 1 : ease(clamp((age + 0.05) / fast)),
    );
  for (const n of parts[i - 1]?.effects ?? [])
    if (!levels.has(n) && age < 1.2) levels.set(n, 1 - ease(age / 1.2));
  for (const m of moments) {
    if (m.t > t) break;
    if (m.k !== "effect") continue;
    const d = m.d ?? 4,
      u = t - m.t;
    if (u < d + 0.6) {
      began.set(m.n, m.t);
      levels.set(
        m.n,
        Math.max(
          levels.get(m.n) ?? 0,
          ease(u / 0.12) * (1 - ease((u - d) / 0.6)),
        ),
      );
    }
  }
  // When what runs now was started: by hand, or with its first part.
  S.fxFrom = (n) => {
    if (began.has(n)) return began.get(n);
    let j = i;
    while (parts[j - 1]?.effects.includes(n)) j--;
    return song.parts[j].from;
  };
  S.fxAt = (n) => levels.get(n) ?? 0;
  S.fxNow = [...levels.keys()].filter(
    (n) => allFx[n]?.v || levels.get(n) > 0.4,
  );
  S.fx = (n) => +((levels.get(n) ?? 0) > 0.4);
  // ---- Touch: what can be tapped, and what was.
  S.taps = [];
  for (const m of moments)
    if (m.k === "tap" && m.t <= t && t - m.t < 1.6)
      S.taps.push({ ...m, u: t - m.t });
  for (const m of state.pokes ?? [])
    S.taps.push({ n: m.n, x: m.x, z: m.z, u: (m.now ?? 0) - m.at, free: true });
  S.world = worldOf(S.set, S.seed, S.plan.list);
  S.traveller = S.world.spec.walk ?? { name: "ella-a", size: 0.2 };
  S.moments = moments;
  S.look = lookOf(S);
  S.tints = [];
  S.veil = [];
  S.mist = [];
  S.drained = 0;
  S.soft = true;
  if (state.hurry) S.budget = { left: state.hurry };
  return S;
}
// How far along each thing that arrives later is.
const arrivals = new WeakMap();
function arrival(S) {
  let m = arrivals.get(S.world);
  if (!m) arrivals.set(S.world, (m = new Map()));
  let list = m.get(S.song.key);
  if (!list) {
    if (m.size > 6) m.clear();
    const { song } = S;
    list = S.world.list.map((o) => {
      // Growth keeps pace with the traveller, and the drops bring a wave of it.
      const near = song.when(clamp(o.s * 0.9)),
        drop = song.drops.find((d) => d > song.opened + 2 && d < near);
      return drop !== undefined && o.r2 > 0.35
        ? drop + 0.5 * o.r1
        : near + 0.5 * o.r1;
    });
    m.set(song.key, list);
  }
  return list;
}

// ---- The camera that follows the story
const tender = new Set([
  "Kiss",
  "Lips",
  "Touch",
  "Holding",
  "Hands",
  "Neck",
  "Breath",
  "Whisper",
  "Alone",
  "Tears",
  "Eyes",
  "Skin",
  "Goosebumps",
  "Sad",
  "Miss You",
  "Sweater",
  "Sleeves",
  "Home",
  "Bed",
  "Dream",
  "Sleep",
  "Silence",
  "Heartbreak",
  "Letter",
  "Photo",
  "Remember",
]);
function closeUps(S, state) {
  // Lines worth a close look, never two within ten seconds, never on a drop.
  const { spell, song } = S;
  if (spell.close?.has(song.key)) return spell.close.get(song.key);
  const out = [];
  let was = -20;
  state.cues.forEach((q, i) => {
    const p = song.partAt(q.t + 0.2),
      hits = spell.list.filter((e) => e.line === i && tender.has(e.name));
    if (
      !hits.length ||
      !["verse", "breakdown", "intro", "outro"].includes(p.type) ||
      q.t - was < 11
    )
      return;
    was = q.t;
    const next = state.cues[i + 1]?.t ?? q.t + 4;
    out.push([
      q.t - 0.5,
      Math.min(p.to - 0.2, Math.max(q.t + 2.4, Math.min(next, q.t + 5))),
    ]);
  });
  (spell.close ??= new Map()).set(song.key, out);
  return out;
}
function story(S, cam, state) {
  const { t, song, part } = S,
    age = t - part.from,
    span = part.to - part.from,
    u = clamp(age / span);
  let near = 1,
    aim = 0,
    pitch = 0,
    yaw = 0;
  if (part.type === "verse")
    ((near += 0.13 * ease(u)),
      (yaw += 0.16 * Math.sin(age * 0.11 + S.partIndex)),
      (aim += 0.12 * u));
  if (part.type === "build")
    ((near += 0.24 * ease(u)),
      (aim += 0.3 * ease(u)),
      (pitch -= 0.09 * ease(u)));
  if (part.type === "breakdown")
    ((near += 0.3 - 0.1 * u),
      (pitch += 0.12 * Math.sin(age * 0.2)),
      (yaw -= 0.2 * u),
      (aim += 0.25));
  if (part.type === "drop") {
    // Pull back and show everything.
    const back = ease(clamp(age / 1.5));
    near += mix(0.5, -0.015, back) + 0.045 * S.kick * S.level;
    pitch += mix(-0.12, 0.05 * Math.sin(age * 0.17), back);
    yaw += 0.26 * Math.sin(age * 0.13) * back;
    aim += 0.3 * (1 - back);
  }
  if (part.type === "intro")
    (((near += 0.12 * (1 - ease(clamp(age / Math.min(6, span))))),
    (aim += 0.4 * (1 - ease(clamp(age / Math.min(6, span)))))),
      (pitch -= 0.13 * (1 - ease(clamp(age / Math.min(7, span))))));
  let close = 0;
  for (const [a, b] of closeUps(S, state))
    if (t > a && t < b + 1.4)
      close = Math.max(close, ease((t - a) / 1.3) * (1 - ease((t - b) / 1.4)));
  close = Math.max(
    close,
    0.65 * S.hush * (part.type === "build" ? 0.4 : 1) * (S.dropAge > 1 ? 1 : 0),
  );
  const home =
    ease((t - song.arrive - 0.3) / 2) * (1 - ease((S.asleep - 0.35) / 0.4));
  close = Math.max(close, 0.8 * home);
  near = mix(near, 1.75, close);
  aim = mix(aim, 0.78, close);
  pitch = mix(pitch, -0.06, close);
  S.close = close;
  return {
    ...cam,
    near: cam.near * near,
    aim: clamp(cam.aim + aim),
    pitch: Math.min(1.35, Math.max(0.42, cam.pitch + pitch)),
    yaw: cam.yaw + yaw,
  };
}

export function live(g, W, H, t, state) {
  addLight("screen");
  try {
    return frame(g, W, H, t, state);
  } finally {
    addLight("lighter");
  }
}
function frame(g, W, H, t, state) {
  const S = liveScene(t, state, W, H),
    want = state.record,
    { song, layout, set, way, c, world, strength } = S;
  S.g = g;
  S.base = layout.k;
  S.spin0 = want.spin;
  S.turnAt = (t) =>
    spinAt(song.depart, song, want.spin, state.grid) -
    spinAt(t, song, want.spin, state.grid);
  const { lay } = S,
    turned = -(
      spinAt(t, song, want.spin, state.grid) -
      spinAt(song.depart, song, want.spin, state.grid)
    ),
    hand = state.look?.spin ?? 0,
    // A plan with a front swings to and fro on the turning record. A hand on the
    // vinyl still takes it all the way round.
    spin = (lay.turns ? turned : swing(S, want.spin)) + hand;
  const shot = lastOf(S.moments, "camera", t),
    parts =
      shot && t - shot.t < (shot.d ?? 8)
        ? S.pick.parts.map((p) => ({ ...p, camera: shot.n }))
        : S.pick.parts;
  let cam = camera(parts, {
    ...S,
    before: song.parts[S.partIndex - 1] ?? S.part,
    beats: S.beat,
    beat: song.beat,
    age: t - S.part.from,
    length: S.part.to - S.part.from,
    index: S.partIndex,
  });
  if (parts[S.partIndex].camera === "Story") cam = story(S, cam, state);
  cam.near =
    1 +
    (cam.near - 1) * mix(0.6, 1, clamp(strength)) +
    0.012 * S.kick * S.level * strength;
  // The one watching may lean in, walk round and look elsewhere.
  const eye = state.look ?? {};
  cam.near *= eye.zoom ?? 1;
  cam.yaw += eye.yaw ?? 0;
  cam.pitch = Math.min(1.4, Math.max(0.34, cam.pitch + (eye.pitch ?? 0)));
  const boom = S.wow("boom") ? Math.exp(-S.wows.get("boom").o.u * 4) : 0,
    punch = S.wow("hit") ? Math.exp(-S.wows.get("hit").o.u * 6) : 0,
    jolt =
      (Math.exp(-S.dropAge * 6) * 0.9 * (song.parts.length > 2 ? 1 : 0.3) +
        0.9 * boom +
        0.8 * punch +
        0.16 * S.wow("shiver") +
        0.2 * S.wow("storm")) *
      strength *
      (S.fx("Shake") ? 1.8 : 0.75);
  const w = way.at(S.s),
    ha = w.a + spin + cam.yaw,
    hx = Math.cos(ha) * w.r,
    hz = Math.sin(ha) * w.r,
    k = layout.k * cam.near,
    sp = Math.sin(cam.pitch),
    sink = 0.05 * S.wow("fall") - 0.05 * S.wow("rise"),
    cx =
      layout.cx +
      cam.x * layout.k -
      hx * k * cam.aim +
      (layout.mx - layout.cx) * cam.aim * 0.9 +
      jolt * layout.k * 0.022 * Math.sin(t * 61) +
      (eye.x ?? 0) * layout.k,
    cy =
      layout.cy +
      cam.y * layout.k -
      hz * sp * k * cam.aim +
      (layout.my - layout.cy) * cam.aim * 0.9 +
      jolt * layout.k * 0.018 * Math.sin(t * 53 + 1) +
      sink * layout.k +
      (eye.y ?? 0) * layout.k;
  g.save();
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "low";
  const roll =
    cam.roll +
    0.05 * S.wow("fall") * Math.sin(t * 1.4) +
    0.03 * S.wow("whirl") * Math.sin(t * 2);
  const lean = (g) => {
    if (!roll) return;
    g.translate(layout.mx, layout.my);
    g.rotate(roll);
    g.scale(1 + Math.abs(roll) * 1.6, 1 + Math.abs(roll) * 1.6);
    g.translate(-layout.mx, -layout.my);
  };
  lean(g);
  S.tilt = lean;
  const v = (S.v = view(g, {
    cx,
    cy,
    k,
    pitch: cam.pitch,
    yaw: cam.yaw,
    spin,
  }));
  v.tilted = !!roll;
  v.wheel = turned + hand + cam.yaw;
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
    const p = way.at(u);
    return { ...S.polar(p.r, p.a), turn: p.dir + v.turn, r: p.r, a: p.a };
  };
  S.spotAt = S.polar;
  const hero = (S.hero = { ...S.spot(S.s), y: 0, rise: 1 }),
    heroHigh = (S.heroHigh = riseAt(lay, S.s));
  // How high the ground is under a place on the screen.
  S.lift = (p) => {
    if (!lay.raise.length) return 0;
    const cos = Math.cos(v.turn),
      sin = Math.sin(v.turn);
    return lay.high(p.x * cos + p.z * sin, p.z * cos - p.x * sin);
  };
  // Something was tapped: it hops, spins and throws sparks.
  const tapped = (x, z, name, reach = 0.07) => {
    let q = 0;
    for (const m of S.taps) {
      if (m.u < 0 || m.u > 1.6) continue;
      const at = m.r !== undefined ? S.polar(m.r, m.a) : m,
        // Things beside the record are known by name alone.
        named = at.x === undefined && m.n === name;
      if (
        (named || Math.hypot((at.x ?? 9) - x, (at.z ?? 9) - z) < reach) &&
        (!name || !m.n || m.n === name)
      )
        q = Math.max(q, Math.exp(-m.u * 2.4) * Math.abs(Math.sin(m.u * 8)));
    }
    return q;
  };
  S.tapped = S.taps.length ? tapped : () => 0;
  const hot = state.hot ? ((state.hot.length = 0), state.hot) : null;
  if (hot)
    S.touch = (hit, name, p, o) => {
      const a = Math.atan2(p.z, p.x) - v.turn;
      hot.push({
        x: hit.X - hit.px * 0.3,
        y: hit.top,
        w: hit.px * 0.6,
        h: hit.Y - hit.top,
        name,
        px: hit.px,
        r: Math.hypot(p.x, p.z),
        a: wrap(a, TAU),
        sx: p.x,
        sz: p.z,
        spell: o?.spell,
        desk: !!o?.desk,
        hero: name === "traveller",
      });
    };

  // ---- Room and turntable
  backdrop(S);
  weatherOver(S, false);
  effectsBehind(S);
  each(S, "behind");
  const items = [],
    push = (z, f) => items.push([z, items.length, f]);
  objects(S, push);
  items.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [z, , f] of items) if (z < -1.02) f();
  const ahead = items.filter((i) => i[0] >= -1.02);
  items.length = 0;
  deck(S);
  platter(S);
  // The whole way is pressed into it. The part already travelled shines.
  road(S);
  terrain(S);
  shine(S);
  weatherOn(S);
  if (lay.turns || /^(Underwater|Haunted)/.test(set.name)) set.base?.(S);
  effectsBase(S);
  each(S, "base");

  // ---- The town
  const line = [place(v, post.x, post.z), null],
    tip = arm(S, push);
  line[1] = [tip.x, tip.z];
  const limits = (x, z, half) => {
    let most = 9;
    const lx = Math.abs(x - hero.x);
    if (z > hero.z - 0.02 && lx < 0.24 + half)
      most = mix(
        Math.max(0.03, ((z - hero.z) * v.sp) / v.cp - 0.02),
        9,
        ease((lx - 0.11 - half) / 0.13) ** 3,
      );
    const [a, b] = line,
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      f = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)),
      d = Math.hypot(x - a[0] - dx * f, z - a[1] - dz * f);
    if (d < 0.17)
      most = Math.min(
        most,
        mix(mix(0.2, 0.035, f), 9, ease((d - 0.07) / 0.1) ** 3),
      );
    return most;
  };
  S.landAt = landLight(S);
  S.sites = sitesNow(S, S.spell);
  const late = arrival(S),
    unders = [],
    warmUp = ease(S.progress * 2.4);
  world.list.forEach((o, i) => {
    const since = t - late[i];
    // What was there from the start pops up in the first breath, then only grows.
    let rise = o.first
      ? mix(0.72, 1, settle(clamp((t + 0.3 - 0.5 * o.r1) / 0.6)))
      : settle(clamp(since / 0.9));
    o.now = rise * (o.first ? 0.9 + 0.1 * warmUp : 1);
    if (S.asleep > 0) rise *= 1 - 0.12 * ease(S.asleep * 2 - o.r1);
    rise *= 1 - 0.4 * S.wow("fall") * o.r2;
    // What is small makes room for what the words build.
    if (!o.hero && o.layer !== "tall")
      for (const q of S.sites) {
        const d = Math.hypot(o.px - q.px, o.py - q.py);
        if (d < q.size * 0.55 + o.size0) rise *= 1 - 0.9 * q.a;
      }
    if (rise < 0.03) return;
    const at = o.a + v.turn,
      x = Math.cos(at) * o.r,
      z = Math.sin(at) * o.r,
      X = v.X(x),
      Y = v.Y(o.h0, z);
    if (X < -0.3 * k || X > W + 0.3 * k || Y < -0.15 * k || Y > H + 0.6 * k)
      return;
    o.woke = ease(clamp(since / 1.6 + 0.2));
    o.grown = clamp(0.35 * warmUp + 0.65 * ease(since / 3 + 0.1));
    const poke = S.taps.length ? tapped(x, z) : 0,
      hop = 1 + S.hop * (0.4 + 0.8 * o.r4) * (o.heavy ? 0.35 : 1) + 0.35 * poke;
    const big = o.big ?? 1,
      most = limits(x, z, o.old ? ((o.w ?? 0.06) / 2) * big : o.size0) / big,
      wave = 0.05 * S.wow("rise") * o.r1 + 0.16 * poke;
    if (o.old) {
      const p = {
        x,
        z,
        y: 0,
        turn: at + Math.PI / 2 + (o.turn ?? 0),
        rise: rise * hop * mix(0.86, 1, o.grown),
        up: rise,
        age: t,
      };
      if (o.tall)
        p.h = Math.min(
          o.h * mix(0.17, 1, ease((0.3 - z) / 0.95)) * mix(0.8, 1.04, o.grown),
          most,
        );
      else {
        const h = o.h ?? 0.1;
        if (most < h) p.rise *= Math.max(0.12, most / h);
        p.h = h;
      }
      // Drawn a little larger than it was, on its own spot.
      const near = moved(v, x * (1 - big), z * (1 - big), o.h0, big);
      if (set.under)
        unders.push(() => within(S, near, () => set.under(S, o, p)));
      push(z + (o.near ?? 0), () => {
        within(S, near, () => set.pieces[o.kind](S, o, p));
        S.touch?.(
          {
            X,
            Y,
            top: Y - (p.h ?? 0.1) * big * v.k * v.cp,
            px: Math.max(0.05, p.h ?? 0.1) * big * v.k,
          },
          o.kind,
          p,
          o,
        );
      });
      return;
    }
    const p = { x, z, y: wave, turn: o.look + v.turn + 1.5 * poke, rise, most };
    if (o.hero) {
      const h = (modelOf(o.name)?.tall ?? 1) * o.scale * v.cp,
        dz = (z - hero.z) * v.sp;
      if (dz > 0.02 && dz < h)
        p.behind =
          1 - ease((Math.abs(x - hero.x) - o.scale * 0.3 - 0.05) / 0.12);
    }
    if (o.size > 0.09 && !S.lean)
      unders.push(() => lifted(S, o.h0, () => cast(S, p, o)));
    push(z, () => lifted(S, o.h0, () => standing(S, o, p)));
  });
  for (const f of unders) f();
  world.movers.forEach((o) => moving(S, push, o));
  if (lay.center && set.center) {
    const { x, y, s } = lay.center,
      q = S.polar(Math.hypot(x, y), Math.atan2(y, x)),
      near = moved(v, q.x, q.z, lay.high(x, y), s);
    within(S, near, () =>
      set.center(S, (z, f) => push(q.z + z * s, () => within(S, near, f))),
    );
  }
  if (lay.turns || set.name === "Retro Arcade") set.live?.(S, push);
  lifted(S, heroHigh, () => traveller(S, upon(S, push, heroHigh), hero));
  signsIn(S, push, state);
  among(S, push);
  effectsAmong(S, push);
  each(S, "among", push);
  spellAmong(S, push, S.spell);
  placed(S, push, tapped);
  for (const i of ahead) push(i[0], i[2]);
  items.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  // Air lies between the far half and the near one.
  let hazed = false;
  for (const [z, , f] of items) {
    if (!hazed && z > -0.46) ((hazed = true), haze(S));
    f();
  }
  set.front?.(S);
  effectsFront(S);
  each(S, "front");
  for (const m of S.taps) spray(S, m);
  effectsOver(S);
  weatherOver(S, true);
  each(S, "over");
  tone(S);
  g.restore();
  veil(S);
  if (!S.lean) bloom(S);
  else if (S.mist.length) {
    g.save();
    S.tilt(g);
    g.globalCompositeOperation = "screen";
    for (const f of S.mist) f();
    g.restore();
  }
  if (S.swapAge < 0.5) {
    g.globalAlpha = 0.85 * (1 - ease(S.swapAge / 0.5));
    g.fillStyle = light(c.warm, 0.4);
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
  }
  // The first breath comes out of the dark, the last goes back into it.
  const black = Math.max(
    0.72 * (1 - ease(t / (0.55 * song.short))),
    0.86 * ease((t - (song.duration - 0.9 * song.short)) / (0.9 * song.short)),
  );
  if (black > 0.01) {
    g.globalAlpha = black;
    g.fillStyle = "#04030a";
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
  }
  grade(S, state, W, H);
  lyricsOver(S, state, W, H);
  S.full = fullness(S, world);
  void planOf;
  return S;
}
// A slow swing, a quarter of a turn from end to end.
function swing(S, speed) {
  if (/^(Still|Off|None)/.test(speed ?? "")) return 0;
  return 0.36 * Math.sin((S.beat / 64) * TAU);
}
// These happen around the traveller, on whatever ground that is.
const aroundHero = new Set(["hands", "eyes", "spot", "steps"]);
// Every show a word has called, at its hook.
function each(S, hook, push) {
  for (const [name, { a, o }] of S.wows) {
    const f = shows[name][hook];
    if (!f) continue;
    S.g.save();
    const at = aroundHero.has(name) ? S.heroHigh : 0;
    lifted(S, at, () => (push ? f(S, upon(S, push, at), a, o) : f(S, a, o)));
    S.g.restore();
  }
}
// A long shadow from the light in the room, leaning away from it.
function cast(S, p, o) {
  const { g, v } = S,
    m = modelOf(o.name);
  if (!m) return;
  const size = o.scale * p.rise,
    long = Math.min(0.3, m.tall * size * 0.55),
    r = size * Math.min(0.5, (m.wide ?? 0.6) * 0.5),
    a = Math.max(0.16, 0.42 - 0.2 * S.c.night);
  g.save();
  g.globalAlpha = a;
  g.translate(v.X(p.x), v.Y(0, p.z));
  g.scale(v.k, v.k * v.sp);
  g.rotate(-0.42);
  g.fillStyle = "#04040c";
  g.beginPath();
  g.ellipse(long * 0.5, 0, r + long * 0.5, r * 0.86, 0, 0, TAU);
  g.fill();
  g.restore();
}
// Air gathers at the far edge and is gone before the middle, so it tells how
// deep the town is and hides nothing in it.
function haze(S) {
  const { g, v, c, W } = S,
    y0 = v.Y(0.62, -1),
    y1 = v.Y(0, -0.22),
    m = g.createLinearGradient(0, y0, 0, y1),
    air = blend(c.air ?? c.wall, c.wall, 0.35),
    a =
      (S.set.haze ?? 1) *
      clamp(
        0.14 +
          0.2 * (S.pick.grey ?? 0) +
          0.08 * (1 - c.night) +
          0.22 * S.wow("fog") +
          0.16 * (S.fog ?? 0),
      );
  m.addColorStop(0, fade(air, 0));
  m.addColorStop(0.45, fade(air, a));
  m.addColorStop(0.72, fade(air, a * 0.4));
  m.addColorStop(1, fade(air, 0));
  g.fillStyle = m;
  g.fillRect(-W * 0.1, y0, W * 1.2, y1 - y0);
}
// What the hand put on the vinyl, and where.
function placed(S, push, tapped) {
  const { t, v } = S;
  let n = 0;
  for (const m of S.moments) {
    if (m.t > t) break;
    if (m.k !== "object") continue;
    n++;
    const stay = m.d ?? 1e9,
      u = t - m.t;
    if (u > stay + 0.5) continue;
    const e = library[m.n],
      p = S.polar(m.r ?? 0.35 + 0.5 * hash(n * 7), m.a ?? hash(n * 13) * TAU),
      gone =
        (1 - ease((u - stay) / 0.5)) * (1 - ease((S.asleep - 0.8) / 0.2) * 0.4),
      poke = tapped(p.x, p.z),
      size = 0.3 * gone,
      h = S.lift(p);
    if (size < 0.01) continue;
    push(p.z, () =>
      lifted(S, h, () => {
        pool(
          S.v,
          S.c.warm,
          p.x,
          p.z,
          size * 0.8,
          0.4 * Math.exp(-u * 0.8) + (e.things.length ? 0.1 : 0.4),
          0,
        );
        const hit = group(
          S,
          e,
          { ...p, y: 0.12 * poke, turn: Math.PI / 2 + 3 * poke },
          { size, u, hop: S.hop * 0.5 + 0.2 * poke },
        );
        const X = S.v.X(p.x),
          Y = S.v.Y(0, p.z),
          px = size * v.k;
        S.touch?.(hit ?? { X, Y, top: Y - px * 0.5, px }, m.n, p, {});
      }),
    );
  }
}
function spray(S, m) {
  if (m.u < 0 || m.u > 0.9) return;
  const { g, v, c } = S,
    p = m.r !== undefined ? S.polar(m.r, m.a) : m,
    q = 1 - m.u / 0.9;
  if (p.x === undefined) return;
  g.save();
  g.globalCompositeOperation = "screen";
  for (let j = 0; j < 12; j++) {
    const b = (j / 12) * TAU,
      r = 0.05 + 0.17 * ease(m.u / 0.7);
    glow(
      g,
      [c.a, c.b, c.warm, "#ffffff"][j % 4],
      v.X(p.x + Math.cos(b) * r),
      v.Y(0.08 + 0.12 * Math.sin((m.u / 0.9) * Math.PI), p.z + Math.sin(b) * r),
      v.k * 0.032 * q,
      v.k * 0.032 * q,
      q,
    );
  }
  g.restore();
}
// The mood has a color, and every part of the song shifts it. Words add their own.
function tone(S) {
  const { g, W, H, c, pick, part } = S,
    grey = pick.grey ?? 0,
    full = () => g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2),
    // The chorus gives some of the color back.
    mood = clamp(
      grey *
        (part.type === "drop" ? 0.6 : part.type === "breakdown" ? 1.4 : 1.05),
    ),
    dull = 1 - (1 - mood * (1 - 0.8 * S.drained)) * (1 - S.drained);
  if (dull > 0.02) {
    g.globalCompositeOperation = "saturation";
    g.globalAlpha = dull;
    g.fillStyle = "#808080";
    full();
  }
  const warm = {
    intro: ["#3a4a8a", 0.12],
    verse: ["#4a5a9a", 0.07],
    build: [c.b, 0.12],
    drop: [c.warm, 0.16],
    breakdown: ["#5a5aa8", 0.16],
    outro: ["#ffb070", 0.12],
  }[part.type];
  // All tints in one go: the cold of a grey day, the light of the hour, the
  // color of this part of the song, and what the words bring.
  const tints = [
    ["#64798c", 0.42 * grey],
    [warm[0], warm[1] * (1 - grey * 0.6)],
    [c.air ?? c.wall, c.night < 0.9 ? 0.1 * (1 - c.night) * (1 - grey) : 0],
    ...S.tints,
  ].filter((x) => x[1] > 0.01);
  let color = null,
    much = 0;
  for (const [x, a] of tints) {
    const all = much + a;
    color = color ? blend(color, x, a / all) : x;
    much = 1 - (1 - much) * (1 - a);
  }
  // Under grey light a faint tint cannot be seen.
  if (much > 0.05) {
    g.globalCompositeOperation = "overlay";
    g.globalAlpha = much;
    g.fillStyle = color;
    full();
  }
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
}
// Everything that darkens the edges or dims the room, worked out small and laid
// over the picture once.
let gauze, half;
// Soft pictures grow in two steps: smoothly to half the size, then doubled. That
// takes half the time, and in something this soft nobody can see it.
function spread(g, picture, W, H, mode) {
  const w = Math.ceil(W / 2),
    h = Math.ceil(H / 2);
  half ??= surface(w, h);
  if (half.width !== w || half.height !== h)
    ((half.width = w), (half.height = h));
  const q = half.getContext("2d");
  q.globalCompositeOperation = "copy";
  q.imageSmoothingEnabled = true;
  q.imageSmoothingQuality = "low";
  q.drawImage(picture, 0, 0, w, h);
  g.save();
  g.globalCompositeOperation = mode;
  g.imageSmoothingEnabled = false;
  g.drawImage(half, 0, 0, w * 2, h * 2);
  g.restore();
}
function veil(S) {
  const { g, W, H, c, layout } = S,
    w = Math.max(8, Math.round(W / 6)),
    h = Math.max(8, Math.round(H / 6));
  const corner = {
    color: "#04030a",
    a: clamp(0.5 * (0.35 + 0.65 * c.night) + 0.25 * S.hush),
    x: layout.cx,
    y: layout.cy,
    r0: layout.k * 0.95,
    r1: Math.max(Math.hypot(W, H) * 0.62, layout.k * 1.6),
  };
  gauze ??= surface(w, h);
  if (gauze.width !== w || gauze.height !== h)
    ((gauze.width = w), (gauze.height = h));
  const q = gauze.getContext("2d");
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.clearRect(0, 0, w, h);
  q.setTransform(w / W, 0, 0, h / H, 0, 0);
  const paint = (q, o) => {
    if (o.a < 0.01) return;
    if (o.r1) {
      const m = q.createRadialGradient(o.x, o.y, o.r0, o.x, o.y, o.r1);
      m.addColorStop(0, fade(o.color, 0));
      m.addColorStop(1, fade(o.color, o.a));
      q.fillStyle = m;
    } else q.fillStyle = fade(o.color, o.a);
    q.fillRect(0, 0, W, H);
  };
  if (!S.veil.length) return paint(g, corner);
  for (const o of [corner, ...S.veil]) paint(q, o);
  spread(g, gauze, W, H, "source-over");
}
let small, smaller;
function bloom(S) {
  const { g, W, H } = S,
    w = Math.max(8, Math.round(W / 5)),
    h = Math.max(8, Math.round(H / 5));
  small ??= surface(w, h);
  smaller ??= surface(w / 4, h / 4);
  if (small.width !== w || small.height !== h)
    ((small.width = w),
      (small.height = h),
      (smaller.width = Math.max(2, Math.round(w / 4))),
      (smaller.height = Math.max(2, Math.round(h / 4))));
  const a = small.getContext("2d"),
    b = smaller.getContext("2d");
  a.globalCompositeOperation = "copy";
  a.imageSmoothingQuality = "low";
  a.drawImage(g.canvas, 0, 0, w, h);
  // Squared twice, only what shines is left.
  a.globalCompositeOperation = "multiply";
  a.drawImage(small, 0, 0);
  a.drawImage(small, 0, 0);
  b.globalCompositeOperation = "copy";
  b.imageSmoothingQuality = "medium";
  b.drawImage(small, 0, 0, smaller.width, smaller.height);
  // Daylight needs far less of it than the dark.
  const much = mix(0.3, 1, S.c.night) * (1 - 0.45 * (S.pick.grey ?? 0)),
    near = 0.5 + 0.12 * S.kick * S.level,
    wide = 0.58 + 0.2 * S.dropping;
  // The two sizes meet while they are small, so the big picture is lit once.
  a.globalCompositeOperation = "source-over";
  a.globalAlpha = 1 - near;
  a.fillStyle = "#000";
  a.fillRect(0, 0, w, h);
  a.globalCompositeOperation = "screen";
  a.imageSmoothingQuality = "medium";
  a.globalAlpha = wide;
  a.drawImage(smaller, 0, 0, w, h);
  a.globalAlpha = 1;
  a.globalCompositeOperation = "source-over";
  a.globalAlpha = 1 - much;
  a.fillRect(0, 0, w, h);
  a.globalAlpha = 1;
  // Mist is as soft as the glow, so it comes along with it.
  a.imageSmoothingQuality = "low";
  fogLight(S, a, w, h);
  if (S.mist.length) {
    a.save();
    a.setTransform(w / W, 0, 0, h / H, 0, 0);
    S.tilt(a);
    a.globalCompositeOperation = "screen";
    S.g = a;
    for (const f of S.mist) f();
    S.g = g;
    a.restore();
  }
  spread(g, small, W, H, "screen");
}
void dark;
