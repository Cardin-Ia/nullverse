// Moments: any object, effect, camera move or world, on any line or beat.
import { el, button, chip, clockOf } from "./dom.js";
import { Plus, Trash2 } from "lucide";
import { iconOf } from "./icons.js";
import { reading } from "./stage.js";
import { worlds } from "./worlds.js";
import { kinds, nearTo } from "./picker.js";
import { mostMoments } from "./settings.js";

const letter = { effect: "FX", camera: "CAM", set: "SET", tap: "TAP" };
const same = (a, b) => a && b && a.k === b.k && a.n === b.n && a.t === b.t;

export function moments(host, play) {
  let picked = null,
    made = "";
  const track = el("div", { className: "momentTrack" }),
    parts = el("div", { className: "parts" }),
    lane = el("div", { className: "lane" }),
    head = el("i", { className: "playhead" }),
    edit = el("div", { className: "momentEdit" }),
    list = el("div", { className: "momentList" }),
    add = el("div", { className: "chips" });
  track.append(parts, lane, head);
  track.title = "Tap to move through the song";
  const write = (next) => {
    const { record } = host.state();
    host.change({ ...record, moments: next });
  };
  const swap = (m, q) => {
    const { record } = host.state();
    picked = q;
    write(record.moments.map((x) => (same(x, m) ? q : x)));
  };
  const remove = (m) => {
    picked = null;
    write(host.state().record.moments.filter((x) => !same(x, m)));
    host.paint();
  };
  for (const [k, { title }] of Object.entries(kinds)) {
    const b = button(title, Plus, "Add at the playhead", () => {
      const s = host.state(),
        t = play.onBeat(s, host.time(), 1);
      if (s.record.moments.length >= mostMoments) return;
      play.choose({
        kind: k,
        title: "At " + clockOf(t),
        near: k === "object" ? nearTo(worlds[reading(s).pick.set].themes) : [],
        pick: (n) => {
          const beat = 60 / s.grid.bpm,
            m = {
              t: Math.round(t * 1000) / 1000,
              k,
              n,
              ...(k === "set" ? {} : { d: k === "object" ? 6 : 8 * beat }),
              ...(k === "object"
                ? {
                    r: 0.4 + 0.1 * (s.record.moments.length % 4),
                    a:
                      Math.round(
                        ((s.record.moments.length * 2.4) % 6.28) * 1e3,
                      ) / 1e3,
                  }
                : {}),
            };
          if (m.d) m.d = Math.round(m.d * 100) / 100;
          picked = m;
          write([...s.record.moments, m]);
          play.show(2.4, true);
        },
      });
    });
    add.append(b);
  }
  // Dragging a mark, or anywhere else to move the song.
  track.onpointerdown = (e) => {
    const s = host.state();
    if (!s) return;
    const box = track.getBoundingClientRect(),
      time = (ev) =>
        Math.max(
          0,
          Math.min(
            s.duration - 0.05,
            ((ev.clientX - box.left) / box.width) * s.duration,
          ),
        ),
      mark = e.target.closest(".mark");
    track.setPointerCapture(e.pointerId);
    if (!mark) {
      host.seek(time(e));
      track.onpointermove = (ev) => host.seek(time(ev));
    } else {
      const m = mark.m;
      picked = m;
      paint(true);
      const from = e.clientX;
      let t = m.t;
      track.onpointermove = (ev) => {
        if (Math.abs(ev.clientX - from) < 4 && t === m.t) return;
        t = Math.round(play.onBeat(s, time(ev), 2) * 1000) / 1000;
        const el = [...lane.children].find((x) => same(x.m, m));
        if (el) el.style.left = (t / s.duration) * 100 + "%";
      };
      track.onpointerup = () => {
        track.onpointermove = track.onpointerup = null;
        if (t !== m.t) swap(m, { ...m, t });
        else host.seek(m.t);
      };
      return;
    }
    track.onpointerup = track.onpointercancel = () =>
      (track.onpointermove = track.onpointerup = null);
  };
  const nudge = (m, by) => {
    const s = host.state(),
      t = Math.max(
        0,
        Math.min(
          s.duration - 0.1,
          play.onBeat(s, m.t + (by * 60) / s.grid.bpm, 1),
        ),
      );
    swap(m, { ...m, t: Math.round(t * 1000) / 1000 });
  };
  function editor(s) {
    const m = s.record.moments.find((x) => same(x, picked));
    if (!m)
      return edit.replaceChildren(
        el(
          "p",
          {},
          s.record.moments.length
            ? "Tap a mark to change it, or drag it to another beat."
            : "Nothing here yet. Move to a spot in the song and add something, tap the record, or play the pads under Perform.",
        ),
      );
    const where = el("select", { title: "Put it on a line" });
    where.setAttribute("aria-label", "Put it on a line");
    where.append(new Option("On a lyric line…", ""));
    s.cues.forEach((q) => {
      if (q.text.trim())
        where.append(
          new Option(
            clockOf(q.t).slice(0, -2) + "  " + q.text.slice(0, 44),
            q.t,
          ),
        );
    });
    where.onchange = () =>
      where.value &&
      swap(m, { ...m, t: Math.round(+where.value * 1000) / 1000 });
    const long = el("input", {
      type: "range",
      min: 0.5,
      max: 30,
      step: 0.5,
      value: Math.min(30, m.d ?? 30),
    });
    long.setAttribute("aria-label", "How long it stays");
    const out = el("output", {}, m.d ? m.d + " s" : "stays");
    long.oninput = () => (out.textContent = long.value + " s");
    long.onchange = () => swap(m, { ...m, d: +long.value });
    edit.replaceChildren(
      el(
        "div",
        { className: "rail" },
        el("b", {}, m.k === "tap" ? "Tap on " + m.n : m.n),
        el("span", {}, clockOf(m.t)),
        chip("− beat", false, () => nudge(m, -1)),
        chip("+ beat", false, () => nudge(m, 1)),
        button("Remove", Trash2, "Remove this moment", () => remove(m)),
      ),
      ...(m.k === "tap"
        ? []
        : [
            el(
              "div",
              { className: "rail" },
              where,
              button("Change", null, "Choose something else", () =>
                play.choose({
                  kind: m.k,
                  title: "At " + clockOf(m.t),
                  value: m.n,
                  pick: (n) => swap(m, { ...m, n }),
                }),
              ),
            ),
            ...(m.k === "set"
              ? []
              : [el("label", { className: "rail" }, "Stays for", long, out)]),
          ]),
    );
  }
  function paint(force) {
    const s = host.state();
    if (!s) return;
    const key =
      JSON.stringify(s.record.moments) +
      JSON.stringify(picked) +
      s.duration +
      s.cues.length;
    if (key === made && !force) return;
    made = key;
    const { song } = reading(s);
    parts.replaceChildren(
      ...song.parts.map((p) => {
        const i = el("i", { className: "at-" + p.type, title: p.type });
        i.style.left = (p.from / s.duration) * 100 + "%";
        i.style.width = ((p.to - p.from) / s.duration) * 100 + "%";
        i.textContent = (p.to - p.from) / s.duration > 0.09 ? p.type : "";
        return i;
      }),
      ...s.cues
        .filter((q) => q.text.trim())
        .map((q) => {
          const i = el("i", { className: "tick" });
          i.style.left = (q.t / s.duration) * 100 + "%";
          return i;
        }),
    );
    const row = { object: 0, tap: 0, effect: 1, camera: 2, set: 2 };
    lane.replaceChildren(
      ...s.record.moments.map((m) => {
        const b = el("button", {
          type: "button",
          className: "mark " + m.k,
          title: m.n + " · " + clockOf(m.t),
        });
        b.append(m.k === "object" ? iconOf(m.n, 64) : letter[m.k]);
        b.m = m;
        b.style.left = (m.t / s.duration) * 100 + "%";
        b.style.top = row[m.k] * 34 + "px";
        b.setAttribute("aria-pressed", String(same(m, picked)));
        b.setAttribute("aria-label", m.n + " at " + clockOf(m.t));
        b.onkeydown = (e) => {
          if (e.key === "Delete" || e.key === "Backspace") remove(m);
          else if (e.key === "ArrowLeft") nudge(m, -1);
          else if (e.key === "ArrowRight") nudge(m, 1);
          else if (e.key === "Enter") {
            picked = m;
            paint(true);
          } else return;
          e.preventDefault();
          e.stopPropagation();
        };
        return b;
      }),
    );
    list.replaceChildren(
      ...(s.record.moments.length
        ? [
            el(
              "div",
              { className: "rail" },
              el("span", {}, s.record.moments.length + " moments"),
              button("Clear all", Trash2, "Undo brings them back", () => {
                picked = null;
                write([]);
                host.paint();
              }),
            ),
          ]
        : []),
    );
    editor(s);
  }
  return {
    box: el("div", { className: "moments" }, add, track, edit, list),
    refresh: paint,
    tick(t) {
      const s = host.state();
      if (s) head.style.left = (t / s.duration) * 100 + "%";
    },
  };
}
