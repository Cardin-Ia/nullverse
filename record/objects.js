// Things lying about on the desk. Each entry says where it likes to be and draws
// itself at a spot p. Add one and it shows up in the menus.
import {
  TAU,
  ball,
  blend,
  box,
  clamp,
  cone,
  contact,
  dark,
  fade,
  flat,
  glow,
  hash,
  keep,
  light,
  mix,
  place,
  pool,
  rod,
  soft,
  surface,
  tube,
  wrap,
} from "./space.js";
import { part, puff } from "./pieces.js";
import { moreThings } from "./desk.js";

const table = -0.225;
const shade = (S, p, r, a = 0.6) => {
  const { g, v } = S;
  g.globalAlpha = a;
  g.drawImage(
    soft("#000000"),
    v.X(p.x) - r * v.k,
    v.Y(table, p.z) - r * v.k * v.sp,
    2 * r * v.k,
    2 * r * v.k * v.sp,
  );
  g.globalAlpha = 1;
  void contact;
};
// Lays a drawing flat on the desk, in units of the record's radius.
const lying = (S, p, turn, paint) => {
  const { g, v } = S;
  g.save();
  g.translate(v.X(p.x), v.Y(table + 0.004, p.z));
  g.scale(v.k, v.k * v.sp);
  g.rotate(turn + v.yaw);
  paint(g);
  g.restore();
  void flat;
};
export const things = {
  "Coffee Mug": {
    note: "steam curls off it",
    fits: "Chill Sad",
    likes: "flat",
    draw(S, p) {
      const { g, v, c } = S,
        tone = c.see("#e8e2da", 0.15);
      shade(S, p, 0.24);
      const X = v.X(p.x + 0.12),
        Y = v.Y(table + 0.1, p.z);
      g.strokeStyle = dark(tone, 0.2);
      g.lineWidth = v.k * 0.026;
      g.beginPath();
      g.ellipse(X, Y, v.k * 0.055, v.k * 0.055, 0, -1.4, 1.5);
      g.stroke();
      tube(v, p.x, p.z, table, 0.105, 0.19, tone, { top: light(tone, 0.1) });
      g.fillStyle = "#2a1610";
      g.beginPath();
      g.ellipse(
        v.X(p.x),
        v.Y(table + 0.185, p.z),
        v.k * 0.09,
        v.k * 0.09 * v.sp,
        0,
        0,
        TAU,
      );
      g.fill();
      g.fillStyle = c.a;
      g.fillRect(
        v.X(p.x) - v.k * 0.022,
        v.Y(table + 0.115, p.z) + v.k * 0.06,
        v.k * 0.044,
        v.k * 0.044,
      );
      puff(S, p.x, p.z, table + 0.22, 1.1, 0.2, "#e9e4f2", 0.32);
    },
  },
  "House Plant": {
    note: "leaves that sway with the bass",
    fits: "Chill Love",
    likes: "tall",
    draw(S, p) {
      const { g, v, c, t } = S,
        pot = c.see("#c96f4a", 0.1),
        leaf = c.see("#4f9a63", 0.12);
      shade(S, p, 0.26);
      tube(v, p.x, p.z, table, 0.1, 0.17, pot, { r1: 0.13, top: "#1d1412" });
      for (let j = 0; j < 17; j++) {
        const a =
            -Math.PI / 2 +
            (hash(j * 3) - 0.5) * 2.5 +
            0.05 * Math.sin(t * 1.1 + j) * (1 + S.bass),
          l = (0.2 + 0.26 * hash(j * 7)) * v.k,
          X = v.X(p.x),
          Y = v.Y(table + 0.17, p.z),
          tx = X + Math.cos(a) * l,
          ty = Y + Math.sin(a) * l;
        g.strokeStyle = dark(leaf, 0.35);
        g.lineWidth = Math.max(1, v.k * 0.008);
        g.beginPath();
        g.moveTo(X, Y);
        g.quadraticCurveTo(X + (tx - X) * 0.2, ty, tx, ty);
        g.stroke();
        g.fillStyle = blend(leaf, j % 2 ? "#ffffff" : "#000000", 0.16);
        g.save();
        g.translate(tx, ty);
        g.rotate(a + (tx > X ? 0.7 : -0.7));
        g.beginPath();
        g.ellipse(0, 0, v.k * 0.075, v.k * 0.032, 0, 0, TAU);
        g.fill();
        g.restore();
      }
    },
  },
  Headphones: {
    note: "left on the desk, still playing",
    fits: "Chill Hype Night",
    likes: "flat",
    draw(S, p) {
      const { v, c } = S;
      shade(S, p, 0.34, 0.5);
      lying(S, p, 0.35, (g) => {
        g.lineCap = "round";
        for (const [w, tone] of [
          [0.062, "#0b0a10"],
          [0.04, c.see("#3a3648")],
          [0.014, c.trim],
        ]) {
          g.strokeStyle = tone;
          g.lineWidth = w;
          g.beginPath();
          g.arc(0, 0, 0.21, Math.PI * 0.92, TAU * 1.04);
          g.stroke();
        }
      });
      for (const s of [-1, 1]) {
        const q = part({ ...p, turn: 0.35 }, s * 0.2, 0.08);
        tube(v, q.x, q.z, table, 0.085, 0.055, c.see("#2b2836"), {
          top: c.see("#46415a"),
        });
        glow(
          S.g,
          c.a,
          v.X(q.x),
          v.Y(table + 0.055, q.z),
          v.k * 0.09,
          v.k * 0.06,
          0.25 + 0.5 * S.kick,
        );
      }
    },
  },
  Cassettes: {
    note: "a few old mixtapes",
    fits: "Hype Chill Night",
    likes: "flat",
    draw(S, p) {
      const { v, c } = S;
      shade(S, p, 0.3, 0.5);
      [
        [0, 0, 0.12, c.a],
        [0.02, 0.05, -0.32, c.b],
        [-0.2, 0.16, 0.6, c.warm],
      ].forEach(([dx, dz, turn, tone], j) => {
        const q = {
          x: p.x + dx,
          z: p.z + dz,
          y: table + (j < 2 ? j * 0.034 : 0),
          turn,
        };
        const top = keep("tape" + tone + c.key, () => {
          const s = surface(200, 126),
            g = s.getContext("2d");
          g.fillStyle = c.see("#26232f", 0.1);
          g.fillRect(0, 0, 200, 126);
          g.fillStyle = c.see("#efe9dd", 0.2);
          g.fillRect(14, 12, 172, 74);
          g.fillStyle = tone;
          g.fillRect(14, 40, 172, 26);
          g.fillStyle = "#1a1622";
          g.beginPath();
          g.roundRect(48, 40, 104, 30, 14);
          g.fill();
          g.fillStyle = "#e8e4ee";
          for (const x of [68, 132]) {
            g.beginPath();
            g.arc(x, 55, 10, 0, TAU);
            g.fill();
          }
          g.fillStyle = "#3a3444";
          g.font = '600 15px "IBM Plex Mono"';
          g.fillText("night mix", 22, 32);
          return s;
        });
        box(v, q, 0.27, 0.17, 0.03, { color: c.see("#26232f"), top: null });
        const { g } = S;
        g.save();
        g.translate(v.X(q.x), v.Y(q.y + 0.03, q.z));
        g.scale(v.k, v.k * v.sp);
        g.rotate(turn);
        g.drawImage(top, -0.135, -0.085, 0.27, 0.17);
        g.restore();
      });
    },
  },
  Candle: {
    note: "one flame that leans with the vocals",
    fits: "Love Sad",
    likes: "tall",
    draw(S, p) {
      const { g, v, c, t } = S;
      shade(S, p, 0.2);
      tube(v, p.x, p.z, table, 0.13, 0.02, c.see("#b9964e", 0.2));
      tube(v, p.x, p.z, table + 0.02, 0.065, 0.2, c.see("#efe3cb", 0.3), {
        top: light(c.warm, 0.5),
      });
      const flick =
          0.85 + 0.1 * Math.sin(t * 13) * Math.sin(t * 7.3) + 0.2 * S.voice,
        X = v.X(p.x),
        Y = v.Y(table + 0.235, p.z),
        h = v.k * 0.1 * flick,
        lean = v.k * 0.012 * Math.sin(t * 2.7);
      for (const [s, tone] of [
        [1, c.warm],
        [0.6, "#fff1c4"],
      ]) {
        g.fillStyle = tone;
        g.beginPath();
        g.moveTo(X, Y);
        g.quadraticCurveTo(
          X - v.k * 0.028 * s,
          Y - h * 0.35 * s,
          X + lean,
          Y - h * s,
        );
        g.quadraticCurveTo(X + v.k * 0.028 * s, Y - h * 0.35 * s, X, Y);
        g.fill();
      }
      glow(
        g,
        c.warm,
        X,
        Y - h * 0.4,
        v.k * 0.55,
        v.k * 0.55,
        0.55 * flick * (0.4 + 0.6 * c.night),
        0,
      );
    },
  },
  "Lava Lamp": {
    note: "slow blobs in the cover's colors",
    fits: "Wonder Party",
    likes: "tall",
    draw(S, p) {
      const { g, v, c, t } = S,
        metal = c.see("#b9bccb", 0.1),
        H = 0.42;
      shade(S, p, 0.2);
      cone(v, p.x, p.z, table, 0.1, 0.22, metal, { shine: 0.5 });
      const X = v.X(p.x),
        y0 = v.Y(table + 0.11, p.z),
        y1 = v.Y(table + 0.11 + H, p.z);
      g.save();
      g.beginPath();
      g.moveTo(X - v.k * 0.045, y0);
      g.quadraticCurveTo(X - v.k * 0.12, mix(y0, y1, 0.3), X - v.k * 0.045, y1);
      g.lineTo(X + v.k * 0.045, y1);
      g.quadraticCurveTo(X + v.k * 0.12, mix(y0, y1, 0.3), X + v.k * 0.045, y0);
      g.closePath();
      const m = g.createLinearGradient(0, y0, 0, y1);
      m.addColorStop(0, blend(c.a, "#1a0820", 0.3));
      m.addColorStop(1, blend(c.shelf, "#0a0614", 0.4));
      g.fillStyle = m;
      g.fill();
      g.clip();
      for (let j = 0; j < 7; j++) {
        const u = 0.5 - 0.5 * Math.cos(t * (0.16 + 0.1 * hash(j)) + j * 1.7),
          r = v.k * (0.022 + 0.028 * hash(j * 3)) * (1 + 0.25 * S.bass);
        g.fillStyle = j % 2 ? light(c.a, 0.3) : light(c.warm, 0.2);
        g.beginPath();
        g.ellipse(
          X + v.k * 0.03 * Math.sin(t * 0.4 + j * 2),
          mix(y0, y1, 0.08 + 0.84 * u),
          r,
          r * (1.1 + 0.3 * Math.sin(t + j)),
          0,
          0,
          TAU,
        );
        g.fill();
      }
      g.restore();
      cone(v, p.x, p.z, table + 0.11 + H - 0.01, 0.05, 0.09, metal, {
        shine: 0.5,
      });
      glow(
        g,
        c.a,
        X,
        mix(y0, y1, 0.5),
        v.k * 0.42,
        v.k * 0.5,
        0.35 + 0.2 * S.bass,
        0,
      );
    },
  },
  Cat: {
    note: "watches the record go round",
    fits: "Chill Love",
    likes: "tall",
    draw(S, p) {
      const { g, v, c, t } = S,
        k = v.k * 0.42,
        X = v.X(p.x),
        Y = v.Y(table, p.z),
        fur = c.see("#2a2531", 0.05),
        dim = dark(fur, 0.35);
      shade(S, p, 0.24);
      const nod = 0.012 * S.kick + 0.006 * Math.sin(t * 1.3);
      g.save();
      g.translate(X, Y);
      g.strokeStyle = fur;
      g.lineCap = "round";
      g.lineWidth = k * 0.12;
      const sw = Math.sin(t * 1.25);
      g.beginPath();
      g.moveTo(-k * 0.24, -k * 0.08);
      g.bezierCurveTo(
        -k * 0.62,
        -k * 0.02,
        -k * 0.7,
        -k * (0.4 + 0.1 * sw),
        -k * (0.5 + 0.1 * sw),
        -k * (0.62 + 0.06 * sw),
      );
      g.stroke();
      g.fillStyle = fur;
      g.beginPath();
      g.moveTo(-k * 0.34, 0);
      g.bezierCurveTo(-k * 0.42, -k * 0.5, -k * 0.16, -k * 0.72, 0, -k * 0.74);
      g.bezierCurveTo(k * 0.2, -k * 0.72, k * 0.3, -k * 0.4, k * 0.28, 0);
      g.fill();
      g.translate(0, k * nod * 2);
      const hy = -k * 0.86;
      g.beginPath();
      g.ellipse(0, hy, k * 0.23, k * 0.2, 0, 0, TAU);
      g.fill();
      const ear = wrap(t, 5.3) < 0.14 ? 0.05 : 0;
      for (const s of [-1, 1]) {
        g.fillStyle = fur;
        g.beginPath();
        g.moveTo(s * k * 0.21, hy - k * 0.06);
        g.lineTo(s * k * (0.18 + (s > 0 ? ear : 0)), hy - k * 0.31);
        g.lineTo(s * k * 0.05, hy - k * 0.17);
        g.fill();
        g.fillStyle = blend(c.a, fur, 0.6);
        g.beginPath();
        g.moveTo(s * k * 0.175, hy - k * 0.12);
        g.lineTo(s * k * 0.165, hy - k * 0.25);
        g.lineTo(s * k * 0.09, hy - k * 0.17);
        g.fill();
      }
      const shut = wrap(t + 1, 4.1) < 0.13 ? 0.1 : 1,
        look = Math.sin(t * 0.8) * 0.02;
      for (const s of [-1, 1]) {
        g.fillStyle = c.see("#e6d36a", 0.8);
        g.beginPath();
        g.ellipse(
          s * k * 0.09,
          hy - k * 0.005,
          k * 0.046,
          k * 0.05 * shut,
          0,
          0,
          TAU,
        );
        g.fill();
        g.fillStyle = "#0a0810";
        g.beginPath();
        g.ellipse(
          s * k * 0.09 + k * look,
          hy - k * 0.005,
          k * 0.016,
          k * 0.044 * shut,
          0,
          0,
          TAU,
        );
        g.fill();
      }
      g.fillStyle = blend(c.a, "#ffffff", 0.3);
      g.beginPath();
      g.arc(0, hy + k * 0.065, k * 0.018, 0, TAU);
      g.fill();
      g.strokeStyle = dim;
      g.lineWidth = k * 0.012;
      g.beginPath();
      g.moveTo(-k * 0.02, -k * 0.02);
      g.lineTo(-k * 0.02, -k * 0.28);
      g.stroke();
      g.restore();
    },
  },
  Speakers: {
    note: "the cones thump on every kick",
    fits: "Party Hype Hard",
    likes: "pair",
    draw(S, p) {
      const { g, v, c } = S,
        w = 0.42,
        h = 0.72;
      shade(S, p, 0.4);
      const face = keep("speaker" + c.key, () => {
        const s = surface(120, 206),
          q = s.getContext("2d");
        const m = q.createLinearGradient(0, 0, 120, 0);
        m.addColorStop(0, c.see("#352f45"));
        m.addColorStop(1, c.see("#221e2f"));
        q.fillStyle = m;
        q.fillRect(0, 0, 120, 206);
        q.strokeStyle = fade(c.line, 0.18);
        q.lineWidth = 2;
        q.strokeRect(3, 3, 114, 200);
        return s;
      });
      box(v, { x: p.x, z: p.z, y: table, turn: 0 }, w, 0.3, h, {
        tex: face,
        color: c.see("#2a2538"),
        top: c.see("#3d3650"),
      });
      const X = v.X(p.x),
        front = p.z + 0.15;
      for (const [y, r, push] of [
        [0.55, 0.075, S.hat],
        [0.25, 0.155, Math.max(S.kick, S.bass * 0.6)],
      ]) {
        const Y = v.Y(table + y, front),
          R = r * v.k;
        g.fillStyle = "#0a0910";
        g.beginPath();
        g.ellipse(X, Y, R, R * v.cp, 0, 0, TAU);
        g.fill();
        g.strokeStyle = c.trim;
        g.lineWidth = Math.max(1, v.k * 0.008);
        g.stroke();
        const s = 0.8 + 0.14 * push;
        g.fillStyle = blend(c.see("#4a4460"), "#ffffff", 0.12 * push);
        g.beginPath();
        g.ellipse(X, Y, R * s, R * s * v.cp, 0, 0, TAU);
        g.fill();
        g.fillStyle = "#15131d";
        g.beginPath();
        g.ellipse(X, Y, R * s * 0.36, R * s * 0.36 * v.cp, 0, 0, TAU);
        g.fill();
      }
      glow(
        g,
        c.a,
        X,
        v.Y(table + 0.25, front),
        v.k * 0.34,
        v.k * 0.3,
        0.3 * S.kick,
        0,
      );
    },
  },
  "Album Sleeve": {
    note: "your cover, leaning on the wall",
    fits: "Hype Night Sad",
    likes: "tall",
    draw(S, p) {
      const { g, v, c, picture } = S,
        s = 0.66;
      shade(S, p, 0.42);
      const art = keep("sleeve" + S.pictureKey + S.set.name + c.key, () => {
        const q = surface(300, 300),
          h = q.getContext("2d");
        if (picture) {
          const n = Math.min(picture.width, picture.height);
          h.drawImage(
            picture,
            (picture.width - n) / 2,
            (picture.height - n) / 2,
            n,
            n,
            0,
            0,
            300,
            300,
          );
        } else {
          const m = h.createLinearGradient(0, 0, 0, 300);
          m.addColorStop(0, c.shelf);
          m.addColorStop(0.6, c.a);
          m.addColorStop(1, c.warm);
          h.fillStyle = m;
          h.fillRect(0, 0, 300, 300);
          h.fillStyle = c.cream;
          h.beginPath();
          h.arc(150, 130, 62, 0, TAU);
          h.fill();
          h.fillStyle = "#0a0812";
          for (let j = 0; j < 15; j++)
            h.fillRect(j * 20, 300 - 40 - 70 * hash(j * 3), 19, 120);
        }
        h.strokeStyle = "#ffffff30";
        h.lineWidth = 4;
        h.strokeRect(2, 2, 296, 296);
        return q;
      });
      // Half out of it, the empty paper bag of the record.
      const X = v.X(p.x),
        base = v.Y(table, p.z + 0.06),
        H = s * v.k * v.cp * 1.05,
        W = s * v.k;
      g.fillStyle = "#0c0a12";
      g.beginPath();
      g.arc(X + W * 0.36, base - H * 0.5, H * 0.45, 0, TAU);
      g.fill();
      g.save();
      g.transform(1, -0.02, 0.05, 1, X - W * 0.55, base - H);
      g.drawImage(art, 0, 0, W, H);
      g.fillStyle = fade(c.wall, 0.28 * c.night);
      g.fillRect(0, 0, W, H);
      g.restore();
    },
  },
  "Fairy Lights": {
    note: "a string of small lamps above it all",
    fits: "Love Wonder",
    likes: "wall",
    draw(S) {
      const { g, v, c } = S,
        n = 34;
      const spot = (u) =>
        S.wallAt(
          -2.5 + 5 * u,
          -0.98 -
            0.16 * Math.cos(u * Math.PI * 6) +
            0.02 * Math.sin(S.t * 0.7 + u * 9),
        );
      g.strokeStyle = "#0a0812";
      g.lineWidth = Math.max(1, v.k * 0.006);
      g.beginPath();
      for (let j = 0; j <= 120; j++) g.lineTo(...spot(j / 120));
      g.stroke();
      for (let j = 0; j < n; j++) {
        const [x, y] = spot((j + 0.5) / n);
        if (x < -20 || x > S.W + 20) continue;
        const tone = [c.warm, light(c.warm, 0.4), c.a, light(c.warm, 0.4)][
            j % 4
          ],
          on =
            0.55 + 0.3 * Math.sin(S.beat * Math.PI + j * 1.9) + 0.3 * S.voice;
        g.fillStyle = light(tone, 0.5);
        g.beginPath();
        g.arc(x, y + v.k * 0.012, v.k * 0.013, 0, TAU);
        g.fill();
        glow(g, tone, x, y + v.k * 0.012, v.k * 0.1, v.k * 0.1, on);
      }
    },
  },
  Books: {
    note: "a stack you mean to finish",
    fits: "Chill Sad",
    likes: "tall",
    draw(S, p) {
      const { v, c } = S;
      shade(S, p, 0.36);
      ["#b0553f", "#4e7f86", "#d6a24a", "#6d4a72", "#c9bfae"].forEach(
        (q, j) => {
          const tone = c.see(q, 0.05);
          box(
            v,
            {
              x: p.x + 0.02 * Math.sin(j * 3),
              z: p.z,
              y: table + j * 0.066,
              turn: 0.1 * Math.sin(j * 2.3),
            },
            0.46 - j * 0.035,
            0.3,
            0.06,
            {
              color: tone,
              top: light(tone, 0.15),
              edge: fade("#ffffff", 0.18),
            },
          );
        },
      );
    },
  },
  Polaroids: {
    note: "a few snapshots of the trip",
    fits: "Love Sad",
    likes: "flat",
    draw(S, p) {
      const { c } = S;
      shade(S, p, 0.3, 0.4);
      [
        [-0.17, 0.02, -0.25],
        [0.13, -0.05, 0.2],
        [0.02, 0.13, 0.05],
      ].forEach(([dx, dz, turn], j) =>
        lying(S, { x: p.x + dx, z: p.z + dz }, turn, (g) => {
          g.fillStyle = "#00000060";
          g.fillRect(-0.1, -0.11, 0.22, 0.26);
          g.fillStyle = c.see("#f3eee6", 0.15);
          g.fillRect(-0.11, -0.12, 0.22, 0.26);
          const m = g.createLinearGradient(0, -0.1, 0, 0.08);
          m.addColorStop(0, [c.shelf, "#3a6f9c", c.wall][j]);
          m.addColorStop(1, [c.a, c.warm, c.b][j]);
          g.fillStyle = m;
          g.fillRect(-0.09, -0.1, 0.18, 0.18);
          g.fillStyle = c.cream;
          g.beginPath();
          g.arc(0.03, -0.04, 0.025, 0, TAU);
          g.fill();
          g.fillStyle = "#0b0914";
          for (let n = 0; n < 6; n++)
            g.fillRect(
              -0.09 + n * 0.03,
              0.08 - 0.05 * hash(n + j * 9) - 0.01,
              0.028,
              0.05 * hash(n + j * 9) + 0.01,
            );
        }),
      );
    },
  },
  "Desk Lamp": {
    note: "a cone of warm light over the record",
    fits: "Chill Sad",
    likes: "tall",
    draw(S, p) {
      const { g, v, c } = S,
        metal = c.see("#d8b46a", 0.15),
        a = [p.x, table + 0.03, p.z],
        b = [p.x - 0.12, table + 0.5, p.z],
        d = [p.x + 0.18, table + 0.88, p.z + 0.1];
      shade(S, p, 0.26);
      tube(v, p.x, p.z, table, 0.13, 0.03, dark(metal, 0.3));
      rod(v, a, b, 0.024, metal);
      rod(v, b, d, 0.024, metal);
      ball(v, b[0], b[2], b[1], 0.022, metal);
      const X = v.X(d[0]),
        Y = v.Y(d[1], d[2]),
        k = v.k,
        on = 0.75 + 0.25 * S.voice;
      g.save();
      g.translate(X, Y);
      g.rotate(-0.5);
      g.fillStyle = metal;
      g.beginPath();
      g.moveTo(-k * 0.05, -k * 0.05);
      g.lineTo(k * 0.05, -k * 0.05);
      g.lineTo(k * 0.15, k * 0.13);
      g.lineTo(-k * 0.15, k * 0.13);
      g.fill();
      g.fillStyle = light(c.warm, 0.6);
      g.beginPath();
      g.ellipse(0, k * 0.13, k * 0.145, k * 0.035, 0, 0, TAU);
      g.fill();
      g.restore();
      glow(
        g,
        c.warm,
        X + k * 0.07,
        Y + k * 0.14,
        k * 0.5,
        k * 0.4,
        0.6 * on,
        0,
      );
      pool(v, c.warm, d[0] + 0.4, d[2] + 0.75, 0.9, 0.2 * on, 0);
    },
  },
  "Gift Boxes": {
    note: "wrapped and waiting",
    fits: "",
    likes: "tall",
    draw(S, p) {
      const { v, c } = S;
      shade(S, p, 0.36);
      [
        [-0.13, 0.02, 0.27, 0.24, "#c03a35", "#f2dca2"],
        [0.16, 0.05, 0.21, 0.17, "#2f7a55", "#f4f0ea"],
        [-0.08, 0.02, 0.17, 0.13, "#e9e2d8", "#c03a35", 0.24],
      ].forEach(([dx, dz, s, h, tone, band, y = 0], j) => {
        const q = {
          x: p.x + dx,
          z: p.z + dz,
          y: table + y,
          turn: 0.3 - j * 0.35,
        };
        gift(S, q, s, h, c.see(tone, 0.1), c.see(band, 0.2));
      });
      void v;
    },
  },
};
export function gift(S, q, s, h, tone, band) {
  const { v } = S;
  const tex = keep("gift" + tone + band, () => {
    const p = surface(60, 60),
      g = p.getContext("2d");
    g.fillStyle = tone;
    g.fillRect(0, 0, 60, 60);
    g.fillStyle = band;
    g.fillRect(24, 0, 12, 60);
    return p;
  });
  box(v, q, s, s, h, {
    tex,
    color: tone,
    top: light(tone, 0.12),
    edge: fade(band, 0.6),
  });
  const y = (q.y ?? 0) + h,
    r = s * 0.2;
  for (const d of [-1, 1])
    ball(v, q.x + d * r * 0.8, q.z, y + r * 0.45, r * 0.75, band, {
      squash: 0.7,
    });
}

Object.assign(things, moreThings);
// Finds room for what was picked. Portrait has space in front, landscape beside.
export function objects(S, push) {
  const { layout, v } = S,
    k = layout.k,
    bottom = layout.panel && !layout.panel.float ? layout.panel.y : layout.H;
  const zMax = (bottom - layout.cy) / (k * 0.6) - 0.3,
    left =
      -(layout.panel?.float
        ? layout.cx - layout.panel.x - layout.panel.w
        : layout.cx) / k,
    right = (layout.W - layout.cx) / k;
  const tall = [
      [Math.max(-0.9, left + 0.34), -1.34],
      [Math.max(-0.92, left + 0.24), 1.16],
      [0.3, -1.38],
      [-0.34, -1.38],
    ],
    low = [];
  if (left < -1.55) {
    tall.unshift([Math.max(-1.75, left + 0.32), -0.7]);
    low.push([Math.max(-1.72, left + 0.25), 0.5]);
  }
  if (right > 1.75) {
    tall.splice(1, 0, [Math.min(1.86, right - 0.3), -0.55]);
    low.push([Math.min(1.82, right - 0.25), 0.55]);
  }
  if (zMax > 1.3) {
    const z = Math.min(1.68, zMax - 0.1);
    low.push([-0.5, z], [0.6, z], [0.08, z + 0.08]);
  } else low.push([-0.75, 1.42], [1.1, 1.4]);
  for (const name of S.objects) {
    const thing = things[name];
    if (!thing) continue;
    if (thing.likes === "wall") {
      S.thing ??= { x: v.X(0), y: v.Y(0.7, -1.4), wide: true };
      push(-9, () => thing.draw(S, { x: 0, z: -2 }));
      continue;
    }
    if (thing.likes === "pair") {
      for (const x of [
        Math.max(-1.62, Math.min(-1.02, left + 0.22)),
        Math.min(1.72, Math.max(1.42, right - 0.3)),
      ]) {
        const [a, b] = place(v, x, -1.42);
        S.thing ??= { x: v.X(a), y: v.Y(0, b) };
        push(b, () => lay(S, thing, name, { x: a, z: b }));
      }
      continue;
    }
    const spot =
      (thing.likes === "tall" ? tall : low).shift() ??
      tall.shift() ??
      low.shift();
    if (!spot) continue;
    const [a, b] = place(v, ...spot);
    // Thumbnails look here.
    S.thing ??= { x: v.X(a), y: v.Y(0, b) };
    push(b, () => lay(S, thing, name, { x: a, z: b }));
  }
  void clamp;
}
// The older things do not know about taps, so they are lifted as they are.
function lay(S, thing, name, p) {
  if (!S.live || thing.v) return thing.draw(S, p);
  const { v, g } = S,
    poke = S.tapped(p.x, p.z, name, 0.4),
    X = v.X(p.x),
    Y = v.Y(-0.05, p.z);
  g.save();
  if (poke) {
    g.translate(X, Y - 0.12 * poke * v.k);
    g.rotate(0.1 * poke);
    g.translate(-X, -Y);
  }
  thing.draw(S, p);
  g.restore();
  S.touch?.({ X, Y, top: Y - 0.3 * v.k, px: 0.36 * v.k }, name, p, {
    desk: true,
  });
}
