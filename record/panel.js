// The Record panel: what the Auto Director chose, and six tabs of pictures to
// choose something else. The menus are read from the registries, so a new set,
// room or effect shows up here by itself.
import {
  Disc3,
  Dices,
  Heart,
  Lock,
  LockOpen,
  RotateCcw,
  Shuffle,
  Sparkles,
  Undo2,
} from "lucide";
import { languages } from "../looks.js";
import { palettes } from "../colors.js";
import { aside, surface } from "./space.js";
import { asideCast } from "./cast.js";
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
import { clean, many, seasons, single, wordStrengths } from "./settings.js";
import { canHave, worlds } from "./worlds.js";
import { moodNames } from "./read.js";
import { button, chip, el, head, icon } from "./dom.js";
import { wordList } from "./wordlist.js";
import { moments } from "./timeline.js";
import { padBoard } from "./pads.js";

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
  Moments: [],
  Perform: [],
};
// ---- Worlds, sorted by how they feel
const feels = {
  "Sad and moody": (e, b) => b < -0.12 && e < 0.3,
  "Dark and hard": (e, b) => b < -0.12,
  "Party and hype": (e) => e >= 0.42,
  "Dreamy and romantic": (e, b, k) =>
    /dream|sky|space|faith|fantasy|romance|spring/.test(k),
  "Calm and cozy": (e) => e < 0.12,
  "Warm and easy": () => true,
};
const feelOf = (name) => {
  const w = worlds[name];
  return Object.keys(feels).find((k) =>
    feels[k](w.feel[0], w.feel[1], w.themes.join(" ")),
  );
};
const loved = {
  key: "nullverse-worlds",
  get all() {
    try {
      const v = JSON.parse(localStorage.getItem(this.key));
      return Array.isArray(v) ? v.filter((n) => sets[n]) : [];
    } catch {
      return [];
    }
  },
  flip(n) {
    const all = this.all;
    try {
      localStorage.setItem(
        this.key,
        JSON.stringify(
          all.includes(n) ? all.filter((x) => x !== n) : [...all, n],
        ),
      );
    } catch {
      /* Private windows keep nothing. */
    }
  },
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
      v: want.v,
      mixed: false,
      onWords: "Subtle",
      season: key === "set" ? "Auto" : want.season,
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
  const work = () => {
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
  };
  aside(() => asideCast(work));
}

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
    () =>
      change({
        ...host.state().record,
        fixed: {},
        seed: 0,
        colors: null,
        mood: null,
        season: "Auto",
        mixed: true,
      }),
  );
  // ---- What else would suit, how it should feel, and how fast it is
  const fits = el("div", { className: "cards fits" }),
    feelings = el("div", { className: "chips moods" }),
    tempo = el("div", { className: "rail tempo" }),
    locks = el(
      "details",
      { className: "locks" },
      el("summary", {}, "Everything it chose"),
      chips,
    ),
    old = el(
      "div",
      { className: "upgrade", hidden: true },
      el(
        "p",
        {},
        "This project uses the first Record mode and looks as you left it.",
      ),
      button(
        "Bring it to the new one",
        Sparkles,
        "Fuller worlds, words that turn into things, 56 effects",
        () => {
          const rec = host.state().record;
          change({ ...rec, v: 2, kept: null });
          fill();
        },
      ),
    );
  let beats = [];
  function tap() {
    const now = performance.now();
    if (beats.length && now - beats.at(-1) > 2200) beats = [];
    beats.push(now);
    if (beats.length > 12) beats.shift();
    const n = beats.length;
    if (n >= 4) {
      // The straight line through all taps is steadier than the last gap.
      const mid = (n - 1) / 2,
        mean = beats.reduce((a, b) => a + b) / n;
      let top = 0,
        low = 0;
      beats.forEach((b, i) => {
        top += (i - mid) * (b - mean);
        low += (i - mid) ** 2;
      });
      host.tempo(Math.round(600000 / (top / low)) / 10);
    }
    speed();
  }
  const tapper = el("button", {
    type: "button",
    textContent: "Tap tempo",
    title: "Tap along with the beat, four times or more",
  });
  tapper.onpointerdown = (e) => {
    if (!e.button) tap();
  };
  tapper.onclick = (e) => {
    if (e.detail === 0) tap();
  };
  function speed() {
    const { bpm, known } = host.tempo(),
      n = beats.length;
    tempo.replaceChildren(
      el(
        "span",
        {},
        known
          ? Math.round(bpm) + " BPM"
          : host.listening()
            ? "Listening for the tempo…"
            : "Tempo unknown",
      ),
      tapper,
      ...(n && n < 4 && performance.now() - beats.at(-1) < 2200
        ? [el("small", {}, 4 - n + " more")]
        : []),
    );
  }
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
      old,
      el("h4", {}, "Also fits"),
      fits,
      el("h4", {}, "Mood"),
      feelings,
      tempo,
      locks,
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
  function group(key) {
    const big = key === "set",
      list = el("div", {
        className:
          "cards " + (wide.has(key) ? "grid" : "strip") + (big ? " big" : ""),
      });
    list.dataset.key = key;
    const auto = el("button", { className: "chip auto" });
    auto.dataset.auto = key;
    auto.onclick = () => fix(key);
    const title = head(about[key].title, auto);
    if (key === "set") return [title, ...gallery(list)];
    if (key in many) {
      for (const name of many[key]) {
        const b = card(key, name, { note: about[key].from[name]?.note });
        b.onclick = () => {
          // Next to Mixed, tapped effects are locked on top of what it picks.
          const { pick, want } = now(),
            has =
              key === "effects" && want.v === 2
                ? (want.fixed.effects ?? [])
                : pick[key];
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
    if (key === "effects") return [title, mixer(), list];
    if (key === "weather") return [...season(), title, list];
    return [title, list];
  }
  // ---- All worlds, by mood, by name, or only the loved ones
  let only = "All",
    asked = "";
  function gallery(list) {
    const find = el("input", {
        type: "search",
        placeholder: "Search " + single.set.length + " worlds",
        value: asked,
      }),
      kinds = el("div", { className: "chips" }),
      box = el("div", { className: "worlds" });
    find.setAttribute("aria-label", "Search worlds");
    const one = (name) => {
      const b = card("set", name, { note: sets[name].note, big: true }),
        love = el("button", {
          type: "button",
          className: "love",
          title: "Favorite",
        });
      b.onclick = () => fix("set", name);
      love.append(icon(Heart));
      love.setAttribute("aria-label", "Favorite " + name);
      love.setAttribute("aria-pressed", String(loved.all.includes(name)));
      love.onclick = () => {
        loved.flip(name);
        love.setAttribute("aria-pressed", String(loved.all.includes(name)));
        if (only === "Favorites") show();
      };
      const cell = el("div", { className: "cell" }, b, love);
      cell.value = name;
      return cell;
    };
    const show = () => {
      const q = asked.trim().toLowerCase(),
        names = single.set.filter(
          (n) =>
            (only === "All" ||
              (only === "Favorites"
                ? loved.all.includes(n)
                : feelOf(n) === only)) &&
            (!q ||
              [n, sets[n].note, feelOf(n), ...worlds[n].themes]
                .join(" ")
                .toLowerCase()
                .includes(q)),
        ),
        groups = Map.groupBy
          ? Map.groupBy(names, feelOf)
          : names.reduce(
              (m, n) => m.set(feelOf(n), [...(m.get(feelOf(n)) ?? []), n]),
              new Map(),
            );
      box.replaceChildren(
        ...Object.keys(feels).flatMap((k) => {
          const some = groups.get(k);
          if (!some) return [];
          const c = list.cloneNode(false);
          c.dataset.key = "set";
          c.append(...some.map(one));
          return [el("h4", {}, k), c];
        }),
        ...(names.length
          ? []
          : [
              el(
                "p",
                {},
                only === "Favorites"
                  ? "Tap the heart on a world to keep it here."
                  : "No world by that name.",
              ),
            ]),
      );
      kinds.replaceChildren(
        ...["All", "Favorites", ...Object.keys(feels)].map((k) =>
          chip(k, only === k, () => {
            only = k;
            show();
          }),
        ),
      );
      refresh();
    };
    find.oninput = () => {
      asked = find.value;
      show();
    };
    queueMicrotask(show);
    const luck = button(
      "Surprise me",
      Dices,
      "A world you did not expect",
      () => {
        const { pick } = now(),
          names = single.set.filter((n) => n !== pick.set);
        fix("set", names[Math.floor(Math.random() * names.length)]);
      },
    );
    return [el("div", { className: "rail seek" }, find, luck), kinds, box];
  }
  function mixer() {
    const { want } = now(),
      b = chip("Mixed", want.mixed && want.v === 2, () => {
        const rec = host.state().record;
        change({ ...rec, v: 2, mixed: !(rec.mixed && rec.v === 2) });
        fill();
      });
    return el(
      "div",
      { className: "rail mixer" },
      b,
      el(
        "span",
        {},
        want.mixed && want.v === 2
          ? "Picks a few for every part: calm in verses, big at the drop. Tap effects below to lock them on as well."
          : "Only what you tap below. Stack up to eight.",
      ),
    );
  }
  function season() {
    const row = el("div", { className: "chips" });
    row.dataset.key = "season";
    for (const n of seasons) {
      const b = chip(n, false, () =>
        change({ ...host.state().record, v: 2, season: n }),
      );
      b.value = n;
      row.append(b);
    }
    return [head("Season"), row];
  }

  function quality() {
    const row = el("div", { className: "chips" });
    for (const n of ["Auto", "High", "Low"])
      row.append(
        chip(n, host.quality() === n, (e) => {
          host.quality(n);
          for (const b of row.children)
            b.setAttribute("aria-pressed", String(b === e.currentTarget));
        }),
      );
    return [
      head("Preview quality"),
      row,
      el(
        "p",
        {},
        "Auto draws a smaller picture when this device falls behind. Exports always use full detail.",
      ),
    ];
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
      ...quality(),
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
    const loud = el("div", { className: "chips" });
    loud.dataset.key = "onWords";
    for (const n of wordStrengths) {
      const b = chip(n, false, () =>
        change({ ...host.state().record, v: 2, onWords: n }),
      );
      b.value = n;
      loud.append(b);
    }
    return [
      head("On the words"),
      loud,
      el(
        "p",
        {},
        "What the song says appears on the record as it is sung. Tap any word to change or remove its object.",
      ),
      sung.box,
      head("How the lyrics show"),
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
    ];
  }
  const own = { ...host, change },
    sung = wordList(own, host.play),
    line = moments(own, host.play),
    board = padBoard(own, host.play);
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
      ...(tab === "Motion"
        ? motion()
        : tab === "Lyrics"
          ? words()
          : tab === "Moments"
            ? [line.box]
            : tab === "Perform"
              ? [board.box]
              : []),
    );
    root.dataset.tab = pane.dataset.tab = tab;
    // On a phone the picture makes room for some of the tools.
    document.body.dataset.tool = tab;
    if (
      (tab === "Perform" || tab === "Moments") &&
      matchMedia("(max-width: 850px)").matches
    )
      requestAnimationFrame(() =>
        window.scrollTo({
          top: document.querySelector(".screen").parentElement.offsetTop,
        }),
      );
    made = "";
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
  let made = "";
  function also(pick, want) {
    const v2 = want.v === 2;
    fits.previousSibling.hidden = fits.hidden = !v2;
    feelings.previousSibling.hidden = feelings.hidden = !v2;
    if (!v2) return;
    const some = pick.top.filter((n) => n !== pick.set).slice(0, 3),
      key = some.join() + want.mood;
    if (key === made) return;
    made = key;
    fits.replaceChildren(
      ...some.map((name) => {
        const b = card("set", name, { big: true });
        b.onclick = () => fix("set", name);
        return b;
      }),
    );
    feelings.replaceChildren(
      ...["Auto", ...moodNames].map((n) =>
        chip(n, (want.mood ?? "Auto") === n, () => {
          const rec = host.state().record,
            { set, ...fixed } = rec.fixed;
          void set;
          // Asking for a mood asks for a world to go with it.
          change({ ...rec, fixed, mood: n === "Auto" ? null : n });
        }),
      ),
    );
  }
  function refresh() {
    if (root.hidden || !host.state()) return;
    const { pick, want } = now(),
      { fixed } = want;
    why.textContent = pick.why;
    old.hidden = want.v === 2;
    also(pick, want);
    speed();
    if (tab === "Lyrics") sung.refresh();
    if (tab === "Moments") line.refresh();
    undo.disabled = !past.length;
    reset.disabled =
      !Object.keys(fixed).length &&
      !want.seed &&
      !want.mood &&
      want.mixed &&
      want.season === "Auto";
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
        const value =
          key === "season"
            ? want.season
            : key === "effects" && want.v === 2
              ? (fixed.effects ?? [])
              : key in pick
                ? pick[key]
                : want[key];
        if (key === "effects")
          for (const b of box.children)
            b.classList.toggle(
              "live",
              want.v === 2 &&
                pick.parts.some((p) => p.effects.includes(b.value)),
            );
        if (key === "weather")
          for (const b of box.children)
            b.disabled = want.v === 2 && !canHave(pick.set, b.value);
        for (const cell of box.children) {
          const b = cell.className === "cell" ? cell.firstChild : cell;
          b.setAttribute(
            "aria-pressed",
            String(
              Array.isArray(value)
                ? value.includes(b.value)
                : value === b.value,
            ),
          );
        }
      }
    }
    for (const auto of pane.querySelectorAll("[data-auto]")) {
      const key = auto.dataset.auto;
      auto.textContent =
        key in fixed ? "Back to auto" : "Auto · " + nameOf(pick[key], key);
      auto.setAttribute("aria-pressed", String(!(key in fixed)));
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
      if (root.hidden) return;
      if (tab === "Moments") line.tick(host.time());
      if (tab === "Lyrics") sung.tick(host.time());
      if (t - last < 500 || !host.state()) return;
      last = t;
      if (now().pick.why !== shown) refresh();
    },
    open: fill,
    // A picture that loads late, or another song, changes the thumbnails.
    redraw() {
      if (!root.hidden) fill();
    },
    // The models or pictures arrived.
    repaint() {
      pictures.clear();
      made = "";
      board.refresh();
      if (!root.hidden) fill();
    },
    speed: () => root.hidden || (speed(), refresh()),
    forget: () => (past = []),
    change,
    undo: back,
  };
}
