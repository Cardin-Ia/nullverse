// Forest Campfire. Someone with a lantern walks through tall trees to where the
// others already sit round the fire.
import {
  TAU,
  ball,
  blend,
  clamp,
  cone,
  dark,
  ease,
  fade,
  flat,
  glow,
  hash,
  light,
  mix,
  pool,
  rod,
  tube,
} from "../space.js";
import { asphalt, flecks, patches, ribbon, strew, warmth } from "../lands.js";
import { part, person, pine, puff, rock, tree } from "../pieces.js";
import {
  beast,
  bench,
  campTent,
  disc,
  flame,
  line,
  shape,
  stand,
} from "../builds.js";
import { moon } from "../sky.js";

function mushroom(S, o, p) {
  const s = 0.03 * (0.6 + 0.8 * o.r1) * p.rise,
    { v, c } = S,
    tone = c.see(o.r2 < 0.5 ? "#d8463c" : c.b, 0.4);
  tube(v, p.x, p.z, 0, s * 0.18, s * 0.7, c.see("#efe6d4", 0.2), { top: null });
  ball(v, p.x, p.z, s * 0.75, s * 0.52, tone, { squash: 0.62 });
  glow(
    v.g,
    o.r2 < 0.5 ? "#ff8a6a" : c.b,
    v.X(p.x),
    v.Y(s * 0.7, p.z),
    v.k * s * 2,
    v.k * s * 1.6,
    0.4 * S.lamps * (0.5 + 0.6 * S.voice),
  );
}
function stream0(S) {
  // A brook crosses the wood between the grooves.
  const { g, v, c, t, song } = S,
    e = ease((t - song.when(0.22)) / 2.4);
  if (e <= 0) return;
  flat(v, 0.001, v.turn, () => {
    g.lineCap = "round";
    g.lineWidth = 0.05;
    g.strokeStyle = blend("#2f6f86", c.wall, 0.4);
    g.beginPath();
    g.arc(0, 0, 0.565, 2.1, 2.1 + 1.25 * e);
    g.stroke();
    for (let j = 0; j < 16; j++) {
      const u = (hash(j * 3) + t * 0.05 * (1 + hash(j))) % 1;
      if (u > e) continue;
      g.globalAlpha = 0.7 * Math.sin(Math.PI * u);
      g.strokeStyle = "#cfeef2";
      g.lineWidth = 0.004;
      g.beginPath();
      g.arc(
        0,
        0,
        0.545 + 0.04 * hash(j * 7),
        2.1 + 1.25 * u,
        2.1 + 1.25 * u + 0.07,
      );
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}
export default {
  name: "Forest Campfire",
  note: "a lantern between the trees, friends round a fire",
  fits: "Chill Wonder Hard",
  tags: { Chill: 1.2, Emotional: 1.1, Rock: 0.7 },
  words:
    "fire campfire forest tree trees wood woods wild lost wander wandering leaves smoke ember burn lantern wolf river mountain friends",
  talk: [
    "ember",
    "pine",
    "moss",
    "owl",
    "smoke",
    "trail",
    "lantern",
    "hush",
    "wild",
    "creek",
    "warm",
  ],
  hand: "walker",
  verbs: ["trees.lean", "fireflies.wake", "fire.crackle"],
  hour: "Night",
  weather: "Fireflies",
  backdrops: ["Bedroom Desk", "Fireplace"],
  tones: {
    wall: "#0c1f1c",
    shelf: "#2d5a48",
    trim: "#c79a62",
    desk: "#0c1512",
    a: "#ff8a3c",
    b: "#8fe08a",
    warm: "#ff9a3c",
    glass: "#ffd07a",
    body: "#101a16",
    line: "#dfeed8",
    cream: "#ffd08a",
  },
  way: { laps: 1.5, from: 0.82, to: 0.26, width: 0.1, wave: 0.014 },
  ground(g, R, c, words) {
    const moss = blend("#2f5a34", c.wall, 0.45);
    asphalt(g, R, c, words, {
      color: dark(moss, 0.4),
      tone: blend("#8fbf7a", c.wall, 0.35),
      level: 0.4,
      under: (q) =>
        patches(
          q,
          R,
          [moss, dark(moss, 0.55), blend(moss, "#8a7a3c", 0.4)],
          300,
          53,
          { alpha: 0.5 },
        ),
    });
    flecks(g, R, ["#a9c77a", "#d9a45a", "#5f8f5a"], 1100, 15, 0.005, 0.5);
    warmth(g, R, c.warm, 0.4, 0.7);
  },
  path(g, R, c, way) {
    const dirt = c.see("#8a6844", 0.05);
    ribbon(g, R, way, dark(dirt, 0.25), 0.9);
    ribbon(g, R, way, dirt, 0.6, 0.8);
    strew(g, R, way, 700, 21, (q, x, y, r) => {
      q.globalAlpha = 0.6;
      q.fillStyle = r() > 0.5 ? light(dirt, 0.3) : dark(dirt, 0.45);
      q.beginPath();
      q.ellipse(
        x,
        y,
        R * 0.006 * (0.4 + r()),
        R * 0.004 * (0.4 + r()),
        r() * 3,
        0,
        TAU,
      );
      q.fill();
    });
  },
  plan({ row, scatter }) {
    const tall = (q) => ({
      h: mix(0.14, 0.33, q() ** 1.3),
      color: ["#2f6b4a", "#275a4c", "#3b7450"][Math.floor(q() * 3)],
    });
    row("pine", {
      side: 1,
      step: 0.056,
      away: 0.045,
      size0: 0.032,
      each: tall,
    });
    row("pine", { side: 1, step: 0.07, away: 0.12, size0: 0.034, each: tall });
    row("pine", {
      side: -1,
      step: 0.066,
      away: 0.05,
      size0: 0.032,
      to: 0.76,
      each: tall,
    });
    scatter("tent", 6, {
      inner: 0.32,
      outer: 0.86,
      size0: 0.06,
      each: (q) => ({
        color: ["#e08a3c", "#3f8f8a", "#c9504a", "#d9b04a"][
          Math.floor(q() * 4)
        ],
      }),
    });
    scatter("tree", 14, {
      inner: 0.32,
      outer: 0.92,
      size0: 0.032,
      each: (q) => ({
        h: mix(0.1, 0.17, q()),
        color: ["#6a8f3c", "#b8743a", "#4a8a4e"][Math.floor(q() * 3)],
      }),
    });
    scatter("mushroom", 26, { inner: 0.28, outer: 0.94, size0: 0.013 });
    scatter("rock", 14, {
      inner: 0.3,
      outer: 0.93,
      size0: 0.02,
      each: (q) => ({ size: mix(0.018, 0.034, q()) }),
    });
    scatter("deer", 4, { inner: 0.4, outer: 0.9, size0: 0.035 });
  },
  pieces: {
    pine,
    tree,
    tent: campTent,
    mushroom,
    rock,
    bench,
    deer: (S, o, p) =>
      beast(
        S,
        { ...p, turn: o.r1 < 0.5 ? 0 : Math.PI },
        { kind: "deer", size: 0.07, color: "#9a6b45", lit: 0.2 },
      ),
  },
  base: stream0,
  center(S, push) {
    const { v, c } = S,
      e = S.early(0.3, 1);
    if (e <= 0) return;
    const heat =
      (0.45 +
        0.4 * S.level +
        0.3 * S.kick +
        0.6 * S.arrived +
        0.5 * S.act("fire")) *
      e;
    push(0, () => {
      pool(v, c.warm, 0, 0.02, 0.5, 0.45 * heat, 0);
      for (let j = 0; j < 9; j++) {
        const a = (j / 9) * TAU;
        ball(
          v,
          Math.cos(a) * 0.06,
          Math.sin(a) * 0.06,
          0.006,
          0.015,
          c.see("#7f7a80", 0.3),
        );
      }
      for (let j = 0; j < 5; j++) {
        const a = j * 1.26;
        rod(
          v,
          [Math.cos(a) * 0.045, 0, Math.sin(a) * 0.045],
          [0, 0.055, 0],
          0.014,
          c.see("#6b4226", 0.4),
        );
      }
      flame(S, 0, 0, 0.015, 0.075 * (0.75 + 0.45 * heat), clamp(heat), 3);
      puff(S, 0, -0.01, 0.14, 0.8 * e, 0.3, "#b9b2c4", 0.36);
      for (let j = 0; j < 12; j++) {
        const u = (S.t * (0.4 + 0.3 * hash(j)) + hash(j * 3)) % 1;
        glow(
          v.g,
          "#ffb04a",
          v.X(0.06 * Math.sin(S.t * 2 + j * 2) * u + (hash(j) - 0.5) * 0.05),
          v.Y(0.08 + 0.42 * u, 0),
          v.k * 0.013,
          v.k * 0.013,
          (1 - u) * heat,
        );
      }
    });
    const seats = [
      [0.13, 0.35, "#4c7fb0"],
      [0.135, 2.5, "#c9504a"],
      [0.13, 3.7, "#e0b040"],
      [0.135, 5.5, "#6aa36a"],
    ];
    for (const [r, a, coat] of seats) {
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      push(z, () => {
        tube(v, x, z, 0, 0.022, 0.018, c.see("#6b4a30", 0.2));
        person(S, x, z + 0.004, {
          h: 0.075 * e,
          y: 0.006,
          sit: true,
          coat,
          face: x > 0 ? -1 : 1,
          lit: 0.6,
          wave: x > 0.1 ? S.arrived : 0,
          lean: 0.04 * Math.sin(S.beat * Math.PI),
        });
      });
    }
  },
  hero(S, push, p) {
    const { v, c, t } = S;
    push(p.z + 0.012, () => {
      const f = Math.cos(p.turn) >= 0 ? 1 : -1,
        go = S.arrived < 0.5,
        swing = 0.004 * Math.sin(t * 5);
      pool(
        v,
        c.warm,
        p.x + f * 0.03,
        p.z,
        0.24,
        0.75 * (0.8 + 0.3 * S.kick),
        0,
      );
      stand(S, p, 0.1, (g) =>
        shape(g, c.see("#8a4a34", 0.4), [
          [-0.34 * f, -0.78],
          [-0.1 * f, -0.8],
          [-0.1 * f, -0.4],
          [-0.36 * f, -0.42],
        ]),
      );
      person(S, p.x, p.z, {
        y: p.y,
        h: 0.105,
        coat: "#3f7a9a",
        legs: "#3a2f28",
        hat: "#c9482f",
        walk: go ? 1 : 0,
        pace: 4 + 5 * S.speed,
        face: f,
        lit: 0.6,
        sit: !go,
      });
      const X = p.x + f * (0.033 + swing);
      glow(
        v.g,
        c.warm,
        v.X(X),
        v.Y(p.y + 0.035, p.z),
        v.k * 0.12,
        v.k * 0.12,
        1,
      );
      disc(
        v.g,
        "#fff2c8",
        v.X(X),
        v.Y(p.y + 0.035, p.z),
        v.k * 0.008,
        v.k * 0.011,
      );
    });
  },
  sky: {
    name: "a harvest moon with an owl",
    draw(S, x, z, y) {
      const { g, c, t } = S,
        m = moon(S, x, z, y, 0.165, {
          color: "#ffc46a",
          halo: "#ff9a3c",
          craters: 14,
        });
      // The owl keeps an eye on things. It turns its head on the bar.
      const s = m.R * 0.62,
        X = m.X - m.R * 0.12,
        Y = m.Y - m.R * 0.86,
        body = "#2b2026",
        look = Math.sin(Math.floor(S.beat / 4) * 2.4) * 0.12;
      g.save();
      g.translate(X, Y);
      g.scale(s, s);
      disc(g, body, 0, -0.36, 0.3, 0.42);
      disc(g, light(body, 0.18), 0, -0.26, 0.17, 0.27);
      disc(g, body, look, -0.78, 0.29, 0.25);
      shape(g, body, [
        [look - 0.27, -0.84],
        [look - 0.24, -1.14],
        [look - 0.06, -0.98],
      ]);
      shape(g, body, [
        [look + 0.27, -0.84],
        [look + 0.24, -1.14],
        [look + 0.06, -0.98],
      ]);
      const shut = (t + 2) % 5 < 0.14 ? 0.12 : 1;
      for (const q of [-1, 1]) {
        disc(g, "#ffd95a", look * 1.3 + q * 0.12, -0.8, 0.09, 0.09 * shut);
        disc(g, "#140d10", look * 1.5 + q * 0.12, -0.8, 0.045, 0.05 * shut);
      }
      shape(g, "#d98a3a", [
        [look * 1.4 - 0.04, -0.72],
        [look * 1.4 + 0.04, -0.72],
        [look * 1.4, -0.62],
      ]);
      g.restore();
      void c;
    },
  },
};
void [cone, fade, part];
