// The Record panel: what the Auto Director chose, and six tabs of pictures to
// choose something else. The menus are read from the registries, so a new set,
// room or effect shows up here by itself.
import {
  Disc3,
  Lock,
  LockOpen,
  RotateCcw,
  Shuffle,
  Undo2,
  createElement,
} from "lucide";
import { languages } from "../looks.js";
import { palettes } from "../colors.js";
import { aside, surface } from "./space.js";
import { sets } from "./sets/index.js";
import { backdrops } from "./backdrops.js";
import { arms, bodies, post, records } from "./vinyl.js";
import { skies } from "./weathering.js";
import { effects } from "./effects.js";
import { things } from "./objects.js";
import { shots } from "./camera.js";
import { hours } from "./tones.js";
import { codeStyles, lyricModes } from "./words.js";
import { estimate } from "../timing.js";
import { spins } from "./spins.js";
import { drawRecord, reading } from "./stage.js";
import { clean, many, single } from "./settings.js";

// ---- What each tab offers
const about = {
  set: { title: "World", from: sets },
  backdrop: { title: "Room", from: backdrops },
  theme: {
    title: "Colors",
    from: {
      Set: { note: "as it was built" },
      Cover: { note: "from your cover" },
      Studio: { note: "same as Studio" },
      Custom: { note: "pick your own" },
    },
  },
  hour: { title: "Time of day", from: hours },
  record: { title: "Record", from: records },
  body: { title: "Turntable", from: bodies },
  arm: { title: "Tonearm", from: arms },
  objects: { title: "On the desk", from: things },
  finish: { title: "Screen finish", from: {} },
  weather: { title: "Weather", from: skies },
  effects: { title: "Effects", from: effects },
  camera: {
    title: "Camera",
    from: { Mixed: { note: "a new shot with every part" }, ...shots },
  },
};
const tabs = {
  Sets: ["set"],
  Look: [
    "backdrop",
    "record",
    "theme",
    "hour",
    "objects",
    "body",
    "arm",
    "finish",
  ],
  Weather: ["weather"],
  Effects: ["effects"],
  Motion: ["camera"],
  Lyrics: [],
};
const wide = new Set(["set", "weather", "effects", "camera"]);

// ---- Thumbnails. They show a song of their own, so they stay still while the
// real one plays.
const demo = [
  [4, "hello from the other side of town"],
  [7, "every window is a little star"],
  [12, "keep the needle down and drive"],
  [19.4, "round and round until we are home"],
].map(([t, text], i, all) => ({
  t,
  text,
  words: estimate(text, t, all[i + 1]?.[0] ?? t + 4, { origin: 0, bpm: 96 }),
}));
const base = { cues: [], duration: 28, grid: { origin: 0, bpm: 96 } };
const pictures = new Map();
const small = 460;
function shoot(key, name, now, box, t) {
  const { pick, want, state } = now,
    r = {
      on: true,
      lyrics: "Hidden",
      seed: 0,
      colors: want.colors,
      fixed: {
        set: pick.set,
        backdrop: pick.backdrop,
        theme: pick.theme,
        hour: pick.hour,
        record: pick.record,
        body: pick.body,
        arm: pick.arm,
        weather: "None",
        effects: [],
        objects: [],
        camera: "Steady",
        finish: "Clean",
      },
    };
  let at = 19.4,
    cut = null;
  if (key === "set") {
    const s = sets[name];
    Object.assign(r.fixed, {
      set: name,
      backdrop: s.backdrops[0],
      theme: "Set",
      hour: s.hour,
      weather: s.weather ?? "None",
    });
  } else if (key === "objects" || key === "effects") r.fixed[key] = [name];
  else if (key in single) r.fixed[key] = name;
  // Before the town goes up there is nothing in front of the record or room.
  if (["backdrop", "record", "body", "arm", "objects"].includes(key)) at = 3.3;
  if (key === "effects") at = 22.56;
  if (key === "camera") at = 22.6;
  if (key === "record" || key === "body")
    cut = (S, w, h) => [
      S.v.X(0) - w * (key === "body" ? 0.46 : 0.4),
      S.v.Y(0, key === "body" ? 0.42 : 0.1) - h * 0.4,
      w * 0.8,
      h * 0.8,
    ];
  if (key === "arm")
    cut = (S, w, h) => [
      S.v.X(post.x) - w * 0.42,
      S.v.Y(0.2, post.z) - h * 0.2,
      w * 0.56,
      h * 0.56,
    ];
  if (key === "objects")
    cut = (S, w, h) => {
      const p = S.thing;
      if (!p) return [0, 0, w, h];
      const k = p.wide ? 0.9 : 0.5;
      return [p.x - (w * k) / 2, p.y - h * k * 0.72, w * k, h * k];
    };
  let cues = base.cues;
  if (["lyrics", "lang", "style"].includes(key)) {
    cues = demo;
    r.lyrics = key === "lyrics" ? name : "Code";
    r.lang = key === "lang" ? name : want.lang;
    r.style = key === "style" ? name : want.style;
    at = 20.7;
    if (key !== "lyrics")
      cut = (S) => {
        const p = S.layout.panel;
        return [p.x, p.y + p.h * 0.24, p.w * 0.8, p.h * 0.72];
      };
  }
  const w = small,
    h = Math.round((small * box.height) / box.width),
    code = key === "lang" || key === "style",
    c = surface(w, code ? 760 : h);
  aside(() => {
    const S = drawRecord(c, t ?? at, {
      ...base,
      cues,
      kind: "Pop",
      title: state.title,
      palette: state.palette,
      swatch: state.swatch,
      cover: state.cover,
      record: r,
    });
    const g = box.getContext("2d");
    let [x, y, cw, ch] = cut ? cut(S, w, c.height) : [0, 0, w, c.height];
    // Keep the shape of the card.
    const f = box.width / box.height;
    if (cw / ch > f) ((x += (cw - ch * f) / 2), (cw = ch * f));
    else ((y += (ch - cw / f) / 2), (ch = cw / f));
    cw = Math.min(cw, w);
    ch = Math.min(ch, c.height);
    x = Math.max(0, Math.min(w - cw, x));
    y = Math.max(0, Math.min(c.height - ch, y));
    g.imageSmoothingQuality = "high";
    g.drawImage(c, x, y, cw, ch, 0, 0, box.width, box.height);
  });
}

const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const icon = (shape) => createElement(shape, { "aria-hidden": "true" });

// host: state() gives what is drawn now, change(next) stores new settings, and
// playing() tells whether the song runs.
export function recordPanel(root, host) {
  let tab = "Sets",
    shown = "",
    run = 0,
    live = 0,
    last = 0,
    past = [];
  const queue = [];
  const why = el("p", { className: "why" }),
    chips = el("div", { className: "picks" }),
    nav = el("nav", { className: "recordTabs" }),
    pane = el("div", { className: "recordPane" }),
    tools = el("div", { className: "slot" });
  nav.setAttribute("aria-label", "Record tools");
  const button = (label, shape, title, act) => {
    const b = el("button", { title, onclick: act });
    b.append(icon(shape), label);
    return b;
  };
  const undo = button("Undo", Undo2, "Go back one change", () => back());
  const shuffle = button(
    "Shuffle",
    Shuffle,
    "Another idea for this song",
    () => {
      const rec = host.state().record;
      change({ ...rec, seed: (rec.seed + 1) % 1e6 });
    },
  );
  shuffle.className = "hot";
  const reset = button(
    "All auto",
    RotateCcw,
    "Unlock everything and start over",
    () => change({ ...host.state().record, fixed: {}, seed: 0, colors: null }),
  );
  root.replaceChildren(
    el(
      "div",
      { className: "director" },
      el(
        "div",
        { className: "rail" },
        el("strong", {}, icon(Disc3), "Auto Director"),
        undo,
        reset,
        shuffle,
      ),
      why,
      chips,
    ),
    nav,
    pane,
    tools,
  );
  for (const name of Object.keys(tabs))
    nav.append(
      el("button", {
        textContent: name,
        onclick: () => {
          tab = name;
          fill();
        },
      }),
    );

  function change(next, note = true) {
    const rec = host.state().record;
    if (note) {
      past.push(rec);
      if (past.length > 40) past.shift();
    }
    host.change(clean(next));
    refresh();
  }
  function back() {
    const was = past.pop();
    if (was) host.change(clean({ ...was, on: true }));
    refresh();
  }
  // Fixing a value keeps it through every shuffle. Auto lets it go.
  const fix = (key, value) => {
    const rec = host.state().record,
      fixed = { ...rec.fixed };
    if (value === undefined) delete fixed[key];
    else fixed[key] = value;
    const extra =
      key === "theme" && value === "Custom" && !rec.colors
        ? { colors: colorsNow() }
        : {};
    change({ ...rec, ...extra, fixed });
  };
  const now = () => {
    const state = host.state(),
      { pick, want, song } = reading(state);
    return { state, pick, want, song };
  };
  const colorsNow = () => {
    const { state, pick } = now();
    return (
      palettes[pick.theme] ??
      (pick.theme === "Cover" ? state.swatch : null) ??
      palettes.Nightfall
    );
  };

  // ---- Pictures, painted one by one when they scroll into view
  const seen = new IntersectionObserver(
    (list) => {
      for (const it of list)
        if (it.isIntersecting) {
          seen.unobserve(it.target);
          queue.push(it.target.paint);
        }
      pump();
    },
    { rootMargin: "120px" },
  );
  let busy = false;
  function pump() {
    if (busy || !queue.length) return;
    busy = true;
    const mine = run;
    setTimeout(
      () => {
        busy = false;
        const paint = queue.shift();
        if (mine === run && !root.hidden) paint?.();
        pump();
      },
      host.playing() ? 110 : 12,
    );
  }
  function card(key, name, { label = name, note, value = name, big } = {}) {
    const box = surface(
        big ? 300 : 240,
        big ? 300 : key === "lang" || key === "style" ? 120 : 180,
      ),
      b = el("button", { className: "card" }, box, el("b", {}, label));
    if (note) b.append(el("small", {}, note));
    b.value = value;
    const show = (t) => shoot(key, name, now(), box, t);
    box.paint = () => {
      const { pick, want, state } = now(),
        id = [
          key,
          name,
          key === "set"
            ? ""
            : [
                pick.set,
                pick.theme,
                pick.hour,
                pick.backdrop,
                pick.record,
                pick.body,
                want.colors,
              ].join(),
          ["lang", "style"].includes(key) ? want.lang + want.style : "",
          (state.cover ?? "").length + (state.swatch ?? state.palette).join(),
        ].join("|");
      let c = pictures.get(id);
      if (!c) {
        show();
        c = surface(box.width, box.height);
        c.getContext("2d").drawImage(box, 0, 0);
        if (pictures.size > 260) pictures.delete(pictures.keys().next().value);
        pictures.set(id, c);
      } else box.getContext("2d").drawImage(c, 0, 0);
      box.done = c;
    };
    seen.observe(box);
    // It moves under the pointer.
    b.onpointerenter = (e) => {
      if (e.pointerType === "touch" || ["lang", "style"].includes(key)) return;
      const mine = ++live,
        from = performance.now(),
        start = key === "set" ? 15.5 : 19.4;
      let was = 0;
      const loop = (t) => {
        if (mine !== live || !b.isConnected || root.hidden) return;
        if (t - was > 45) {
          show(start + (((t - from) / 1000) % 8));
          was = t;
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    };
    b.onpointerleave = () => {
      live++;
      if (box.done) box.getContext("2d").drawImage(box.done, 0, 0);
    };
    return b;
  }
  const chip = (label, on, act, title = "") => {
    const b = el("button", { className: "chip", textContent: label, title });
    b.setAttribute("aria-pressed", String(!!on));
    b.onclick = act;
    return b;
  };
  const head = (title, more) => el("h3", {}, title, ...(more ? [more] : []));

  function group(key) {
    const big = key === "set",
      list = el("div", {
        className:
          "cards " + (wide.has(key) ? "grid" : "strip") + (big ? " big" : ""),
      });
    list.dataset.key = key;
    const auto = el("button", { className: "chip auto" });
    auto.value = "";
    auto.onclick = () => fix(key);
    const title = head(about[key].title, auto);
    if (key in many) {
      for (const name of many[key]) {
        const b = card(key, name, { note: about[key].from[name]?.note });
        b.onclick = () => {
          const has = now().pick[key];
          fix(
            key,
            has.includes(name)
              ? has.filter((v) => v !== name)
              : [...has, name].slice(-8),
          );
        };
        list.append(b);
      }
    } else
      for (const name of single[key]) {
        if (key === "theme" && name === "Cover" && !host.state().swatch)
          continue;
        const b = card(key, name, {
          label: nameOf(name, key),
          note: about[key].from[name]?.note,
          big,
        });
        b.onclick = () => fix(key, name);
        list.append(b);
      }
    return [title, list];
  }

  function motion() {
    const rec = host.state().record;
    const turn = el("div", { className: "chips" });
    turn.dataset.key = "spin";
    for (const s of spins) {
      const b = chip(s, false, () =>
        change({ ...host.state().record, spin: s }),
      );
      b.value = s;
      turn.append(b);
    }
    const out = el("output", {}, Math.round(rec.strength * 100) + "%"),
      bar = el("input", {
        type: "range",
        min: 20,
        max: 160,
        value: rec.strength * 100,
      });
    bar.oninput = () => {
      out.textContent = bar.value + "%";
      change({ ...host.state().record, strength: bar.value / 100 }, false);
    };
    return [
      head("One turn of the record"),
      turn,
      el("label", { className: "rail" }, "Bounce with the beat", bar, out),
    ];
  }
  function custom() {
    const box = el("div", { className: "swatches", hidden: true });
    box.dataset.key = "colors";
    ["Main", "Warm", "Second", "Deep"].forEach((name, i) => {
      const input = el("input", { type: "color" });
      input.oninput = () => {
        const rec = host.state().record,
          colors = [...(rec.colors ?? colorsNow())];
        colors[i] = input.value;
        change(
          { ...rec, colors, fixed: { ...rec.fixed, theme: "Custom" } },
          false,
        );
      };
      box.append(el("label", {}, name, input));
    });
    return box;
  }
  function words() {
    const rec = host.state().record,
      modes = el("div", { className: "cards grid modes" });
    modes.dataset.key = "lyrics";
    const names = {
      Code: "Code panel",
      Captions: "Captions",
      Scene: "In the scene",
      Hidden: "Hidden",
    };
    for (const name of Object.keys(lyricModes)) {
      const b = card("lyrics", name, {
        label: names[name] ?? name,
        note: lyricModes[name],
        big: true,
      });
      b.onclick = () => change({ ...host.state().record, lyrics: name });
      modes.append(b);
    }
    const code = el("div", { className: "codeOptions" });
    for (const [key, list, title] of [
      [
        "lang",
        ["Python", ...languages.filter((l) => l !== "Python")],
        "Language",
      ],
      ["style", codeStyles, "Code style"],
    ]) {
      const strip = el("div", { className: "cards strip code" });
      strip.dataset.key = key;
      for (const name of list) {
        const b = card(key, name);
        b.onclick = () => change({ ...host.state().record, [key]: name });
        strip.append(b);
      }
      code.append(head(title), strip);
    }
    const check = (key, label) => {
      const input = el("input", { type: "checkbox", checked: rec[key] });
      input.dataset.key = key;
      input.onchange = () =>
        change({ ...host.state().record, [key]: input.checked });
      return el("label", {}, input, label);
    };
    return [
      modes,
      code,
      head("On screen"),
      el(
        "div",
        { className: "checks" },
        check("title", "Song title"),
        check("cover", "Cover art"),
        check("type", "Fine type over everything"),
      ),
      el(
        "p",
        {},
        "Words still set things off when lyrics are hidden: rain starts rain, home lights the house. Change any word in Studio, under Word timing.",
      ),
    ];
  }
  function fill() {
    if (!host.state()) return;
    run++;
    queue.length = 0;
    seen.disconnect();
    for (const b of nav.children)
      b.setAttribute("aria-pressed", String(b.textContent === tab));
    pane.replaceChildren(
      ...tabs[tab].flatMap((key) =>
        key === "theme" ? [...group(key), custom()] : group(key),
      ),
      ...(tab === "Motion" ? motion() : tab === "Lyrics" ? words() : []),
    );
    pane.dataset.tab = tab;
    refresh();
  }
  const nameOf = (v, key) =>
    key === "theme" && v === "Set" ? "World's own" : told(v);
  const told = (v) =>
    Array.isArray(v)
      ? v.length > 2
        ? v[0] + " +" + (v.length - 1)
        : v.join(", ") || "None"
      : v;
  function refresh() {
    if (root.hidden || !host.state()) return;
    const { pick, want } = now(),
      { fixed } = want;
    why.textContent = pick.why;
    undo.disabled = !past.length;
    reset.disabled = !Object.keys(fixed).length && !want.seed;
    chips.replaceChildren(
      ...Object.keys(about).map((key) => {
        const on = key in fixed,
          b = el("button", {
            className: "choice",
            title: on
              ? "Locked. Tap to hand it back to the director"
              : "Tap to lock this choice",
            onclick: () => fix(key, on ? undefined : pick[key]),
          });
        b.setAttribute("aria-pressed", String(on));
        b.append(
          el("small", {}, about[key].title),
          el("span", {}, nameOf(pick[key], key)),
          icon(on ? Lock : LockOpen),
        );
        return b;
      }),
    );
    for (const box of pane.querySelectorAll("[data-key]")) {
      const key = box.dataset.key;
      if (box.type === "checkbox") box.checked = want[key];
      else if (key === "colors") {
        box.hidden = pick.theme !== "Custom";
        [...box.querySelectorAll("input")].forEach(
          (c, i) => (c.value = (want.colors ?? palettes.Nightfall)[i]),
        );
      } else {
        const value = key in pick ? pick[key] : want[key];
        for (const b of box.children)
          b.setAttribute(
            "aria-pressed",
            String(
              Array.isArray(value)
                ? value.includes(b.value)
                : value === b.value,
            ),
          );
        const auto = box.previousElementSibling?.querySelector?.(".auto");
        if (auto) {
          auto.textContent =
            key in fixed ? "Back to auto" : "Auto · " + nameOf(pick[key], key);
          auto.setAttribute("aria-pressed", String(!(key in fixed)));
        }
      }
    }
    const code = pane.querySelector(".codeOptions");
    if (code) code.hidden = want.lyrics !== "Code";
    shown = pick.why;
  }
  return {
    tools,
    // Called with every drawn frame. The song may have changed meanwhile.
    tick() {
      const t = performance.now();
      if (root.hidden || t - last < 500 || !host.state()) return;
      last = t;
      if (now().pick.why !== shown) refresh();
    },
    open: fill,
    // A picture that loads late, or another song, changes the thumbnails.
    redraw() {
      if (!root.hidden) fill();
    },
    forget: () => (past = []),
    undo: back,
  };
}
