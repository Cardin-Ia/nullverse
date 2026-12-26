// Puts what a word builds on the record: its parts together, in the materials of
// the set, in the same light, each standing in its own shadow.
import { clamp, ease, settle } from "./space.js";
import { actor, model, shadow } from "./cast.js";
import { skinOf } from "./shapes.js";
import { modelFor, partsOf } from "./things.js";

// How tall a word's group is, in units of its size.
export const reachOf = (entry) =>
  Math.max(
    0.2,
    ...partsOf(entry).map((p) => p.y + modelFor(p.name).tall * p.size),
  );
// at: x, z, y and the way it looks (a quarter turn is toward us). size: how big
// the whole is. u: seconds since it began. neg: the line said no.
export function group(S, entry, at, o) {
  const list = partsOf(entry),
    face = at.turn ?? Math.PI / 2,
    cos = Math.cos(face - Math.PI / 2),
    sin = Math.sin(face - Math.PI / 2),
    { size, u = 9, neg = false, alpha = 1 } = o;
  let best = null;
  list
    .map((p, i) => ({
      p,
      i,
      x: at.x + (p.x * cos - p.z * sin) * size,
      z: at.z + (p.x * sin + p.z * cos) * size,
    }))
    .sort((a, b) => a.z - b.z)
    .forEach(({ p, i, x, z }) => {
      // One part after the other comes up out of the ground.
      const up = settle(clamp((u - i * 0.09) / 0.6)),
        own = size * p.size * (0.4 + 0.6 * up),
        m = modelFor(p.name);
      if (up < 0.02 || own < 0.01) return;
      const q = {
          x,
          z,
          y: (at.y ?? 0) + p.y * size,
          turn:
            p.turn === undefined ? face - 0.38 : face - Math.PI / 2 + p.turn,
        },
        look = {
          size: own,
          up: Math.max(0.12, up),
          alpha,
          skin: skinOf(S, p.name, neg),
          lit: neg ? 0 : 0.5 + 0.5 * S.lamps,
          steady: 1,
          high: 1 + (o.hop ?? 0),
          wide: 1 - 0.4 * (o.hop ?? 0),
          lean: (o.lean ?? 0) + (neg ? 0.09 * ease(u - 0.6) : 0),
          mirror: S.shiny * 0.8,
          seed: i,
        };
      if (!p.y)
        shadow(S, q, own * Math.min(0.62, m.wide * 0.55), own * 0.5, 0.62);
      const hit = m.acts
        ? actor(S, p.name, q, { ...look, act: p.act, u: S.beat / 2 + i * 0.3 })
        : model(S, p.name, q, look);
      if (hit && (!best || hit.px > best.px)) best = hit;
    });
  return best;
}
