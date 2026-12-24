export function moveCue(q, dt) {
  q.t += dt;
  if (q.stop != null) q.stop += dt;
  for (const w of q.words || []) {
    w.start += dt;
    w.end += dt;
  }
  q.fixed = true;
}
export function cut(cues, i, t, duration, timed) {
  const q = cues[i],
    end = q.stop ?? cues[i + 1]?.t ?? duration,
    words = q.text.trim().split(/\s+/);
  if (t <= q.t + 0.04 || t >= end - 0.04 || words.length < 2)
    throw Error("Seek inside a line with at least two words.");
  const split = Math.min(
    words.length - 1,
    Math.max(1, timed.filter((w) => w.start < t - 0.005).length),
  );
  const left = { ...q, text: words.slice(0, split).join(" "), fixed: true },
    right = { ...q, t, text: words.slice(split).join(" "), fixed: true };
  delete left.stop;
  delete right.trick;
  for (const k of ["accents", "felt", "code"]) {
    delete left[k];
    delete right[k];
  }
  const resize = (list, a, b) => {
    const start = list[0].start,
      span = Math.max(0.001, list.at(-1).end - start),
      f = (v) => a + ((v - start) * (b - a)) / span;
    return list.map((w) => ({ ...w, start: f(w.start), end: f(w.end) }));
  };
  left.words = resize(timed.slice(0, split), q.t, t);
  right.words = resize(timed.slice(split), t, end);
  cues.splice(i, 1, left, right);
}
export function timeline(el, api) {
  const get = (s) => el.querySelector("#" + s);
  el.innerHTML = `<div class="rail"><strong>Sequence</strong><output id="pos"></output><button id="loop">Loop off</button></div>
 <div class="rail"><label>Zoom <input id="zoom" type="range" min="1" max="50" value="2"></label>
 <select id="magnet" aria-label="Snap"><option>Free</option><option>Beat</option><option>Vocal</option></select><button id="multi">Select multiple</button></div>
 <div id="scroll"><div id="strip"><canvas id="waveform" height="80"></canvas><div id="clips"></div><div id="needle"></div></div></div>
 <div class="rail"><button id="split">Split</button><button id="merge">Merge</button><button id="realign">Align selection</button><button id="resetStop">Reset trim</button></div>
 <p id="info"></p>
 <details open><summary>Camera keyframes</summary>
 <div class="rail"><label>Scale<input type="range" id="scale" min="55" max="130" value="100"></label><label>Pan<input type="range" id="pan" min="-130" max="130" value="0"></label><label>Lift<input type="range" id="lift" min="-150" max="150" value="0"></label></div>
 <div class="rail"><button id="key">Set at playhead</button><button id="delKey">Remove nearest</button><button id="clearKeys">Clear</button></div></details>
 <p>Drag a clip to move it or its right edge to trim. Pick multiple clips for a range. Vocal snap uses word starts with timestamps. Scroll sideways to navigate.</p>`;
  const strip = get("strip"),
    scroll = get("scroll"),
    clips = get("clips"),
    wave = get("waveform");
  let lo = 0,
    hi = 0,
    multi = false,
    loop = false,
    cache,
    peaks = [],
    drag = null;
  const pct = (v, d) => (100 * v) / d + "%";
  function setLoop(v) {
    loop = v;
    get("loop").textContent = v ? "Loop on" : "Loop off";
    get("loop").classList.toggle("on", v);
  }
  function range() {
    const { cues, duration } = api.read();
    lo = Math.max(0, Math.min(lo, cues.length - 1));
    hi = Math.max(lo, Math.min(hi, cues.length - 1));
    return [
      lo,
      hi,
      cues[lo]?.t || 0,
      Math.min(cues[hi]?.stop ?? duration, cues[hi + 1]?.t ?? duration),
    ];
  }
  function select(i, extend = false) {
    if (!extend) lo = hi = i;
    else {
      lo = Math.min(lo, i);
      hi = Math.max(hi, i);
    }
    for (const [j, el] of [...clips.querySelectorAll(".clip")].entries())
      el.classList.toggle("on", j >= lo && j <= hi);
    const [, , a, b] = range();
    get("info").textContent =
      "Lines " +
      (lo + 1) +
      "–" +
      (hi + 1) +
      "   /   " +
      a.toFixed(2) +
      " – " +
      b.toFixed(2) +
      " s";
  }
  function tick(t, playing) {
    if (loop && playing && t >= range()[3]) {
      api.seek(range()[2]);
      return;
    }
    get("pos").textContent = t.toFixed(2) + " s";
    const x = (t / api.read().duration) * strip.clientWidth;
    get("needle").style.left = x + "px";
    if (
      !drag &&
      playing &&
      (x < scroll.scrollLeft || x > scroll.scrollLeft + scroll.clientWidth)
    )
      scroll.scrollLeft = x - 30;
  }
  function snap(t) {
    const { grid, cues } = api.read();
    if (get("magnet").value === "Beat")
      return (
        grid.origin +
        (Math.round(((t - grid.origin) * grid.bpm) / 60) * 60) / grid.bpm
      );
    if (get("magnet").value === "Vocal")
      return cues
        .flatMap((q) => q.words || [])
        .reduce(
          (best, w) =>
            Math.abs(w.start - t) < Math.abs(best - t) ? w.start : best,
          Infinity,
        );
    return t;
  }
  function render() {
    const { buffer, cues, duration, keys } = api.read();
    if (!buffer || !cues.length) return;
    if (cache !== buffer) {
      cache = buffer;
      lo = hi = 0;
      setLoop(false);
      scroll.scrollLeft = 0;
      peaks = [];
      const a = buffer.getChannelData?.(0);
      if (a)
        for (let i = 0; i < 4096; i++) {
          let peak = 0;
          for (
            let j = Math.floor((i * a.length) / 4096);
            j < ((i + 1) * a.length) / 4096;
            j += 9
          )
            peak = Math.max(peak, Math.abs(a[j] || 0));
          peaks.push(peak);
        }
    }
    lo = Math.min(lo, cues.length - 1);
    hi = Math.min(hi, cues.length - 1);
    strip.style.width = Math.max(1, +get("zoom").value) * 100 + "%";
    wave.width = Math.min(12000, Math.max(800, strip.clientWidth * 2));
    const g = wave.getContext("2d");
    g.fillStyle = "#b0a9c2";
    for (let j = 0; j < wave.width; j += 3) {
      const h =
        2 + Math.min(67, peaks[Math.floor((j / wave.width) * 4096)] * 80 || 0);
      g.fillRect(j, 40 - h / 2, 2, h);
    }
    clips.replaceChildren();
    for (const [i, q] of cues.entries()) {
      const end = Math.min(cues[i + 1]?.t ?? duration, q.stop ?? duration);
      const btn = document.createElement("button");
      btn.className = "clip";
      btn.title = q.text;
      btn.textContent = q.text || "Empty";
      btn.style.left = pct(q.t, duration);
      btn.style.width = pct(Math.max(0.001, end - q.t), duration);
      const handle = document.createElement("i");
      handle.title = "Trim end";
      btn.append(handle);
      btn.onpointerdown = (e) => {
        if (drag) return;
        e.stopPropagation();
        btn.setPointerCapture(e.pointerId);
        const extend = multi || e.shiftKey;
        if (extend || i < lo || i > hi) select(i, extend);
        drag = { x: e.clientX, trim: e.target === handle, i, btn, extend };
        api.focus(i);
      };
      btn.onpointermove = (e) => {
        if (drag?.btn !== btn) return;
        const dx = e.clientX - drag.x;
        if (drag.trim)
          btn.style.width =
            Math.max(3, ((end - q.t) / duration) * strip.clientWidth + dx) +
            "px";
        else
          for (let j = lo; j <= hi; j++)
            clips.children[j].style.transform = "translateX(" + dx + "px)";
      };
      btn.onpointerup = (e) => {
        if (drag?.btn !== btn) return;
        const { x, trim, extend } = drag;
        drag = null;
        const dx = e.clientX - x;
        if (Math.abs(dx) < 3) {
          if (!extend && !multi) select(i);
          api.seek(q.t);
          render();
          return;
        }
        const time = snap(
          (trim ? end : q.t) + (dx / strip.clientWidth) * duration,
        );
        if (!Number.isFinite(time)) {
          render();
          return api.error("No vocal timestamps. Choose Free or Beat.");
        }
        api.remember();
        if (trim) {
          q.stop = Math.min(
            cues[i + 1]?.t ?? duration,
            Math.max(q.t + 0.03, time),
          );
          q.fixed = true;
        } else {
          const dt = Math.max(
            (cues[lo - 1]?.t ?? -0.03) + 0.03 - cues[lo].t,
            Math.min(
              time - q.t,
              (cues[hi + 1]?.t ?? duration) - 0.03 - cues[hi].t,
            ),
          );
          for (let j = lo; j <= hi; j++) moveCue(cues[j], dt);
        }
        api.commit(i);
        render();
      };
      btn.onpointercancel = () => {
        drag = null;
        render();
      };
      clips.append(btn);
    }
    function marker(t, label, y, fn) {
      const m = document.createElement("button");
      m.className = "mark";
      m.textContent = label;
      m.style.left = pct(t, duration);
      m.style.top = y + "px";
      m.onclick = fn;
      clips.append(m);
    }
    cues.forEach((q, i) => {
      if (q.trick && q.trick !== "None")
        marker(q.t + (q.delay || 0), "✦ " + q.trick, 103, () => {
          api.focus(i);
          api.seek(q.t + (q.delay || 0));
        });
    });
    for (const k of keys)
      marker(k.t, "◆", 135, () => {
        api.seek(k.t);
        get("pan").value = k.x;
        get("lift").value = k.y;
        get("scale").value = k.zoom * 100;
      });
    select(lo, true);
    tick(api.read().t, false);
  }
  wave.onclick = (e) =>
    api.seek((e.offsetX / wave.clientWidth) * api.read().duration);
  get("zoom").oninput = () => {
    render();
    scroll.scrollLeft = get("needle").offsetLeft - scroll.clientWidth / 2;
  };
  get("multi").onclick = (e) => {
    multi = !multi;
    e.target.classList.toggle("on", multi);
    if (!multi) select(lo);
  };
  get("loop").onclick = () => {
    setLoop(!loop);
    if (loop) {
      api.seek(range()[2]);
      api.play();
    }
  };
  get("split").onclick = () => {
    const { t, cues, duration } = api.read();
    try {
      api.remember();
      cut(cues, lo, t, duration, api.timed(lo));
      hi = lo;
      api.commit(lo);
    } catch (e) {
      api.error(e);
    }
  };
  get("merge").onclick = () => {
    const { cues } = api.read();
    if (lo === cues.length - 1)
      return api.error("Select a line with a following cue.");
    const last = Math.max(hi, lo + 1),
      part = cues.slice(lo, last + 1);
    api.remember();
    const q = {
      ...part[0],
      text: part.map((q) => q.text).join(" "),
      words: part.flatMap((q, j) => api.timed(lo + j)),
      fixed: true,
      stop: part.at(-1).stop,
    };
    delete q.code;
    delete q.accents;
    delete q.felt;
    cues.splice(lo, part.length, q);
    hi = lo;
    api.commit(lo);
  };
  get("resetStop").onclick = () => {
    api.remember();
    for (let i = lo; i <= hi; i++) delete api.read().cues[i].stop;
    api.commit(lo);
  };
  get("realign").onclick = () => api.align(range());
  for (const id of ["key", "delKey", "clearKeys"])
    get(id).onclick = () => {
      const { keys, t } = api.read();
      api.remember();
      if (id === "clearKeys") keys.length = 0;
      else {
        const near = keys
          .slice()
          .sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
        if (near && (id === "delKey" || Math.abs(near.t - t) < 0.04))
          keys.splice(keys.indexOf(near), 1);
        if (id === "key")
          keys.push({
            t,
            zoom: get("scale").value / 100,
            x: +get("pan").value,
            y: +get("lift").value,
          });
        keys.sort((a, b) => a.t - b.t);
      }
      api.commit(lo, false);
    };
  return { render, tick, range, select, stop: () => setLoop(false) };
}
