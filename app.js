import { accents, accentFor } from "./emotions.js";
import { styles, expression, resolveStyle } from "./syntax.js";
import { webPlayer } from "./webplayer.js";
import { importTiming } from "./sync";
import { album, storageError, shareFile } from "./album";
let currentBlob,
  projectID,
  projectName,
  linked,
  trackLink,
  replayEnd,
  saveTimer,
  loading = false,
  version = 0;
import { demoCues, beat, estimate, rhythm, shift } from "./timing";
import { artwork, palettes } from "./colors";
import { resolveLink } from "./links";
let job,
  grid,
  cover,
  history = [],
  isDemo = false;
function palette() {
  return palettes[ui.theme.value] || cover?.palette || palettes.Rose;
}
function theme() {
  document.body.style.setProperty("--hot", palette()[0]);
  paint();
}
function remember() {
  history.push(structuredClone(cues));
  if (history.length > 25) history.shift();
  ui.undo.disabled = false;
}
import "@fontsource/space-grotesk/latin-400.css";
import "@fontsource/space-grotesk/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import {
  createIcons,
  createElement,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Clipboard,
  ArrowUpFromLine,
  Plus,
  AudioLines,
  Repeat2,
  X,
} from "lucide";
import { draw, current } from "./scene";
import { encode } from "./encode";
createIcons({
  icons: { Clipboard, ArrowUpFromLine, Plus, AudioLines, Repeat2 },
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
    grid: { origin: grid.origin, bpm: grid.bpm },
    palette: palette(),
    cues: cues.map((q, i) =>
      q.words
        ? q
        : {
            ...q,
            words: estimate(
              q.text,
              q.t,
              cues[i + 1]?.t ?? buffer.duration,
              grid,
            ),
          },
    ),
    duration: buffer.duration,
    lang: ui.lang.value,
    syntax: ui.syntax.value,
    motion: ui.motion.value,
    effects: ui.effects.value,
    glow: ui.glow.checked,
    crash: +ui.crash.value,
  };
}
function clock(t) {
  return [Math.floor((t + 0.000001) / 60), Math.floor((t + 0.000001) % 60)]
    .map((v) => String(v).padStart(2, 0))
    .join(":");
}
function paint() {
  if (!buffer) return;
  let t = audio.currentTime,
    k = current(cues, t);
  draw(canvas, t, state());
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
    if (k >= 0 && tapIndex < 0 && !ui.rows.contains(document.activeElement)) {
      let r = ui.rows.children[k];
      ui.rows.scrollTop = r.offsetTop - ui.rows.children[0].offsetTop - 90;
    }
  }
}
function frame() {
  if (replayEnd != null && audio.currentTime >= replayEnd) {
    replayEnd = null;
    audio.pause();
  }
  paint();
  if (!audio.paused) requestAnimationFrame(frame);
}
function seek(t) {
  audio.currentTime = Math.max(0, Math.min(buffer.duration, t));
  paint();
}
ui.seek.oninput = () => {
  replayEnd = null;
  seek(+ui.seek.value);
};
audio.onseeked = paint;
ui.syntax.replaceChildren(
  ...["Mixed", ...styles].map((style) => new Option(style, style)),
);
ui.lineSyntax.replaceChildren(
  new Option("Use global", ""),
  ...styles.map((style) => new Option(style, style)),
);
function sample() {
  const i = +ui.tapFrom.value,
    q = cues[i];
  if (!q) return;
  ui.lineSyntax.value = q.syntax || "";
  ui.lineSyntax.options[0].text = "Auto · " + resolveStyle(ui.syntax.value, i);
  ui.sample.textContent = expression(
    q.text || "Jingle bells jingle bells jingle bell rock",
    ui.lang.value,
    q.syntax || ui.syntax.value,
    i,
  )
    .map((w) => w.lead + w.value + w.tail)
    .join("");
}
ui.lineSyntax.onchange = () => {
  const i = +ui.tapFrom.value;
  remember();
  cues[i].syntax = ui.lineSyntax.value;
  sample();
  dirty();
  seek(cues[i].t);
  paint();
};
ui.syntax.onchange =
  ui.lang.onchange =
  ui.glow.onchange =
  ui.effects.onchange =
  ui.motion.onchange =
  ui.crash.onchange =
    () => {
      sample();
      ui.crashControl.hidden = ui.motion.value !== "Editor Crash";
      paint();
      dirty();
    };
ui.play.onclick = () => {
  replayEnd = null;
  audio.paused ? audio.play().catch(error) : audio.pause();
};
audio.onplay = () => {
  ui.play.replaceChildren(createElement(Pause));
  frame();
};
audio.onpause = () => {
  ui.play.replaceChildren(createElement(Play));
  paint();
};
audio.onpause();
function volume() {
  ui.mute.replaceChildren(createElement(audio.muted ? VolumeX : Volume2));
}
volume();
ui.volume.oninput = () => {
  audio.volume = +ui.volume.value;
  audio.muted = false;
  volume();
};
ui.speed.oninput = () => {
  audio.playbackRate = +ui.speed.value;
  ui.normal.textContent = ui.speed.value + "×";
};
ui.normal.onclick = () => {
  ui.speed.value = 1;
  ui.speed.oninput();
};
ui.mute.onclick = () => {
  audio.muted = !audio.muted;
  volume();
};
function error(e) {
  ui.status.textContent = e.message || String(e);
}
function rows() {
  dirty();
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
  ui.choices.hidden = isDemo || cues.some((c) => c.text.trim());
  revision++;
  ui.ai.textContent = cues.some((q) => q.text.trim())
    ? "Align with ElevenLabs"
    : "Gemini 3.5 Transcribe";
  last = -2;
  ui.rows.replaceChildren();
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
      replayEnd = cues[i + 1]?.t ?? buffer.duration;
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
    input.oninput = () => {
      revision++;
      q.text = input.value;
      ui.tapFrom.options[i].text = i + 1 + " · " + q.text;
      delete q.punch;
      delete q.accents;
      sample();
      ui.choices.hidden = cues.some((c) => c.text.trim());
      ui.crash.options[i].text = i + 1 + " · " + q.text.slice(0, 35);
      dirty();
      delete q.words;
      q.review = true;
      r.classList.add("review");
      ui.ai.textContent = cues.some((q) => q.text.trim())
        ? "Align with ElevenLabs"
        : "Gemini 3.5 Transcribe";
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
    minus.onclick = () => move(q.t - (ui.snap.checked ? 60 / grid.bpm : 0.1));
    plus.onclick = () => move(q.t + (ui.snap.checked ? 60 / grid.bpm : 0.1));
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
  tapIndex = -1;
  taps = [];
  ui.tap.textContent = "Tap sync";
  ui.tapFrom.disabled = false;
  ui.backTap.hidden = ui.finish.hidden = true;
  ui.add.hidden = false;
  ui.rows.inert = false;
}
function updateTap() {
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
    cues[i].t = Math.max(floor, t);
    delete cues[i].words;
    cues[i].review = false;
    for (
      let j = i + 1;
      j < cues.length && cues[j].t < cues[j - 1].t + 0.03;
      j++
    ) {
      old.push(structuredClone(cues[j]));
      cues[j].t = cues[j - 1].t + 0.03;
      delete cues[j].words;
      cues[j].review = true;
    }
    tapIndex++;
    rows();
    if (tapIndex === cues.length)
      error("Last line marked. Undo tap to retry, or Done to finish.");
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
ui.undo.onclick = () => {
  endTap();
  if (history.length) {
    cues = history.pop();
    rows();
    ui.undo.disabled = !history.length;
  }
};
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
function manual(lines) {
  ui.tapFrom.value = "0";
  remember();
  const lrc = lines.map((x) => x.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)/));
  if (lrc.every(Boolean)) {
    cues = lrc
      .map((m) => ({ t: +m[1] * 60 + +m[2], text: m[3], review: true }))
      .filter((q) => q.t < buffer.duration && q.text)
      .sort((a, b) => a.t - b.t);
    if (!cues.length) {
      cues = history.pop();
      return error("No LRC lines in this track.");
    }
    rows();
    return error("Imported LRC times.");
  }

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
    "! Review estimated timing. Use Tap sync or import JSON to time the lines.",
  );
}
ui.paste.onclick = () => {
  $("textarea").value = cues.map((q) => q.text).join("\n");
  endTap();
  ui.words.showModal();
};
ui.syncPaste.onclick = () => {
  if (!$("textarea").value.trim()) return;
  if (!services.align || !currentBlob) {
    ui.pasteHelp.textContent =
      "ElevenLabs needs the private server and uploaded audio. Choose Use lyrics to time manually.";
    return;
  }
  ui.apply.click();
  ui.ai.click();
};
ui.apply.onclick = () => {
  let lines = $("textarea")
    .value.split("\n")
    .filter((x) => x.trim());
  if (lines.length) {
    manual(lines);
    ui.words.close();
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
  ui.player.replaceChildren();
  ui.link.value = "";
  ui.useWeb.hidden = ui.upload.hidden = true;
  ui.hint.textContent = "";
  if (!loading) linked = null;
};
async function load(file, project) {
  if (loading) return;
  if (projectID && saveTimer) await saveProject();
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
    let data = await blob.arrayBuffer();
    error("Decoding audio…");
    let decoded = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(
      data,
    );
    if (remote || !ui.dock.hidden) exitWeb();
    if (trackURL) URL.revokeObjectURL(trackURL);
    cover = await artwork(blob).catch(() => null);
    $(".cover").style.backgroundImage = cover ? "url(" + cover.url + ")" : "";
    $(".cover").style.backgroundSize = "cover";
    $(".cover svg").style.visibility = cover ? "hidden" : "visible";
    currentBlob = blob;
    projectID = project?.id;
    projectName = project?.name;
    trackLink = project?.link ?? (file ? linked : null);
    linked = null;
    ui.generate.textContent = "Transcribe with Gemini";
    ui.saved.textContent = project ? "Saved" : "";
    buffer = decoded;
    grid = rhythm(buffer);
    isDemo = project?.demo ?? !file;
    if (isDemo) grid = { bpm: 76, origin: 0.13 };
    ui.bpm.value = grid.bpm;
    ui.theme.value = "Auto";
    ui.tapFrom.value = "0";
    history = [];
    ui.undo.disabled = true;
    audio.src = trackURL = URL.createObjectURL(blob);
    ui.title.textContent =
      project?.title || trackLink?.name || file?.name || "After You’ve Gone";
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
    ui.crashControl.hidden = ui.motion.value !== "Editor Crash";
    theme();
    if (!file) draw(canvas, 6.1, state());
    error(
      project
        ? "Project restored."
        : file
          ? retained.length
            ? "Web timings retained. Check the recording offset."
            : "Audio loaded. Choose Gemini or Paste my lyrics."
          : "",
    );
  } catch (e) {
    ui.choices.hidden = isDemo || cues.some((q) => q.text.trim());
    error("Cannot decode this track. Try WAV. " + e.message);
  } finally {
    loading = false;
    $(".panel").inert = false;
    ui.library.disabled = false;
    ui.save.disabled = !currentBlob;
    ui.change.disabled = false;
    ui.publish.disabled = !currentBlob;
    ui.playback.disabled = ui.play.disabled = !buffer;
  }
}
ui.file.onchange = () => {
  if (ui.file.files.length) {
    if (!linked && !currentBlob) linked = trackLink;
    load(ui.file.files[0]);
  }
  ui.file.value = "";
};
ui.demo.onclick = () => load();
ui.publish.onclick = async () => {
  audio.pause();
  ui.result.showModal();
  ui.done.hidden = true;
  let bar = $("progress");
  bar.hidden = false;
  bar.value = 0;
  ui.progress.textContent = "Preparing 1080 × 1920 MP4…";
  ui.result.querySelector("button").disabled = true;
  ui.result.oncancel = (e) => e.preventDefault();
  try {
    let file = await encode(buffer, structuredClone(state()), (p) => {
      bar.value = p;
      ui.progress.textContent = "Rendering MP4 · " + Math.round(p * 100) + "%";
    });
    showFile(file);
  } catch (e) {
    ui.progress.textContent =
      "Export failed. Try current Chrome with H.264 encoding. " + e.message;
  } finally {
    bar.hidden = true;
    ui.result.querySelector("button").disabled = false;
    ui.result.oncancel = null;
  }
};
ui.result.onclose = () => $("video").pause();
await document.fonts.load('500 48px "IBM Plex Mono"');
let remote = null;
function mediaControls() {
  const limited = !!audio.spotify;
  for (const el of [ui.speed, ui.normal, ui.volume, ui.mute])
    el.disabled = limited;
  ui.speed.step = audio instanceof HTMLAudioElement ? ".05" : ".25";
  if (!limited) {
    ui.speed.oninput();
    ui.volume.oninput();
  }
}
function exitWeb() {
  remote?.destroy();
  remote = null;
  ui.dock.hidden = true;
  ui.dock.replaceChildren();
  audio = localAudio;
  mediaControls();
}
ui.useWeb.onclick = async () => {
  if (!linked) return;
  const info = linked;
  if (projectID && saveTimer) await saveProject();
  ui.player.replaceChildren();
  ui.source.close();
  audio.pause();
  endTap();
  if (remote || !ui.dock.hidden) exitWeb();
  ui.dock.hidden = false;
  const mount = document.createElement("div"),
    hint = document.createElement("p"),
    upload = document.createElement("button");
  upload.textContent = "Upload audio";
  upload.onclick = () => {
    linked = info;
    ui.file.click();
  };
  hint.textContent = "Loading web player… Press play in the embed to connect.";
  ui.dock.replaceChildren(mount, hint, upload);
  ui.dock.scrollIntoView({ block: "center" });
  const fail = (msg) => {
    if (hint.isConnected) hint.textContent = msg;
  };
  try {
    const player = await webPlayer(
      info,
      mount,
      (p) => {
        if (!hint.isConnected) return;
        localAudio.pause();
        job?.abort();
        clearTimeout(saveTimer);
        currentBlob = projectID = projectName = null;
        audio = p;
        for (const key of ["onplay", "onpause", "onseeked", "onended"])
          audio[key] = localAudio[key];
        audio.onrate = (v) => {
          ui.speed.value = v;
          ui.normal.textContent = v + "×";
        };
        buffer = { duration: p.duration };
        grid = { bpm: 120, origin: 0 };
        ui.bpm.value = 120;
        cover = null;
        $(".cover").style.backgroundImage = "";
        $(".cover svg").style.visibility = "visible";
        isDemo = false;
        trackLink = info;
        ui.title.textContent = info.name;
        ui.meta.textContent = "Web player · " + clock(buffer.duration);
        ui.end.textContent = clock(buffer.duration);
        ui.seek.max = buffer.duration;
        $(".wave svg").removeAttribute("style");
        cues = [{ t: 0, text: "", review: true }];
        history = [];
        ui.undo.disabled = true;
        ui.save.disabled = ui.publish.disabled = true;
        ui.tapFrom.value = "0";
        ui.speed.value = "1";
        ui.normal.textContent = "1×";
        mediaControls();
        rows();
        theme();
        audio.onpause();
        ui.saved.textContent = "Preview only";
        error(
          "Paste lyrics or import JSON to use Tap sync. Export, AI and Album need uploaded audio.",
        );
        hint.textContent =
          (info.direct
            ? "Browser audio · preview only."
            : p.spotify
              ? "Spotify controls speed, volume and preview length."
              : "YouTube sets available speeds.") + " Upload audio to export.";
      },
      fail,
    );
    if (!hint.isConnected) player?.destroy();
    else remote = player;
  } catch (e) {
    fail(e.message);
  }
};
await load();
ui.upload.onclick = () => ui.file.click();
ui.link.addEventListener("paste", () => setTimeout(() => ui.embed.click(), 0));
ui.link.oninput = () => {
  linked = null;
  ui.player.replaceChildren();
  ui.useWeb.hidden = ui.upload.hidden = true;
  ui.hint.textContent = ui.link.value
    ? "Press Load link to check this URL."
    : "";
};
ui.link.onkeydown = (e) => {
  if (e.key === "Enter") ui.embed.click();
};
ui.embed.onclick = async () => {
  ui.player.replaceChildren();
  ui.embed.disabled = true;
  linked = null;
  ui.useWeb.hidden = ui.upload.hidden = true;
  ui.hint.textContent = "Checking link…";
  const raw = ui.link.value;
  try {
    let { audio: direct, src, href } = resolveLink(ui.link.value);
    if (direct) {
      ui.hint.textContent = "Downloading audio…";
      const response = await fetch(direct, {
        credentials: "omit",
        signal: AbortSignal.timeout(60000),
      }).catch(() => null);
      if (raw !== ui.link.value || !ui.source.open) return;
      if (!response?.ok) {
        if (!response) {
          linked = {
            direct: true,
            href: direct,
            name: new URL(direct).pathname.split("/").pop() || "Web audio",
          };
          ui.useWeb.hidden = false;
          throw Error(
            "Download blocked. Try playback in the web player, or upload for export.",
          );
        }
        throw Error(
          "Audio unavailable (HTTP " +
            response.status +
            "). Check the URL or upload the recording.",
        );
      }
      if (
        !/^audio\//i.test(response.headers.get("content-type") || "") &&
        !/\.(mp3|wav|m4a)$/i.test(new URL(direct).pathname)
      )
        throw Error(
          "This URL returned a page rather than an audio file. Upload the track instead.",
        );
      const blob = await response.blob();
      if (raw !== ui.link.value || !ui.source.open) return;
      await load(
        new File([blob], new URL(direct).pathname.split("/").pop(), {
          type: response.headers.get("content-type") || "audio/mpeg",
        }),
      );
      return;
    }
    ui.useWeb.hidden = false;
    let iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
    iframe.title = "Official preview";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    let open = document.createElement("a");
    open.href = href;
    open.target = "_blank";
    open.rel = "noopener";
    open.textContent =
      "Open on " + (href.includes("spotify") ? "Spotify" : "YouTube");
    ui.player.append(iframe, open);
    ui.upload.hidden = false;
    const info = (linked = {
      name:
        (href.includes("spotify") ? "Spotify · " : "YouTube · ") +
        href.split(/[=/]/).pop(),
      href,
    });
    const label = document.createElement("p");
    label.textContent = info.name;
    ui.player.prepend(label);
    const endpoint = href.includes("spotify")
      ? "https://open.spotify.com/oembed?url="
      : "https://www.youtube.com/oembed?format=json&url=";
    fetch(endpoint + encodeURIComponent(href), { credentials: "omit" })
      .then((r) => r.json())
      .then((m) => {
        if (m.title) {
          label.textContent = info.name = m.title;
          if (trackLink === info) {
            ui.title.textContent = m.title;
            dirty();
          }
        }
      })
      .catch(() => {});

    ui.hint.textContent =
      "Choose Use web player to sync lyrics with the official player. Some tracks restrict playback. Export and AI need authorized audio.";
  } catch (e) {
    ui.upload.hidden = false;
    ui.hint.textContent = e.message;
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
let ownerCode = "";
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
const services =
  localServer || remoteServer
    ? await fetch(apiBase + "/api/status", {
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(6000),
      })
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({}))
    : {};
if (!services.align) {
  ui.syncPaste.classList.remove("hot");
  ui.apply.classList.add("hot");
  ui.apply.parentElement.prepend(ui.apply);
}
ui.service.textContent =
  [
    services.align ? "ElevenLabs ready" : "ElevenLabs offline",
    services.transcribe ? "Gemini ready" : "Gemini offline",
  ].join(" · ") +
  (!services.align || !services.transcribe
    ? " · AI requires the private server."
    : "");
function replaceTimed(data, strict = false) {
  const result = importTiming(
    data,
    buffer.duration,
    cues.map((q) => q.text),
    strict,
  );
  endTap();
  remember();
  cues = result;
  ui.tapFrom.value = "0";
  rows();
  seek(cues[0].t);
  error("Imported " + cues.length + " lines. Check ! cues.");
}
ui.jsonOpen.onclick = () => {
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
  } catch (e) {
    ui.jsonError.textContent =
      e instanceof SyntaxError
        ? "Invalid JSON. Paste the complete Gliss output."
        : e.message;
  }
};
ui.ai.onclick = async () => {
  if (job) return;
  const lines = cues.map((q) => q.text.trim()).filter(Boolean);
  const kind = lines.length ? "align" : "transcribe",
    name = lines.length ? "ElevenLabs" : "Google Gemini 3.5 Transcribe";
  if (!currentBlob)
    return error("Web player only. Upload authorized audio to use AI.");
  if (!services[kind]) {
    error(
      name +
        " requires the private Nullverse server. Use Tap sync or Gliss JSON here.",
    );
    ui.status.scrollIntoView({ block: "nearest" });
    return;
  }
  if (
    currentBlob.size > 14 * 1024 * 1024 ||
    (!lines.length && buffer.duration > 1800)
  )
    return error("Use up to 14 MB of audio and 30 minutes for Gemini.");
  if (!(await unlock()) || job) return;
  if (
    !confirm(
      "Send " +
        ui.title.textContent +
        (lines.length ? " and its pasted lyrics" : "") +
        " to " +
        name +
        (remoteServer ? " via the Nullverse Cloudflare Worker" : "") +
        "? The provider may use your quota. Only continue if authorized.",
    )
  )
    return;
  endTap();
  audio.pause();
  const rev = revision;
  job = new AbortController();
  ui.ai.disabled = ui.generate.disabled = true;
  ui.cancelAI.hidden = false;
  ui.cancelAI.onclick = () => job?.abort();
  error("Waiting for " + name + "…");
  try {
    const body = new FormData();
    const mime = currentBlob.type || "audio/mpeg";
    body.append(
      "audio",
      currentBlob.slice(0, currentBlob.size, mime),
      "song." +
        (mime.includes("wav") ? "wav" : mime.includes("mp4") ? "m4a" : "mp3"),
    );
    if (lines.length) body.append("lyrics", lines.join("\n"));
    const res = await fetch(apiBase + "/api/" + kind, {
      credentials: "omit",
      redirect: "error",
      method: "POST",
      body,
      headers: {
        "x-nullverse": "confirm",
        ...(remoteServer ? { Authorization: "Bearer " + ownerCode } : {}),
      },
      signal: job.signal,
    });
    if (res.status === 401) ownerCode = "";
    const result = await res.json();
    if (!res.ok) throw Error(result.error || "Request failed");
    if (rev !== revision)
      return error("Edits made during processing. Existing lyrics kept.");
    replaceTimed(result, !!lines.length);
  } catch (e) {
    if (rev === revision)
      error(
        job.signal.aborted
          ? "Cancelled."
          : name + " failed. " + e.message + " Retry or paste lyrics.",
      );
  } finally {
    job = null;
    ui.ai.disabled = ui.generate.disabled = false;
    ui.cancelAI.hidden = true;
  }
};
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
  if (saveTimer && projectID) saveProject();
});
function dirty() {
  if (loading) return;
  version++;
  ui.saved.textContent = projectID ? "Saving…" : "Unsaved";
  clearTimeout(saveTimer);
  if (projectID) saveTimer = setTimeout(saveProject, 400);
}
async function saveProject() {
  if (!currentBlob) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  const id = projectID || crypto.randomUUID(),
    stamp = version;
  ui.saved.textContent = "Saving…";
  const item = {
    id,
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
  };
  try {
    await album("put", item);
    if (item.media === currentBlob) {
      projectID = id;
      projectName = item.name;
      if (stamp === version) ui.saved.textContent = "Saved";
      else dirty();
    }
  } catch (e) {
    ui.saved.textContent = storageError(e);
  }
}
ui.save.onclick = saveProject;
function showFile(file, name = ui.title.textContent, stored = false) {
  if (renderURL) URL.revokeObjectURL(renderURL);
  const download = $("#done a");
  $("video").src = download.href = renderURL = URL.createObjectURL(file);
  download.download = stored ? name + ".mp4" : "nullverse.mp4";
  ui.done.hidden = false;
  ui.progress.textContent = name + " · 1080 × 1920 · H.264 / AAC";
  ui.share.onclick = () => shareFile(file, download);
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
async function listAlbum() {
  ui.entries.replaceChildren();
  ui.albumMessage.textContent = "Loading…";
  try {
    const items = await album("getAll");
    ui.albumMessage.textContent = items.length
      ? ""
      : "Save a project or finished video to see it here.";
    for (const item of items.sort((a, b) => b.updated - a.updated)) {
      let row = document.createElement("article");
      row.innerHTML =
        "<small></small><strong></strong><div><button></button><button>Rename</button><button>Delete</button></div>";
      let [open, rename, remove] = row.querySelectorAll("button");
      row.firstChild.textContent =
        item.type + " · " + new Date(item.updated).toLocaleDateString();
      row.children[1].textContent = item.name;
      open.textContent = item.type === "Video" ? "Play" : "Open";
      open.onclick = async () => {
        ui.album.close();
        if (item.type === "Project") await load(item.media, item);
        else {
          ui.result.showModal();
          $("progress").hidden = true;
          showFile(item.media, item.name, true);
          $("video")
            .play()
            .catch(() => {});
        }
      };
      rename.onclick = async () => {
        let name = prompt("Album name", item.name)?.trim();
        if (!name) return;
        try {
          await album("put", { ...item, name });
          if (item.id === projectID) projectName = name;
          listAlbum();
        } catch (e) {
          ui.albumMessage.textContent = storageError(e);
        }
      };
      remove.onclick = async () => {
        if (!confirm("Delete " + item.name + " from Album?")) return;
        try {
          await album("delete", item.id);
          if (item.id === projectID) {
            projectID = projectName = null;
            ui.saved.textContent = "Unsaved";
          }
          listAlbum();
        } catch (e) {
          ui.albumMessage.textContent = storageError(e);
        }
      };
      ui.entries.append(row);
    }
  } catch (e) {
    ui.albumMessage.textContent = storageError(e);
  }
}
ui.library.onclick = async () => {
  audio.pause();
  ui.album.showModal();
  if (saveTimer) await saveProject();
  await listAlbum();
};

// Playback reuses the studio audio element, canvas and transport.
function mode(on) {
  document.body.classList.toggle("karaoke", on);
  ui.playback.setAttribute("aria-pressed", String(on));
  ui.playback.textContent = on ? "Exit playback" : "Playback Mode";
  ui.playingTitle.textContent = on
    ? ui.title.textContent
    : "Code-style karaoke";
  if (on) {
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
  if (!cues.some((q) => q.text.trim())) {
    error("Generate or paste lyrics to start code-style karaoke.");
    ui.choices.scrollIntoView({ block: "center" });
    return;
  }
  mode(!document.body.classList.contains("karaoke"));
};
document.addEventListener("keydown", (e) => {
  if (
    !document.body.classList.contains("karaoke") ||
    e.target.matches("input,select")
  )
    return;
  if (e.key === "Escape") mode(false);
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
      if (j) updated[j - 1].end = Math.min(updated[j - 1].end, t);
      else q.t = t;
      q.words = updated;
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
      ...accents.map((v) => new Option(v === "Auto" ? "Auto · " + auto : v, v)),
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
  audio.pause();
  replayEnd = null;
};
