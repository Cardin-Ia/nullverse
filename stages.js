// Scenes for long breaks, made for one kind of song each. m carries the clock,
// the beat and the loudness of 32 bands. h is the visible height around y 960.
import { hash, mix, clamp, ease, halo, stamp, put } from "./glyphs.js";
const TAU = Math.PI * 2,
  white = "#fff2e9";
const wrap = (v, n) => ((v % n) + n) % n;
// Glyphs along a straight line, turned to follow it.
function row(g, ch, color, x, y, u, v, step, alpha, size = 1) {
  const d = Math.hypot(u - x, v - y),
    a = Math.atan2(v - y, u - x);
  for (let k = 0; k <= d; k += step)
    put(
      g,
      ch,
      color,
      44,
      x + Math.cos(a) * k,
      y + Math.sin(a) * k,
      typeof alpha === "function" ? alpha(k / d) : alpha,
      a,
      size,
    );
}
export const stages = {
  // ---- Electronic
  Lasers(g, m) {
    const base = 960 + m.h * 0.44,
      bar = Math.floor(m.n / 4),
      look = wrap(bar + m.seed, 3);
    for (const [s, x] of [
      [-1, 130],
      [0, 540],
      [1, 950],
    ]) {
      stamp(g, halo(m.c[s + 1]), x, base, 0.45 + 0.5 * m.hit, 0, 2.4 + m.bass);
      for (let k = 0; k < 5; k++) {
        const swing =
            look === 0
              ? Math.sin(m.pulse * Math.PI * 0.5 + k * 0.35) * 0.5
              : look === 1
                ? (wrap(m.n, 2) ? 1 : -1) * ease(m.phase * 3) * 0.3
                : Math.sin(m.t * 0.8 + s) * 0.35,
          a = -Math.PI / 2 - s * 0.32 + (k - 2) * 0.17 + swing,
          on = wrap(k + m.n + s, look === 1 ? 2 : 5) ? 0.6 : 1,
          reach = m.h * 1.02,
          v = m.band[wrap(k * 5 + (s + 1) * 2, 30)];
        row(
          g,
          "-",
          on === 1 ? white : m.c[wrap(k + s + bar, 3)],
          x + Math.cos(a) * 50,
          base + Math.sin(a) * 50,
          x + Math.cos(a) * reach,
          base + Math.sin(a) * reach,
          46,
          (p) => (1 - p * 0.65) * on * (0.55 + 0.4 * v + 0.45 * m.hit),
          1.25,
        );
      }
    }
    for (let j = 0; j < 28; j++)
      put(
        g,
        "#",
        m.c[1],
        44,
        j * 40,
        base + 40,
        0.8,
        0,
        1,
        0.5 + m.band[j] * 1.8,
      );
  },
  Horizon(g, m) {
    const y = 960 + m.h * 0.04,
      deep = m.h * 0.45,
      r = Math.min(300, m.h * 0.3) * (1 + 0.1 * m.hit + 0.08 * m.bass);
    stamp(g, halo(m.c[0]), 540, y - r * 0.5, 0.8, 0, r / 46);
    // A sun of dashes, sliced toward the horizon.
    for (let k = 0; k < 13; k++) {
      const v = 1 - k / 6.5,
        half = Math.sqrt(Math.max(0, 1 - v * v)) * r,
        sy = y - r * 0.62 - v * r;
      if (sy > y - 12) continue;
      for (let x = -half; x <= half; x += 28)
        put(
          g,
          "=",
          k < 5 ? m.c[2] : m.c[0],
          44,
          540 + x,
          sy,
          1,
          0,
          r / 300,
          (r / 300) * (1.2 - k * 0.06),
        );
    }
    // The floor comes one line closer with every beat.
    for (let k = 0; k < 9; k++) {
      const p = ((k + m.phase) / 9) ** 2.6,
        fy = y + p * deep;
      for (let j = 0; j < 16; j++)
        put(
          g,
          "-",
          m.c[1],
          44,
          j * 72,
          fy,
          0.2 + 0.8 * p + 0.2 * m.hit,
          0,
          2.5,
          0.8 + p,
        );
    }
    for (let j = -9; j <= 9; j++)
      row(
        g,
        "·",
        j % 3 ? m.c[1] : m.c[0],
        540 + j * 34,
        y,
        540 + j * 250,
        y + deep,
        44,
        (p) => 0.25 + 0.75 * p,
        1.2,
      );
    for (let j = 0; j < 28; j++)
      put(
        g,
        "|",
        white,
        44,
        j * 40,
        y - 8,
        0.75,
        0,
        0.8,
        0.15 + m.band[Math.abs(j - 14) * 2] * 1.8,
      );
  },
  Panels(g, m) {
    // A wall of lights that switches pattern every bar.
    const cols = 9,
      rows = Math.max(5, Math.floor(m.h / 128)),
      bar = Math.floor(m.n / 4),
      look = wrap(bar + m.seed, 5);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = c - 4,
          y = r - (rows - 1) / 2,
          d = Math.hypot(x, y);
        const v = [
          wrap(c + r + m.n, 2) * (1 - 0.6 * m.phase),
          clamp(1.2 - Math.abs(d - wrap(m.pulse, 4) * 2) * 0.7),
          clamp(1.2 - wrap(c + r - m.pulse * 4, 8) * 0.32),
          rows - r <= m.band[Math.abs(x) * 5] * rows + 0.5 ? 1 : 0.06,
          hash(c * 31 + r * 97 + m.n * 7) < 0.36 ? 1 - 0.5 * m.phase : 0.05,
        ][look];
        put(
          g,
          "[]{}<>#=+*"[wrap(c * 3 + r * 5 + bar, 10)],
          v > 0.93 ? white : m.c[wrap(Math.round(d) + bar, 3)],
          110,
          540 + x * 120,
          960 + y * 122,
          0.1 + 0.9 * v,
          0,
          0.75 + 0.35 * v,
        );
      }
  },
  // ---- Emotional
  Rainfall(g, m) {
    const floor = 960 + m.h * 0.27;
    stamp(g, halo(m.c[1]), 540, floor, 0.3 + 0.3 * m.bass, 0, 9, 3);
    for (let i = 0; i < 38; i++) {
      const life = 3.4 + hash(i * 7) * 2,
        clock = m.t / life + hash(i * 13),
        turn = Math.floor(clock),
        p = clock - turn,
        x = hash(i * 17 + turn * 5) * 1080,
        deep = hash(i * 23 + turn),
        y = floor + (deep - 0.25) * m.h * 0.16,
        s = 0.6 + deep * 0.7,
        fall = p / 0.62;
      if (fall < 1) {
        const at = mix(960 - m.h * 0.53, y, fall ** 1.6);
        for (let k = 0; k < 5; k++)
          put(
            g,
            k ? "|" : "'",
            k ? m.c[1] : white,
            44,
            x,
            at - k * 32 * s,
            (0.85 - k * 0.16) * ease(fall * 5),
            0,
            s,
          );
      } else {
        const grow = (p - 0.62) / 0.38;
        for (let j = 0; j < 18; j++) {
          const a = (j / 18) * TAU,
            r = (20 + grow * 135) * s;
          put(
            g,
            "~",
            m.c[i % 3 ? 1 : 2],
            32,
            x + Math.cos(a) * r,
            y + Math.sin(a) * r * 0.27,
            (1 - grow) * 0.8,
            0,
            s,
          );
        }
      }
    }
  },
  Heartline(g, m) {
    // One heartbeat for two beats of the song.
    const clock = (m.n + m.phase) / 2;
    const shape = (v) => {
      const p = wrap(v, 1),
        bump = (at, w) => Math.exp(-(((p - at) / w) ** 2));
      return (
        1.25 * bump(0.12, 0.022) -
        0.42 * bump(0.075, 0.02) -
        0.5 * bump(0.175, 0.025) +
        0.24 * bump(0.38, 0.055)
      );
    };
    const beat = Math.exp(-wrap(clock - 0.12, 1) * 4.5),
      r = Math.min(17, m.h / 82) * (1 + 0.1 * beat),
      cy = 960 - m.h * 0.13;
    stamp(g, halo(m.c[0]), 540, cy, 0.4 + 0.5 * beat, 0, r * 0.42);
    for (let ring = 0; ring < 4; ring++)
      for (let j = 0; j < 46; j++) {
        const a = (j / 46) * TAU,
          s = r * (1 - ring * 0.2),
          x = 16 * Math.sin(a) ** 3,
          y = -(
            13 * Math.cos(a) -
            5 * Math.cos(2 * a) -
            2 * Math.cos(3 * a) -
            Math.cos(4 * a)
          );
        put(
          g,
          ring ? "·" : "*",
          ring % 2 ? m.c[2] : m.c[0],
          44,
          540 + x * s,
          cy + y * s,
          (ring ? 0.6 - ring * 0.12 : 0.95) * (0.65 + 0.35 * beat),
          0,
          0.9,
        );
      }
    const high = Math.min(210, m.h * 0.13),
      y0 = 960 + m.h * 0.28;
    const trace = (j) => y0 - shape(clock - (90 - j) / 38) * high;
    for (let j = 0; j < 90; j++)
      row(
        g,
        "-",
        j > 85 ? white : m.c[1],
        j * 11.4,
        trace(j),
        (j + 1) * 11.4,
        trace(j + 1),
        15,
        (j / 90) ** 1.3,
        0.95,
      );
    stamp(g, halo(white), 1026, y0 - shape(clock) * high, 0.9, 0, 0.9);
  },
  Moonlight(g, m) {
    const r = Math.min(230, m.h * 0.2),
      cy = 960 - m.h * 0.17,
      sea = 960 + m.h * 0.12;
    stamp(g, halo(m.c[1]), 540, cy, 0.55 + 0.3 * m.bass, 0, r / 30);
    for (let y = -r; y <= r; y += 25) {
      const half = Math.sqrt(r * r - y * y);
      for (let x = -half; x <= half; x += 22) {
        const lit = clamp(0.75 + (x * 0.5 - y * 0.6) / r),
          crater = hash(Math.round(x / 60) * 7 + Math.round(y / 60) * 31) < 0.2;
        put(
          g,
          crater ? ":" : lit > 0.7 ? "#" : "=",
          lit > 0.62 ? white : m.c[1],
          32,
          540 + x,
          cy + y,
          0.25 + 0.65 * lit,
        );
      }
    }
    for (let i = 0; i < 44; i++)
      put(
        g,
        i % 5 ? "·" : "+",
        white,
        32,
        hash(i * 5) * 1080,
        960 - m.h * 0.5 + hash(i * 11) * m.h * 0.55,
        0.2 + 0.5 * Math.sin(m.t * 0.7 + i * 2) ** 2,
      );
    for (let k = 0; k < 13; k++) {
      const p = k / 12,
        y = sea + p ** 1.3 * m.h * 0.34;
      for (let j = 0; j < 23; j++) {
        const x = j * 50 + Math.sin(m.t * 0.6 + k * 1.7) * 30,
          near = Math.exp(-(((x - 540) / (r * (0.45 + p))) ** 2)),
          v = m.band[Math.min(31, k * 2)];
        put(
          g,
          near > 0.4 ? "=" : "~",
          near > 0.55 ? white : m.c[1],
          44,
          x,
          y + Math.sin(x * 0.012 + m.t * 0.9 + k) * 7,
          0.1 + near * (0.4 + 0.5 * v) * (0.6 + 0.4 * Math.sin(m.t + j + k)),
          0,
          0.8 + p * 0.5,
        );
      }
    }
  },
  // ---- Hip-Hop
  Speakers(g, m) {
    const wide = m.h < 1000,
      r = wide ? m.h * 0.36 : Math.min(320, m.h * 0.2),
      punch = m.bass * 0.55 + m.hit * 0.45;
    for (const s of [-1, 1]) {
      const x = wide ? 540 + s * 255 : 540,
        y = wide ? 960 : 960 + s * r * 1.16;
      stamp(g, halo(m.c[0]), x, y, 0.25 + 0.6 * punch, 0, r / 32);
      for (let k = 1; k <= 6; k++) {
        const d = (r * k) / 6,
          push = k < 6 ? 1 + 0.17 * punch * (1.2 - k / 6) : 1,
          n = 8 + k * 9;
        for (let j = 0; j < n; j++) {
          const a = (j / n) * TAU;
          put(
            g,
            k === 6 ? "#" : k % 2 ? "=" : "-",
            k === 6 ? m.c[1] : k === 1 ? white : m.c[k % 2 ? 0 : 2],
            44,
            x + Math.cos(a) * d * push,
            y + Math.sin(a) * d * push,
            k === 6 ? 0.9 : 0.45 + 0.5 * m.band[(k - 1) * 2],
            a + Math.PI / 2,
            0.8 + 0.3 * punch,
          );
        }
      }
      put(g, "@", white, 110, x, y, 1, 0, (r / 300) * (1 + 0.45 * punch));
      for (const c of [0, 1, 2, 3]) {
        const a = Math.PI / 4 + (c * Math.PI) / 2;
        put(
          g,
          "+",
          m.c[2],
          72,
          x + Math.cos(a) * r * 1.22,
          y + Math.sin(a) * r * 1.22,
          0.8,
        );
      }
    }
  },
  Vinyl(g, m) {
    const r = Math.min(470, m.h * 0.42);
    // The record turns, and gets scratched on the last beat of every other bar.
    const scratch =
      wrap(m.n, 8) === 7
        ? Math.sin(m.phase * TAU * 2) * 0.4 * (1 - m.phase)
        : 0;
    const spin = m.t * 2.2 + scratch;
    stamp(g, halo(m.c[0]), 540, 960, 0.35 + 0.35 * m.hit, 0, r / 40);
    for (let k = 0; k < 7; k++) {
      const d = r * (0.42 + k * 0.095),
        n = Math.round(d / 9.5);
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU + spin,
          shine = Math.abs(Math.cos(a - 0.7)) ** 14;
        put(
          g,
          "-",
          shine > 0.45 ? white : m.c[k % 2 ? 1 : 2],
          44,
          540 + Math.cos(a) * d,
          960 + Math.sin(a) * d,
          0.22 + 0.55 * shine + 0.4 * m.band[k * 4] * (j % 3 ? 0.6 : 1),
          a + Math.PI / 2,
          0.85,
        );
      }
    }
    const text = Array.from((m.words.join(" * ") + " * ").slice(0, 26));
    text.forEach((ch, j) => {
      const a = (j / text.length) * TAU + spin;
      if (ch !== " ")
        put(
          g,
          ch,
          m.c[0],
          72,
          540 + Math.cos(a) * r * 0.27,
          960 + Math.sin(a) * r * 0.27,
          1,
          a + Math.PI / 2,
          (r / 470) * 0.8,
        );
    });
    put(g, "o", white, 72, 540, 960, 1, 0, 0.8 + 0.4 * m.hit);
    const ax = 540 + r * 0.98,
      ay = 960 - r * 0.98;
    row(g, "=", white, ax, ay, 540 + r * 0.52, 960 - r * 0.36, 25, 0.9, 1);
    put(g, "#", m.c[0], 72, 540 + r * 0.52, 960 - r * 0.36, 1, 2.2);
  },
  City(g, m) {
    const floor = 960 + m.h * 0.33;
    stamp(g, halo(m.c[0]), 780, 960 - m.h * 0.22, 0.6, 0, 7);
    for (let b = 0; b < 9; b++) {
      const v = m.band[b * 3],
        tall = Math.floor(
          ((0.35 + hash(b * 19 + 3) * 0.65) * (m.h * 0.62)) / 50,
        ),
        x = 60 + b * 120;
      for (let k = 0; k < tall; k++)
        for (let c = -1; c <= 1; c++) {
          // Lights change with the beat and climb with the music.
          const on =
            hash(b * 71 + k * 13 + c * 5 + Math.floor(m.n / 2) * 3) <
            0.3 + 0.5 * (v - k / tall + 0.4);
          put(
            g,
            on ? "#" : ".",
            on ? m.c[wrap(b + k, 5) ? 2 : 0] : m.c[1],
            44,
            x + c * 32,
            floor - 40 - k * 50,
            on ? 0.7 + 0.3 * m.hit : 0.35,
          );
        }
      for (let c = -1; c <= 1; c++)
        put(g, "_", m.c[1], 44, x + c * 30, floor - 38 - tall * 50, 0.9);
      if (b % 3 === 1)
        put(g, "|", white, 72, x, floor - 70 - tall * 50, 0.4 + 0.6 * m.hit);
    }
    for (let j = 0; j < 28; j++) put(g, "=", m.c[1], 44, j * 40, floor, 0.8);
    for (let i = 0; i < 10; i++) {
      const s = i % 2 ? 1 : -1,
        x = wrap(hash(i * 3) * 1300 + s * m.t * (190 + hash(i) * 160), 1300);
      for (let k = 0; k < 5; k++)
        put(
          g,
          k ? "-" : "o",
          s > 0 ? white : m.c[0],
          44,
          x - 110 - s * k * 26,
          floor + 50 + (i % 2) * 46,
          0.95 - k * 0.2,
        );
    }
  },
  // ---- Rock
  Flames(g, m) {
    const floor = 960 + m.h * 0.47,
      rows = Math.min(21, Math.floor((m.h * 0.86) / 58)),
      noise = (x, y) => {
        const i = Math.floor(x),
          j = Math.floor(y),
          u = ease(x - i),
          v = ease(y - j),
          at = (a, b) => hash(a * 157 + b * 311 + 9);
        return mix(
          mix(at(i, j), at(i + 1, j), u),
          mix(at(i, j + 1), at(i + 1, j + 1), u),
          v,
        );
      };
    stamp(g, halo(m.c[0]), 540, floor, 0.8, 0, 14, 5 + 3 * m.hit);
    for (let c = 0; c < 28; c++) {
      const v = m.band[Math.floor(Math.abs(c - 13.5) * 2)],
        tall = rows * (0.42 + 0.42 * v + 0.16 * m.hit);
      for (let k = 0; k < rows; k++) {
        const heat =
          1 - k / tall + (noise(c * 0.34, k * 0.3 - m.t * 3.6) - 0.5) * 1.15;
        if (heat < 0.1) continue;
        put(
          g,
          heat > 0.85 ? "#" : heat > 0.6 ? "&" : heat > 0.35 ? "*" : "^",
          heat > 0.95 ? white : heat > 0.6 ? m.c[2] : m.c[0],
          72,
          c * 40 + Math.sin(m.t * 5 + k * 0.7) * k * 0.9,
          floor - k * 58,
          clamp(heat * 1.4),
          0,
          0.75,
        );
      }
    }
  },
  Strings(g, m) {
    const gap = Math.min(150, m.h * 0.135);
    for (let f = 0; f < 4; f++)
      row(
        g,
        "|",
        m.c[2],
        190 + f * 235,
        960 - gap * 3,
        190 + f * 235,
        960 + gap * 3,
        38,
        0.28,
        0.8,
      );
    for (let s = 0; s < 6; s++) {
      const age =
          wrap(m.n * 2 + Math.floor(m.phase * 2) - s, 3) + wrap(m.phase * 2, 1),
        loud = 0.25 * m.band[s * 4 + 1] + 0.75 * Math.exp(-age * 1.1),
        high = gap * 0.75 * loud,
        y0 = 960 + (s - 2.5) * gap;
      const at = (x) =>
        Math.sin((x / 1080) * Math.PI) *
        (Math.sin((x / 1080) * Math.PI * (3 + s) + m.t * 34) * 0.75 +
          Math.sin((x / 1080) * Math.PI * (7 + s) - m.t * 21) * 0.3) *
        high;
      for (let x = 0; x <= 1080; x += 19) {
        const y = at(x);
        put(
          g,
          s < 3 ? "=" : "-",
          loud > 0.62 ? white : m.c[s % 3],
          44,
          x,
          y0 + y,
          0.45 + 0.6 * loud,
          Math.atan2(at(x + 8) - y, 8) * 0.8,
          1.1,
          1.35 - s * 0.1,
        );
      }
    }
  },
  Shatter(g, m) {
    // A new blow every two beats. The glass keeps cracking until the next one.
    for (let back = 1; back >= 0; back--) {
      const id = Math.floor(m.n / 2) - back,
        age = m.n + m.phase - id * 2,
        r = (j) => hash(m.seed * 13 + id * 61 + j),
        x0 = 540 + (r(1) - 0.5) * 420,
        y0 = 960 + (r(2) - 0.5) * m.h * 0.36,
        a = back ? 1 - ease((age - 2) / 0.7) : 1,
        grow = 1 - Math.exp(-age * 5);
      if (a < 0.02) continue;
      stamp(g, halo(white), x0, y0, a * Math.exp(-age * 3), 0, 9);
      for (let c = 0; c < 13; c++) {
        let w = (c / 13) * TAU + r(3) * 5,
          x = x0,
          y = y0;
        const main = w;
        for (let k = 0; k < 24 * grow; k++) {
          if (k % 4 === 0) w = main + (r(c * 29 + k) - 0.5) * 0.95;
          x += Math.cos(w) * 40;
          y += Math.sin(w) * 40;
          put(
            g,
            "-",
            k < 5 ? white : m.c[c % 3],
            72,
            x,
            y,
            a * (1 - k / 27) * (0.75 + 0.25 * m.hit),
            w,
            0.95,
            1.3 - k * 0.03,
          );
        }
      }
      for (let i = 0; i < 26; i++) {
        const w = r(i + 90) * TAU,
          far = 110 + (1 - Math.exp(-age * 1.4)) * 620 * r(i + 130);
        put(
          g,
          "<>/\\^v"[i % 6],
          i % 3 ? m.c[i % 3] : white,
          72,
          x0 + Math.cos(w) * far,
          y0 + Math.sin(w) * far + age * age * 22,
          a * (1 - age / 3.4),
          w + age * (r(i) * 5 - 2.5),
          0.7 + r(i + 7) * 0.7,
        );
      }
    }
  },
  // ---- Pop
  Kaleidoscope(g, m) {
    const size = Math.min(1, m.h / 1150),
      turn = m.t * 0.22;
    stamp(g, halo(m.c[0]), 540, 960, 0.6 + 0.4 * m.hit, 0, 5 * size);
    for (let k = 0; k < 13; k++) {
      const v = m.band[k * 2],
        d = (70 + k * 47) * size * (1 + 0.07 * m.hit),
        a0 = 0.39 * Math.sin(m.t * 0.5 + k * 0.72),
        ch = "*+{<o=^#"[wrap(k + Math.floor(m.n / 4), 8)],
        color = m.c[wrap(k - m.n, 3)];
      for (let s = 0; s < 8; s++)
        for (const flip of [-1, 1]) {
          const a = (s / 8) * TAU + turn * (k % 2 ? 1 : -1) * 0.6 + a0 * flip;
          put(
            g,
            ch,
            v > 0.86 ? white : color,
            72,
            540 + Math.cos(a) * d,
            960 + Math.sin(a) * d,
            0.45 + 0.55 * v,
            a + Math.PI / 2,
            size * (0.55 + 0.6 * v),
          );
        }
    }
  },
  Bounce(g, m) {
    const floor = 960 + m.h * 0.3,
      n = 7;
    for (let i = 0; i < n; i++) {
      // Neighbors take turns, so something lands on every beat.
      const p = wrap(m.pulse + (i % 2), 2) / 2,
        up = 4 * p * (1 - p),
        v = m.band[i * 4],
        high =
          m.h *
          (0.36 + 0.14 * hash(i * 9 + Math.floor((m.pulse + (i % 2)) / 2))),
        land = Math.exp(-Math.min(p, 1 - p) * 26),
        x = 540 + (i - 3) * 148,
        y = floor - 46 - up * high;
      for (let k = 3; k > 0; k--) {
        const q = clamp(p - k * 0.035);
        put(
          g,
          "o",
          m.c[i % 3],
          150,
          x,
          floor - 46 - 4 * q * (1 - q) * high,
          0.22 - k * 0.05,
        );
      }
      stamp(g, halo(m.c[i % 3]), x, y, 0.5, 0, 1.6);
      put(
        g,
        "@O*&%$#"[i],
        i % 2 ? white : m.c[i % 3],
        150,
        x,
        y + land * 22,
        1,
        (p - 0.5) * 1.6,
        1 + 0.3 * land,
        1 - 0.3 * land,
      );
      for (let k = -1; k <= 1; k++)
        put(
          g,
          "=",
          m.c[i % 3],
          72,
          x + k * 42,
          floor + 30 + land * 16,
          0.5 + 0.5 * land,
          0,
          1,
          0.6 + 0.6 * v,
        );
    }
    for (let i = 0; i < 54; i++) {
      const p = wrap(hash(i * 5) + m.t * (0.09 + hash(i * 3) * 0.08), 1);
      put(
        g,
        "+*{}<>~="[i % 8],
        m.c[i % 3],
        44,
        hash(i * 11) * 1080 + Math.sin(m.t * 1.6 + i) * 34,
        960 + (p - 0.5) * m.h,
        0.75 * Math.sin(p * Math.PI),
        m.t * (1 + hash(i)) + i,
        0.95,
      );
    }
  },
  Ribbons(g, m) {
    for (let s = 0; s < 5; s++) {
      const v = m.band[s * 6 + 1];
      for (let j = 0; j <= 36; j++) {
        const u = j / 36,
          a = u * 5.5 - m.t * 1.4 + s * 1.15,
          high = m.h * (0.11 + 0.1 * v),
          y =
            960 +
            (s - 2) * m.h * 0.065 +
            Math.sin(a) * high * (0.55 + 0.45 * Math.sin(m.t * 0.6 + u * 3)),
          face = Math.cos(a * 0.9 + s),
          slope = Math.atan2(Math.cos(a) * high * 0.12, 24);
        for (let k = -1; k <= 1; k++)
          put(
            g,
            k ? "=" : "~",
            face > 0.72 ? white : m.c[s % 3],
            72,
            u * 1130 - 25,
            y + k * 30 * face,
            0.35 + 0.6 * Math.abs(face),
            slope,
            0.85,
            0.5 + 0.5 * Math.abs(face) + 0.25 * m.hit,
          );
      }
    }
  },
  // ---- Chill
  Constellation(g, m) {
    const n = 30,
      at = Array.from({ length: n }, (_, i) => [
        540 +
          (hash(i * 7 + m.seed) - 0.5) * 980 +
          Math.sin(m.t * 0.23 + i * 2.1) * 48,
        960 +
          (hash(i * 13 + m.seed) - 0.5) * m.h * 0.84 +
          Math.cos(m.t * 0.19 + i) * 42,
      ]),
      near = 250 * m.u + 60;
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const d = Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]);
        if (d < near)
          row(
            g,
            "·",
            m.c[1],
            ...at[i],
            ...at[j],
            30,
            (1 - d / near) * 0.95,
            0.95,
          );
      }
    at.forEach(([x, y], i) => {
      const v = m.band[i];
      stamp(g, halo(m.c[i % 3]), x, y, 0.3 + 0.6 * v, 0, 0.7 + 0.9 * v);
      put(
        g,
        "*+o{}"[i % 5],
        i % 3 ? white : m.c[0],
        72,
        x,
        y,
        0.65 + 0.35 * v,
        0,
        0.55 + 0.5 * v,
      );
    });
  },
  Ocean(g, m) {
    const top = 960 - m.h * 0.08;
    stamp(g, halo(m.c[2]), 540, top - m.h * 0.08, 0.8, 0, 8 + m.bass);
    for (let k = 0; k < 12; k++) {
      const p = k / 11,
        y = top + p ** 1.25 * m.h * 0.52,
        s = 0.75 + p * 0.95,
        v = m.band[Math.min(31, k * 2 + 1)];
      for (let x = -40; x <= 1120; x += 38 * s) {
        const a = x * (0.0105 - p * 0.0045) + m.t * (0.35 + p * 0.5) + k * 1.9,
          w = Math.sin(a) + 0.4 * Math.sin(a * 2.3 + k);
        put(
          g,
          w > 0.95 ? "^" : w > -0.3 ? "~" : "-",
          w > 1 ? white : m.c[k % 4 === 3 ? 2 : k % 2 ? 1 : 0],
          44,
          x,
          y - w * (8 + 24 * p) * (0.6 + 0.9 * v),
          0.3 + 0.45 * p + 0.2 * w,
          Math.cos(a) * -0.18,
          s * 1.15,
        );
      }
    }
  },
  Orbits(g, m) {
    const size = m.u;
    stamp(g, halo(m.c[0]), 540, 960, 0.9, 0, (4 + 2 * m.bass) * size);
    put(g, "{}", white, 150, 540, 960, 0.95, 0, size * (0.75 + 0.15 * m.bass));
    for (let k = 0; k < 6; k++) {
      const r = (170 + k * 72) * size,
        flat = 0.5 + 0.42 * Math.sin(m.t * 0.13 + k * 0.5),
        lean = m.t * 0.05 + k * 0.52,
        head = (m.t * (1.1 - k * 0.12) + k * 1.9) * (k % 2 ? -1 : 1),
        v = m.band[k * 4 + 1];
      for (let j = 0; j < 40; j++) {
        const a = head - (j / 40) * TAU * (k % 2 ? -1 : 1),
          x = Math.cos(a) * r,
          y = Math.sin(a) * r * flat;
        put(
          g,
          j ? (j < 12 ? "=" : "·") : "@",
          j ? m.c[k % 3] : white,
          j ? 44 : 72,
          540 + x * Math.cos(lean) - y * Math.sin(lean),
          960 + x * Math.sin(lean) + y * Math.cos(lean),
          j ? Math.max(0.5, 1 - j * 0.035) * (0.75 + 0.25 * v) : 1,
          0,
          j ? 1 - Math.min(0.45, j * 0.03) : 0.8 + 0.4 * v,
        );
      }
    }
  },
};
