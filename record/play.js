// Hands on the picture. Drag the record to scratch, flick it to spin, pinch or
// scroll to come closer, drag beside it to walk round, tap things, tap the
// vinyl to put something there, and play effects live. Only the last two change
// the project. The rest is for whoever is watching.
import { TAU } from "./space.js";
import { el } from "./dom.js";
import { turns } from "./spins.js";
import { mostMoments } from "./settings.js";
import { library } from "./lexicon.js";
import { effects } from "./effects.js";
import { worlds } from "./worlds.js";
import { nearTo, picker } from "./picker.js";

const still = { zoom: 1, yaw: 0, pitch: 0, x: 0, y: 0 };
const firstPads = [
  ["object", "Hands"],
  ["effect", "Lightning Arcs"],
  ["effect", "Beat Rings"],
  ["object", "Fire"],
  ["effect", "Comet Strikes"],
  ["effect", "Shattered Glass"],
  ["object", "Balloon"],
  ["effect", "Silhouettes"],
  ["effect", "Confetti Pop"],
];
const memory = "nullverse-pads";
const padOk = (p) =>
  Array.isArray(p) &&
  (p[0] === "object"
    ? Object.hasOwn(library, p[1])
    : p[0] === "effect" && Object.hasOwn(effects, p[1]));
function loadPads() {
  try {
    const p = JSON.parse(localStorage.getItem(memory));
    if (Array.isArray(p) && p.length === 9 && p.every(padOk)) return p;
  } catch {
    /* The first set is fine. */
  }
  return firstPads.filter(padOk);
}

// host: state(), change(rec), time(), scrub(t), drop(t, play), playing(),
// play(), paint(t?), sound()
export function playground(canvas, stage, host) {
  const look = { ...still },
    hot = [],
    fingers = new Map();
  let pokes = [],
    jam = [],
    seen = null,
    drag = null,
    momentum = 0,
    showing = 0,
    pads = loadPads(),
    recording = false,
    take = [];
  const listeners = new Set(),
    tell = () => listeners.forEach((f) => f());
  const on = () => {
    const s = host.state();
    return s?.record?.on && s.record.v === 2 ? s : null;
  };

  // ---- Small things over the picture
  const bar = el("div", { className: "touchBar", hidden: true }),
    tray = el("div", { className: "tray", hidden: true }),
    reset = el("button", {
      type: "button",
      className: "resetView",
      textContent: "Reset view",
      hidden: true,
      onclick: () => {
        Object.assign(look, still);
        reset.hidden = true;
        host.paint();
      },
    });
  stage.append(bar, reset);
  document.body.append(tray);
  let barTimer;
  function say(name, ...buttons) {
    clearTimeout(barTimer);
    bar.replaceChildren(el("b", {}, name), ...buttons);
    bar.hidden = false;
    barTimer = setTimeout(() => (bar.hidden = true), 5200);
  }
  const small = (label, act) =>
    el("button", {
      type: "button",
      textContent: label,
      onclick: () => {
        bar.hidden = true;
        act();
      },
    });
  function close() {
    if (tray.hidden) return;
    tray.hidden = true;
    tray.replaceChildren();
    if (tray.from?.isConnected) tray.from.focus({ preventScroll: true });
  }
  function choose(ask) {
    bar.hidden = true;
    tray.from = document.activeElement;
    const box = picker({
      ...ask,
      pick: (n) => {
        close();
        ask.pick(n);
      },
      close,
    });
    tray.replaceChildren(box);
    tray.hidden = false;
    if (matchMedia("(pointer: fine)").matches) box.find.focus();
  }
  addEventListener("pointerdown", (e) => {
    if (!tray.hidden && !tray.contains(e.target) && e.target !== canvas)
      close();
  });

  // ---- Moving pictures while the song is stopped
  function show(seconds, moving = false) {
    if (host.playing()) return;
    const mine = ++showing,
      from = performance.now(),
      t0 = host.time();
    const step = (now) => {
      const u = (now - from) / 1000;
      if (mine !== showing || host.playing()) return;
      if (u > seconds) return host.paint();
      host.paint(moving ? t0 + u : t0);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---- Putting things in the project
  const beatOf = (s) => 60 / s.grid.bpm;
  const onBeat = (s, t, part = 4) => {
    const step = beatOf(s) / part;
    return Math.max(
      0,
      Math.round((t - s.grid.origin) / step) * step + s.grid.origin,
    );
  };
  function store(m) {
    const s = host.state(),
      { record } = s;
    if (record.moments.length >= mostMoments) {
      say("This song holds " + mostMoments + " moments. Remove one first.");
      return false;
    }
    host.change({ ...record, moments: [...record.moments, m] });
    return true;
  }
  const without = (m) => {
    const { record } = host.state();
    host.change({
      ...record,
      moments: record.moments.filter(
        (q) => !(q.k === m.k && q.n === m.n && Math.abs(q.t - m.t) < 0.002),
      ),
    });
    host.paint();
  };
  // Live: it happens now, on the nearest quarter of a beat. While recording it
  // also stays.
  function fire(k, n, extra = {}) {
    const s = on();
    if (!s) return null;
    const playing = host.playing(),
      t = host.time(),
      m = {
        t: Math.round((playing ? onBeat(s, t) : t) * 1000) / 1000,
        k,
        n,
        ...(k === "effect" || k === "object"
          ? { d: Math.max(1.5, 4 * beatOf(s)) }
          : {}),
        ...extra,
      };
    if (k === "object" && m.r === undefined) {
      // Not always the same spot, but the same one every time it plays back.
      const i = jam.length + take.length;
      m.r = 0.34 + 0.13 * (i % 4);
      m.a = Math.round(((i * 2.4) % TAU) * 1000) / 1000;
    }
    if (recording && playing) {
      if (store(m)) take.push(m);
    } else {
      jam = [...jam.filter((q) => Math.abs(t - q.t) < 12), m];
      show((m.d ?? 1.6) + 0.6, true);
    }
    tell();
    return m;
  }
  // Holding a pad keeps its effect on.
  function lengthen(m, d) {
    if (!m || !(d > (m.d ?? 0))) return;
    d = Math.round(d * 100) / 100;
    const { record } = host.state();
    if (jam.includes(m)) jam = jam.map((q) => (q === m ? { ...m, d } : q));
    else {
      const at = record.moments.findIndex(
        (q) => q.k === m.k && q.n === m.n && Math.abs(q.t - m.t) < 0.002,
      );
      if (at >= 0)
        host.change({
          ...record,
          moments: record.moments.map((q, i) => (i === at ? { ...q, d } : q)),
        });
    }
  }
  const held = new Map();
  function press(i) {
    if (!pads[i] || held.has(i)) return;
    held.set(i, [fire(...pads[i]), performance.now()]);
    tell();
  }
  function release(i) {
    const h = held.get(i);
    if (!h) return;
    held.delete(i);
    lengthen(h[0], (performance.now() - h[1]) / 1000);
    tell();
  }

  // ---- Where a finger is
  const at = (e) => {
    const b = canvas.getBoundingClientRect(),
      f = (seen?.W ?? canvas.width) / b.width;
    return [(e.clientX - b.left) * f, (e.clientY - b.top) * f];
  };
  const ground = ([x, y]) => {
    const { v } = seen,
      a = (x - v.cx) / v.k,
      b = (y - v.cy) / (v.k * v.sp);
    return { x: a, z: b, r: Math.hypot(a, b), a: Math.atan2(b, a) };
  };
  const hits = ([x, y]) => {
    for (let i = hot.length - 1; i >= 0; i--) {
      const h = hot[i],
        room = Math.max(0, 0.03 * seen.v.k - h.w / 2);
      if (
        x > h.x - room &&
        x < h.x + h.w + room &&
        y > h.y - room &&
        y < h.y + h.h + room * 0.6
      )
        return h;
    }
    return null;
  };
  // One turn of the finger is one turn of the record.
  const perTurn = (s) =>
    s.record.spin === "33⅓ rpm"
      ? 1.8
      : (turns[s.record.spin] ?? 32) * beatOf(s);

  function tap(e) {
    const p = at(e),
      h = hits(p),
      s = on();
    if (h) {
      const now = performance.now() / 1000;
      pokes = [
        ...pokes.filter((q) => now - q.at < 2),
        { n: h.name, x: h.sx, z: h.sz, at: now },
      ];
      if (recording && host.playing()) {
        const m = {
          t: Math.round(host.time() * 1000) / 1000,
          k: "tap",
          n: h.name.slice(0, 39),
          ...(h.desk
            ? {}
            : { r: Math.min(1, h.r), a: Math.round(h.a * 1000) / 1000 }),
        };
        if (store(m)) take.push(m);
      }
      show(1.7);
      if (h.spell) {
        const { spell } = h,
          word = wordAt(s, spell.line, spell.word);
        say(
          "“" + word + "” · " + h.name,
          small("Change", () => pin(spell.line, spell.word)),
          small("Remove", () => setPin(spell.line, spell.word, "None")),
        );
      } else {
        const m = s.record.moments.find(
          (q) =>
            q.k === "object" &&
            q.n === h.name &&
            Math.abs((q.r ?? -1) - h.r) < 0.02,
        );
        if (m)
          say(
            m.n,
            small("Remove", () => without(m)),
          );
        else bar.hidden = true;
      }
      return;
    }
    const q = ground(p);
    if (q.r < 0.97) openTray(q);
    else bar.hidden = true;
  }
  function openTray(q) {
    const s = on(),
      t = host.time(),
      { v, pick } = seen,
      a = (((q.a - v.turn) % TAU) + TAU) % TAU;
    choose({
      kind: "object",
      title: "Put here",
      near: nearTo(worlds[pick.set].themes),
      pick: (n) => {
        const m = {
          t: Math.round(onBeat(s, t) * 1000) / 1000,
          k: "object",
          n,
          r: Math.round(Math.max(0.12, Math.min(0.93, q.r)) * 1000) / 1000,
          a: Math.round(a * 1000) / 1000,
        };
        if (!store(m)) return;
        show(2.4, true);
        say(
          n + " stays from here on",
          small("Remove", () => without(m)),
        );
      },
    });
  }

  // ---- Changing what a word shows
  const wordAt = (s, line, j) =>
    (s.cues[line]?.text.match(/\S+/gu) ?? [])[j] ?? "";
  function setPin(line, j, name) {
    const { record, cues } = host.state(),
      pins = { ...record.pins },
      word = wordAt({ cues }, line, j);
    if (!word) return;
    if (name === null) delete pins[line + "." + j];
    else pins[line + "." + j] = [word, name];
    host.change({ ...record, pins });
    host.paint();
  }
  function pin(line, j) {
    const s = host.state(),
      word = wordAt(s, line, j),
      was = s.record.pins[line + "." + j];
    choose({
      kind: "object",
      title: "“" + word + "” shows",
      value: was?.[1],
      extra: [
        ["Nothing", "None"],
        ...(was ? [["Back to automatic", null]] : []),
      ],
      pick: (n) => setPin(line, j, n),
    });
  }

  // ---- The sound of a hand on the record
  let deck,
    last = 0;
  function rub(from, to) {
    const sound = host.sound(),
      now = performance.now();
    if (!sound || Math.abs(to - from) < 0.004 || now - last < 55) return;
    const speed = Math.min(3, Math.abs(to - from) / ((now - last) / 1000));
    last = now;
    try {
      deck ??= new AudioContext();
      if (deck.state === "suspended") deck.resume();
      const n = Math.floor(0.09 * sound.sampleRate),
        start = Math.max(
          0,
          Math.min(sound.length - n - 1, Math.floor(to * sound.sampleRate)),
        ),
        grain = deck.createBuffer(1, n, sound.sampleRate),
        x = sound.getChannelData(0).subarray(start, start + n),
        y = grain.getChannelData(0),
        back = to < from;
      for (let i = 0; i < n; i++)
        y[i] =
          (back ? x[n - 1 - i] : x[i]) *
          Math.sin((Math.PI * i) / n) ** 0.5 *
          0.6 *
          host.volume();
      const src = deck.createBufferSource();
      src.buffer = grain;
      src.playbackRate.value = Math.max(0.35, speed);
      src.connect(deck.destination);
      src.start();
    } catch {
      /* Scratching works without a sound too. */
    }
  }

  // ---- Fingers and mouse
  const limit = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function zoomBy(f, [x, y]) {
    const was = look.zoom,
      now = limit(was * f, 0.7, 3.2),
      { layout } = seen,
      k = layout.k;
    // What is under the finger stays there.
    const q = now / was - 1;
    look.x = limit(look.x - ((x - seen.v.cx) / k) * q, -1.8, 1.8);
    look.y = limit(look.y - ((y - seen.v.cy) / k) * q, -1.8, 1.8);
    look.zoom = now;
    if (now <= 1.001) ((look.x *= 0.6), (look.y *= 0.6));
    moved();
  }
  let asked = false;
  function moved() {
    reset.hidden =
      Math.abs(look.zoom - 1) < 0.02 &&
      Math.abs(look.yaw) < 0.02 &&
      Math.abs(look.pitch) < 0.02 &&
      Math.hypot(look.x, look.y) < 0.02;
    if (asked || host.playing()) return;
    asked = true;
    requestAnimationFrame(() => {
      asked = false;
      host.paint();
    });
  }
  function begin(e) {
    const s = on();
    if (!s || !seen?.v || e.button > 1) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture?.(e.pointerId);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    momentum = 0;
    if (fingers.size === 2) {
      // Two fingers never scratch.
      if (drag?.kind === "scratch" && drag.far > 0) finish(true);
      const [a, b] = [...fingers.values()];
      drag = {
        kind: "pinch",
        gap: Math.hypot(a[0] - b[0], a[1] - b[1]),
        mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      };
      return;
    }
    const q = ground(at(e));
    drag = {
      kind: null,
      from: [e.clientX, e.clientY],
      last: [e.clientX, e.clientY],
      on: q.r < 1.03 && !e.shiftKey && e.button === 0,
      angle: q.a,
      at: e.timeStamp,
      began: e.timeStamp,
      t: host.time(),
      far: 0,
      speed: 0,
      was: host.playing(),
      per: perTurn(s),
    };
  }
  function move(e) {
    if (!fingers.has(e.pointerId) || !drag) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (drag.kind === "pinch") {
      const [a, b] = [...fingers.values()];
      if (!b) return;
      const gap = Math.hypot(a[0] - b[0], a[1] - b[1]),
        mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        w = canvas.getBoundingClientRect().width;
      zoomBy(
        gap / Math.max(8, drag.gap),
        at({ clientX: mid[0], clientY: mid[1] }),
      );
      look.yaw = limit(
        look.yaw + ((mid[0] - drag.mid[0]) / w) * 1.1,
        -0.8,
        0.8,
      );
      look.pitch = limit(
        look.pitch - ((mid[1] - drag.mid[1]) / w) * 0.7,
        -0.3,
        0.4,
      );
      drag.gap = gap;
      drag.mid = mid;
      moved();
      return;
    }
    const dx = e.clientX - drag.last[0],
      dy = e.clientY - drag.last[1];
    if (!drag.kind) {
      if (Math.hypot(e.clientX - drag.from[0], e.clientY - drag.from[1]) < 7)
        return;
      drag.kind = drag.on ? "scratch" : "orbit";
      canvas.classList.add("grabbed");
    }
    drag.last = [e.clientX, e.clientY];
    if (drag.kind === "orbit") {
      const w = canvas.getBoundingClientRect().width;
      look.yaw = limit(look.yaw + (dx / w) * 1.3, -0.8, 0.8);
      look.pitch = limit(look.pitch - (dy / w) * 0.8, -0.3, 0.4);
      return moved();
    }
    const q = ground(at(e));
    let turn = q.a - drag.angle;
    turn -= TAU * Math.round(turn / TAU);
    // Close to the spindle the smallest move is a whole turn.
    if (q.r < 0.12) turn *= q.r / 0.12;
    drag.angle = q.a;
    // The record goes anticlockwise to the eye when time runs forward.
    const dt = (-turn / TAU) * drag.per,
      now = e.timeStamp,
      gap = Math.max(4, now - drag.at) / 1000,
      to = limit(drag.t + dt, 0, host.length() - 0.05);
    drag.speed = drag.speed * 0.6 + (dt / gap) * 0.4;
    drag.at = now;
    drag.far += Math.abs(turn);
    rub(drag.t, to);
    drag.t = to;
    // One picture for every screen refresh, however fast the finger moves.
    if (!turning) {
      turning = true;
      requestAnimationFrame(() => {
        turning = false;
        if (drag?.kind === "scratch") host.scrub(drag.t);
      });
    }
  }
  let turning = false;
  function finish(quiet, when = 0) {
    const d = drag;
    drag = null;
    canvas.classList.remove("grabbed");
    if (d?.kind !== "scratch") return;
    const idle = when - d.at > 130;
    if (quiet || idle || Math.abs(d.speed) < 2.2) return host.drop(d.t, d.was);
    // Flicked: it runs on by itself and slows down.
    let t = d.t,
      was = performance.now();
    momentum = limit(d.speed, -40, 40);
    const mine = momentum;
    let v = mine;
    const coast = (now) => {
      const dt = Math.min(0.05, (now - was) / 1000);
      was = now;
      if (momentum !== mine) return host.drop(t, d.was);
      const to = limit(t + v * dt, 0, host.length() - 0.05);
      rub(t, to);
      t = to;
      v *= Math.exp(-dt * 2.6);
      if (Math.abs(v) < 1.1 || t <= 0 || t >= host.length() - 0.06) {
        momentum = 0;
        return host.drop(t, d.was);
      }
      host.scrub(t);
      requestAnimationFrame(coast);
    };
    requestAnimationFrame(coast);
  }
  function end(e) {
    if (!fingers.delete(e.pointerId)) return;
    if (drag?.kind === "pinch") {
      if (!fingers.size) drag = null;
      return;
    }
    const d = drag;
    if (d && !d.kind && e.type === "pointerup") {
      drag = null;
      if (e.timeStamp - d.began < 700) tap(e);
      return;
    }
    finish(e.type !== "pointerup", e.timeStamp);
  }
  canvas.addEventListener("pointerdown", begin);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!on() || !seen?.v) return;
      e.preventDefault();
      zoomBy(Math.exp(-limit(e.deltaY, -80, 80) * 0.0032), at(e));
    },
    { passive: false },
  );
  canvas.addEventListener("dblclick", () => {
    if (on() && !reset.hidden) reset.click();
  });

  // ---- Keys. Returns true when one was used.
  const typing = (e) =>
    e.target.closest?.("input,textarea,select,[contenteditable]");
  function keydown(e) {
    const s = on();
    if (!s || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return false;
    if (e.key === "Escape" && !tray.hidden) return (close(), true);
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
    if (digit && !e.shiftKey) {
      if (!e.repeat) press(digit - 1);
      return true;
    }
    const step = e.shiftKey ? 0.09 : 0;
    if (step && e.key.startsWith("Arrow")) {
      if (e.key === "ArrowLeft") look.yaw = limit(look.yaw - step, -0.8, 0.8);
      if (e.key === "ArrowRight") look.yaw = limit(look.yaw + step, -0.8, 0.8);
      if (e.key === "ArrowUp") look.pitch = limit(look.pitch + step, -0.3, 0.4);
      if (e.key === "ArrowDown")
        look.pitch = limit(look.pitch - step, -0.3, 0.4);
      return (moved(), true);
    }
    const mid = seen?.v ? [seen.v.cx, seen.v.cy] : [0, 0];
    if (seen?.v)
      if (e.key === "+" || e.key === "=") return (zoomBy(1.14, mid), true);
      else if (e.key === "-" || e.key === "_")
        return (zoomBy(1 / 1.14, mid), true);
    if (e.key === "0") return (reset.click(), true);
    if (e.key === "," || e.key === ".") {
      // One notch of the record back or on.
      const t = limit(
        host.time() + ((e.key === "," ? -1 : 1) * perTurn(s)) / 32,
        0,
        host.length() - 0.05,
      );
      rub(host.time(), t);
      host.drop(t, host.playing());
      return true;
    }
    if (e.key === "o" && seen?.hero) {
      const h = seen.hero;
      openTray({
        r: Math.min(0.9, h.r + 0.16),
        a: Math.atan2(h.z, h.x) + 0.2,
      });
      return true;
    }
    if (e.key === "Enter" && e.target === canvas && seen?.v) {
      const b = canvas.getBoundingClientRect(),
        h = seen.heroHit;
      if (h)
        tap({
          clientX: b.left + (h.X / seen.W) * b.width,
          clientY: b.top + ((h.top + (h.Y - h.top) * 0.5) / seen.W) * b.width,
        });
      return true;
    }
    return false;
  }
  addEventListener("keyup", (e) => {
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
    if (digit) release(digit - 1);
  });
  addEventListener("blur", () => [...held.keys()].forEach(release));

  return {
    // What the preview adds to a frame. Exports never see any of it.
    extras(record) {
      const now = performance.now() / 1000;
      pokes = pokes.filter((q) => now - q.at < 1.7);
      const out = {
        look,
        hot,
        pokes: pokes.map((q) => ({ ...q, now })),
      };
      if (jam.length) {
        jam.for ??= new Map();
        if (jam.of !== record) {
          jam.of = record;
          jam.with = {
            ...record,
            moments: [...record.moments, ...jam].sort((a, b) => a.t - b.t),
          };
        }
        out.record = jam.with;
      }
      return out;
    },
    saw: (S) => (seen = S?.v ? S : null),
    keydown,
    press,
    release,
    choose,
    pin,
    setPin,
    show,
    onBeat,
    close,
    get pads() {
      return pads;
    },
    down: (i) => held.has(i),
    setPad(i, k, n) {
      pads = pads.map((p, j) => (j === i ? [k, n] : p));
      try {
        localStorage.setItem(memory, JSON.stringify(pads));
      } catch {
        /* Kept until the page closes. */
      }
      tell();
    },
    get recording() {
      return recording;
    },
    record(want) {
      recording = want;
      if (want) take = [];
      if (want && !host.playing()) host.play();
      tell();
    },
    get take() {
      return take.length;
    },
    undoTake() {
      const { record } = host.state(),
        key = (m) => [m.k, m.n, m.t].join("|"),
        gone = new Set(take.map(key));
      take = [];
      host.change({
        ...record,
        moments: record.moments.filter((m) => !gone.has(key(m))),
      });
      host.paint();
      tell();
    },
    listen: (f) => listeners.add(f),
    // Another song.
    fresh() {
      Object.assign(look, still);
      reset.hidden = bar.hidden = true;
      pokes = [];
      jam = [];
      take = [];
      recording = false;
      momentum = 0;
      close();
      tell();
    },
    get touched() {
      return !!drag?.kind || momentum !== 0;
    },
  };
}
