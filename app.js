import { accents, accentFor, feelings } from "./emotions.js";
import { groups, catalog } from "./catalog.js";
import { styles } from "./syntax.js";
import { templates, groups as lookGroups } from "./templates.js";
import { weathers } from "./weather.js";
import { trailNames, lightNames } from "./cursor.js";
import { cleanTheme, frames, patterns } from "./worlds.js";
import { webPlayer, silentPlayer } from "./webplayer.js";
import { importTiming } from "./sync";
import { fit, sung, loudness } from "./vocalfit";
import { listen, ready as modelsKept, graphics, megabytes } from "./listen";
import { canHear, hearTab } from "./tabsound";
import { parseLRC, isLabel, findTiming, songName } from "./autotime";
import { toHash, fromHash, pack, unpack, mend } from "./sharelink";
import { songCard } from "./card";
import { playbackControls } from "./controls";
import { album, storageError, shareFile } from "./album";
import { recordPanel } from "./record/panel.js";
import {
  clean as cleanRecord,
  fresh as freshRecord,
  slim as slimRecord,
} from "./record/settings.js";
import { best, reading } from "./record/stage.js";
import { remember as keepOld } from "./record/director.js";
import { moodNames, remember2 } from "./record/read.js";
import { playground } from "./record/play.js";
import { loadIcons } from "./record/icons.js";
import { loadProps, propsFor, propsReady } from "./record/props.js";
import { hearSong, earOf, inStep } from "./preview.js";
import { coverReady, onCover } from "./record/cover.js";
import { pacer } from "./record/pace.js";
let currentBlob,
  projectID,
  projectName,
  linked,
  trackLink,
  replayEnd,
  saveTimer,
  hosted = null,
  pending = null,
  guest = false,
  loading = false,
  version = 0;
import { demoCues, beat, estimate, rhythm, shift } from "./timing";
import { artwork, palettes, swatch } from "./colors";
import { bestCover, coverQuery, findCovers } from "./covers";
import { kindOf } from "./genre";
import { languageAt, paletteAt } from "./looks";
import { resolveLink, sharedHash } from "./links";
let rec = cleanRecord(freshRecord),
  scrubbed = null,
  // Until the song starts, the picture shows its best moment.
  poster = false;
const pace = pacer();
let job,
  grid,
  cover,
  history = [],
  isDemo = false;
function palette() {
  return paletteAt(
    ui.theme.value,
    Math.max(0, current(cues, audio.currentTime)),
    palettes[ui.theme.value] || cover?.palette || palettes.Rose,
  );
}
const highlight = () => document.body.style.setProperty("--hot", palette()[0]);
const crashable = () =>
  (ui.crashControl.hidden = !["Editor Crash", "Mixed"].includes(
    ui.motion.value,
  ));
function theme() {
  highlight();
  paint();
}
function remember() {
  future = [];
  ui.redo.disabled = true;
  history.push(snapshot());
  if (history.length > 25) history.shift();
  ui.undo.disabled = false;
}
import "@fontsource/space-grotesk/latin-400.css";
import "@fontsource/space-grotesk/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/ibm-plex-mono/latin-600.css";
import {
  createIcons,
  createElement,
  Play,
  Pause,
  Clipboard,
  ArrowUpFromLine,
  Plus,
  AudioLines,
  Repeat2,
  Share2,
  Pencil,
  Disc3,
  X,
} from "lucide";
import { draw, current } from "./scene";
import { timeline, moveCue } from "./timeline.js";
import { tokens, tricks, writingAt } from "./direction.js";
import { encode, compact, filename, sliceAudio } from "./encode";
createIcons({
  icons: {
    Disc3,
    Pencil,
    Clipboard,
    ArrowUpFromLine,
    Plus,
    AudioLines,
    Repeat2,
    Share2,
    Play,
  },
});
const $ = (s) => document.querySelector(s),
  ui = Object.fromEntries(
    [...document.querySelectorAll("[id]")].map((e) => [e.id, e]),
  );
let audio = new Audio();
const localAudio = audio,
  canvas = $("canvas");
let buffer,
  cues = [],
  last = -2,
  trackURL,
  renderURL,
  revision = 0;
function state() {
  return {
    ...config(),
    grid: { origin: grid.origin, bpm: grid.bpm },
    palette: palette(),
    theme: ui.theme.value,
    cues: cues.map((raw, i) => {
      const q = { ...raw, voice: ui.writing.value };
      return q.words
        ? q
        : {
            ...q,
            words: estimate(
              q.text,
              q.t,
              q.stop ?? cues[i + 1]?.t ?? buffer.duration,
              grid,
            ),
          };
    }),
    duration: buffer.duration,
    lang: ui.lang.value,
    syntax: ui.syntax.value,
    motion: ui.motion.value,
    effects: ui.effects.value,
    glow: ui.glow.checked,
    crash: +ui.crash.value,
    ...(rec.on ? recordState() : {}),
  };
}
function clock(t) {
  return [Math.floor((t + 0.000001) / 60), Math.floor((t + 0.000001) % 60)]
    .map((v) => String(v).padStart(2, 0))
    .join(":");
}
function paint() {
  if (!buffer) return;
  let t = scrubbed ?? audio.currentTime,
    k = current(cues, t);
  if (rec.on) paintRecord(t);
  else draw(canvas, t, { ...state(), sound: buffer });
  if (activeTab === "timePane") timelineUI.tick(t, !audio.paused);
  ui.seek.value = t;
  ui.time.textContent = clock(t);
  if (ui.wordPanel.open) {
    ui.wordClock.textContent = t.toFixed(2) + "s";
    const line = +ui.wordLine.value;
    const active = state().cues[line]?.words?.findLastIndex(
      (w) => w.start <= t,
    );
    Array.from(ui.wordList.children).forEach((el, j) =>
      el.classList.toggle("active", k === line && active === j),
    );
  }
  $(".wave svg").style.background =
    "linear-gradient(90deg,var(--hot) " +
    (t / buffer.duration) * 100 +
    "%,#666473 0)";
  if (k !== last) {
    ui.rows
      .querySelectorAll(".row")
      .forEach((r, i) => r.classList.toggle("active", i === k));
    last = k;
    if (
      k >= 0 &&
      tapIndex < 0 &&
      !ui.locked.checked &&
      !ui.rows.contains(document.activeElement) &&
      !ui.linePanel.open &&
      activeTab !== "timePane" &&
      (!audio.paused || followTick)
    )
      selectLine(k);
    if (ui.theme.value === "Mixed") highlight();
    if (
      k >= 0 &&
      tapIndex < 0 &&
      !ui.locked.checked &&
      !ui.rows.contains(document.activeElement)
    ) {
      let r = ui.rows.children[k];
      ui.rows.scrollTop = r.offsetTop - ui.rows.children[0].offsetTop - 90;
    }
  }
}
// One loop, however often a player stops to load and goes on.
let looping = 0;
function frame() {
  cancelAnimationFrame(looping);
  if (replayEnd != null && audio.currentTime >= replayEnd) {
    replayEnd = null;
    audio.pause();
  }
  if (rec.on) pace.tick(performance.now());
  paint();
  if (!audio.paused) looping = requestAnimationFrame(frame);
}
function seek(t) {
  poster = false;
  followTick = true;
  audio.currentTime = Math.max(0, Math.min(buffer.duration, t));
  paint();
  followTick = false;
}
ui.seek.oninput = () => {
  replayEnd = null;
  seek(+ui.seek.value);
};
audio.onseeked = paint;
for (const [el, names] of [
  [ui.weather, weathers],
  [ui.trail, trailNames],
  [ui.light, lightNames],
])
  el.replaceChildren(
    ...["None", ...names, "Mixed"].map((v) => new Option(v, v)),
  );
ui.syntax.replaceChildren(
  ...["Mixed", ...styles].map((style) => new Option(style, style)),
);
ui.lineSyntax.replaceChildren(
  new Option("Use global", ""),
  ...styles.map((style) => new Option(style, style)),
);
function wordStrip(q, i) {
  const words = q.text.match(/\S+/gu) || [];
  const on =
    ui.glow.checked &&
    (q.effect || ui.effects.value) !== "Off" &&
    +ui.intensity.value > 0;
  ui.impactHint.textContent = !on
    ? "Word effects paused"
    : (q.impact || ui.impact.value) === "Off"
      ? "Impact frames off"
      : "Tap a word to preview";
  ui.triggers.replaceChildren();
  if (!on) return;
  for (const [j, word] of words.entries()) {
    const name = accentFor(q, j, word, words);
    if (name === "None") continue;
    const b = document.createElement("button"),
      s = document.createElement("span");
    b.textContent = word + " ";
    s.textContent = name;
    b.append(s);
    b.title = catalog[name] || name;
    b.onclick = () => {
      audio.pause();
      const w = state().cues[i].words[j];
      if (!w) return;
      seek(Math.min(w.start + 0.16, w.end));
    };
    ui.triggers.append(b);
  }
  if (!ui.triggers.childElementCount)
    ui.impactHint.textContent = "No triggers on this line";
}
function sample() {
  const i = +ui.tapFrom.value,
    q = cues[i];
  if (!q) return;
  wordStrip(q, i);
  ui.explain.textContent =
    (ui.writing.value === "Mixed" && !q.code && !q.syntax
      ? writingAt("Mixed", i) + " · "
      : "") +
    (q.code
      ? "Custom code"
      : q.syntax
        ? "Override · " + q.syntax
        : ui.writing.value === "Literal"
          ? "Original wording as comments"
          : ui.syntax.value === "Mixed"
            ? "Mixed varies the syntax by line."
            : ui.syntax.value) +
    "  ·  Lyric " +
    (i + 1);
  ui.lineSyntax.value = q.syntax || "";
  ui.lineSyntax.options[0].text =
    "Inherit · " + ui.writing.value + " / " + ui.syntax.value;
  ui.sample.textContent = tokens(
    { ...q, voice: ui.writing.value, text: q.text || "Your lyrics here" },
    languageAt(ui.lang.value, i),
    q.syntax || ui.syntax.value,
    i,
  )
    .map((w) => w.lead + w.value + w.tail)
    .join("");
}
ui.syntax.onchange =
  ui.lang.onchange =
  ui.glow.onchange =
  ui.effects.onchange =
  ui.motion.onchange =
  ui.crash.onchange =
    () => {
      sample();
      if (activeTab === "stylePane") {
        const selected = ui[ui.galleryKind.value.toLowerCase()].value;
        for (const button of ui.gallery.children)
          button.classList.toggle("on", button.value === selected);
      }
      crashable();
      paint();
      dirty();
    };
ui.play.onclick = () => {
  replayEnd = null;
  // Spotify reports its length only once playback starts.
  if (pending) return void pending.play().catch(error);
  audio.paused ? audio.play().catch(error) : audio.pause();
};
audio.onplay = () => {
  poster = false;
  pace.rest();
  ui.begin.hidden = true;
  ui.play.replaceChildren(createElement(Pause));
  frame();
};
audio.onpause = () => {
  ui.play.replaceChildren(createElement(Play));
  paint();
};
audio.onpause();
const monitor = playbackControls(
  {
    box: ui.volumeBox,
    mute: ui.mute,
    slider: ui.volume,
    rate: ui.speed,
    menu: ui.speedMenu,
  },
  () => audio,
);
let noticeTimer;
function error(e) {
  ui.status.textContent = e.message || String(e);
  // Stays in view while scrolling, then settles under Sync lyrics.
  ui.status.classList.add("fresh");
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ui.status.classList.remove("fresh"), 9000);
}
function syncTools() {
  const words = cues.some((q) => q.text.trim());
  ui.choices.hidden = words;
  ui.autoStart.firstElementChild.textContent = words
    ? "Align lyrics"
    : "Generate lyrics";
  ui.autoStart.lastElementChild.textContent = words ? "ElevenLabs" : "Gemini";
  ui.ai.hidden = !ui.choices.hidden;
  ui.ai.textContent = words
    ? "Align with ElevenLabs"
    : "Transcribe with Gemini";
  ui.ai.classList.toggle("ready", !!services[words ? "align" : "transcribe"]);
  ui.freeSync.hidden = !words;
}
// The AI word check. Off until ticked, then remembered in this browser and run
// once for every new set of lyrics. The built-in list always works without it.
const felt = new Map();
let feelTimer,
  asked = "";
const remembered = (value) => {
  try {
    if (value === undefined) return localStorage.getItem("aiWords") === "1";
    localStorage.setItem("aiWords", value ? "1" : "0");
  } catch {
    return false;
  }
};
function feelSoon() {
  clearTimeout(feelTimer);
  if (ui.aiWords.checked && !guest) feelTimer = setTimeout(feel, 1800);
}
function applyFelt(picks) {
  for (const q of cues) delete q.felt;
  for (const [line, word, effect] of picks)
    if (cues[line] && accents.includes(effect))
      (cues[line].felt ??= {})[word] = effect;
  dirty();
  paint();
}
async function feel(byHand) {
  if (guest || !services.feel || !buffer || tapIndex >= 0) return;
  if (isDemo && !byHand) return;
  const lines = cues.map((q) => q.text.trim().slice(0, 400)),
    key = JSON.stringify(lines);
  if (!lines.some(Boolean) || lines.length > 400) return;
  if (felt.has(key)) {
    if (byHand || !cues.some((q) => q.felt)) applyFelt(felt.get(key));
    return;
  }
  if (!byHand && (asked === key || cues.some((q) => q.felt))) return;
  asked = key;
  ui.aiNote.textContent = "Gemini is reading the lyrics…";
  try {
    const res = await fetch(apiBase + "/api/feel", {
      method: "POST",
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(65000),
      body: JSON.stringify({ lines }),
      headers: {
        "x-nullverse": "confirm",
        "content-type": "application/json",
        ...(ownerCode ? { Authorization: "Bearer " + ownerCode } : {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !Array.isArray(data.picks))
      throw Error(data.error || "The AI word check is not available.");
    felt.set(key, data.picks);
    if (
      !ui.aiWords.checked ||
      key !== JSON.stringify(cues.map((q) => q.text.trim().slice(0, 400)))
    )
      return;
    applyFelt(data.picks);
    const n = data.picks.filter((p) => p[2] !== "None").length;
    ui.aiNote.textContent =
      "AI chose " +
      n +
      (n === 1 ? " word" : " words") +
      ". Change any of them in Word timing.";
  } catch (e) {
    ui.aiNote.textContent =
      e.name === "TypeError" || e.name === "TimeoutError"
        ? "The AI word check could not be reached. Built-in word effects still work."
        : e.message;
  }
}
ui.aiWords.checked = remembered();
ui.aiWords.onchange = () => {
  remembered(ui.aiWords.checked);
  if (ui.aiWords.checked) {
    ui.glow.checked = true;
    feel(true);
  } else {
    clearTimeout(feelTimer);
    applyFelt([]);
    ui.aiNote.textContent =
      "AI sends the lyrics to Google Gemini. Change any word in Word timing.";
  }
};
function updateReview() {
  const count = cues.filter((q) => q.review).length;
  ui.review.textContent = "Review · " + count;
  ui.review.disabled = !count;
}
function rows() {
  dirty();
  feelSoon();
  const from = +ui.tapFrom.value;
  ui.tapFrom.replaceChildren(
    ...cues.map((q, i) => new Option(i + 1 + " · " + q.text, i)),
  );
  selectLine(tapIndex >= 0 ? tapIndex : from);
  const selected = ui.crash.value;
  ui.crash.replaceChildren(
    ...cues.map((q, i) => new Option(i + 1 + " · " + q.text.slice(0, 35), i)),
  );
  ui.crash.value =
    selected && +selected < cues.length ? selected : String(cues.length - 1);
  syncTools();
  revision++;
  last = -2;
  ui.rows.replaceChildren();
  updateReview();
  ui.count.textContent = cues.length + " CUES";
  cues.forEach((q, i) => {
    let r = document.createElement("div");
    r.className = "row" + (q.review ? " review" : "");
    r.innerHTML =
      '<button></button><input aria-label="Lyric ' +
      (i + 1) +
      '"><button title="Earlier">−</button><button title="Later">+</button><button title="Delete"></button>';
    let [stamp, input, minus, plus, del] = r.children;
    let tools = document.createElement("div");
    tools.className = "adjust";
    tools.innerHTML =
      '<input type=number step=.01 aria-label="Start seconds"><input type=range step=.01 aria-label="Drag time"><button>Now</button>';
    r.append(tools);
    const [number, slider, now] = tools.children;
    const replay = document.createElement("button");
    replay.textContent = "Replay";
    replay.onclick = () => {
      seek(q.t - 0.35);
      replayEnd = Math.min(
        q.stop ?? Infinity,
        cues[i + 1]?.t ?? buffer.duration,
      );
      audio.play().catch(error);
    };
    tools.append(replay);
    function limits() {
      let end = ui.follow.checked
        ? buffer.duration - (cues.at(-1).t - q.t)
        : (cues[i + 1]?.t ?? buffer.duration);
      slider.min = number.min = (cues[i - 1]?.t ?? -0.03) + 0.03;
      slider.max = number.max = Math.max(+slider.min, end - 0.03);
    }
    function display() {
      stamp.textContent =
        clock(q.t) +
        "." +
        String(Math.floor(q.t * 100 + 0.0001) % 100).padStart(2, "0");
      number.value = slider.value = q.t.toFixed(2);
    }
    limits();
    display();
    r.onfocusin = r.onclick = () => {
      if (tapIndex < 0) selectLine(i);
    };
    stamp.onclick = () => seek(q.t);
    input.value = q.text;
    input.onfocus = () => remember();
    input.oninput = () => {
      revision++;
      q.text = input.value;
      ui.tapFrom.options[i].text = i + 1 + " · " + q.text;
      delete q.punch;
      delete q.accents;
      delete q.felt;
      feelSoon();
      sample();
      ui.crash.options[i].text = i + 1 + " · " + q.text.slice(0, 35);
      dirty();
      delete q.words;
      q.review = true;
      r.classList.add("review");
      updateReview();
      syncTools();
      paint();
    };
    function move(t, drag = false) {
      if (!Number.isFinite(t)) return display();
      if (!drag) remember();
      endTap();
      shift(
        cues,
        i,
        ui.snap.checked ? beat(t, grid) : t,
        ui.follow.checked,
        buffer.duration,
      );
      q.fixed = true;
      revision++;
      if (audio.paused) seek(q.t);
      else paint();
      if (drag) display();
      else rows();
    }
    number.onchange = () => move(number.valueAsNumber);
    number.onkeydown = (e) => {
      if (e.key === "Enter") number.blur();
    };
    slider.onpointerdown = remember;
    slider.onkeydown = (e) => {
      if (!e.repeat) remember();
    };
    slider.oninput = () => move(+slider.value, true);
    slider.onchange = rows;
    now.onclick = () => move(audio.currentTime);
    minus.onclick = () =>
      move(q.t - (ui.snap.checked ? 60 / grid.bpm : +ui.nudge.value));
    plus.onclick = () =>
      move(q.t + (ui.snap.checked ? 60 / grid.bpm : +ui.nudge.value));
    del.append(createElement(X));
    del.disabled = cues.length === 1;
    del.onclick = () => {
      endTap();
      remember();
      cues.splice(i, 1);
      rows();
    };
    r.classList.toggle("picked", i === +ui.tapFrom.value);
    ui.rows.append(r);
  });
  if (activeTab === "timePane") timelineUI.render();
  paint();
}
let tapIndex = -1,
  taps = [];
function selectLine(index) {
  const i = Math.min(cues.length - 1, index);
  ui.tapFrom.value = String(i);
  sample();
  Array.from(ui.rows.children).forEach((r, k) =>
    r.classList.toggle("picked", i === k),
  );
}
ui.tapFrom.onchange = () => {
  selectLine(+ui.tapFrom.value);
  seek(cues[+ui.tapFrom.value].t);
};
function endTap() {
  document.body.classList.remove("tapping");
  ui.tapGuide.hidden = true;
  tapIndex = -1;
  taps = [];
  ui.tap.textContent = "Tap sync";
  ui.tapFrom.disabled = false;
  ui.backTap.hidden = ui.finish.hidden = true;
  ui.add.hidden = false;
  ui.rows.inert = false;
}
function updateTap() {
  document.body.classList.add("tapping");
  ui.tapGuide.hidden = false;
  ui.tapGuide.textContent =
    (cues[tapIndex - 1]?.text || "Listen for the first line") +
    "\n" +
    (cues[tapIndex]?.text || "Complete") +
    "\n" +
    (cues[tapIndex + 1]?.text || "");
  ui.backTap.disabled = !taps.length;
  ui.tap.textContent =
    tapIndex < cues.length ? "Tap · " + cues[tapIndex].text : "Done";
  selectLine(tapIndex);
  const el = ui.rows.children[Math.min(tapIndex, cues.length - 1)];
  if (el) ui.rows.scrollTop = el.offsetTop - ui.rows.children[0].offsetTop - 65;
}
function lead(t) {
  replayEnd = null;
  seek(Math.max(0, t - 1.6));
  audio.play().catch(error);
}
ui.finish.onclick = () => {
  audio.pause();
  endTap();
};
ui.backTap.onclick = () => {
  const previous = taps.pop();
  if (!previous) return;
  tapIndex = previous.i;
  cues.splice(tapIndex, previous.old.length, ...previous.old);
  rows();
  updateTap();
  lead(previous.time);
  error("Rewound. Tap the line again.");
};
ui.tap.onclick = () => {
  if (!buffer) return;
  if (tapIndex === cues.length) {
    ui.finish.click();
    return;
  }
  if (tapIndex < 0) {
    if (!cues.some((q) => q.text.trim())) return error("Paste lyrics first.");
    remember();
    tapIndex = +ui.tapFrom.value;
    ui.tapFrom.disabled = ui.add.hidden = ui.rows.inert = true;
    ui.backTap.hidden = ui.finish.hidden = false;
    lead(tapIndex ? cues[tapIndex].t : 0);
    error("Tap at the start of each line. Undo tap rewinds one step.");
  } else {
    const time = audio.currentTime,
      i = tapIndex;
    const t = ui.snap.checked ? beat(time, grid) : time;
    const floor = (cues[i - 1]?.t ?? -0.03) + 0.03;
    if (t < floor - 0.001 || t > buffer.duration - 0.03 * (cues.length - i))
      return error("Wait for the next line, or seek to a valid time.");
    const old = [structuredClone(cues[i])];
    taps.push({ i, time, old });
    moveCue(cues[i], Math.max(floor, t) - cues[i].t);
    delete cues[i].words;
    cues[i].review = false;
    cues[i].fixed = true;
    for (
      let j = i + 1;
      j < cues.length && cues[j].t < cues[j - 1].t + 0.03;
      j++
    ) {
      old.push(structuredClone(cues[j]));
      moveCue(cues[j], cues[j - 1].t + 0.03 - cues[j].t);
      cues[j].fixed = false;
      delete cues[j].words;
      cues[j].review = true;
    }
    tapIndex++;
    rows();
    if (tapIndex === cues.length)
      error("Last line marked. Undo tap to retry, or Stop to finish.");
  }
  updateTap();
};
audio.onended = () => {
  if (tapIndex >= 0) error("Playback ended. Undo a tap or seek to continue.");
};
ui.theme.onchange = () => {
  theme();
  dirty();
};
ui.follow.onchange = rows;
ui.undo.onclick = () => undoTo(history, future);
ui.bpm.onchange = () => {
  grid.bpm =
    +ui.bpm.value >= 30 && +ui.bpm.value <= 300 ? +ui.bpm.value : grid.bpm;
  ui.bpm.value = grid.bpm;
  dirty();
  paint();
};
ui.add.onclick = () => {
  let t = audio.currentTime;
  while (cues.some((q) => Math.abs(q.t - t) < 0.05)) t += 0.5;
  if (t >= buffer.duration) return error("Seek to a free position first.");
  let q = { t, text: "" };
  endTap();
  remember();
  cues.push(q);
  cues.sort((a, b) => a.t - b.t);
  rows();
  ui.rows.children[cues.indexOf(q)].children[1].focus();
};
// Accepts Gliss JSON, LRC or plain lines. Returns how the times were set.
function useLyrics(raw) {
  const text = raw.trim();
  if (!text) return null;
  if (/^(?:\{|\[\s*[{[])/.test(text)) {
    replaceTimed(text);
    return "timed";
  }
  const lrc = parseLRC(text);
  if (lrc) {
    const timed = lrc.filter((q) => q.t < buffer.duration && q.text);
    if (!timed.length) throw Error("No LRC lines fall inside this track.");
    ui.tapFrom.value = "0";
    remember();
    cues = timed.map((q) => ({ ...q, review: false }));
    rows();
    error("Imported " + cues.length + " LRC lines.");
    return "timed";
  }
  const all = text.split(/\r?\n/).filter((x) => x.trim()),
    lines = all.filter((x) => !isLabel(x)),
    skipped = all.length - lines.length;
  if (!lines.length) return null;
  ui.tapFrom.value = "0";
  remember();
  cues = lines.map((text, i) => ({
    text,
    t: Math.max(
      0,
      Math.min(
        buffer.duration - 0.03,
        buffer.duration / lines.length > 60 / grid.bpm
          ? beat((i * buffer.duration) / lines.length, grid)
          : (i * buffer.duration) / lines.length,
      ),
    ),
    review: true,
  }));
  rows();
  error(
    (skipped ? "Left out " + skipped + " section labels. " : "") +
      "Lines are spaced evenly for now. Use Tap sync, Gliss JSON or AI to time them.",
  );
  return "estimated";
}
// Web players hide their audio, so look for published line times instead.
async function timeByTitle() {
  const rev = revision,
    link = trackLink,
    lines = sung(cues);
  if (!lines.length) return;
  error("Looking for line timing…");
  let found = null,
    offline = false;
  try {
    found = await findTiming({
      title: ui.title.textContent,
      lines,
      duration: buffer.duration,
    });
  } catch {
    offline = true;
  }
  if (rev !== revision || trackLink !== link) return;
  if (!found)
    return error(
      (offline
        ? "Could not reach LRCLIB."
        : "No published timing matches these lyrics.") +
        " Lines are spaced evenly. Use Tap sync, or add the song file for AI.",
    );
  remember();
  cues = found.cues;
  rows();
  const check = cues.filter((q) => q.review).length;
  error(
    "Timed " +
      cues.length +
      " lines from a published version." +
      (check ? " Check " + check + " marked !." : "") +
      (found.off > 2.5
        ? " That version is " +
          Math.round(found.off) +
          " seconds different in length."
        : "") +
      " If lines run early or late, use Shift all.",
  );
}
ui.paste.onclick = () => {
  ui.lyricText.value = cues.map((q) => q.text).join("\n");
  endTap();
  ui.words.showModal();
};
ui.syncPaste.onclick = () => {
  if (!ui.lyricText.value.trim()) return;
  if (!services.align || !currentBlob) {
    ui.pasteHelp.textContent = currentBlob
      ? "ElevenLabs is not connected yet. Choose Use lyrics to time them another way."
      : "ElevenLabs needs the song file. Choose Use lyrics, then add the file or use Tap sync.";
    return;
  }
  ui.apply.click();
  ui.ai.click();
};
ui.freePaste.onclick = () => {
  if (!ui.lyricText.value.trim()) return;
  ui.apply.click();
  if (!ui.words.open) ui.freeSync.click();
};
ui.apply.onclick = () => {
  try {
    const kind = useLyrics(ui.lyricText.value);
    if (!kind) return;
    ui.words.close();
    if (kind === "estimated" && remote && !currentBlob) timeByTitle();
  } catch (e) {
    ui.pasteHelp.textContent = readable(e);
  }
};
document
  .querySelectorAll(".close")
  .forEach((b) => (b.onclick = () => b.parentNode.close()));
ui.change.onclick = () => {
  linked = audio === localAudio ? null : trackLink;
  audio.pause();
  ui.source.showModal();
};
ui.source.onclose = () => {
  ui.link.value = ui.linkTitle.value = ui.linkLyrics.value = "";
  ui.linkTitle.hidden = true;
  ui.hint.textContent = "";
  if (!loading) linked = null;
};
const restored = (project) =>
  project.id
    ? "Project restored."
    : "Shared song opened. Choose Save project to keep your copy.";
async function load(file, project) {
  if (loading) return;
  if (saveTimer) await saveProject();
  if (
    saveFailed &&
    !confirm("Album could not save your changes. Continue and discard them?")
  )
    return;
  const keep =
    linked &&
    trackLink === linked &&
    !currentBlob &&
    file &&
    !project &&
    cues.some((c) => c.text.trim());
  loading = true;
  ui.choices.hidden = true;
  $(".panel").inert = true;
  replayEnd = null;
  ui.save.disabled = true;
  ui.library.disabled = true;
  endTap();
  job?.abort();
  ui.source.close();
  audio.pause();
  error("Reading audio…");
  ui.change.disabled = ui.publish.disabled = ui.play.disabled = true;
  try {
    let blob = file || (await (await fetch("./gone.mp3")).blob());
    if (project) blob = await mend(blob);
    let data = await blob.arrayBuffer();
    error("Decoding audio…");
    let decoded = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(
      data,
    );
    if (remote || !ui.dock.hidden) exitWeb();
    if (trackURL) URL.revokeObjectURL(trackURL);
    setCover(
      project?.art != null
        ? storedCover(project)
        : await artwork(blob).catch(() => null),
      project?.art === "" ? "none" : project?.artBy,
    );
    currentBlob = blob;
    const name =
      project?.title ||
      (file && linked?.name) ||
      file?.name ||
      "After You’ve Gone";
    restoreStudio(project, name);
    projectID = project?.id;
    projectName = project?.name;
    hosted = project?.hosted ?? null;
    trackLink = project?.link ?? (file ? linked : null);
    linked = null;
    ui.saved.textContent = project?.id ? "Saved" : "";
    buffer = decoded;
    grid = rhythm(buffer);
    isDemo = project?.demo ?? !file;
    if (isDemo) grid = { bpm: 76, origin: 0.13 };
    else if (Number.isFinite(project?.origin)) grid.origin = project.origin;
    ui.bpm.value = grid.bpm;
    ui.theme.value = "Auto";
    ui.tapFrom.value = "0";
    history = [];
    ui.undo.disabled = true;
    audio.src = trackURL = URL.createObjectURL(blob);
    ui.title.textContent = project?.title || trackLink?.name || name;
    ui.title.title = trackLink?.href || ui.title.textContent;
    ui.meta.textContent =
      (isDemo ? "Marion Harris · 1918" : trackLink?.href || "Local audio") +
      " · " +
      clock(buffer.duration);
    ui.seek.max = buffer.duration;
    ui.end.textContent = clock(buffer.duration);
    let samples = buffer.getChannelData(0),
      step = samples.length / 120;
    $(".wave svg").removeAttribute("style");
    $(".wave svg").innerHTML = Array.from({ length: 120 }, (_, i) => {
      let h = 4;
      for (let j = 0; j < step; j += 17)
        h = Math.max(h, Math.abs(samples[Math.floor(step * i + j)]) * 82);
      return (
        '<rect x="' +
        i * 5 +
        '" y="' +
        (30 - h / 2) +
        '" width="3" rx="1.5" height="' +
        h +
        '"/>'
      );
    }).join("");
    $(".wave svg").style.mask =
      'url("data:image/svg+xml,' +
      encodeURIComponent(
        $(".wave svg").outerHTML.replace(
          "<svg",
          '<svg xmlns="http://www.w3.org/2000/svg"',
        ),
      ) +
      '") center/100% 100%';
    $(".wave svg").replaceChildren();
    const retained = keep ? cues.filter((q) => q.t < buffer.duration) : [];
    cues = retained.length
      ? retained
      : file
        ? [{ t: 0, text: "", review: true }]
        : demoCues();
    ui.crash.replaceChildren();
    ui.glow.checked = project?.glow ?? true;
    ui.syntax.value = project?.syntax ?? (project ? "Calls" : "Mixed");
    ui.effects.value = project?.effects ?? "Cinema";
    if (project) {
      cues = project.cues;
      grid.bpm = project.bpm;
      ui.bpm.value = grid.bpm;
      for (const k of ["lang", "motion", "theme"]) ui[k].value = project[k];
    }
    rows();
    if (project) ui.crash.value = project.crash;
    crashable();
    if (!cover && project?.palette) cover = { palette: project.palette };
    theme();
    autoCover(!project);
    paint();
    if (!guest) tab(file && !project ? "lyricsPane" : "trackPane");
    error(
      project
        ? restored(project)
        : file
          ? retained.length
            ? "Web timings retained. Check the recording offset."
            : "Song loaded. Paste the lyrics, or transcribe them with Gemini."
          : "",
    );
  } catch (e) {
    syncTools();
    error("Cannot decode this track. Try WAV. " + e.message);
  } finally {
    loading = false;
    $(".panel").inert = false;
    ui.library.disabled = false;
    ui.change.disabled = false;
    ui.save.disabled = ui.publish.disabled = ui.shareOpen.disabled = !buffer;
    ui.playback.disabled = ui.play.disabled = !buffer;
    settled();
  }
}
ui.file.onchange = async () => {
  if (ui.file.files.length) {
    if (!linked && !currentBlob) linked = trackLink;
    const lyrics = ui.linkLyrics.value;
    await load(ui.file.files[0]);
    if (lyrics.trim() && currentBlob && !isDemo)
      try {
        useLyrics(lyrics);
      } catch (e) {
        error(readable(e));
      }
  }
  ui.file.value = "";
};
ui.demo.onclick = () => load();
ui.publish.onclick = () => {
  audio.pause();
  ui.done.hidden = true;
  if (currentBlob) return configure();
  $("progress").hidden = true;
  ui.progress.textContent = "";
  ui.silent.hidden = false;
  ui.result.showModal();
};
ui.exportSilent.onclick = configure;
ui.addSong.onclick = () => {
  ui.result.close();
  linked = trackLink;
  ui.file.click();
};
async function render(trial) {
  ui.exportPanel.close();
  const opts = outputSpec(trial);
  renderAbort = new AbortController();
  ui.cancelRender.hidden = false;
  ui.silent.hidden = true;
  if (!ui.result.open) ui.result.showModal();
  let bar = $("progress");
  bar.hidden = false;
  bar.value = 0;
  ui.progress.textContent =
    "Preparing " + opts.width + " × " + opts.height + " MP4…";
  ui.result.querySelector("button").disabled = true;
  ui.result.oncancel = (e) => e.preventDefault();
  try {
    let file = await encode(
      buffer,
      structuredClone(state()),
      (p) => {
        bar.value = p;
        ui.progress.textContent =
          "Rendering MP4 · " + Math.round(p * 100) + "%";
      },
      { ...opts, signal: renderAbort.signal },
    );
    showFile(
      file,
      ui.title.textContent,
      false,
      opts.width +
        " × " +
        opts.height +
        " · " +
        opts.fps +
        " fps" +
        (trial ? " · Test" : ""),
    );
  } catch (e) {
    ui.progress.textContent = renderAbort.signal.aborted
      ? "Render cancelled."
      : "Export failed. Try current Chrome with H.264 encoding. " + e.message;
  } finally {
    ui.cancelRender.hidden = true;
    bar.hidden = true;
    ui.result.querySelector("button").disabled = false;
    ui.result.oncancel = null;
  }
}
ui.result.onclose = () => $("#done video").pause();
await Promise.all(
  [500, 600].map((w) => document.fonts.load(w + ' 48px "IBM Plex Mono"')),
);
let remote = null;
function exitWeb() {
  connecting(false);
  remote?.destroy();
  remote = pending = null;
  ui.dock.hidden = true;
  ui.dock.replaceChildren();
  ui.dock.classList.remove("tucked");
  tucked = false;
  audio = localAudio;
  monitor.attach();
}
function connecting(on) {
  // Change track stays reachable, so a stuck player can be left at any time.
  for (const el of $(".panel").children)
    if (!el.matches("#trackPane,#status")) el.inert = on;
  ui.save.disabled = ui.publish.disabled = ui.shareOpen.disabled = on;
  ui.playback.disabled = ui.seek.disabled = on;
}
const service = (info) =>
  info.silent
    ? "No sound"
    : info.direct
      ? "Web audio"
      : info.href.includes("spotify")
        ? "Spotify"
        : "YouTube";
// Who chose the cover: "auto" by name, "own" by the user, "none" removed it,
// undefined when it came with the file or is still missing.
let coverBy,
  coverRun = 0;
const storedCover = (p) =>
  p?.art || p?.palette ? { url: p.art || undefined, palette: p.palette } : null;
function setCover(next, by) {
  coverRun++;
  cover = next;
  coverBy = by;
  $(".cover").style.backgroundImage = next?.url ? "url(" + next.url + ")" : "";
  $(".cover").style.backgroundSize = next?.url ? "cover" : "";
  $(".cover svg").style.visibility = next?.url ? "hidden" : "visible";
  // Playback Mode and shared songs show it too.
  document.body.classList.toggle("covered", !!next?.url);
  if (next?.url)
    document.body.style.setProperty("--cover", "url(" + next.url + ")");
  else document.body.style.removeProperty("--cover");
}
async function fetchCover(image) {
  const res = await fetch(image, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw Error("That cover could not be loaded.");
  const found = await swatch(await res.blob());
  // A black and white cover would drain the whole page of color.
  return found.grey ? { url: found.url } : found;
}
// Fills a missing cover. Keeps the colors a saved or shared song came with.
async function autoCover(fresh) {
  if (guest || isDemo || !buffer || (coverBy && coverBy !== "auto")) return;
  if (cover?.url && coverBy !== "auto") return;
  const run = ++coverRun,
    title = ui.title.textContent;
  try {
    const best = bestCover(await findCovers(title), title, buffer.duration);
    if (!best || run !== coverRun) return;
    songGenre = best.genre;
    paint();
    const found = await fetchCover(best.image);
    if (run !== coverRun || title !== ui.title.textContent) return;
    setCover(
      fresh ? found : { url: found.url, palette: cover?.palette },
      "auto",
    );
    theme();
    if (projectID) dirty();
  } catch {
    /* The default cover stays. One can be chosen by hand. */
  }
}
let picked,
  picking = 0;
const details = (text) => (ui.coverStatus.textContent = text);
function mark(button, choice) {
  picked = choice;
  for (const b of document.querySelectorAll("#coverGrid button, #coverNone"))
    b.setAttribute("aria-pressed", String(b === button));
}
async function searchCovers() {
  const mine = ++picking,
    name = ui.songNameInput.value;
  ui.coverGrid.replaceChildren();
  if (!coverQuery(name)) return details("Type a song name first.");
  details("Looking for covers…");
  try {
    const found = await findCovers(name);
    if (mine !== picking) return;
    details(found.length ? "" : "No covers found. Try “Artist - Song”.");
    for (const c of found.slice(0, 12)) {
      const b = document.createElement("button"),
        img = new Image();
      b.title = c.artist + " · " + c.album;
      img.alt = "Cover of " + c.album + " by " + c.artist;
      img.referrerPolicy = "no-referrer";
      img.onerror = () => b.remove();
      img.src = c.image;
      b.append(img);
      b.setAttribute("aria-pressed", "false");
      b.onclick = () => {
        mark(b, async () => {
          const found = await fetchCover(c.image);
          songGenre = c.genre;
          // The song is certain now, so its preview is the right one.
          if (rec.on && rec.v === 2 && !buffer.getChannelData && c.preview)
            earOf(c.preview)
              .then((ear) => heardAs({ ...ear, bpm: inStep(ear, c.genre) }))
              .catch(() => {});
          return found;
        });
        details(c.album + " · " + c.artist);
      };
      ui.coverGrid.append(b);
    }
  } catch (e) {
    if (mine === picking)
      details(
        e.message.startsWith("The cover")
          ? e.message
          : "Could not reach the cover search. Try again.",
      );
  }
}
function openDetails() {
  if (loading || !buffer) return;
  audio.pause();
  mark(null, undefined);
  ui.songNameInput.value = ui.title.textContent;
  ui.details.showModal();
  if (isDemo) {
    picking++;
    ui.coverGrid.replaceChildren();
    details("");
  } else searchCovers();
}
ui.detailsOpen.onclick = ui.coverOpen.onclick = openDetails;
ui.detailsCancel.onclick = () => ui.details.close();
ui.details.addEventListener("close", () => picking++);
ui.coverFind.onclick = searchCovers;
ui.coverNone.onclick = () => {
  mark(ui.coverNone, null);
  details("The cover will be removed.");
};
ui.coverUpload.onclick = () => ui.coverFile.click();
ui.coverFile.onchange = async () => {
  const file = ui.coverFile.files[0];
  ui.coverFile.value = "";
  if (!file) return;
  try {
    const own = await swatch(file);
    mark(null, async () => own);
    details("Using " + file.name + ".");
  } catch {
    details("This image could not be read. Use a JPG or PNG.");
  }
};
ui.songNameInput.onkeydown = (e) => {
  if (e.key === "Enter") ui.detailsSave.click();
};
ui.detailsSave.onclick = async () => {
  const name = ui.songNameInput.value.replace(/\s+/g, " ").trim(),
    old = ui.title.textContent;
  if (!name) return details("Type a song name first.");
  ui.detailsSave.disabled = true;
  try {
    const next = picked ? await picked() : null;
    if (!ui.details.open) return;
    if (picked !== undefined) {
      setCover(next, picked ? "own" : "none");
      theme();
    }
    if (name !== old) {
      ui.title.textContent = name;
      if (!trackLink) ui.title.title = name;
      // A name given in the Album on purpose is kept.
      if (projectName === old) projectName = name;
    }
    ui.details.close();
    if (name !== old || picked !== undefined) dirty();
    if (name !== old && picked === undefined) autoCover(true);
    if (name !== old) hearLink(true);
  } catch {
    details("That cover could not be loaded. Choose another.");
  } finally {
    ui.detailsSave.disabled = false;
  }
};
// Hiding only changes how the player looks. It stays loaded and in control.
let tucked = false;
function tuck(on) {
  tucked = on;
  const connected = audio !== localAudio && !pending;
  ui.dock.classList.toggle("tucked", on && connected);
  const button = ui.dock.querySelector(".tuck"),
    frame = ui.dock.querySelector("iframe");
  if (frame) frame.inert = on && connected;
  if (button) {
    button.hidden = !connected;
    button.textContent = on ? "Show player" : "Hide player";
  }
}
async function connect(info, { lyrics = "", lookup = true, project } = {}) {
  if (saveTimer) await saveProject();
  if (
    saveFailed &&
    !confirm("Album could not save your changes. Continue and discard them?")
  )
    return;
  ui.source.close();
  audio.pause();
  endTap();
  job?.abort();
  if (remote || !ui.dock.hidden) exitWeb();
  const who = service(info),
    before = [ui.title.textContent, ui.meta.textContent];
  ui.title.textContent = info.name;
  ui.meta.textContent = "Connecting to " + who + "…";
  if (!guest) tab("trackPane");
  connecting(true);
  const mount = document.createElement("div"),
    hint = document.createElement("p"),
    upload = document.createElement("button");
  upload.textContent = "Add song file";
  upload.onclick = () => {
    linked = info;
    ui.file.click();
  };
  hint.textContent = "Loading " + who + "…";
  ui.dock.hidden = !!info.silent;
  const toggle = document.createElement("button");
  toggle.className = "tuck";
  toggle.hidden = true;
  toggle.onclick = () => {
    tuck(!tucked);
    dirty();
  };
  ui.dock.replaceChildren(
    mount,
    hint,
    ...(info.silent || info.direct ? [] : [toggle]),
    ...(guest ? [] : [upload]),
  );
  tuck(!!project?.hidePlayer);
  if (!guest) ui.dock.scrollIntoView({ block: "center" });
  const here = () => hint.isConnected;
  const fail = (msg) => {
    if (!here()) return;
    hint.textContent = msg;
    // A problem inside the player can only be fixed where it is visible.
    tuck(false);
    bare(false);
    if (audio !== localAudio) return;
    // Nothing connected. The previous local song is still loaded.
    if (currentBlob) [ui.title.textContent, ui.meta.textContent] = before;
    else ui.meta.textContent = "Not connected";
    if (!pending) connecting(false);
    ui.play.disabled = !buffer && !pending;
    error(msg);
  };
  // Phones often let a web player start only from a tap inside it.
  const stuck = () => {
    if (!here()) return;
    tuck(false);
    bare(false);
    ui.begin.hidden = true;
    hint.textContent = `Press play inside the ${who} player to start the song.`;
    error(hint.textContent);
    ui.dock.scrollIntoView({ block: "center" });
  };
  const ready = (p) => {
    if (!here()) return;
    pending = null;
    connecting(false);
    localAudio.pause();
    clearTimeout(saveTimer);
    currentBlob = null;
    restoreStudio(project, info.name);
    projectID = project?.id;
    projectName = project?.name;
    hosted = project?.hosted ?? null;
    audio = p;
    for (const key of ["onplay", "onpause", "onseeked", "onended"])
      audio[key] = localAudio[key];
    audio.onplay = () => {
      if (/^Press play/.test(hint.textContent)) hint.textContent = "";
      localAudio.onplay();
    };
    tuck(tucked);
    audio.onrate = (v) => monitor.reported(v);
    monitor.attach(!!p.spotify);
    buffer = { duration: p.duration };
    grid = { bpm: project?.bpm ?? 120, origin: project?.origin ?? 0 };
    ui.bpm.value = grid.bpm;
    setCover(
      storedCover(project),
      project?.art === "" ? "none" : project?.artBy,
    );
    isDemo = false;
    trackLink = info.silent ? null : info;
    ui.title.textContent = project?.title || info.name;
    ui.title.title = info.href || "";
    ui.meta.textContent = who + " · " + clock(buffer.duration);
    ui.end.textContent = clock(buffer.duration);
    ui.seek.max = buffer.duration;
    $(".wave svg").removeAttribute("style");
    history = [];
    ui.undo.disabled = true;
    ui.tapFrom.value = "0";
    ui.play.disabled = ui.playback.disabled = false;
    ui.crash.replaceChildren();
    cues = project?.cues ?? [{ t: 0, text: "", review: true }];
    if (project) restore(project);
    if (!guest) tab("lyricsPane");
    loading = true;
    try {
      rows();
    } finally {
      loading = false;
    }
    if (project) ui.crash.value = project.crash;
    crashable();
    theme();
    audio.onpause();
    ui.saved.textContent = projectID ? "Saved" : "";
    const clipped = p.spotify && p.duration < 31;
    hint.textContent = clipped
      ? "Spotify only plays a 30-second clip here. Sign in to Spotify in this browser and load it again, or use a YouTube link."
      : p.spotify
        ? "Spotify controls its own speed and volume."
        : "";
    settled();
    if (guest) return welcome();
    if (!info.silent) autoCover(!project);
    hearLink();
    if (project) return error(restored(project));
    if (!lyrics.trim()) return error("Connected. Now paste the lyrics.");
    try {
      const kind = useLyrics(lyrics);
      if (clipped) error(hint.textContent);
      else if (kind === "estimated" && lookup) timeByTitle();
    } catch (e) {
      error(readable(e));
    }
  };
  try {
    const player = info.silent
      ? silentPlayer(project.duration)
      : await webPlayer(
          info,
          mount,
          ready,
          fail,
          (p) => {
            if (!here() || audio === p) return;
            pending = p;
            ui.play.disabled = false;
            ui.meta.textContent = "Press play to connect " + who;
            hint.textContent = "Press play to connect " + who + ".";
            if (guest) welcome();
          },
          stuck,
        );
    if (!here()) return player?.destroy();
    remote = player;
    if (info.silent) ready(player);
  } catch (e) {
    fail(e.message);
  }
}
function restore(project) {
  ui.glow.checked = project.glow ?? true;
  ui.syntax.value = project.syntax ?? "Calls";
  ui.effects.value = project.effects ?? "Cinema";
  for (const k of ["lang", "motion", "theme"]) ui[k].value = project[k];
}
let titled = 0;
async function songTitle(href) {
  const endpoint = href.includes("spotify")
    ? "https://open.spotify.com/oembed?url="
    : "https://www.youtube.com/oembed?format=json&url=";
  const r = await fetch(endpoint + encodeURIComponent(href), {
    credentials: "omit",
    signal: AbortSignal.timeout(6000),
  });
  if (!r.ok) throw Error("unavailable");
  const { title: full = "", author_name = "" } = await r.json();
  const title = songName(full);
  // Music channels put the artist in the channel name.
  const artist = author_name.replace(/ - Topic$|VEVO$/i, "").trim();
  return / - Topic$/.test(author_name) && !title.includes(" - ")
    ? artist + " - " + title
    : title;
}
ui.link.oninput = async () => {
  const mine = ++titled;
  ui.hint.textContent = "";
  ui.linkTitle.hidden = true;
  ui.linkTitle.value = "";
  let found;
  if (sharedIn(ui.link.value)) {
    ui.hint.textContent =
      "Nullverse link. It already has its lyrics and timing.";
    return;
  }
  try {
    found = resolveLink(ui.link.value);
  } catch {
    return;
  }
  if (!found.href) return;
  if (found.href.includes("spotify"))
    ui.hint.textContent =
      "Spotify plays the full song only when you are signed in to Spotify in this browser. YouTube links work for everyone.";
  ui.linkTitle.hidden = false;
  try {
    const name = await songTitle(found.href);
    if (mine === titled && !ui.linkTitle.value) ui.linkTitle.value = name;
  } catch {
    /* The title can be typed by hand. */
  }
};
ui.link.onkeydown = (e) => {
  if (e.key === "Enter") ui.embed.click();
};
ui.embed.onclick = async () => {
  const raw = ui.link.value.trim(),
    lyrics = ui.linkLyrics.value;
  if (!raw) return void (ui.hint.textContent = "Paste a song link first.");
  if (sharedIn(raw)) {
    ui.embed.disabled = true;
    await useShared(
      raw,
      (text) => (ui.hint.textContent = text),
      async (project) => {
        if (raw !== ui.link.value.trim() || !ui.source.open) return;
        ui.link.value = "";
        ui.source.close();
        await showShared(project);
      },
    );
    ui.embed.disabled = false;
    return;
  }
  ui.embed.disabled = true;
  ui.hint.textContent = "Checking link…";
  try {
    const { audio: direct, href } = resolveLink(raw);
    const still = () => raw === ui.link.value.trim() && ui.source.open;
    if (!direct) {
      const name =
        ui.linkTitle.value.trim() ||
        (await songTitle(href).catch(() => "")) ||
        (href.includes("spotify") ? "Spotify song" : "YouTube song");
      if (!still()) return;
      return await connect(
        { name, href },
        { lyrics, lookup: ui.lookup.checked },
      );
    }
    ui.hint.textContent = "Downloading audio…";
    const file = new URL(direct).pathname.split("/").pop() || "Web audio";
    const response = await fetch(direct, {
      credentials: "omit",
      signal: AbortSignal.timeout(60000),
    }).catch(() => null);
    if (!still()) return;
    // Hosts may refuse downloads yet still allow playback.
    if (!response)
      return await connect(
        { direct: true, href: direct, name: file },
        { lyrics, lookup: ui.lookup.checked },
      );
    if (!response.ok)
      throw Error(
        "Audio unavailable (HTTP " +
          response.status +
          "). Check the link or choose the song file.",
      );
    if (
      !/^audio\//i.test(response.headers.get("content-type") || "") &&
      !/\.(mp3|wav|m4a)$/i.test(new URL(direct).pathname)
    )
      throw Error("This link opens a page, not a song. Choose the song file.");
    const blob = await response.blob();
    if (!still()) return;
    await load(
      new File([blob], file, {
        type: response.headers.get("content-type") || "audio/mpeg",
      }),
    );
    if (lyrics.trim()) useLyrics(lyrics);
  } catch (e) {
    if (ui.source.open) ui.hint.textContent = readable(e);
    else error(readable(e));
  } finally {
    ui.embed.disabled = false;
  }
};
ui.enter.onclick = () => ui.paste.click();
ui.generate.onclick = () => ui.ai.click();
// The build embeds only the public Worker origin. Access codes stay in memory.
const workerURL = import.meta.env.VITE_WORKER_URL || "";
const localServer = location.origin === "http://127.0.0.1:4389";
const remoteServer =
  location.origin === "https://cardin-ia.github.io" &&
  /^https:\/\/nullverse-vocals\.[a-z0-9-]+\.workers\.dev$/.test(workerURL);
const apiBase = remoteServer ? workerURL : "";
let ownerCode = "",
  visitorKey = "";
// Owner code, the visitor's own ElevenLabs key, or a free song. Null cancels.
async function access(kind) {
  if (!remoteServer) return {};
  if (!services.own)
    return (await unlock()) ? { Authorization: "Bearer " + ownerCode } : null;
  const align = kind === "align";
  const held = () =>
    ownerCode
      ? { Authorization: "Bearer " + ownerCode }
      : align && visitorKey
        ? { Authorization: "Key " + visitorKey }
        : null;
  if (held()) return held();
  const left = services.free?.left ?? 0;
  ui.freeSong.hidden = !left;
  ui.freeSong.textContent = "Use a free song · " + left + " left today";
  ui.freeNone.hidden = !!left || !services.free;
  ui.keyLabel.textContent = align
    ? "Your ElevenLabs API key"
    : "Owner access code";
  ui.keyHelp.hidden = !align;
  ui.keyUse.classList.toggle("hot", !left);
  ui.advancedKey.open = !left;
  ui.connect.returnValue = "";
  ui.connect.showModal();
  await new Promise((done) =>
    ui.connect.addEventListener("close", done, { once: true }),
  );
  const value = ui.keyValue.value.trim();
  ui.keyValue.value = "";
  if (ui.connect.returnValue === "free") return { free: true };
  if (ui.connect.returnValue !== "key") return null;
  if (/^[a-f0-9]{64}$/.test(value)) ownerCode = value;
  else if (align && /^[\w-]{16,128}$/.test(value)) visitorKey = value;
  else
    error(
      align
        ? "That does not look like an ElevenLabs API key."
        : "Use the 64-character Nullverse access code.",
    );
  return held();
}
async function unlock() {
  if (!remoteServer || ownerCode) return true;
  ui.access.returnValue = "";
  ui.access.showModal();
  await new Promise((done) =>
    ui.access.addEventListener("close", done, { once: true }),
  );
  const value = ui.accessCode.value.trim();
  ui.accessCode.value = "";
  if (ui.access.returnValue !== "unlock") return false;
  if (!/^[a-f0-9]{64}$/.test(value)) {
    error("Use the 64-character Nullverse access code.");
    return false;
  }
  ownerCode = value;
  return true;
}
// Enter would press the first button, which spends a free song.
ui.keyValue.onkeydown = (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  ui.keyUse.click();
};
const services = {};
function readable(e) {
  return e instanceof SyntaxError
    ? "Invalid JSON. Paste the complete Gliss output."
    : e.message || String(e);
}
async function checkServices() {
  if (localServer || remoteServer)
    Object.assign(
      services,
      await fetch(apiBase + "/api/status", {
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(6000),
      })
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
    );
  ui.aiWords.closest("label").hidden = ui.aiNote.hidden = !services.feel;
  feelSoon();
  ui.syncPaste.classList.toggle("hot", !!services.align);
  ui.apply.classList.toggle("hot", !services.align);
  if (!services.align) ui.apply.parentElement.prepend(ui.apply);
  ui.service.textContent =
    services.align && services.transcribe
      ? "AI ready"
      : services.align
        ? "ElevenLabs ready"
        : services.transcribe
          ? "Gemini ready"
          : "AI not connected";
  ui.service.classList.toggle("on", !!(services.align || services.transcribe));
  ui.quota.textContent = services.free
    ? services.free.left + " free AI songs left today · resets at midnight UTC"
    : "Manual timing is always available.";
  ui.allowance.textContent = services.free ? ui.quota.textContent : "";
  ui.service.title = ui.quota.textContent;
  syncTools();
}
function replaceTimed(data, strict = false) {
  const result = importTiming(data, buffer.duration, sung(cues), strict);
  endTap();
  remember();
  cues = result;
  ui.tapFrom.value = "0";
  rows();
  seek(cues[0].t);
  error("Imported " + cues.length + " lines. Check ! cues.");
}
ui.jsonOpen.onclick = ui.jsonTrack.onclick = () => {
  ui.jsonError.textContent = "";
  ui.jsonPanel.showModal();
};
ui.jsonFile.onchange = async () => {
  const f = ui.jsonFile.files[0];
  if (!f) return;
  try {
    ui.jsonText.value = await f.text();
  } catch {
    ui.jsonError.textContent = "Could not read file.";
  }
  ui.jsonFile.value = "";
};
ui.jsonApply.onclick = () => {
  try {
    replaceTimed(ui.jsonText.value);
    ui.jsonPanel.close();
    ui.jsonText.value = "";
    if (activeTab === "trackPane") tab("lyricsPane");
  } catch (e) {
    ui.jsonError.textContent = readable(e);
  }
};
async function consent({ title, text, fixed }) {
  ui.consentTitle.textContent = title;
  ui.consentText.textContent = text;
  ui.keepRow.hidden = !fixed;
  ui.keepText.textContent =
    "Keep my " + fixed + " corrected " + (fixed === 1 ? "line" : "lines");
  ui.keepFixed.checked = true;
  ui.consent.returnValue = "";
  ui.consent.showModal();
  await new Promise((done) =>
    ui.consent.addEventListener("close", done, { once: true }),
  );
  return ui.consent.returnValue === "send";
}
ui.ai.onclick = () => runAI();
async function runAI(section) {
  if (job) return;
  const target = section ? cues.slice(section[0], section[1] + 1) : cues;
  const lines = sung(target);
  if (section && !lines.length) return error("Select lyrics first.");
  const kind = lines.length ? "align" : "transcribe",
    name = lines.length ? "ElevenLabs" : "Gemini 3.5 Transcribe";
  if (!currentBlob)
    return error(
      service(trackLink) +
        " does not share its audio. Add the song file to use " +
        name +
        ".",
    );
  if (!services[kind])
    return error(
      name + " is not connected yet. Use Tap sync or Gliss JSON for now.",
    );
  if (!lines.length && buffer.duration > 1800)
    return error("Gemini can time up to 30 minutes of audio.");
  const pass = await access(kind);
  if (!pass || job) return;
  const { free, ...credentials } = pass;
  const ownKey = !!credentials.Authorization?.startsWith("Key ");
  const fixed = lines.length ? target.filter((q) => q.fixed).length : 0;
  const agreed = await consent({
    title: (section ? "Send selected section to " : "Send to ") + name + "?",
    text:
      "Allow roughly 15–90 seconds, longer for full songs. " +
      (section ? "Only the selected section is sent from “" : "This sends “") +
      ui.title.textContent +
      "”" +
      (lines.length ? " and its lyrics" : "") +
      " to " +
      name +
      (remoteServer ? " through the Nullverse server" : "") +
      (free
        ? ". It uses one of your free songs for today."
        : ". It may use your " +
          (ownKey ? "own " : "") +
          (lines.length ? "ElevenLabs" : "Google") +
          " quota.") +
      " Only send recordings you are allowed to share.",
    fixed,
  });
  if (!agreed || job) return;
  endTap();
  audio.pause();
  const rev = revision,
    keep = ui.keepFixed.checked;
  job = new AbortController();
  ui.ai.disabled = ui.generate.disabled = true;
  ui.cancelAI.hidden = false;
  ui.cancelAI.onclick = () => job?.abort();
  try {
    const segment = section
      ? sliceAudio(buffer, section[2], section[3])
      : buffer;
    let media = section ? await compact(segment, true) : currentBlob;
    if (media.size > 5 * 1024 * 1024) {
      error("Making a smaller copy to send…");
      media = await compact(segment, true);
      if (media.size > 13.9 * 1024 * 1024)
        throw Error("This recording is too long to send.");
    }
    job.signal.throwIfAborted();
    error("Waiting for " + name + "…");
    const body = new FormData(),
      type = await audioType(media);
    body.append(
      "audio",
      media.slice(0, media.size, type),
      "song." +
        { "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/wav": "wav" }[type],
    );
    if (lines.length) body.append("lyrics", lines.join("\n"));
    const res = await fetch(apiBase + "/api/" + kind, {
      credentials: "omit",
      redirect: "error",
      method: "POST",
      body,
      headers: {
        "x-nullverse": "confirm",
        ...credentials,
      },
      signal: job.signal,
    });
    if (res.status === 401) ownerCode = "";
    const result = await res.json().catch(() => ({}));
    if (!res.ok && ownKey && /your API key/.test(result.error)) visitorKey = "";
    if (free) checkServices();
    if (!res.ok) throw Error(result.error || "The server did not answer.");
    if (rev !== revision)
      return error("You edited the lyrics while waiting, so they were kept.");
    const input = structuredClone(target);
    if (section)
      for (const q of input) {
        const fixed = q.fixed;
        moveCue(q, -section[2]);
        q.fixed = fixed;
      }
    const timed = fit(result, {
      duration: segment.duration,
      cues: input,
      silent: loudness(segment),
      keep,
    });
    remember();
    if (section)
      for (const q of timed) {
        const fixed = q.fixed;
        moveCue(q, section[2]);
        q.fixed = fixed;
      }
    if (section) cues.splice(section[0], target.length, ...timed);
    else cues = timed;
    ui.tapFrom.value = String(section?.[0] ?? 0);
    rows();
    seek(timed[0].t);
    const check = timed.filter((q) => q.review).length;
    error(
      (lines.length ? "Aligned " : "Transcribed ") +
        timed.length +
        (timed.length === 1 ? " line." : " lines.") +
        (check
          ? " " + check + " marked ! need a listen."
          : lines.length
            ? ""
            : " Read them through before exporting."),
    );
  } catch (e) {
    if (rev === revision)
      error(job.signal.aborted ? "Cancelled." : readable(e));
  } finally {
    job = null;
    ui.ai.disabled = ui.generate.disabled = false;
    ui.cancelAI.hidden = true;
  }
}
// Timing on the visitor's own device. No key, no limit, nothing sent.
ui.freeSync.onclick = () => runFree();
async function runFree() {
  if (job || !buffer) return;
  if (location.protocol === "file:")
    return error("Free alignment works on the Nullverse website.");
  const lines = sung(cues);
  if (!lines.length) return error("Paste the lyrics first.");
  if (buffer.duration > 900)
    return error("Free alignment can time up to 15 minutes of audio.");
  const linkOnly = !currentBlob,
    playable = linkOnly && !!trackLink && canHear(),
    who = trackLink ? service(trackLink) : "this link";
  const [kept, gpu] = await Promise.all([modelsKept(), graphics()]);
  if (job) return;
  ui.freeText.textContent =
    (linkOnly
      ? who +
        " does not share its audio. " +
        (playable
          ? "Nullverse can listen while the song plays once from start to end. Your browser will ask to share this tab. Keep its audio on. Or choose the same recording as a file. It is only used for timing. "
          : "Choose the same recording as a file. It is only used for timing, and the link stays your player. ")
      : "") +
    "The song is timed in your browser and never uploaded. Free, with no daily limit." +
    (kept
      ? ""
      : " The first time downloads about " +
        megabytes +
        " MB, kept in this browser.");
  ui.freeSpeed.textContent = matchMedia("(pointer: coarse)").matches
    ? "A computer is best for this. Phones can be slow or run out of memory, so save your project first."
    : gpu
      ? "Keep this tab open while it works."
      : "This browser offers no graphics speed-up, so a full song can take 10 minutes or more. Chrome or Edge on a computer is fastest.";
  const fixed = cues.filter((q) => q.fixed).length;
  ui.freeKeepRow.hidden = !fixed;
  ui.freeKeepText.textContent =
    "Keep my " + fixed + " corrected " + (fixed === 1 ? "line" : "lines");
  ui.freeKeep.checked = true;
  ui.freeGo.hidden = linkOnly;
  ui.freeHear.hidden = !playable;
  ui.freeFile.hidden = !linkOnly;
  ui.freePanel.returnValue = "";
  ui.freePanel.showModal();
  await new Promise((done) =>
    ui.freePanel.addEventListener("close", done, { once: true }),
  );
  const way = ui.freePanel.returnValue;
  if (way === "file") {
    ui.timingFile.value = "";
    return ui.timingFile.click();
  }
  if (way === "go") alignFree(() => buffer, gpu);
  if (way === "hear")
    alignFree(
      (signal) =>
        hearTab(audio, buffer.duration, {
          signal,
          progress: (f) =>
            error(
              "Listening… " + Math.round(f * 100) + "%. Let the song play.",
            ),
        }),
      gpu,
    );
}
ui.timingFile.onchange = async () => {
  const file = ui.timingFile.files[0];
  if (!file) return;
  alignFree(
    async () => {
      error("Reading the song…");
      const sound = new AudioContext();
      try {
        return await sound.decodeAudioData(await file.arrayBuffer());
      } catch {
        throw Error("Cannot read this file. Try MP3 or WAV.");
      } finally {
        sound.close();
      }
    },
    await graphics(),
  );
};
async function alignFree(source, gpu) {
  if (job) return;
  endTap();
  audio.pause();
  const rev = revision,
    keep = ui.freeKeep.checked,
    lines = sung(cues),
    length = buffer.duration,
    mine = (job = new AbortController());
  ui.ai.disabled = ui.generate.disabled = ui.freeSync.disabled = true;
  ui.cancelAI.hidden = false;
  ui.cancelAI.textContent = "Cancel alignment";
  ui.cancelAI.onclick = () => mine.abort();
  let began = 0;
  try {
    const sound = await source(mine.signal);
    mine.signal.throwIfAborted();
    const heard = await listen(sound, lines, {
      signal: mine.signal,
      gpu,
      progress(step, f) {
        const done = Math.round(f * 100) + "%";
        if (step === "download")
          return error("Downloading the voice model… " + done);
        if (step === "voice") {
          began ||= performance.now() - 1;
          const left = ((performance.now() - began) / 60000) * (1 / f - 1);
          return error(
            "Separating the voice… " +
              done +
              (f > 0.1 && left > 1
                ? ". About " + Math.ceil(left) + " min left"
                : ""),
          );
        }
        if (step === "letters") return error("Hearing the words… " + done);
        error(step === "match" ? "Matching the lyrics…" : "Getting ready…");
      },
    });
    if (rev !== revision)
      return error("You edited the lyrics while waiting, so they were kept.");
    const timed = fit(heard, {
      duration: length,
      cues: structuredClone(cues),
      silent: loudness(sound),
      keep,
    });
    remember();
    cues = timed;
    ui.tapFrom.value = "0";
    rows();
    seek(timed[0].t);
    const check = timed.filter((q) => q.review).length,
      off = Math.abs(sound.duration - length);
    error(
      "Aligned " +
        timed.length +
        (timed.length === 1 ? " line." : " lines.") +
        (heard.doubt > 2.6
          ? " The words were hard to hear, so check the timing."
          : "") +
        (check ? " " + check + " marked ! need a listen." : "") +
        (off > 1.5
          ? " That file is " +
            Math.round(off) +
            " seconds different in length. If lines run early or late, use Shift all."
          : ""),
    );
  } catch (e) {
    if (rev === revision || mine.signal.aborted)
      error(mine.signal.aborted ? "Cancelled." : readable(e));
  } finally {
    job = null;
    ui.ai.disabled = ui.generate.disabled = ui.freeSync.disabled = false;
    ui.cancelAI.hidden = true;
    ui.cancelAI.textContent = "Cancel request";
  }
}
// Phones often report no type, or a wrong one. Read the first bytes instead.
async function audioType(blob) {
  const b = new Uint8Array(await blob.slice(0, 12).arrayBuffer()),
    tag = (i, s) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (tag(0, "RIFF") && tag(8, "WAVE")) return "audio/wav";
  if (tag(4, "ftyp")) return "audio/mp4";
  const mp3 = tag(0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);
  return mp3 ? "audio/mpeg" : "";
}
ui.applyOffset.onclick = () => {
  endTap();
  const d = ui.offset.valueAsNumber / 1000;
  if (!Number.isFinite(d)) return error("Enter milliseconds.");
  remember();
  const t = cues[0].t;
  shift(cues, 0, t + d, true, buffer.duration);
  rows();
  ui.offset.value = 0;
  error("Shifted all cues by " + Math.round((cues[0].t - t) * 1000) + " ms.");
};
window.addEventListener("pagehide", () => {
  if (saveTimer) saveProject();
});
function dirty() {
  if (loading || guest || !buffer) return;
  version++;
  ui.saved.textContent = projectID ? "Saving…" : "Unsaved";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveProject(), 400);
}
async function saveProject(explicit = false) {
  if (!currentBlob && !(remote && trackLink)) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!projectID) {
    projectID = crypto.randomUUID();
    draft = true;
  }
  if (explicit) draft = false;
  const id = projectID,
    stamp = version;
  ui.saved.textContent = "Saving…";
  const item = {
    id,
    draft,
    favorite,
    duration: buffer.duration,
    direction: structuredClone(keptConfig()),
    type: "Project",
    name: projectName || ui.title.textContent,
    title: ui.title.textContent,
    media: currentBlob,
    cues: structuredClone(cues),
    updated: Date.now(),
    demo: isDemo,
    bpm: grid.bpm,
    lang: ui.lang.value,
    syntax: ui.syntax.value,
    motion: ui.motion.value,
    effects: ui.effects.value,
    glow: ui.glow.checked,
    theme: ui.theme.value,
    crash: ui.crash.value,
    link: trackLink,
    origin: grid.origin,
    palette: cover?.palette,
    art: cover?.url ?? (coverBy === "none" ? "" : undefined),
    artBy: coverBy,
    hidePlayer: tucked,
    ...(hosted ? { hosted } : {}),
  };
  try {
    await album("put", item);
    if (
      item.id === projectID &&
      item.media === currentBlob &&
      item.link === trackLink
    ) {
      saveFailed = false;
      projectID = id;
      projectName = item.name;
      if (stamp === version)
        ui.saved.textContent = draft ? "Draft saved" : "Saved";
    }
  } catch (e) {
    saveFailed = true;
    ui.saved.textContent = storageError(e);
  }
}
ui.save.onclick = () => saveProject(true);
function showFile(
  file,
  name = ui.title.textContent,
  stored = false,
  spec = "",
) {
  if (renderURL) URL.revokeObjectURL(renderURL);
  const download = $("#done a");
  $("#done video").src = download.href = renderURL = URL.createObjectURL(file);
  download.download = filename(name);
  ui.sendFile.onclick = () => shareFile(file, download);
  ui.done.hidden = false;
  ui.progress.textContent = name + " · " + spec + " MP4";
  ui.share.hidden = stored;
  ui.share.onclick = () => openShare(file, download);
  ui.saveVideo.hidden = stored;
  ui.saveVideo.disabled = false;
  ui.videoStatus.textContent = "";
  ui.saveVideo.onclick = async () => {
    ui.saveVideo.disabled = true;
    ui.videoStatus.textContent = "Saving…";
    try {
      await album("put", {
        id: crypto.randomUUID(),
        name,
        type: "Video",
        spec,
        art: cover?.url,
        media: file,
        updated: Date.now(),
      });
      ui.videoStatus.textContent = "Saved";
    } catch (e) {
      ui.videoStatus.textContent = storageError(e);
      ui.saveVideo.disabled = false;
    }
  };
}
let previews = [],
  albumRun = 0;
let albumFrame;
function cleanPreviews() {
  cancelAnimationFrame(albumFrame);
  previews.forEach((url) => URL.revokeObjectURL(url));
  previews = [];
}
ui.album.onclose = cleanPreviews;
ui.find.oninput = ui.sort.onchange = () => listAlbum();
ui.restoreFile.onclick = () => ui.backup.click();
ui.backup.onchange = async () => {
  const f = ui.backup.files[0];
  ui.backup.value = "";
  if (!f) return;
  try {
    const p = await unpack(f, optionSets());
    if (!p.media && !p.link) throw Error("This backup is missing audio.");
    await keepShared(p);
    ui.find.value = "";
    ui.sort.selectedIndex = 0;
    await listAlbum();
    ui.albumMessage.textContent = "Restored " + p.title + " as a new project.";
  } catch (e) {
    ui.albumMessage.textContent = readable(e);
  }
};
// A saved project as the drawing code wants it.
function albumState(item) {
  const { direction: cfg = {}, cues, duration = 240 } = item,
    grid = { bpm: item.bpm || 100, origin: item.origin || 0 };
  return {
    ...item,
    ...cfg,
    palette: palettes[item.theme] || item.palette || palettes.Rose,
    ...(cfg.record
      ? {
          record: cleanRecord(cfg.record),
          cover: item.art || undefined,
          swatch: item.palette,
        }
      : {}),
    grid,
    duration,
    intro: "None",
    ending: "None",
    cues: cues.map((q, i) => ({
      ...q,
      voice: cfg.writing,
      words:
        q.words ||
        estimate(q.text, q.t, q.stop ?? cues[i + 1]?.t ?? duration, grid),
    })),
  };
}
async function listAlbum() {
  const run = ++albumRun;
  try {
    const items = await album("getAll");
    if (run !== albumRun) return;
    cleanPreviews();
    ui.entries.replaceChildren();
    navigator.storage
      ?.estimate?.()
      .then(
        ({ usage, quota }) =>
          (ui.usage.textContent =
            (usage / 1048576).toFixed(1) +
            " MB site data · " +
            (quota / 1073741824).toFixed(1) +
            " GB browser quota"),
      )
      .catch(() => {});
    const view = ui.sort.value,
      trash = view === "Trash";
    const shown = items
      .filter(
        (x) =>
          !!x.deleted === trash &&
          (view !== "Favorites" || x.favorite) &&
          (view !== "Drafts" || x.draft) &&
          x.name.toLowerCase().includes(ui.find.value.toLowerCase()),
      )
      .sort((a, b) =>
        view === "Name" ? a.name.localeCompare(b.name) : b.updated - a.updated,
      );
    ui.albumMessage.textContent = shown.length
      ? ""
      : "No entries in this view.";
    const stills = [];
    for (const item of shown) {
      const row = document.createElement("article"),
        video = item.type === "Video";
      row.innerHTML =
        '<div class="thumb"></div><section><small></small><strong></strong><div></div></section>';
      const thumb = row.firstChild,
        actions = row.querySelector("section div");
      row.querySelector("small").textContent =
        (item.draft ? "Draft" : item.type) +
        " · " +
        new Date(item.updated).toLocaleDateString();
      row.querySelector("strong").textContent = item.name;
      if (video) {
        const el = document.createElement("video");
        el.loop = el.muted = el.playsInline = true;
        el.preload = "metadata";
        el.src = URL.createObjectURL(item.media);
        previews.push(el.src);
        thumb.append(el);
        row.onpointerenter = () => el.play().catch(() => {});
        row.onpointerleave = () => el.pause();
      } else if (item.direction?.record?.on && item.cues?.length && !trash) {
        const still = document.createElement("canvas");
        still.width = 320;
        still.height = 162;
        thumb.append(still);
        const st = albumState(item);
        const show = () => still.isConnected && draw(still, best(st), st);
        stills.push(
          () => propsFor(st).then(show),
          () => coverReady(st.cover).then(show),
        );
      } else if (item.art?.startsWith("data:image/")) {
        const img = new Image();
        img.src = item.art;
        thumb.append(img);
      } else
        thumb.textContent =
          item.cues?.find((c) => c.text)?.text?.slice(0, 38) || "NV";
      if (!video && item.cues?.length && !trash) {
        const still = thumb.firstChild,
          canvas = document.createElement("canvas");
        canvas.width = 320;
        canvas.height = 162;
        const stop = () => {
          cancelAnimationFrame(albumFrame);
          if (still) thumb.replaceChildren(still);
        };
        row.onpointerenter = () => {
          cancelAnimationFrame(albumFrame);
          const st = albumState(item),
            { cues, duration } = st,
            from = st.record?.on ? best(st) - 2 : cues[0].t + 0.2;
          const start = performance.now();
          thumb.replaceChildren(canvas);
          let last = 0;
          function animate(now) {
            if (!canvas.isConnected || !ui.album.open) return;
            if (now - last > 65) {
              draw(
                canvas,
                Math.min(duration, from + (((now - start) / 1000) % 5)),
                st,
              );
              last = now;
            }
            albumFrame = requestAnimationFrame(animate);
          }
          albumFrame = requestAnimationFrame(animate);
        };
        row.onpointerleave = stop;
      }
      function action(label, fn) {
        const b = document.createElement("button");
        b.textContent = label;
        b.onclick = async () => {
          try {
            await fn();
          } catch (e) {
            ui.albumMessage.textContent = readable(e);
          }
        };
        actions.append(b);
        return b;
      }
      async function change(fields) {
        await album("put", { ...item, ...fields });
        await listAlbum();
      }
      if (trash) {
        action("Restore", () => change({ deleted: false }));
        const forever = action("Delete forever", async () => {
          if (confirm("Permanently delete “" + item.name + "”?")) {
            await album("delete", item.id);
            await listAlbum();
          }
        });
        forever.className = "delete";
      } else {
        const open = action(video ? "Play" : "Open", async () => {
          ui.album.close();
          if (!video) {
            if (item.media) await load(item.media, item);
            else await connect(item.link, { project: item });
          } else {
            ui.silent.hidden = true;
            ui.result.showModal();
            $("progress").hidden = true;
            showFile(item.media, item.name, true, item.spec || "");
            $("#done video")
              .play()
              .catch(() => {});
          }
        });
        thumb.onclick = () => open.click();
        action(item.favorite ? "★" : "☆", async () => {
          if (item.id === projectID) favorite = !item.favorite;
          await change({ favorite: !item.favorite });
        }).title = "Toggle favorite";
        action("Rename", async () => {
          const name = prompt("Album name", item.name)?.trim();
          if (!name) return;
          if (item.id === projectID) projectName = name;
          await change({ name });
        });
        if (!video) {
          action("Duplicate", () =>
            change({
              name: item.name + " copy",
              updated: Date.now(),
              id: crypto.randomUUID(),
              hosted: undefined,
              draft: false,
            }),
          );
          action("Backup", async () => {
            const link =
              typeof item.link === "string" ? item.link : item.link?.href;
            const last = item.cues.at(-1);
            const duration =
              item.duration ||
              Math.max(last.t + 0.1, last.words?.at(-1)?.end || 0);
            const data = pack(
              {
                ...item,
                title: item.name,
                link,
                duration,
                origin: item.origin || 0,
              },
              item.media,
            );
            const a = document.createElement("a");
            a.download = filename(item.name).replace(/\.mp4$/, ".nullverse");
            a.href = URL.createObjectURL(data);
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 30000);
          });
        }
        action("Delete", async () => {
          const open = item.id === projectID && projectName;
          await album("put", { ...item, deleted: true });
          if (item.id === projectID) {
            projectID = projectName = null;
            ui.saved.textContent = "Unsaved";
          }
          // It waits in Trash. The gap it leaves offers a way back.
          const note = document.createElement("p"),
            undo = document.createElement("button");
          note.textContent = "Moved “" + item.name + "” to Trash.";
          undo.textContent = "Undo";
          undo.onclick = async () => {
            try {
              if (open && !projectID) {
                projectID = item.id;
                projectName = open;
                ui.saved.textContent = "Saved";
              }
              await change({ deleted: false });
            } catch (e) {
              ui.albumMessage.textContent = readable(e);
            }
          };
          row.className = "gone";
          row.onpointerenter = row.onpointerleave = null;
          row.replaceChildren(note, undo);
          undo.focus({ preventScroll: true });
        }).className = "delete";
      }
      ui.entries.append(row);
    }
    // Record scenes take a moment each, so they come in one by one.
    for (const show of stills) {
      await new Promise((done) => setTimeout(done, 20));
      if (run !== albumRun || !ui.album.open) return;
      show();
    }
  } catch (e) {
    ui.albumMessage.textContent = storageError(e);
  }
}
ui.library.onclick = async () => {
  audio.pause();
  ui.sharedStatus.textContent = "";
  ui.album.showModal();
  if (saveTimer) await saveProject();
  await listAlbum();
};

// Only the picture stays. A tap, Escape or leaving full screen undoes it.
function bare(on) {
  if (on === !ui.bareOff.hidden) return;
  if (!on && bareFrom) {
    // It was hidden from the Record screen, so it goes back there.
    bareFrom = false;
    queueMicrotask(() => mode(false));
  }
  document.body.classList.toggle("bare", on);
  ui.bareOff.hidden = !on;
  ui.dock.inert = on;
  // Phones without full screen still lose everything of ours.
  if (on) document.documentElement.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement)
    document.exitFullscreen().catch(() => {});
}
let bareFrom = false;
ui.bareOn.onclick = () => {
  if (!document.body.classList.contains("karaoke")) {
    mode(true, false);
    bareFrom = true;
  }
  bare(true);
};
ui.bareOff.onclick = () => bare(false);
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement) bare(false);
});
// Playback reuses the studio audio element, canvas and transport.
function mode(on, start = true) {
  bareFrom = false;
  bare(false);
  document.body.classList.toggle("karaoke", on);
  if (fillScreen()) paint();
  ui.playback.setAttribute("aria-pressed", String(on));
  ui.playback.textContent = !on
    ? "Playback Mode"
    : guest
      ? "Open in studio"
      : "Exit playback";
  ui.playingTitle.textContent = on ? ui.title.textContent : idleTitle();
  if (!on && guest) {
    guest = false;
    ui.begin.hidden = ui.guestKeep.hidden = true;
    autoCover();
    document.body.classList.remove("guest");
    window.history.replaceState(null, "", location.pathname + location.search);
  }
  if (on && !guest && start) {
    replayEnd = null;
    if (audio.ended) seek(0);
    audio.play().catch((e) => {
      mode(false);
      error(e);
    });
  }
}
ui.playback.onclick = () => {
  if (!buffer) return;
  if (!rec.on && !cues.some((q) => q.text.trim())) {
    error("Generate or paste lyrics to start code-style karaoke.");
    tab("lyricsPane");
    ui.choices.scrollIntoView({ block: "center" });
    return;
  }
  mode(!document.body.classList.contains("karaoke"));
};
document.addEventListener("keydown", (e) => {
  if (
    !document.body.classList.contains("karaoke") ||
    e.defaultPrevented ||
    e.target.closest("input,select,#volumeBox,#speedBox,dialog")
  )
    return;
  if (playing.keydown(e)) return e.preventDefault();
  if (e.key === "Escape") return ui.bareOff.hidden ? mode(false) : bare(false);
  if (e.code === "Space" && !e.repeat) {
    e.preventDefault();
    ui.play.click();
  }
  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    seek(audio.currentTime + (e.key === "ArrowRight" ? 5 : -5));
  }
});
function wordRows() {
  const i = +ui.wordLine.value,
    q = cues[i],
    end = cues[i + 1]?.t ?? buffer.duration;
  const words = state().cues[i].words;
  ui.wordList.replaceChildren();
  const tokens = q.text.match(/\S+/g) || [];
  ui.wordHint.textContent = q.words
    ? "Changes apply immediately. Save the project to keep them."
    : "Estimated starts · Check each word against the audio.";
  words.forEach((w, j) => {
    const row = document.createElement("div");
    row.innerHTML =
      '<button></button><input type="number" step=".01"><button>Now</button>';
    const [name, start, now] = row.children;
    name.textContent = tokens[j] || "…";
    const level = w.review
      ? "Check"
      : !q.words
        ? "Estimate"
        : q.fixed
          ? "Edited"
          : "Timed";
    name.dataset.conf = level;
    name.title = level + " · seek to word";
    name.onclick = () => seek(w.start);
    start.setAttribute("aria-label", "Start of " + name.textContent);
    start.value = w.start.toFixed(2);
    function setTime(t) {
      const min = (j ? words[j - 1].start : (cues[i - 1]?.t ?? -0.02)) + 0.02;
      const max = (words[j + 1]?.start ?? end) - 0.02;
      if (!Number.isFinite(t) || t < min - 0.00001 || t > max + 0.00001) {
        ui.wordHint.textContent =
          "Choose a time between " +
          min.toFixed(2) +
          " and " +
          max.toFixed(2) +
          " seconds.";
        start.value = w.start.toFixed(2);
        return;
      }
      remember();
      const updated = structuredClone(words);
      updated[j].start = t;
      updated[j].end = Math.min(
        max + 0.02,
        t + Math.max(0.04, w.end - w.start),
      );
      // Sung letter rhythm belongs to the old span.
      delete updated[j].letters;
      if (j) {
        updated[j - 1].end = Math.min(updated[j - 1].end, t);
        delete updated[j - 1].letters;
      } else q.t = t;
      q.words = updated;
      q.fixed = true;
      rows();
      wordRows();
      paint();
    }
    start.onchange = () => setTime(start.valueAsNumber);
    start.onkeydown = (e) => {
      if (e.key === "Enter") start.blur();
    };
    now.onclick = () => setTime(audio.currentTime);
    const effect = document.createElement("select");
    effect.setAttribute("aria-label", "Effect for " + name.textContent);
    const auto = accentFor({ ...q, accents: null }, j, tokens[j] || "");
    effect.replaceChildren(
      new Option("Auto · " + auto, "Auto"),
      new Option("None", "None"),
      ...Object.entries(groups).map(([title, list]) => {
        const group = document.createElement("optgroup");
        group.label = title;
        for (const v of Object.keys(list)) {
          const option = new Option(
            feelings[v] ? v + " · " + feelings[v] : v,
            v,
          );
          option.title = catalog[v];
          group.append(option);
        }
        return group;
      }),
    );
    effect.value = q.accents?.[j] || "Auto";
    effect.onchange = () => {
      remember();
      q.accents ??= {};
      if (effect.value === "Auto") delete q.accents[j];
      else q.accents[j] = effect.value;
      dirty();
      seek(Math.min(w.start + 0.14, w.end));
      paint();
    };
    row.append(effect);
    ui.wordList.append(row);
  });
  paint();
}
ui.wordSync.onclick = () => {
  if (!buffer) return;
  endTap();
  audio.pause();
  ui.wordLine.replaceChildren(
    ...cues.map((q, i) => new Option(i + 1 + " · " + q.text, i)),
  );
  ui.wordLine.value = ui.tapFrom.value;
  ui.wordPanel.showModal();
  wordRows();
};
ui.wordLine.onchange = () => {
  audio.pause();
  seek(cues[+ui.wordLine.value].t);
  wordRows();
};
ui.listenLine.onclick = () =>
  ui.rows.children[+ui.wordLine.value]
    .querySelector(".adjust button:last-child")
    .click();
ui.stopLine.onclick = () => audio.pause();
ui.wordDone.onclick = () => ui.wordPanel.close();
ui.wordPanel.onclose = () => {
  sample();
  audio.pause();
  replayEnd = null;
};

// Sharing. The link itself carries the lyrics, timing and look. Only a song
// that lives on this device ever needs hosting, and only after a clear yes.
const here = location.origin + location.pathname;
function portable() {
  const now = state();
  return {
    title: ui.title.textContent,
    direction: keptConfig(),
    duration: buffer.duration,
    bpm: grid.bpm,
    origin: grid.origin,
    lang: ui.lang.value,
    syntax: ui.syntax.value,
    motion: ui.motion.value,
    effects: ui.effects.value,
    theme: ui.theme.value,
    glow: ui.glow.checked,
    crash: ui.crash.value,
    palette:
      (ui.theme.value === "Auto" || rec.on) && cover?.palette
        ? cover.palette
        : undefined,
    demo: isDemo,
    hidePlayer: tucked,
    art: cover?.url,
    link: trackLink?.href,
    // Without the recording, the viewer cannot re-derive estimated words.
    cues: currentBlob && !isDemo && !trackLink ? now.cues : cues,
  };
}
// Anyone may share. Each link comes with its own key, kept in this browser.
async function shareAuth() {
  if (ownerCode) return { Authorization: "Bearer " + ownerCode };
  if (hosted?.key) return { Authorization: "Share " + hosted.key };
  if (services.shares?.each && !hosted) return {};
  return (await unlock()) ? { Authorization: "Bearer " + ownerCode } : null;
}
const shareTerm = () =>
  (ownerCode || !services.shares?.each ? 90 : services.shares.days) + " days";
async function sendCard(id) {
  const title = ui.title.textContent.replace(
    /\.(mp3|m4a|wav|aac|flac|ogg|mp4)$/i,
    "",
  );
  const res = await fetch(apiBase + "/api/card/" + id, {
    method: "POST",
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      title,
      image: await songCard(title, state(), cover?.url),
    }),
    headers: {
      "x-nullverse": "confirm",
      "content-type": "application/json",
      ...(await shareAuth()),
    },
  });
  return res.ok;
}
async function openShare(file, download) {
  const say = (text) => (ui.shareStatus.textContent = text);
  const local = !!currentBlob && !isDemo && !trackLink;
  audio.pause();
  say("");
  if (!rec.on && !cues.some((q) => q.text.trim()))
    return error("Add lyrics first.");
  const show = (url, note) => {
    ui.shareReady.hidden = false;
    ui.shareMake.hidden = true;
    ui.shareURL.value = url;
    ui.shareNote.textContent = note;
    ui.shareSend.hidden = !navigator.share;
    ui.shareCopy.classList.toggle("hot", !navigator.share);
    ui.shareShort.hidden = !services.share || !url.includes("#play=");
    ui.shareShort.textContent = "Make it short instead";
    ui.shareShort.onclick = makeShort;
    ui.shareStop.hidden = !hosted;
  };
  const upload = async (audioFile) => {
    const pass = await shareAuth();
    if (!pass) return null;
    const box = pack(portable(), audioFile),
      most = ownerCode ? 24 : (services.shares?.megabytes ?? 24);
    if (box.size > most * 1024 * 1024)
      throw Error("This song is over " + most + " MB.");
    const res = await fetch(
      apiBase + "/api/share" + (hosted ? "/" + hosted.id : ""),
      {
        method: "POST",
        credentials: "omit",
        redirect: "error",
        body: box,
        headers: {
          "x-nullverse": "confirm",
          "content-type": "application/octet-stream",
          ...pass,
        },
      },
    );
    if (res.status === 401) ownerCode = "";
    const made = await res.json().catch(() => ({}));
    if (!res.ok) throw Error(made.error || "Could not create the link.");
    hosted = {
      id: made.id,
      days: made.days,
      at: Date.now(),
      key: made.key ?? hosted?.key,
    };
    if (services.shares && !ownerCode)
      services.shares.left = Math.max(0, services.shares.left - 1);
    dirty();
    // The song already works. A missing picture should not lose the link.
    const pictured =
      services.card && (await sendCard(made.id).catch(() => false));
    return pictured ? apiBase + "/s/" + made.id : here + "#song=" + made.id;
  };
  const busy = async (button, work) => {
    button.disabled = true;
    try {
      await work();
    } catch (e) {
      say(readable(e));
    } finally {
      button.disabled = false;
    }
  };
  // Links to the demo and web songs hold the whole project, so they are long.
  async function makeShort() {
    await busy(ui.shareMake, async () => {
      say("Making a short link…");
      const url = await upload(null);
      say("");
      if (url)
        show(
          url,
          "Anyone with this link can watch it. It works for " +
            hosted.days +
            " days.",
        );
    });
  }
  const showLong = async () => {
    say("");
    const tiny = rec.on && (await tinyCover());
    const url = here + (await toHash({ ...portable(), tiny }));
    show(
      url,
      local
        ? "No sound in this link. Your song is a file on this device and the Nullverse server could not be reached to host it. Close this and try again, or use a YouTube or Spotify link."
        : isDemo
          ? "Anyone with this link can watch it, with sound."
          : "Anyone with this link can watch it. The song plays from " +
            service(trackLink) +
            (audio.spotify
              ? ". People who are not signed in to Spotify hear a 30-second clip."
              : "."),
    );
    if (local) {
      ui.shareCopy.textContent = "Copy silent link";
      ui.shareSend.hidden = true;
    }
    if (url.length > 1900)
      say(
        "This link is " +
          url.length.toLocaleString() +
          " characters. Some apps cut long links, so test it first.",
      );
  };
  ui.shareReady.hidden = ui.shareMake.hidden = true;
  ui.shareShort.hidden = ui.shareStop.hidden = true;
  ui.shareVideo.hidden = !file;
  ui.shareVideo.onclick = () => shareFile(file, download);
  ui.shareCopy.textContent = "Copy link";
  ui.shareNote.textContent = "";
  ui.sharePanel.showModal();
  // Sharing may have been set up since this page opened.
  if (local && apiBase && !services.share) {
    say("Checking your server…");
    await checkServices();
    say("");
    if (!ui.sharePanel.open) return;
  }
  if (local && services.share) {
    const megabytes = (currentBlob.size / 1048576).toFixed(1);
    ui.shareNote.textContent =
      "To let others hear it, “" +
      ui.title.textContent +
      "” (" +
      megabytes +
      " MB) is uploaded to the Nullverse server for " +
      shareTerm() +
      ". Anyone with the link can play it. Only share songs you are allowed to.";
    ui.shareMake.textContent = hosted
      ? "Update shared song"
      : "Upload song and create link";
    ui.shareMake.hidden = false;
    ui.shareStop.hidden = !hosted;
    ui.shareMake.onclick = () =>
      busy(ui.shareMake, async () => {
        say("Uploading…");
        const heavy =
          currentBlob.size > 12 * 1048576 ||
          ["audio/wav", ""].includes(await audioType(currentBlob));
        const url = await upload(
          heavy
            ? await compact(buffer)
            : currentBlob.slice(
                0,
                currentBlob.size,
                await audioType(currentBlob),
              ),
        );
        say("");
        if (url)
          show(
            url,
            "Anyone with this link can watch and listen for " +
              hosted.days +
              " days.",
          );
      });
  } else if (!local && services.share) {
    ui.shareNote.textContent =
      "Create a short link with a preview of this song. Anyone with it can watch for " +
      shareTerm() +
      ".";
    ui.shareMake.textContent = hosted
      ? "Update short link"
      : "Create short link";
    ui.shareMake.hidden = false;
    ui.shareStop.hidden = !hosted;
    ui.shareMake.onclick = makeShort;
    ui.shareShort.textContent = "Use the long link instead";
    ui.shareShort.hidden = false;
    ui.shareShort.onclick = showLong;
  } else {
    await showLong();
  }
  ui.shareStop.onclick = () =>
    busy(ui.shareStop, async () => {
      const pass = await shareAuth();
      if (!pass) return;
      const res = await fetch(apiBase + "/api/share/" + hosted.id, {
        method: "DELETE",
        credentials: "omit",
        redirect: "error",
        headers: {
          "x-nullverse": "confirm",
          ...pass,
        },
      });
      if (res.status === 401) ownerCode = "";
      if (!res.ok) throw Error("Could not remove it. Try again.");
      hosted = null;
      dirty();
      ui.shareReady.hidden = ui.shareStop.hidden = true;
      say("Removed. The link stops working within a minute.");
    });
}
ui.shareOpen.onclick = () => openShare();
ui.shareCopy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(ui.shareURL.value);
    ui.shareStatus.textContent = "Link copied.";
  } catch {
    ui.shareURL.select();
    ui.shareStatus.textContent = "Copy the selected link.";
  }
};
ui.shareSend.onclick = async () => {
  try {
    await navigator.share({
      title: ui.title.textContent,
      url: ui.shareURL.value,
    });
  } catch (e) {
    if (e.name !== "AbortError") ui.shareCopy.click();
  }
};

// Opening someone else's link. One tap starts it, since browsers block sound
// until then.
function welcome() {
  mode(true);
  const first = cues.find((q) => q.text.trim());
  if (!pending && buffer && first)
    draw(canvas, Math.min(buffer.duration, first.t + 1.4), state());
  if (rec.on && !pending && buffer) {
    poster = true;
    paint();
  }
  ui.begin.hidden = false;
  ui.begin.querySelector("strong").textContent = ui.title.textContent;
  ui.begin.querySelector("span").textContent = pending
    ? "Tap, then press play in Spotify if it asks"
    : "Tap to play";
  ui.begin.onclick = () => {
    if (pending) return void pending.play().catch(error);
    ui.begin.hidden = true;
    seek(0);
    audio.play().catch(error);
  };
}
function optionSets() {
  const names = (select) => Array.from(select.options, (o) => o.value);
  const options = {
    lang: names(ui.lang),
    syntax: names(ui.syntax),
    motion: names(ui.motion),
    effects: names(ui.effects),
    theme: names(ui.theme),
    syntaxes: styles,
    accents,
  };
  return options;
}
async function fetchShared(hash) {
  const options = optionSets();
  let project;
  if (hash.startsWith("#play=")) project = await fromHash(hash, options);
  else {
    const id = hash.slice(6);
    if (!/^[\w-]{22}$/.test(id) || !apiBase)
      throw Error("This Nullverse link is incomplete or damaged.");
    const res = await fetch(apiBase + "/api/share/" + id, {
      credentials: "omit",
      redirect: "error",
    });
    if (!res.ok)
      throw Error(
        (await res.json().catch(() => ({}))).error ||
          "This shared song could not be opened.",
      );
    project = await unpack(await res.blob(), options);
  }
  const { link, direct } = project;
  project.link = link ? { href: link, direct, name: project.title } : null;
  return project;
}
const showShared = (project) =>
  project.media || project.demo
    ? load(project.media, project)
    : connect(project.link ?? { silent: true, name: project.title }, {
        project,
      });
// Always a new Album entry. The shared original is never changed.
async function keepShared(project) {
  const { title, media, demo, link, cues, bpm, origin, palette, art } = project;
  if (!media && !demo && !link)
    throw Error("This link has no sound, so it cannot be added to Album.");
  const look = Object.fromEntries(
    ["lang", "syntax", "motion", "effects", "theme", "glow", "crash"].map(
      (k) => [k, project[k]],
    ),
  );
  await album("put", {
    id: crypto.randomUUID(),
    type: "Project",
    name: title,
    duration: project.duration,
    direction: project.direction,
    title,
    media: media ?? (demo ? await (await fetch("./gone.mp3")).blob() : null),
    cues: structuredClone(cues),
    updated: Date.now(),
    demo,
    bpm,
    origin,
    link,
    palette,
    art,
    artBy: art && "own",
    hidePlayer: project.hidePlayer,
    ...look,
  }).catch((e) => {
    throw Error(storageError(e));
  });
}
const sharedIn = (raw) => sharedHash(raw, here, apiBase);
async function useShared(raw, say, use) {
  const hash = sharedIn(raw);
  if (!hash) return say("Paste a Nullverse share link.");
  ui.sharedOpen.disabled = ui.sharedKeep.disabled = true;
  say("Opening…");
  try {
    await use(await fetchShared(hash));
  } catch (e) {
    say(readable(e));
  } finally {
    ui.sharedOpen.disabled = ui.sharedKeep.disabled = false;
  }
}
const albumSay = (text) => (ui.sharedStatus.textContent = text);
ui.sharedOpen.onclick = () =>
  useShared(ui.sharedLink.value, albumSay, async (project) => {
    if (!ui.album.open) return;
    ui.album.close();
    await showShared(project);
  });
ui.sharedKeep.onclick = () =>
  useShared(ui.sharedLink.value, albumSay, async (project) => {
    await keepShared(project);
    ui.sharedLink.value = "";
    albumSay("Added “" + project.title + "”.");
    await listAlbum();
  });
ui.sharedLink.onkeydown = (e) => {
  if (e.key === "Enter") ui.sharedOpen.click();
};
async function openLink() {
  document.body.classList.add("guest", "karaoke");
  guest = true;
  ui.playingTitle.textContent = "Opening…";
  try {
    const project = await fetchShared(location.hash);
    ui.guestKeep.hidden = !project.media && !project.demo && !project.link;
    ui.guestKeep.onclick = async () => {
      ui.guestKeep.disabled = true;
      ui.guestKeep.textContent = "Adding…";
      try {
        await keepShared(project);
        ui.guestKeep.textContent = "In your Album";
      } catch (e) {
        ui.guestKeep.disabled = false;
        ui.guestKeep.textContent = "Could not add. Try again";
        error(readable(e));
      }
    };
    await showShared(project);
    if (project.media || project.demo) welcome();
  } catch (e) {
    guest = false;
    ui.guestKeep.hidden = true;
    document.body.classList.remove("guest", "karaoke");
    window.history.replaceState(null, "", location.pathname + location.search);
    await load();
    error(e);
  }
}
addEventListener("hashchange", () => {
  if (/^#(?:play|song)=/.test(location.hash)) location.reload();
});
let keys = [],
  future = [],
  favorite = false,
  draft = false,
  renderAbort,
  activeTab = "trackPane",
  lineIndex = 0,
  followTick = false,
  saveFailed = false;
// The kind of song decides what fills long breaks. Visitors see what the
// sender saw.
let songGenre = "",
  sentKind,
  heard = {};
function songKind() {
  if (ui.songType.value !== "Auto") return ui.songType.value;
  if (guest && sentKind) return sentKind;
  const key = grid.bpm + songGenre + cues.map((q) => q.text).join("\n");
  if (heard.key !== key || heard.buffer !== buffer) {
    heard = {
      key,
      buffer,
      kind: kindOf({ sound: buffer, cues, genre: songGenre, bpm: grid.bpm }),
    };
    ui.songType.options[0].text = "Match the song · " + heard.kind;
  }
  return heard.kind;
}
// The theme people design. It stays while another theme is on.
let custom = cleanTheme();
const themeInputs = [...ui.customTheme.querySelectorAll("[data-k]")];
for (const [k, list] of [
  ["pattern", patterns],
  ["frame", frames],
])
  themeInputs
    .find((el) => el.dataset.k === k)
    .replaceChildren(...list.map((v) => new Option(v, v)));
function showTheme() {
  ui.customTheme.hidden = ui.world.value !== "Custom";
  for (const el of themeInputs) el.value = custom[el.dataset.k];
}
for (const el of themeInputs)
  el.oninput = () => {
    custom = cleanTheme({
      ...custom,
      [el.dataset.k]: el.type === "range" ? +el.value : el.value,
    });
    paint();
    dirty();
  };
ui.resetTheme.onclick = () => {
  custom = cleanTheme();
  showTheme();
  paint();
  dirty();
};
function config() {
  return {
    world: ui.world.value,
    custom,
    screen: ui.screen.value,
    impact: ui.impact.value,
    view: ui.view.value,
    weather: ui.weather.value,
    trail: ui.trail.value,
    light: ui.light.value,
    format: ui.format.value,
    writing: ui.writing.value,
    intensity: +ui.intensity.value / 100,
    keys,
    ending: ui.ending.value,
    intro: ui.intro.value,
    hints: ui.hints.checked,
    breaks: ui.breaks.checked,
    songType: ui.songType.value,
    genre: songGenre,
    kind: songKind(),
    title: ui.title.textContent,
    watermark: ui.branding.checked,
    ...recordOut(),
  };
}
function applyFormat(value) {
  ui.format.value = ui.ratio.value = ui.aspectBadge.textContent = value;
  canvas.closest(".stage").dataset.format = value;
  for (const b of formats.children)
    b.setAttribute("aria-pressed", String(b.value === value));
  fillScreen();
}
// On an upright screen, Playback Mode fills the whole width: the scene is drawn
// for the space there is, so nothing is cropped. Exports keep their format.
function fillScreen() {
  const stage = canvas.closest(".stage"),
    [w, h] = ui.format.value.split(":").map(Number),
    { clientWidth: x, clientHeight: y } = stage;
  // Record mode frames itself for any shape, so it fills wide screens as well.
  const fill =
    document.body.classList.contains("karaoke") &&
    x &&
    (rec.on || (x <= y && y / x < h / w));
  stage.classList.toggle("fill", fill);
  const ratio = fill ? y / x : h / w;
  let width = (fill && rec.on ? x > y : w > h) ? 1920 : 1080;
  // A record needs no more dots than the screen shows. Exports use them all.
  if (rec.on) {
    const seen = (fill ? x : canvas.clientWidth || x) * devicePixelRatio;
    width = Math.min(width, Math.max(400, Math.ceil(seen / 40) * 40));
  }
  const height = Math.round(width * ratio);
  if (canvas.width === width && canvas.height === height) return false;
  // Setting either one clears the picture.
  canvas.width = width;
  canvas.height = height;
  return true;
}
const sizes = new ResizeObserver(() => fillScreen() && paint());
sizes.observe(canvas.closest(".stage"));
sizes.observe(canvas);
ui.format.onchange = () => {
  applyFormat(ui.format.value);
  paint();
  dirty();
};
ui.ratio.onchange = () => {
  applyFormat(ui.ratio.value);
  paint();
  dirty();
};
ui.editAccents.onclick = () => ui.wordSync.click();
for (const name of [
  "world",
  "screen",
  "impact",
  "view",
  "weather",
  "trail",
  "light",
]) {
  ui[name].onchange = () => {
    showTheme();
    sample();
    paint();
    dirty();
    if (ui.galleryKind.value === name)
      for (const b of ui.gallery.children)
        b.classList.toggle("on", ui[name].value === b.value);
  };
}
function restoreStudio(project, name) {
  const cfg = project?.direction || {};
  for (const k of [
    "format",
    "world",
    "screen",
    "impact",
    "writing",
    "view",
    "weather",
    "trail",
    "light",
  ]) {
    const el = ui[k];
    el.value = Array.from(el.options).some((o) => o.value === cfg[k])
      ? cfg[k]
      : el.options[0].value;
  }
  if (project && !cfg.impact) ui.impact.value = "Off";
  custom = cleanTheme(cfg.custom);
  showTheme();
  recordUI.forget();
  playing.fresh();
  // Projects that have been in Record mode keep the look they had.
  rec = cleanRecord(
    cfg.record ?? { ...freshRecord, mood: moodOfSong(project, name) },
  );
  pace.reset();
  showMode();
  poster = rec.on;
  applyFormat(ui.format.value);
  ui.intensity.value = Math.round(100 * (cfg.intensity ?? 0.85));
  ui.strength.textContent = ui.intensity.value + "%";
  ui.intro.value = cfg.intro || "Title";
  ui.ending.value = cfg.ending || "Fade";
  ui.hints.checked = !!cfg.hints;
  ui.breaks.checked = cfg.breaks ?? true;
  ui.songType.value = cfg.songType || "Auto";
  if (ui.songType.selectedIndex < 0) ui.songType.value = "Auto";
  songGenre = cfg.genre || "";
  sentKind = cfg.kind;
  ui.branding.checked = !!cfg.watermark;
  keys = cfg.keys || [];
  future = [];
  ui.redo.disabled = true;
  favorite = !!project?.favorite;
  draft = !!project?.draft;
  saveFailed = false;
  ui.locked.checked = false;
}
function snapshot() {
  return structuredClone({ cues, keys });
}
function undoTo(from, to) {
  endTap();
  if (!from.length) return;
  to.push(snapshot());
  ({ cues, keys } = from.pop());
  rows();
  ui.undo.disabled = !history.length;
  ui.redo.disabled = !future.length;
}
function tab(id) {
  if (tapIndex >= 0 && id !== "lyricsPane") endTap();
  if (id !== "timePane") timelineUI.stop();
  activeTab = id;
  for (const p of document.querySelectorAll(".pane")) p.hidden = p.id !== id;
  for (const b of ui.tabs.children)
    b.setAttribute("aria-pressed", b.dataset.tab === id);
  if (id === "timePane") {
    timelineUI.render();
    timelineUI.select(+ui.tapFrom.value);
  }
  if (id === "stylePane") {
    sample();
    templateGallery();
    gallery();
  }
  if (matchMedia("(max-width:850px)").matches) window.scrollTo({ top: 0 });
}
const timelineUI = timeline(ui.sequence, {
  read: () => ({
    buffer,
    duration: buffer?.duration || 1,
    t: audio.currentTime,
    keys,
    cues,
    grid,
  }),
  timed: (i) => state().cues[i].words,
  remember,
  seek,
  error,
  focus: (i) => {
    selectLine(i);
    ui.locked.checked = true;
  },
  commit: (i, jump = true) => {
    rows();
    selectLine(i);
    if (jump) seek(cues[i].t);
    else paint();
  },
  play: () => audio.play().catch(error),
  align: (r) => runAI(r),
});
for (const b of ui.tabs.children) b.onclick = () => tab(b.dataset.tab);
ui.timeUndo.onclick = () => ui.undo.click();
ui.timeRedo.onclick = () => ui.redo.click();
ui.redo.onclick = () => undoTo(future, history);
ui.compact.onclick = () => {
  ui.compact.textContent = document.body.classList.toggle("mini") ? "+" : "−";
};
ui.dropTrack.onclick = ui.choose.onclick = () => ui.file.click();
ui.linkOpen.onclick = ui.linkLyric.onclick = () => ui.change.click();
ui.artOpen.onclick = () => ui.detailsOpen.click();
for (const b of [ui.dropTrack, ui.choose]) {
  b.ondragover = (e) => {
    e.preventDefault();
    b.classList.add("over");
  };
  b.ondragleave = () => b.classList.remove("over");
  b.ondrop = (e) => {
    e.preventDefault();
    b.classList.remove("over");
    if (e.dataTransfer.files.length) {
      ui.file.files = e.dataTransfer.files;
      ui.file.onchange();
    }
  };
}
ui.autoStart.onclick = () => {
  tab("lyricsPane");
  ui.ai.click();
};
ui.pasteStart.onclick = () => {
  tab("lyricsPane");
  ui.paste.click();
};
ui.manualStart.onclick = () => {
  tab("lyricsPane");
  if (!cues.some((q) => q.text.trim())) ui.paste.click();
  else ui.tap.click();
};
ui.review.onclick = () => {
  const current = +ui.tapFrom.value,
    i = cues.findIndex((q, j) => q.review && j > current);
  const next = i < 0 ? cues.findIndex((q) => q.review) : i;
  if (next < 0) return error("No flagged lines.");
  ui.locked.checked = true;
  selectLine(next);
  ui.rows.children[next].scrollIntoView({ block: "nearest" });
  seek(cues[next].t);
  ui.wordSync.click();
};
ui.checked.onclick = () => {
  const q = cues[+ui.tapFrom.value];
  remember();
  q.review = false;
  q.fixed = true;
  q.words?.forEach((w) => (w.review = false));
  rows();
};
ui.trick.replaceChildren(...tricks.map((v) => new Option(v, v)));
for (const [el, base] of [
  [ui.lineImpact, ui.impact],
  [ui.lineMotion, ui.motion],
  [ui.lineEffect, ui.effects],
]) {
  el.replaceChildren(
    new Option("Inherit", ""),
    ...Array.from(base.options)
      .filter((o) => !["Mixed", "Editor Crash"].includes(o.value))
      .map((o) => new Option(o.text, o.value)),
  );
}
function lineEdit(place = false) {
  audio.pause();
  lineIndex = place
    ? Math.max(0, current(cues, audio.currentTime))
    : +ui.tapFrom.value;
  const q = cues[lineIndex];
  ui.lineSyntax.options[0].text =
    "Inherit · " + ui.writing.value + " / " + ui.syntax.value;
  ui.lineLabel.textContent = lineIndex + 1 + " · " + q.text;
  ui.lineSyntax.value = q.syntax || "";
  ui.lineImpact.value = q.impact || "";
  ui.lineMotion.value = q.motion || "";
  ui.lineEffect.value = q.effect || "";
  ui.custom.value = q.code || "";
  ui.trick.value = q.trick || "None";
  ui.delay.value = place
    ? Math.max(0, audio.currentTime - q.t).toFixed(2)
    : q.delay || 0;
  ui.linePanel.showModal();
}
ui.trackEffect.onclick = () => lineEdit(true);
ui.editLine.onclick = ui.editStyle.onclick = () => lineEdit();
ui.copyTemplate.onclick = () => {
  localStorage.setItem("nv-template", ui.custom.value);
  ui.copyTemplate.textContent = "Saved";
};
ui.useTemplate.onclick = () =>
  (ui.custom.value = localStorage.getItem("nv-template") || "{words}");

ui.lineDone.onclick = () => {
  const q = cues[lineIndex],
    length = (cues[lineIndex + 1]?.t ?? buffer.duration) - q.t;
  remember();
  Object.assign(q, {
    code: ui.custom.value.trim(),
    syntax: ui.lineSyntax.value,
    impact: ui.lineImpact.value,
    motion: ui.lineMotion.value,
    effect: ui.lineEffect.value,
    trick: ui.trick.value,
    delay: Math.min(Math.max(0, length - 0.01), Math.max(0, +ui.delay.value)),
  });
  ui.linePanel.close();
  rows();
  selectLine(lineIndex);
  seek(q.t + Math.min(length * 0.75, q.delay + 0.42));
};
for (const el of [
  ui.writing,
  ui.breaks,
  ui.songType,
  ui.hints,
  ui.intro,
  ui.ending,
  ui.intensity,
  ui.branding,
])
  el.oninput = () => {
    ui.strength.textContent = ui.intensity.value + "%";
    sample();
    paint();
    dirty();
  };
// ---- Record mode. It films the same song on a turntable. Studio keeps all of
// its own settings, so going back and forth changes nothing there.
// A project that was never in Record mode has nothing to say about it.
function recordOut() {
  const s = slimRecord(rec);
  return !s ||
    (!rec.on && Object.keys(s).every((k) => k === "v" || k === "ear"))
    ? {}
    : { record: s };
}
// The mood someone chose for a song is there again the next time it is loaded.
const moodKey = "nullverse-moods",
  moodBook = () => {
    try {
      return new Map(JSON.parse(localStorage.getItem(moodKey)));
    } catch {
      return new Map();
    }
  },
  songKey = (name = ui.title.textContent) =>
    name.trim().toLowerCase().slice(0, 120);
function moodOfSong(project, name) {
  const mood = project ? null : moodBook().get(songKey(name));
  return moodNames.includes(mood) ? mood : null;
}
function keepMood(mood) {
  const book = moodBook();
  book.delete(songKey());
  if (mood) book.set(songKey(), mood);
  try {
    localStorage.setItem(moodKey, JSON.stringify([...book].slice(-200)));
  } catch {
    /* Private windows keep nothing. */
  }
}
const recordState = () => ({
  record: rec,
  cover: cover?.url,
  swatch: cover?.palette,
});
const showing = () => poster && audio.paused && scrubbed === null;
let quality = "Auto";
try {
  quality = localStorage.getItem("nullverse-quality") || "Auto";
} catch {
  /* Auto it is. */
}
function paintRecord(t) {
  const st = { ...state(), sound: buffer },
    show = showing(),
    calm = audio.paused && !playing.touched;
  if (show) t = best(st);
  if (rec.v === 2) {
    Object.assign(st, playing.extras(rec));
    if (!calm) st.hurry = 9;
    if (!propsReady()) props();
  }
  st.detail =
    quality === "High" || calm
      ? 1
      : Math.min(quality === "Low" ? 0.6 : 1, pace.detail);
  playing.saw(draw(canvas, t, st));
  label(show ? clock(t) : "PREVIEW");
  recordUI.tick();
}
const label = (text) =>
  (canvas.previousElementSibling.textContent = "● \u00a0 " + text);
const idleTitle = () => (rec.on ? "Now spinning" : "Code-style karaoke");
function showMode() {
  document.body.classList.toggle("recording", rec.on);
  canvas.tabIndex = rec.on ? 0 : -1;
  if (rec.on) canvas.setAttribute("aria-label", canvasHelp);
  else canvas.removeAttribute("aria-label");
  for (const b of ui.modes.children)
    b.setAttribute(
      "aria-pressed",
      String((b.dataset.mode === "record") === rec.on),
    );
  ui.recordPanel.hidden = !rec.on;
  // Save, Share and messages belong to both.
  const studio = $(".panel"),
    row = ui.save.parentElement;
  if (rec.on) {
    ui.recordPanel.prepend(ui.status);
    recordUI.tools.prepend(row);
  } else {
    studio.insertBefore(ui.status, ui.trackPane);
    ui.recordStart.before(row);
  }
  if (!document.body.classList.contains("karaoke"))
    ui.playingTitle.textContent = idleTitle();
  if (rec.on) {
    recordUI.open();
    hearLink();
  }
}
const canvasHelp =
  "The record. Comma and period turn it, plus and minus zoom, Shift with the arrows walks round, O puts something down, 1 to 9 play the pads.";
// The new edition's models, fetched once, and after them the pictures that only
// the menus show.
let fetching;
function props() {
  fetching ??= loadProps()
    .then(() => {
      if (rec.on) paint();
      recordUI.repaint();
      recordCard();
      loadIcons().then(recordUI.repaint, () => {});
    })
    .catch(() => {
      // Try again with the next frame, but not at once.
      setTimeout(() => (fetching = undefined), 4000);
    });
  return fetching;
}
// ---- Songs from a link have no sound here, so a half minute preview says how
// fast and how strong they are.
let hearing = null;
async function hearLink(again) {
  if (
    !rec.on ||
    rec.v !== 2 ||
    guest ||
    isDemo ||
    !buffer ||
    buffer.getChannelData ||
    (rec.ear && !again)
  )
    return;
  const mine = (hearing = {}),
    title = ui.title.textContent,
    from = buffer;
  recordUI.speed();
  let found = null;
  try {
    found = await hearSong(title, buffer.duration);
  } catch {
    /* It stays unknown, and tapping the tempo still works. */
  }
  if (mine !== hearing) return;
  hearing = null;
  if (buffer !== from || title !== ui.title.textContent) return;
  if (found) {
    songGenre ||= found.genre;
    if (found.ear) heardAs(found.ear);
    else recordUI.redraw();
  }
  recordUI.speed();
}
function heardAs(ear) {
  // 120 is only a stand-in until the song is known.
  if (grid.bpm === 120 && ear.bpm) {
    grid.bpm = ear.bpm;
    ui.bpm.value = grid.bpm;
  }
  rec = cleanRecord({ ...rec, ear });
  paint();
  recordUI.redraw();
  if (projectID) dirty();
}
function setRecord(next) {
  const was = rec.on;
  if (next.mood !== rec.mood) keepMood(next.mood);
  if (tapIndex >= 0) endTap();
  rec = next;
  if (rec.on !== was) {
    pace.reset();
    poster = rec.on && audio.paused && audio.currentTime < 2;
    showMode();
    fillScreen();
    if (!rec.on) {
      if (activeTab === "timePane") tab("timePane");
      label("PREVIEW");
    }
  }
  paint();
  dirty();
}
const nowState = () =>
  buffer && !loading ? { ...state(), ...recordState(), sound: buffer } : null;
const playing = playground(canvas, canvas.closest(".stage"), {
  state: nowState,
  change: (next) => recordUI.change(next),
  time: () => scrubbed ?? (showing() ? best(nowState()) : audio.currentTime),
  length: () => buffer.duration,
  playing: () => !audio.paused,
  play: () => audio.play().catch(error),
  paint(t) {
    const was = scrubbed;
    if (t !== undefined) scrubbed = t;
    paint();
    scrubbed = was;
  },
  // While a hand is on the record the song waits.
  scrub(t) {
    poster = false;
    if (!audio.paused) audio.pause();
    scrubbed = t;
    paint();
  },
  drop(t, play) {
    scrubbed = null;
    seek(t);
    if (play) audio.play().catch(error);
  },
  sound: () => (buffer.getChannelData ? buffer : null),
  volume: () => (audio.muted ? 0 : +ui.volume.value),
});
const recordUI = recordPanel(ui.recordPanel, {
  state: nowState,
  change: (next) => setRecord({ ...next, on: true }),
  playing: () => !audio.paused,
  play: playing,
  time: () => scrubbed ?? audio.currentTime,
  seek,
  paint,
  listening: () => !!hearing,
  quality(want) {
    if (want) {
      quality = want;
      pace.reset();
      try {
        localStorage.setItem("nullverse-quality", want);
      } catch {
        /* For this visit only. */
      }
      paint();
    }
    return quality;
  },
  tempo(bpm) {
    if (bpm >= 40 && bpm <= 240) {
      // Exactly 120 would read as unknown.
      grid.bpm = bpm === 120 && !buffer.getChannelData ? 120.01 : bpm;
      if (!audio.paused) grid.origin = audio.currentTime % (60 / grid.bpm);
      ui.bpm.value = Math.round(grid.bpm * 10) / 10;
      dirty();
      paint();
      recordUI.speed();
    }
    return {
      bpm: grid?.bpm ?? 0,
      known: !!buffer?.getChannelData || grid?.bpm !== 120,
    };
  },
});
const formats = document.createElement("div");
formats.className = "chips formats";
for (const o of ui.format.options) {
  const b = document.createElement("button");
  b.className = "chip";
  b.value = o.value;
  b.textContent = o.text;
  b.onclick = () => {
    applyFormat(o.value);
    paint();
    dirty();
  };
  formats.append(b);
}
recordUI.tools.append(formats);
for (const b of ui.modes.children)
  b.onclick = () => {
    const on = b.dataset.mode === "record";
    if (on !== rec.on && buffer) setRecord({ ...rec, on });
    window.scrollTo({ top: 0 });
  };
ui.recordStart.onclick = () => ui.modes.lastElementChild.click();
onCover(() => {
  if (!buffer) return;
  if (rec.on) paint();
  settled();
});
// What the director picked travels along, so the scene opens the same even if
// the recording was squeezed on the way.
function keptConfig() {
  const cfg = config();
  if (!rec.on || !buffer) return cfg;
  const st = { ...state(), sound: buffer },
    { pick } = reading(st);
  return {
    ...cfg,
    record: slimRecord({
      ...rec,
      kept: (rec.v === 2 ? remember2 : keepOld)(rec, st, pick),
    }),
  };
}
// The cover, small enough to travel inside a link.
async function tinyCover() {
  if (!cover?.url) return "";
  await coverReady(cover.url);
  const img = new Image();
  img.src = cover.url;
  try {
    await img.decode();
  } catch {
    return "";
  }
  const c = document.createElement("canvas"),
    side = Math.min(img.naturalWidth, img.naturalHeight);
  c.width = c.height = 72;
  c.getContext("2d").drawImage(
    img,
    (img.naturalWidth - side) / 2,
    (img.naturalHeight - side) / 2,
    side,
    side,
    0,
    0,
    72,
    72,
  );
  return c.toDataURL("image/jpeg", 0.62);
}
// Another song, or another cover, needs new pictures.
let cardTimer;
function settled() {
  if (rec.on) recordUI.redraw();
  clearTimeout(cardTimer);
  cardTimer = setTimeout(recordCard, 500);
}
// The card on the start screen shows this song's own record.
function recordCard() {
  if (!buffer || loading || rec.on || guest) return;
  const c = ui.recordStart.querySelector("canvas"),
    st = { ...state(), ...recordState(), sound: buffer };
  st.record = { ...rec, on: true, lyrics: "Hidden" };
  if (rec.v === 2 && !propsReady()) return void props();
  draw(c, best(st), st);
}
// Templates change the whole look at once. The look before stays one tap away.
const lookKeys = Object.keys(templates[0].set);
let before = null,
  templateJob = 0;
const lookNow = () => Object.fromEntries(lookKeys.map((k) => [k, ui[k].value]));
function wear(set) {
  for (const k of lookKeys) ui[k].value = set[k];
  showTheme();
  crashable();
  highlight();
  sample();
  paint();
  dirty();
  markTemplate();
  gallery();
}
function markTemplate() {
  const now = lookNow();
  for (const b of ui.templates.children)
    b.classList.toggle(
      "on",
      lookKeys.every((k) => b.look[k] === now[k]),
    );
}
ui.lookBack.onclick = () => {
  if (before) wear(before);
  before = null;
  ui.lookBack.hidden = true;
};
ui.templateKind.replaceChildren(...lookGroups.map((n) => new Option(n, n)));
function templateGallery() {
  const run = ++templateJob,
    kind = ui.templateKind.value,
    small = document.createElement("canvas");
  small.width = 200;
  small.height = 250;
  const auto = palette();
  const cues = demoCues();
  const show = (canvas, look, t) => {
    draw(small, t, {
      ...state(),
      ...look,
      theme: look.theme,
      palette: palettes[look.theme] || auto,
      cues: cues.map((q) => ({ ...q, voice: "Creative" })),
      duration: 19,
      intro: "None",
      ending: "None",
      keys: [],
      crash: 5,
      intensity: 0.85,
      title: "Night Signal",
    });
    canvas.getContext("2d").drawImage(small, 0, 0);
  };
  const waiting = [];
  ui.templates.replaceChildren(
    ...templates
      .filter((v) => kind === "All" || v.tags.includes(kind))
      .map(({ name, set }) => {
        const b = document.createElement("button"),
          c = document.createElement("canvas");
        c.width = 200;
        c.height = 250;
        b.look = set;
        b.append(c, document.createTextNode(name));
        waiting.push(() => show(c, set, 5.05));
        let live = 0;
        b.onpointerenter = (e) => {
          if (e.pointerType === "touch") return;
          const from = performance.now(),
            mine = ++live;
          const loop = (now) => {
            if (mine !== live || !b.isConnected || activeTab !== "stylePane")
              return;
            show(c, set, 3.9 + (((now - from) / 1000) % 6));
            requestAnimationFrame(loop);
          };
          requestAnimationFrame(loop);
        };
        b.onpointerleave = () => live++;
        b.onclick = () => {
          before ??= lookNow();
          ui.lookBack.hidden = false;
          wear(set);
        };
        return b;
      }),
  );
  markTemplate();
  // One picture at a time, so the page stays responsive.
  const next = () => {
    if (run !== templateJob || activeTab !== "stylePane") return;
    waiting.shift()?.();
    if (waiting.length) setTimeout(() => requestAnimationFrame(next), 16);
  };
  requestAnimationFrame(next);
}
ui.templateKind.onchange = templateGallery;
let galleryFrame = 0;
function gallery() {
  cancelAnimationFrame(galleryFrame);
  const key = ui.galleryKind.value.toLowerCase(),
    control = ui[key];
  ui.gallery.replaceChildren();
  const currentState = state();
  for (const o of control.options) {
    const b = document.createElement("button"),
      img = document.createElement("canvas");
    img.width = 130;
    img.height = 88;
    b.value = o.value;
    b.append(img, document.createTextNode(o.text));
    b.classList.toggle("on", control.value === o.value);
    ui.gallery.append(b);
    const g = img.getContext("2d");
    const mini = document.createElement("canvas");
    mini.width = 216;
    mini.height = 146;
    const s = {
      ...currentState,
      cues: demoCues().map((q) => ({ ...q, voice: ui.writing.value })),
      duration: 19,
      motion: "Macro Track",
      effects: "Cinema",
      intro: "None",
      keys: [],
      crash: 1,
      [key]: o.value,
    };
    if (key === "impact") {
      s.cues[1].accents = { 3: "Collision" };
      s.glow = true;
    }
    const preview = (t) => {
      draw(mini, t, s);
      g.drawImage(mini, 0, 0, 130, 88);
    };
    const at =
      key === "impact" ? 5.25 : o.value === "Editor Crash" ? 4.13 : 5.74;
    requestAnimationFrame(() => {
      if (b.isConnected && activeTab === "stylePane") preview(at);
    });
    b.onpointerenter = () => {
      cancelAnimationFrame(galleryFrame);
      let now = performance.now();
      function loop(t) {
        if (activeTab !== "stylePane" || !b.isConnected) return;
        preview(3.9 + (((t - now) / 1000) % 3));
        galleryFrame = requestAnimationFrame(loop);
      }
      galleryFrame = requestAnimationFrame(loop);
    };
    b.onpointerleave = () => {
      cancelAnimationFrame(galleryFrame);
      preview(at);
    };
    b.onclick = () => {
      control.value = o.value;
      control.onchange();
      for (const it of ui.gallery.children) it.classList.toggle("on", it === b);
    };
  }
}
ui.galleryKind.onchange = gallery;
document.addEventListener("keydown", (e) => {
  if (
    e.defaultPrevented ||
    document.body.classList.contains("karaoke") ||
    $("dialog[open]") ||
    e.target.closest("input,textarea,select,[contenteditable]")
  )
    return;
  if (e.ctrlKey || e.metaKey) {
    if (e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (rec.on) recordUI.undo();
      else (e.shiftKey ? ui.redo : ui.undo).click();
    }
    return;
  }
  if (playing.keydown(e)) return e.preventDefault();
  if (e.repeat) return;
  if (e.key === " " && !e.target.closest("button")) {
    e.preventDefault();
    ui.play.click();
  }
  if (e.key === "t" && !rec.on) {
    tab("lyricsPane");
    ui.tap.click();
  }
  if (e.key === "f") ui.playback.click();
  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    seek(audio.currentTime + (e.key === "ArrowLeft" ? -2 : 2));
  }
});
function outputSpec(trial = false) {
  const [a, b] = ui.ratio.value.split(":").map(Number),
    unit = +ui.resolution.value / Math.min(a, b);
  const [, , from, to] = timelineUI.range(),
    selected = ui.scope.selectedIndex === 1;
  const limit = selected ? to : buffer.duration;
  const start = trial
    ? Math.max(selected ? from : 0, Math.min(audio.currentTime, limit - 5))
    : selected
      ? from
      : 0;
  return {
    width: Math.round((unit * a) / 2) * 2,
    height: Math.round((unit * b) / 2) * 2,
    fps: +ui.fps.value,
    quality: +ui.quality.value,
    silent: ui.sound.selectedIndex === 1 || !currentBlob,
    start,
    end: trial ? Math.min(limit, start + 5) : limit,
  };
}
function spec() {
  const o = outputSpec(),
    c = ui.framing;
  c.width = Math.round(o.width / 4);
  c.height = Math.round(o.height / 4);
  draw(c, Math.max(o.start, Math.min(audio.currentTime, o.end - 0.01)), {
    ...state(),
    sound: buffer,
    rangeStart: o.start,
    rangeEnd: o.end,
  });
  ui.spec.textContent =
    o.width +
    " × " +
    o.height +
    " · " +
    (o.end - o.start).toFixed(2) +
    " s · " +
    (rec.on ? "" : ui.ending.value + " ending. ") +
    "Test renders start near the playhead.";
}
ui.exportPanel.onchange = spec;
function configure() {
  if (activeTab !== "timePane") timelineUI.select(+ui.tapFrom.value);
  ui.result.close();
  ui.sound.selectedIndex = currentBlob ? 0 : 1;
  ui.sound.disabled = !currentBlob;
  spec();
  ui.exportPanel.showModal();
}
ui.trial.onclick = () => render(true);
ui.fullRender.onclick = () => render(false);
ui.cancelRender.onclick = () => renderAbort?.abort();

window.addEventListener("pagehide", () => {
  if (saveTimer) saveProject();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && saveTimer) saveProject();
});
const checked = checkServices();
if (/^#(?:play|song)=/.test(location.hash)) await openLink();
else await load();
await checked;
