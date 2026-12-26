// How the scene is filmed. Every shot returns where to look and how close, as
// small moves around the steady three-quarter view.
import { pose } from "../motion.js";
import { cycle } from "../looks.js";
import { clamp, ease, mix } from "./space.js";

const steady = 0.6435;
// near: how close. pitch: how far above. yaw: walking round. aim: 0 looks at the
// record's middle, 1 at the traveller. x, y: a push of the frame.
export const shots = {
  Steady: {
    note: "the calm three-quarter view with a slow drift",
    at: ({ t }) => ({
      near: 1.015 + 0.012 * Math.sin(t * 0.23),
      yaw: 0.035 * Math.sin(t * 0.17),
      x: 0.012 * Math.sin(t * 0.31),
      y: 0.01 * Math.sin(t * 0.27 + 1),
    }),
  },
  "Beat Punch": {
    note: "a small push on every kick",
    at: ({ t, kick, snare, level }) => ({
      near: 1.02 + (0.022 + 0.05 * level) * kick,
      roll: 0.008 * snare * (Math.sin(t * 2) > 0 ? 1 : -1) * level,
      yaw: 0.04 * Math.sin(t * 0.21),
    }),
  },
  "Drop Push": {
    note: "leans in through the build, dives on the drop",
    at: ({ t, build, dropAge, drop, kick }) => {
      const hit = Math.exp(-dropAge * 1.1);
      return {
        near:
          1 +
          0.16 * ease(build) +
          0.34 * hit +
          0.07 * drop +
          0.03 * kick * drop,
        pitch: -0.07 * ease(build) + 0.05 * hit,
        yaw: 0.05 * Math.sin(t * 0.19),
        aim: 0.25 * ease(build),
      };
    },
  },
  Orbit: {
    note: "walks slowly round the table",
    at: ({ t }) => ({
      near: 1.06 + 0.03 * Math.sin(t * 0.21),
      yaw: 0.34 * Math.sin(t * 0.16),
      pitch: 0.06 * Math.sin(t * 0.13 + 1),
    }),
  },
  Follow: {
    note: "stays close to the traveller",
    at: ({ t, level }) => ({
      near: 2.05 + 0.16 * Math.sin(t * 0.24) + 0.15 * level,
      aim: 0.86,
      pitch: -0.05 + 0.05 * Math.sin(t * 0.19),
    }),
  },
  "Top Down": {
    note: "straight above the grooves",
    at: ({ t, kick }) => ({
      near: 1.0 + 0.012 * Math.sin(t * 0.3) + 0.014 * kick,
      pitch: 0.52,
      y: 0.05,
    }),
  },
  "Low Skyline": {
    note: "down at street level",
    at: ({ t }) => ({
      near: 1.3 + 0.04 * Math.sin(t * 0.2),
      pitch: -0.2,
      yaw: 0.1 * Math.sin(t * 0.13),
      aim: 0.18,
      y: 0.03,
    }),
  },
};
// Reads the song instead of the clock. live.js moves this one.
shots.Story = {
  v: 2,
  note: "close on quiet lines, wide on the chorus",
  at: ({ t }) => ({
    near: 1.02 + 0.012 * Math.sin(t * 0.23),
    yaw: 0.05 * Math.sin(t * 0.15),
    x: 0.01 * Math.sin(t * 0.31),
    y: 0.008 * Math.sin(t * 0.27 + 1),
  }),
};
const mixed = [
  "Steady",
  "Orbit",
  "Beat Punch",
  "Follow",
  "Drop Push",
  "Low Skyline",
  "Steady",
  "Top Down",
];
// The Studio's own moves work here too, at a third of their strength.
export const borrowed = [
  "Push In",
  "Pull Back",
  "Handheld",
  "Crane",
  "Drop",
  "Pendulum",
  "Pulse",
  "Dutch Tilt",
  "Dolly Zoom",
  "Aftershock",
  "Float",
  "Heartbeat Cam",
  "Slingshot",
];
export const cameraNames = [
  "Steady",
  "Mixed",
  ...Object.keys(shots).slice(1),
  ...borrowed,
];

function shot(name, o) {
  if (shots[name]) return shots[name].at(o);
  const p = pose(name, {
    i: o.index,
    t: o.t,
    age: o.age,
    length: o.length,
    wi: Math.floor(Math.max(0, o.beats)) % 4,
    beat: o.beat,
    phase: (((o.beats % 1) + 1) % 1) * o.beat,
    bar: o.beats / (o.beat < 0.45 ? 2 : 1),
  });
  return {
    near: 1.03 + (p.zoom - 1) * 0.42,
    roll: p.tilt * 0.22,
    x: (p.x / 1080) * 0.34,
    y: (p.y / 1080) * 0.34,
  };
}
const level = { near: 1, pitch: 0, yaw: 0, aim: 0, x: 0, y: 0, roll: 0 };
const between = (was, now, f) =>
  Object.fromEntries(
    Object.entries(level).map(([k, d]) => [
      k,
      mix(was[k] ?? d, now[k] ?? d, f),
    ]),
  );
// parts: what the director chose for each part of the song.
export function camera(parts, o) {
  const { part } = o,
    // A new shot with each part of the song, and every sixteen beats inside it.
    span = 16 * o.beat * (o.beat < 0.42 ? 2 : 1),
    place = Math.max(0, o.t - part.from);
  const named = (i, k, p) => {
    const name = parts[i]?.camera ?? "Steady";
    if (name !== "Mixed") return name;
    return p.type === "drop" && !k
      ? "Drop Push"
      : cycle(mixed, i * 5 + k, 23 + (o.seed % 50));
  };
  const i = o.partIndex,
    n = parts[i]?.camera === "Mixed" ? Math.floor(place / span) : 0,
    name = named(i, n, part);
  const before = n
    ? named(i, n - 1, part)
    : i
      ? named(i - 1, Math.floor((o.before.to - o.before.from) / span), o.before)
      : name;
  let c = shot(name, o);
  // A drop arrives at once, everything else glides.
  const f = ease(
    (place - n * span) / (part.type === "drop" && !n ? 0.12 : 1.5),
  );
  if (f < 1 && before !== name) c = between(shot(before, o), c, f);
  const { near = 1, pitch = 0, yaw = 0, aim = 0, x = 0, y = 0, roll = 0 } = c;
  return {
    near: Math.max(0.7, near),
    pitch: Math.min(1.35, Math.max(0.36, steady + pitch)),
    yaw,
    aim: clamp(aim),
    x,
    y,
    roll,
  };
}
