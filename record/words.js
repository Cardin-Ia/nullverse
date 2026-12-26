// The lyrics around the record: a code editor that types along, clean captions,
// words standing in the scene, or none. Also where the record sits in each
// picture format.
import { typed } from "../scene.js";
import { styles } from "../syntax.js";
import {
  TAU,
  blend,
  clamp,
  dark,
  ease,
  fade,
  glow,
  hash,
  keep,
  light,
  mix,
  poly,
  settle,
  surface,
} from "./space.js";
import { triggers } from "./triggers.js";
import { board } from "./pieces.js";

export const lyricModes = {
  Code: "an editor that types along",
  Captions: "one clean line at a time",
  Scene: "words stand in the scene",
  Hidden: "only the picture",
};
// The first two are made for this scene. The others are the Studio's own.
export const codeStyles = ["Docstrings", ...styles, "Mixed"];

// ---- Framing
export function layoutFor(mode, W, H, want = {}) {
  const wide = W > H * 1.12,
    code = mode === "Code",
    u = Math.min(W, H) / 1080;
  let x0 = 0,
    width = W,
    height = H,
    panel = null,
    size = 1;
  if (code && wide) {
    // Beside each other, so neither gets small.
    const pw = W * 0.36,
      ph = H * 0.72;
    panel = { x: W * 0.032, y: (H - ph) / 2, w: pw, h: ph, float: true };
    x0 = pw * 0.84;
    width = W - x0;
  } else if (code) {
    const ph = H * (H / W > 1.5 ? 0.31 : H / W > 1.1 ? 0.27 : 0.25);
    panel = { x: 0, y: H - ph, w: W, h: ph };
    height = H - ph;
  } else if (mode === "Captions") height = H * (wide ? 0.9 : 0.86);
  if (!code) size = wide ? 1 : 1.05;
  const k = Math.min(
      width * 0.405 * size,
      height * (wide || !code ? 0.45 : 0.475),
    ),
    spare = height - 2.06 * k,
    cx = x0 + width * (wide ? 0.47 : 0.445 + (size > 1 ? 0.012 : 0)),
    cy =
      1.17 * k +
      spare *
        (mode === "Hidden" || mode === "Scene"
          ? 0.6
          : code && !wide
            ? 0.7
            : 0.56);
  return {
    W,
    H,
    k,
    cx,
    cy,
    mx: x0 + width / 2,
    my: height * 0.52,
    panel,
    wide,
    u,
    mode,
    want,
  };
}

// ---- The program the song writes
const ends = {
  Python: "py",
  JavaScript: "js",
  TypeScript: "ts",
  Ruby: "rb",
  Java: "java",
  C: "c",
  HTML: "html",
  Assembly: "asm",
};
export function fileName(title, lang) {
  const base = (title || "untitled")
    .replace(/\.(mp3|m4a|wav|aac|flac|ogg|mp4)$/i, "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "_")
    .replace(/^_+|_+$/g, "");
  return (
    (Array.from(base).slice(0, 26).join("").replace(/_+$/, "") || "untitled") +
    "." +
    (ends[lang] ?? "py")
  );
}
const dash = { Python: "# ", Ruby: "# ", Assembly: "; ", HTML: "<!-- " };
const remark = (lang, s) =>
  (dash[lang] ?? "// ") + s + (lang === "HTML" ? " -->" : "");
// A header for each part of the song.
function opening(lang, name) {
  const camel = name.replace(/_(\w)/g, (_, a) => a.toUpperCase());
  return {
    Python: [
      ["key", "def "],
      ["fn", name],
      ["op", "(t):"],
    ],
    Ruby: [
      ["key", "def "],
      ["fn", name],
      ["op", "(t)"],
    ],
    JavaScript: [
      ["key", "function "],
      ["fn", camel],
      ["op", "(t) {"],
    ],
    TypeScript: [
      ["key", "function "],
      ["fn", camel],
      ["op", "(t: "],
      ["num", "Time"],
      ["op", ") {"],
    ],
    Java: [
      ["key", "void "],
      ["fn", camel],
      ["op", "("],
      ["key", "float "],
      ["op", "t) {"],
    ],
    C: [
      ["key", "void "],
      ["fn", name],
      ["op", "("],
      ["key", "float "],
      ["op", "t) {"],
    ],
    HTML: [
      ["key", "<section "],
      ["op", "id="],
      ["doc", '"' + name + '"'],
      ["key", ">"],
    ],
    Assembly: [
      ["fn", name],
      ["op", ":"],
    ],
  }[lang];
}
const pad = { Assembly: "  " };
// "rain.start(0.8)" as colored pieces, in the grammar of each language.
function order(lang, s) {
  // Only Python writes its truths with a capital.
  if (lang !== "Python")
    s = s.replace(/\b(True|False)\b/g, (v) => v.toLowerCase());
  if (lang === "HTML")
    return [
      ["key", "<!-- "],
      ["com", s],
      ["key", " -->"],
    ];
  if (lang === "Assembly") {
    const [, a, b, c] = s.match(/^(\w+)\.(\w+)(?: = |\()?([^)]*)/) ?? [
      ,
      "call",
      s,
      "",
    ];
    return [
      ["key", "call "],
      ["fn", a + "_" + b],
      ["op", c ? ", " : ""],
      ["num", c],
    ];
  }
  const out = [];
  for (const m of s.matchAll(
    /([a-z_]\w*)(?=\()|(\d+\.?\d*|True|False)|([a-z_]\w*)|(\s+|[^\w\s]+)/gi,
  ))
    out.push(
      m[1]
        ? ["fn", m[1]]
        : m[2]
          ? ["num", m[2]]
          : m[3]
            ? ["txt", m[3]]
            : ["op", m[4]],
    );
  if (lang !== "Python" && lang !== "Ruby") out.push(["op", ";"]);
  return out;
}
const made = new Map();
function program(S, state, cols) {
  const { song, set } = S,
    { record } = state,
    lang = ends[record.lang] ? record.lang : "Python",
    style = record.style ?? "Docstrings";
  const key = [song.key, set.name, lang, style, cols, S.pick.weather].join("|");
  let doc = made.get(key);
  if (doc) return doc;
  const rows = [],
    hero = set.hand ?? "car",
    tab = pad[lang] ?? "    ";
  // Long lines go on below, a little further in.
  const add = (t, pieces, by, extra = {}) => {
    const line = [];
    let used = 0;
    const flush = () =>
      rows.push({ t, pieces: line.splice(0), by, ...extra, from: rows.length });
    for (const [tone, s] of pieces) {
      for (const bit of s.match(/\s+|\S+/gu) ?? []) {
        const n = Array.from(bit).length;
        if (used + n > cols && used > 6 && bit.trim()) {
          flush();
          line.push(["op", tab + "  "]);
          used = tab.length + 2;
        }
        line.push([tone, bit]);
        used += n;
      }
    }
    flush();
  };
  const plain = (t, pieces) => {
    const n = pieces.reduce((a, [, s]) => a + s.length, 0);
    add(t, pieces, null, { quick: clamp(n * 0.018, 0.12, 0.5) });
  };
  const names = {};
  let part = null,
    said = 0;
  const enter = (p, t) => {
    if (p === part) return;
    if (part)
      plain(t - 0.12, [
        [
          "op",
          lang === "HTML"
            ? "</section>"
            : lang === "Ruby"
              ? "end"
              : /Python|Assembly/.test(lang)
                ? ""
                : "}",
        ],
      ]);
    part = p;
    names[p.type] = (names[p.type] ?? 0) + 1;
    const n = names[p.type];
    plain(
      t - 0.08,
      opening(lang, p.type + (n > 1 || p.type === "verse" ? "_" + n : "")),
    );
    said = 0;
  };
  const num = (v) => (Math.round(v * 100) / 100).toString();
  // What the engine is doing when nobody sings.
  const chores = [
    (t) => hero + ".speed = " + num(0.4 + 1.5 * song.energy(t)),
    (t) => "windows.lit = " + num(0.2 + 0.7 * song.partLevel(t)),
    () =>
      "groove.turn(beats=" +
      ({ "16 beats": 16, "64 beats": 64 }[record.spin] ?? 32) +
      ")",
    (t) =>
      (set.verbs ?? ["street.wake"])[
        Math.floor(hash(t * 10) * (set.verbs?.length ?? 1))
      ] +
      "(" +
      num(song.trip(t)) +
      ")",
    (t) => "kick.push(" + num(0.3 + 0.6 * song.partLevel(t)) + ")",
    () => "arm.track(t)",
    (t) => "sky.glow = " + num(0.5 + 0.5 * song.partLevel(t)),
  ];
  let chore = 0;
  const fill = (a, b) => {
    const step =
      song.beat * Math.max(4, 2 ** Math.round(Math.log2(2.6 / song.beat)));
    for (
      let t = a + step * 0.5;
      t < b - step * 0.4 && rows.length < 1200;
      t += step
    ) {
      enter(song.partAt(t), t);
      plain(t, [
        ["op", tab],
        ...order(lang, chores[(chore++ * 3 + 1) % chores.length](t)),
      ]);
    }
  };
  if (lang === "Python")
    plain(0.25 * song.short, [
      ["key", "import "],
      ["txt", "record"],
    ]);
  else
    plain(0.25 * song.short, [
      ["com", remark(lang, "a record that plays itself")],
    ]);
  if (lang === "Python") {
    plain(1.3 * song.short, [
      ["key", "from "],
      ["txt", "record "],
      ["key", "import "],
      ["txt", hero + ", home"],
    ]);
    plain(2.1 * song.short, [["op", ""]]);
  }
  const sung = state.cues.filter((q) => q.text.trim() && q.t < song.duration);
  let last = song.depart;
  const byLine = {};
  for (const a of song.acts.all) (byLine[a.line] ??= []).push(a);
  sung.forEach((q, n) => {
    if (q.t - last > 6) fill(last, q.t - 0.5);
    enter(song.partAt(q.t + 0.05), q.t);
    const i = state.cues.indexOf(q),
      end = sung[n + 1]?.t ?? song.duration;
    let line = q,
      tone = null;
    if (style === "Docstrings") {
      // Mostly docstrings, now and then a remark.
      const quiet = said % 3 === 2;
      tone = quiet ? "com" : "doc";
      const [a, b] = quiet
        ? [remark(lang, "").replace(/ -->$/, ""), lang === "HTML" ? " -->" : ""]
        : lang === "Python"
          ? ['"""', '"""']
          : lang === "HTML"
            ? ["<p>", "</p>"]
            : /Ruby|Assembly/.test(lang)
              ? [dash[lang], ""]
              : ["/** ", " */"];
      line = { ...q, code: tab + a + "{words}" + b };
    }
    said++;
    const whole = typed(
      line,
      1e9,
      1e9,
      lang,
      style === "Docstrings" ? "Calls" : style,
      i,
    );
    const parts = whole.parts.filter(([, s]) => s);
    const text = [];
    let row = [];
    for (const [role, s] of parts)
      s.split("\n").forEach((v, j) => {
        if (j) (text.push(row), (row = []));
        if (v) row.push([tone ?? ["fn", "num", "doc", "op"][role], v]);
      });
    text.push(row);
    const indent =
      style === "Docstrings" || text[0]?.[0]?.[1]?.startsWith(tab)
        ? []
        : [["op", tab]];
    let offset = 0;
    text.forEach((r) => {
      const n0 = r.reduce((a, [, s]) => a + Array.from(s).length, 0);
      add(q.t, [...indent, ...r], {
        q: line,
        end,
        lang,
        style: style === "Docstrings" ? "Calls" : style,
        i,
        offset,
        indent: indent.length ? tab.length : 0,
      });
      offset += n0;
    });
    const acts = byLine[i]?.filter((a) => triggers[a.name].code) ?? [];
    if (acts[0]) {
      const at = Math.min(
        Math.max(acts[0].t + 0.25, (q.words?.at(-1)?.end ?? q.t + 1) - 0.1),
        end - 0.25,
      );
      plain(Math.max(q.t + 0.3, at), [
        ["op", tab],
        ...order(lang, triggers[acts[0].name].code.replaceAll("{hero}", hero)),
      ]);
    }
    last = q.words?.at(-1)?.end ?? q.t + 2;
  });
  if (song.arrive - last > 6) fill(last, song.arrive - 1);
  plain(Math.max(last + 0.2, song.arrive), [
    ["op", tab],
    ["key", "return "],
    ["txt", "home"],
  ]);
  // Time never runs backwards down the page.
  for (let j = 1; j < rows.length; j++)
    rows[j].t = Math.max(rows[j].t, rows[j - 1].t);
  // How far into its line each wrapped row starts.
  let group = null,
    n = 0;
  for (const r of rows) {
    if (r.by !== group || !r.by) ((group = r.by), (n = 0));
    r.skip = n;
    r.size = r.pieces.reduce((a, [, s]) => a + Array.from(s).length, 0);
    r.lead = n ? tab.length + 2 : 0;
    n += r.size - r.lead;
  }
  if (made.size > 12) made.delete(made.keys().next().value);
  made.set(key, (doc = rows));
  return doc;
}
// How many letters of a row are out by now.
function typedBy(r, t) {
  if (t < r.t) return 0;
  if (!r.by)
    return (
      Math.floor(r.size * clamp((t - r.t) / r.quick)) || (t >= r.t ? 1 : 0)
    );
  const { q, end, lang, style, i, offset, indent } = r.by;
  const { parts } = typed(q, t, end, lang, style, i);
  const n = Array.from(
    parts
      .map((p) => p[1])
      .join("")
      .replace(/\n/g, ""),
  ).length;
  return Math.min(r.size, Math.max(0, n - offset + indent - r.skip + r.lead));
}
function paletteOf(S) {
  const { c } = S;
  return keep("editor" + c.key, () => ({
    key: blend("#9a92f5", c.a, 0.18),
    fn: blend("#7eaefc", c.b, 0.15),
    doc: "#d5dd9c",
    num: "#e2926b",
    com: "#8d8a9c",
    txt: "#d9d6e6",
    op: "#b7b3c8",
    back: blend("#0a0911", c.wall, 0.16 * c.night),
    bar: blend("#12101b", c.wall, 0.22 * c.night),
    live: fade(blend("#6a5cd8", c.a, 0.25), 0.24),
    line: "#55516a",
  }));
}
function editor(S, state) {
  const { g, layout, t } = S,
    { panel: p } = layout,
    tone = paletteOf(S);
  const size = p.float ? p.w * 0.0345 : p.w * 0.0268,
    row = size * 1.52,
    adv = size * 0.6,
    bar = size * 2.5,
    gutter = size * 3.1,
    left = p.float ? size * 0.7 : -size * 0.2;
  const cols = Math.max(
      18,
      Math.floor((p.w - left - gutter - size * 0.6) / adv),
    ),
    rows = program(S, state, cols);
  g.save();
  g.textBaseline = "middle";
  g.textAlign = "left";
  if (p.float) {
    g.globalAlpha = 0.55;
    g.drawImage(
      softShadow(),
      p.x - p.w * 0.2,
      p.y - p.h * 0.1,
      p.w * 1.4,
      p.h * 1.28,
    );
    g.globalAlpha = 1;
    g.beginPath();
    g.roundRect(p.x, p.y, p.w, p.h, size * 0.7);
    g.save();
    g.clip();
  } else {
    // The desk fades into the page.
    const m = g.createLinearGradient(0, p.y - row * 1.6, 0, p.y);
    m.addColorStop(0, fade(tone.bar, 0));
    m.addColorStop(1, fade(tone.bar, 0.75));
    g.fillStyle = m;
    g.fillRect(p.x, p.y - row * 1.6, p.w, row * 1.6 + 1);
    g.save();
    g.beginPath();
    g.rect(p.x, p.y, p.w, p.h + 2);
    g.clip();
  }
  g.fillStyle = p.float ? fade(tone.back, 0.93) : tone.back;
  g.fillRect(p.x, p.y, p.w, p.h + 2);
  g.fillStyle = tone.bar;
  g.fillRect(p.x, p.y, p.w, bar);
  g.fillStyle = "#ffffff10";
  g.fillRect(p.x, p.y + bar, p.w, Math.max(1, size * 0.06));
  const by = p.y + bar * 0.52,
    dx = p.x + size * (p.float ? 1.3 : 1.15);
  for (const [j, k] of ["#ff5f57", "#febc2e", "#28c840"].entries()) {
    g.fillStyle = k;
    g.beginPath();
    g.arc(dx + j * size * 1.02, by, size * 0.32, 0, TAU);
    g.fill();
  }
  g.font = "500 " + size.toFixed(2) + 'px "IBM Plex Mono"';
  // Counts the same in the preview and the video.
  const fps =
      (29.9 + 0.1 * (hash(Math.floor(t / 2.7)) > 0.35)).toFixed(1) + " fps",
    right = p.x + p.w - size * 1.1;
  g.textAlign = "right";
  g.fillStyle = "#77738a";
  g.fillText(fps, right, by);
  const fw = adv * (fps.length + 1.6);
  g.fillStyle = "#9b98ab";
  g.fillText("running", right - fw, by);
  g.fillStyle = "#4bd07a";
  g.globalAlpha = 0.65 + 0.35 * Math.cos(Math.PI * S.beat) ** 2;
  g.beginPath();
  g.arc(right - fw - adv * 8.2, by, size * 0.22, 0, TAU);
  g.fill();
  g.globalAlpha = 1;
  g.textAlign = "left";
  g.fillStyle = "#c9c6d6";
  const room = right - fw - adv * 9.5 - (dx + size * 3.4);
  let name = fileName(state.title, state.record.lang ?? "Python");
  const most = Math.floor(room / adv);
  if (name.length > most)
    name =
      name.slice(0, Math.max(4, most - 4)) +
      "…" +
      name.slice(name.lastIndexOf("."));
  g.fillText(name, dx + size * 3.4, by);
  // ---- The page
  g.beginPath();
  g.rect(p.x, p.y + bar + 1, p.w, p.h - bar);
  g.clip();
  let now = -1;
  for (let lo = 0, hi = rows.length; lo < hi;) {
    const m = (lo + hi) >> 1;
    if (rows[m].t <= t) ((now = m), (lo = m + 1));
    else hi = m;
  }
  // Wrapped lines share a start. The one being typed is the live one.
  let live = now;
  while (
    live > 0 &&
    rows[live].by &&
    rows[live].by === rows[live - 1].by &&
    typedBy(rows[live], t) <= rows[live].lead
  )
    live--;
  const first = p.y + bar + row * 0.95,
    visible = (p.h - bar) / row,
    keepAt = Math.max(2, Math.floor(visible * 0.5));
  // Roll one row at a time, quickly, whatever else happens.
  const at = rows[Math.max(0, now)]?.t ?? 0;
  let batch = now;
  while (batch > 0 && at - rows[batch - 1].t < 0.02) batch--;
  const scroll = Math.max(
    0,
    mix(batch - 1, now, ease((t - at) / 0.3)) - keepAt,
  );
  const X = p.x + left + gutter;
  for (
    let j = Math.max(0, Math.floor(scroll) - 1);
    j < Math.min(rows.length, scroll + visible + 2);
    j++
  ) {
    const r = rows[j],
      y = first + (j - scroll) * row,
      ahead = j > live;
    if (j === live) {
      g.fillStyle = tone.live;
      g.fillRect(p.x, y - row / 2, p.w, row);
    }
    g.globalAlpha = j === live ? 0.95 : 0.42;
    g.fillStyle = j === live ? "#b9b4d8" : tone.line;
    g.textAlign = "right";
    g.fillText(j + 1, X - size * 0.95, y);
    g.textAlign = "left";
    const out = ahead
      ? 0
      : j < live && (!r.by || rows[live].by !== r.by)
        ? r.size
        : typedBy(r, t);
    let n = 0,
      x = X;
    const past = 1 - 0.36 * clamp((live - j) / 6);
    for (const [kind, s] of r.pieces) {
      const chars = Array.from(s),
        shown = Math.min(chars.length, Math.max(0, out - n)),
        w = chars.length * adv;
      if (s.trim()) {
        g.fillStyle = tone[kind];
        if (shown > 0) {
          g.globalAlpha = (kind === "op" ? 0.85 : 1) * past;
          g.fillText(
            shown === chars.length ? s : chars.slice(0, shown).join(""),
            x,
            y,
          );
        }
        if (shown < chars.length) {
          // What comes next waits in the dark.
          g.globalAlpha = 0.2 * clamp(1.25 - (j - live) / 7);
          g.fillText(chars.slice(shown).join(""), x + shown * adv, y);
        }
      }
      n += chars.length;
      x += w;
    }
    if (j === live) {
      const on = out < r.size || Math.floor(t * 2.2) % 2 === 0;
      if (on) {
        g.globalAlpha = 1;
        g.fillStyle = S.c.a;
        g.fillRect(
          X + out * adv + adv * 0.1,
          y - size * 0.58,
          Math.max(1.5, size * 0.13),
          size * 1.12,
        );
      }
    }
  }
  g.globalAlpha = 1;
  const foot = g.createLinearGradient(0, p.y + p.h - row * 1.4, 0, p.y + p.h);
  foot.addColorStop(0, fade(tone.back, 0));
  foot.addColorStop(1, fade(tone.back, 0.9));
  g.fillStyle = foot;
  g.fillRect(p.x, p.y + p.h - row * 1.4, p.w, row * 1.4 + 2);
  g.restore();
  if (p.float) {
    g.strokeStyle = "#ffffff1f";
    g.lineWidth = Math.max(1, size * 0.06);
    g.beginPath();
    g.roundRect(p.x, p.y, p.w, p.h, size * 0.7);
    g.stroke();
  }
  g.restore();
}
const softShadow = () =>
  keep("panelshade", () => {
    const q = surface(128, 128),
      p = q.getContext("2d"),
      m = p.createRadialGradient(64, 64, 20, 64, 64, 64);
    m.addColorStop(0, "#000000ff");
    m.addColorStop(1, "#00000000");
    p.fillStyle = m;
    p.fillRect(0, 0, 128, 128);
    return q;
  });

// ---- Captions
function lineAt(state, t) {
  const { cues } = state;
  const i = cues.findLastIndex((q) => q.t <= t + 0.06);
  if (i < 0 || !cues[i].text.trim()) return null;
  const q = cues[i],
    end = cues[i + 1]?.t ?? state.duration,
    last = q.words?.at(-1)?.end ?? end;
  return { q, i, end: Math.min(end, last + 1.6) };
}
// Words set in balanced rows that fit.
function setRows(g, words, room, most) {
  const width = (a, b) => g.measureText(words.slice(a, b).join(" ")).width;
  for (let n = 1; n <= most; n++) {
    const rows = [],
      goal = width(0, words.length) / n;
    for (let a = 0; a < words.length;) {
      let b = a + 1;
      while (
        b < words.length &&
        (rows.length === n - 1 || width(a, b + 1) <= goal * 1.06)
      )
        b++;
      rows.push([a, b]);
      a = b;
    }
    if (rows.every(([a, b]) => width(a, b) <= room)) return rows;
  }
  return null;
}
function captions(S, state) {
  const { g, t, W, H, layout, c } = S,
    line = lineAt(state, t);
  if (!line) return;
  const { q, end } = line,
    words = q.text.match(/\S+/gu) ?? [],
    show = ease((t - q.t + 0.06) / 0.22) * (1 - ease((t - end + 0.25) / 0.25));
  if (show <= 0) return;
  const room = W * (layout.wide ? 0.62 : 0.86);
  let size = Math.min(W * 0.062, H * 0.062),
    rows;
  for (; ; size *= 0.92) {
    g.font = "700 " + size.toFixed(1) + 'px "Space Grotesk"';
    rows = setRows(g, words, room, 2);
    if (rows || size < H * 0.02) break;
  }
  rows ??= [[0, words.length]];
  const step = size * 1.2,
    base =
      H * (layout.wide ? 0.93 : 0.915) -
      (rows.length - 1) * step +
      (1 - show) * size * 0.25;
  g.save();
  const m = g.createLinearGradient(0, base - size * 3.2, 0, H);
  m.addColorStop(0, "#04030a00");
  m.addColorStop(1, "#04030ad9");
  g.globalAlpha = show;
  g.fillStyle = m;
  g.fillRect(0, base - size * 3.2, W, H);
  g.textBaseline = "alphabetic";
  g.textAlign = "left";
  g.shadowColor = "#000000cc";
  g.shadowBlur = size * 0.3;
  const gap = g.measureText(" ").width;
  rows.forEach(([a, b], r) => {
    const w = g.measureText(words.slice(a, b).join(" ")).width;
    let x = W / 2 - w / 2;
    for (let j = a; j < b; j++) {
      const at = q.words?.[j],
        on = at ? clamp((t - at.start) / 0.12) : 1,
        hot = at ? on * (1 - ease((t - at.end) / 0.5)) : 0;
      g.globalAlpha = show * mix(0.36, 1, on);
      g.fillStyle = blend("#ffffff", light(c.a, 0.25), hot);
      g.fillText(words[j], x, base + r * step - size * 0.06 * hot);
      x += g.measureText(words[j]).width + gap;
    }
  });
  g.restore();
}

// ---- Words in the scene: one big sign behind the record and small ones that
// stand up on it where the traveller is.
export function signsIn(S, push, state) {
  if (S.layout.mode !== "Scene") return;
  const { t, c } = S,
    line = lineAt(state, t);
  push(-1.16, () => billboard(S, line, state));
  for (
    let i = Math.max(0, (line?.i ?? state.cues.length - 1) - 3);
    i < state.cues.length;
    i++
  ) {
    const q = state.cues[i];
    if (q.t > t) break;
    const words = q.text.match(/\S+/gu) ?? [];
    // The strongest word of the line: the longest one that is really a word.
    let best = -1;
    words.forEach((w, j) => {
      const n = w.replace(/[^\p{L}\p{N}]/gu, "").length;
      if (n > 3 && n < 11 && n > (best < 0 ? 0 : words[best].length)) best = j;
    });
    if (best < 0) continue;
    const at = q.words?.[best]?.start ?? q.t,
      age = t - at;
    if (age < 0 || age > 9) continue;
    const s = clamp(S.song.trip(at) + 0.02),
      p = S.way.at(s),
      side = i % 2 ? -1 : 1,
      r = Math.min(0.93, Math.max(0.33, p.r + side * 0.13)),
      spot = S.polar(r, p.a),
      up = settle(age / 0.7) * (1 - ease((age - 8) / 1)),
      text = words[best]
        .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
        .toUpperCase();
    push(spot.z + 0.01, () => {
      const y = 0.17 * up,
        tone = [c.a, c.b, c.warm][i % 3];
      poly(
        S.v,
        [
          [spot.x, 0, spot.z],
          [spot.x, y, spot.z],
        ],
        null,
        c.see("#5a5568"),
        0.006,
      );
      board(S, spot.x, spot.z, y, text, tone, 0.034 * up, 0.7 + 0.4 * S.kick);
    });
  }
}
function billboard(S, line, state) {
  const { g, v, c, t } = S,
    k = v.k,
    x0 = -0.93,
    x1 = 0.72,
    X0 = v.X(x0),
    w = (x1 - x0) * k,
    h = 0.5 * k * v.cp * 1.25,
    foot = v.Y(-0.05, -1.14),
    y = foot - h - 0.13 * k;
  g.save();
  g.fillStyle = dark(c.trim, 0.72);
  for (const x of [0.18, 0.82])
    g.fillRect(
      X0 + w * x - k * 0.014,
      y + h * 0.9,
      k * 0.028,
      foot - y - h * 0.9,
    );
  g.fillStyle = "#07060ce6";
  g.beginPath();
  g.roundRect(X0, y, w, h, k * 0.035);
  g.fill();
  const on = 0.75 + 0.25 * S.kick;
  g.strokeStyle = fade(c.a, on);
  g.lineWidth = Math.max(1.5, k * 0.011);
  g.stroke();
  g.globalAlpha = 0.5;
  g.strokeStyle = light(c.a, 0.6);
  g.lineWidth = Math.max(1, k * 0.0035);
  g.stroke();
  g.globalAlpha = 1;
  glow(
    g,
    c.a,
    X0 + w / 2,
    y + h / 2,
    w * 0.85,
    h * 1.4,
    0.3 + 0.18 * S.kick,
    0,
  );
  // Bulbs run round the frame with the beat.
  for (let j = 0; j < 30; j++) {
    const u = (j + 0.5) / 30,
      lit = (j + Math.floor(S.beat * 2)) % 3 === 0;
    g.fillStyle = lit ? light(c.warm, 0.6) : fade(c.warm, 0.28);
    for (const yy of [y - k * 0.016, y + h + k * 0.016]) {
      g.beginPath();
      g.arc(X0 + u * w, yy, k * 0.0075, 0, TAU);
      g.fill();
    }
  }
  const text = line ? line.q.text : state.title || S.set.name,
    words = text.match(/\S+/gu) ?? [];
  let size = h * 0.34,
    rows;
  for (; ; size *= 0.92) {
    g.font = "600 " + size.toFixed(1) + 'px "IBM Plex Mono"';
    rows = setRows(g, words, w * 0.9, size > h * 0.24 ? 2 : 3);
    if (rows || size < h * 0.08) break;
  }
  rows ??= [[0, words.length]];
  g.textAlign = "left";
  g.textBaseline = "middle";
  const step = size * 1.18,
    gap = g.measureText(" ").width;
  rows.forEach(([a, b], r) => {
    const wide = g.measureText(words.slice(a, b).join(" ")).width;
    let x = X0 + w / 2 - wide / 2;
    const Y = y + h / 2 + (r - (rows.length - 1) / 2) * step;
    for (let j = a; j < b; j++) {
      const at = line?.q.words?.[j],
        lit = !line ? 1 : at ? clamp((t - at.start) / 0.1) : 1,
        // A tube takes a moment to catch.
        flick =
          lit && at && t - at.start < 0.22
            ? 0.55 + 0.45 * (Math.floor(t * 40) % 2)
            : 1,
        tone = j % 3 === 2 ? c.b : r % 2 ? c.warm : c.a;
      g.globalAlpha = 0.14 + 0.86 * lit * flick * on;
      g.shadowColor = tone;
      g.shadowBlur = lit * size * 0.45;
      g.fillStyle = lit ? light(tone, 0.55) : tone;
      g.fillText(words[j], x, Y);
      x += g.measureText(words[j]).width + gap;
    }
  });
  g.restore();
}

// ---- Song name, cover and the maker's mark
function card(S, state) {
  const { g, W, layout, picture } = S,
    { record } = state,
    name = record.title
      ? state.title.replace(/\.(mp3|m4a|wav|aac|flac|ogg|mp4)$/i, "")
      : "",
    art = record.cover ? picture : null;
  if (!name && !art) return;
  const u = layout.u,
    s = 118 * u,
    x = layout.wide && layout.panel ? layout.panel.x : 48 * u,
    y = layout.wide && layout.panel ? 0 : 52 * u;
  const top =
    layout.wide && layout.panel
      ? Math.max(18 * u, layout.panel.y - s - 22 * u)
      : y;
  g.save();
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.shadowColor = "#000000b0";
  g.shadowBlur = 20 * u;
  let at = x;
  if (art) {
    const q = Math.min(art.width, art.height);
    g.save();
    g.beginPath();
    g.roundRect(x, top, s, s, 13 * u);
    g.fillStyle = "#000";
    g.fill();
    g.clip();
    g.shadowBlur = 0;
    g.drawImage(
      art,
      (art.width - q) / 2,
      (art.height - q) / 2,
      q,
      q,
      x,
      top,
      s,
      s,
    );
    g.restore();
    at += s + 26 * u;
  }
  if (name) {
    let size = 44 * u;
    const room = Math.min(W * 0.9, layout.wide ? W * 0.45 : W) - at;
    g.font = "700 " + size + 'px "Space Grotesk"';
    const w = g.measureText(name).width;
    if (w > room) size = Math.max(size * 0.6, (size * room) / w);
    g.font = "700 " + size + 'px "Space Grotesk"';
    g.fillStyle = "#ffffff";
    let text = name;
    while (text.length > 4 && g.measureText(text).width > room)
      text = text.slice(0, -2).trimEnd() + "…";
    g.fillText(text, at, top + (art ? s * 0.38 : size * 0.6));
    g.font = "500 " + 23 * u + 'px "IBM Plex Mono"';
    g.fillStyle = light(S.c.a, 0.35);
    g.fillText(
      "side A · " + S.set.name.toLowerCase(),
      at,
      top + (art ? s * 0.38 : size * 0.6) + size * 0.86,
    );
  }
  g.restore();
}
function mark(S) {
  const { g, W, H, layout } = S,
    u = layout.u,
    y =
      layout.panel && !layout.panel.float
        ? layout.panel.y - 62 * u
        : H - 74 * u;
  g.save();
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.shadowColor = "#000000a0";
  g.shadowBlur = 12 * u;
  const x = W - 128 * u;
  g.font = "500 " + 25 * u + 'px "IBM Plex Mono"';
  g.fillStyle = "#ffffffb8";
  g.fillText("Nullverse", x, y);
  g.font = "500 " + 17 * u + 'px "IBM Plex Mono"';
  g.fillText("by Cardin Ia", x, y + 25 * u);
  g.restore();
}
export function lyricsOver(S, state) {
  if (S.layout.panel) editor(S, state);
  else if (S.layout.mode === "Captions") captions(S, state);
  card(S, state);
  if (state.watermark) mark(S);
}
