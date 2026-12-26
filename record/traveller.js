// The one we follow. Twice the size of anyone else, in a pool of light, and
// awake to the song: waits, walks, runs, stops to look up, waves at the end.
import { TAU, clamp, ease, glow, mix, pool } from "./space.js";
import { modelOf } from "./mesh.js";
import { actor, model, shadow } from "./cast.js";
import { beams } from "./pieces.js";
import { skinOf } from "./shapes.js";
import { riseAt } from "./terrain.js";

// Light from everywhere, for the edge around them.
const bright = {
  id: "edge",
  sun: [0, 1, 0],
  key: [0.2, 0.2, 0.2],
  fill: [2, 2, 2],
  low: [1, 1, 1],
  lamp: [1, 1, 1],
  rim: 0,
  snow: 0,
  lit: 0,
};
export function mood(S) {
  const { t, song } = S,
    { part } = S;
  if (S.s <= 0.001) return t < song.depart * 0.55 ? "sit" : "wait";
  if (S.arrived > 0.5) return S.asleep > 0.55 ? "sit" : "wave";
  if (S.hush > 0.4) return "look";
  if (S.wow("speed") > 0.3 || (part.type === "drop" && S.dropAge < 6))
    return "run";
  if (part.type === "drop" && Math.floor(S.beat / 8) % 3 === 2) return "cheer";
  if (part.type === "breakdown" && S.t - part.from < 3.2) return "look";
  return "walk";
}
export function traveller(S, push, at) {
  const { v, g, t, c } = S,
    how = S.traveller,
    now = mood(S);
  S.doing = now;
  const size = 1.62 * (how.size ?? 0.2),
    m = modelOf(how.name);
  if (!m) return;
  const go = S.go * (now === "look" ? 0.25 : 1),
    alive = !!m.acts;
  // Distance walked, so feet keep pace with the ground.
  const feet = (S.s * S.way.length * (S.lay.turns ? 1 : 2.4)) / (size * 0.62);
  const leap =
      S.wow("rise") * 0.2 +
      S.act("fly") * 0.1 +
      0.14 * S.tapped(at.x, at.z, "traveller", 0.4),
    y =
      (how.y ?? 0) +
      leap +
      (how.float ? 0.03 + 0.02 * Math.sin(t * 1.7) : 0) +
      (how.water ? 0.01 * Math.sin(t * 1.6) : 0);
  const p = { ...at, y: y + (alive ? 0 : 0.005 * S.kick * go) };
  // People half turn to us as they go, so we see who they are.
  if (alive)
    p.turn = Math.atan2(Math.sin(p.turn) * 0.55 + 0.62, Math.cos(p.turn));
  if (S.arrived > 0.4 && alive)
    p.turn = mix(p.turn, Math.PI / 2, ease((S.arrived - 0.4) / 0.4));
  if (now === "sit" && S.s <= 0.001 && alive) p.turn = Math.PI / 2 - 0.4;
  // Light on the ground, always, so the eye finds them.
  push(p.z - 0.09, () => {
    const on = 0.5 + 0.2 * S.voice + 0.15 * S.kick;
    pool(v, c.warm, p.x, p.z, size * 1.15, on * (0.45 + 0.55 * c.night), 0);
    pool(v, "#ffffff", p.x, p.z, size * 0.5, 0.28 * on, 0);
    shadow(S, p, size * 0.36, size * 0.5, 0.7);
    // A ring turns on the ground around them.
    g.save();
    g.translate(v.X(p.x), v.Y(0, p.z));
    g.scale(v.k, v.k * v.sp);
    g.strokeStyle = "#ffffff";
    g.globalAlpha = 0.5 + 0.35 * S.kick;
    g.lineWidth = 0.007;
    g.setLineDash([size * 0.32, size * 0.2]);
    g.lineDashOffset = -t * 0.06;
    g.beginPath();
    g.arc(0, 0, size * (0.56 + 0.05 * S.kick), 0, TAU);
    g.stroke();
    g.setLineDash([]);
    g.restore();
  });
  if (how.lights)
    push(p.z - 0.002, () =>
      beams(S, p, {
        on: Math.max(0.35 * S.open, go) * (1 + 0.4 * S.wow("headlights")),
        reach: 0.5,
      }),
    );
  push(p.z + 0.02, () => {
    const run = now === "run",
      act = {
        sit: "sit",
        wait: "idle",
        walk: "walk",
        run: "run",
        look: "idle",
        cheer: "cheer",
        wave: "wave",
      }[now],
      u =
        now === "walk" || now === "run"
          ? feet * (run ? 0.8 : 1)
          : now === "wave" || now === "cheer"
            ? S.beat / 2
            : t * 0.5;
    const dye = how.dye ?? undefined,
      hop =
        now === "cheer"
          ? Math.abs(Math.sin(S.beat * Math.PI)) * 0.05
          : run && alive
            ? Math.abs(Math.sin(feet * TAU)) * 0.012
            : 0;
    const o = {
      size,
      dye,
      act,
      u,
      lit: S.lamps,
      lean: alive
        ? (run ? 0.1 : 0) * (Math.cos(p.turn) >= 0 ? 1 : -1)
        : S.gust * 0.05 +
          (S.part.type === "drop" ? 0.03 * Math.sin(S.beat * Math.PI) : 0),
      high: 1 + 0.04 * S.kick * S.level,
    };
    // A bright edge all round: the same picture, a little larger, in light.
    const q = { ...p, y: p.y + hop },
      edge = {
        ...o,
        size: size * 1.06,
        dye: undefined,
        lit: 0,
        tint: [1, 0.96, 0.88, 0.92],
        alpha: 0.85,
      };
    const look = S.look;
    S.look = bright;
    alive
      ? actor(S, how.name, { ...q, y: q.y - size * 0.022 }, edge)
      : model(S, how.name, { ...q, y: q.y - size * 0.012 }, edge);
    S.look = look;
    const hit = alive ? actor(S, how.name, q, o) : model(S, how.name, q, o);
    if (!hit) return;
    S.heroHit = hit;
    // And a small mark floats over them, gone when we stand close.
    const mark = 1 - 0.9 * (S.close ?? 0),
      mx = hit.X,
      my = hit.top - hit.px * (0.12 + 0.05 * Math.sin(t * 3)),
      ms = v.k * 0.026;
    g.globalAlpha = 0.95 * mark;
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.moveTo(mx - ms, my - ms * 1.1);
    g.lineTo(mx + ms, my - ms * 1.1);
    g.lineTo(mx, my);
    g.fill();
    g.globalAlpha = 1;
    S.touch?.(hit, "traveller", q, how);
    const wet = S.wet > 0.25 || S.wow("rain") > 0.3;
    if (alive && !how.dry && wet)
      model(
        S,
        "umbrella",
        {
          x: q.x + size * 0.12,
          z: q.z + 0.01,
          y: q.y + size * 0.5,
          turn: 0.4 * S.sway,
        },
        {
          size: size * 0.95,
          skin: skinOf(S, "umbrella"),
          lean: 0.04 * S.sway + 0.1 * S.gust,
        },
      );
    if (how.with) {
      const [name, s, dx, dy] = how.with;
      model(S, name, { ...q, x: q.x + dx, y: q.y + dy }, { size: s });
    }
    if (how.lights) {
      const f = size * 0.46;
      glow(
        g,
        "#fff4d8",
        v.X(p.x + Math.cos(p.turn) * f),
        v.Y(p.y + 0.03, p.z + Math.sin(p.turn) * f),
        hit.px * 0.3,
        hit.px * 0.22,
        (0.5 + 0.35 * S.kick) * Math.max(0.4, S.go),
      );
      glow(
        g,
        "#ff3a2a",
        v.X(p.x - Math.cos(p.turn) * f),
        v.Y(p.y + 0.03, p.z - Math.sin(p.turn) * f),
        hit.px * 0.2,
        hit.px * 0.16,
        0.65 + 0.3 * (now === "look" ? 1 : 0),
      );
    }
    if (how.trail && S.go > 0.1)
      for (let j = 1; j < 9; j++) {
        const s2 = Math.max(0, S.s - j * 0.006),
          q2 = { ...S.spot(s2), s: s2 };
        glow(
          g,
          how.trail,
          v.X(q2.x),
          v.Y(y + 0.03 + riseAt(S.lay, q2.s) - S.heroHigh, q2.z),
          hit.px * 0.18 * (1 - j / 10),
          hit.px * 0.14 * (1 - j / 10),
          0.6 * (1 - j / 9) * S.go,
        );
      }
  });
  // Someone keeps them company.
  if (how.pet && modelOf(how.pet)) {
    const q = S.spot(clamp(S.s - 0.03)),
      b = {
        ...q,
        x: q.x - Math.sin(q.turn) * 0.05,
        z: q.z + Math.cos(q.turn) * 0.05,
      };
    push(b.z, () => {
      shadow(S, b, 0.035, 0.03, 0.5);
      actor(S, how.pet, b, {
        size: 0.12,
        act: S.go > 0.2 && S.arrived < 0.5 ? "walk" : "idle",
        u: feet * 1.3,
      });
    });
  }
}
