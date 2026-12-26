// Nine pads, on screen and on the keys 1 to 9.
import { Circle, Pencil, Square, Undo2 } from "lucide";
import { el, button } from "./dom.js";
import { iconOf } from "./icons.js";

export function padBoard(host, play) {
  let editing = false,
    made = "";
  const grid = el("div", { className: "pads" }),
    tools = el("div", { className: "rail" }),
    note = el("p", {});
  function draw() {
    const { pads, recording, take } = play,
      key = JSON.stringify([pads, recording, take, editing]);
    pads.forEach((_, i) =>
      grid.children[i]?.classList.toggle("down", play.down(i)),
    );
    if (key === made) return;
    made = key;
    grid.classList.toggle("editing", editing);
    grid.replaceChildren(
      ...pads.map(([k, n], i) => {
        const b = el(
          "button",
          { type: "button", className: "pad " + k },
          el("kbd", {}, String(i + 1)),
          ...(k === "object" ? [iconOf(n, 64)] : []),
          el("span", {}, n),
        );
        b.onpointerdown = (e) => {
          if (editing || e.button) return;
          e.preventDefault();
          b.setPointerCapture?.(e.pointerId);
          play.press(i);
        };
        b.onpointerup = b.onpointercancel = () => play.release(i);
        // A screen reader or the Enter key sends only a click.
        b.onclick = (e) => {
          if (editing) return change(i, k, n);
          if (e.detail === 0) {
            play.press(i);
            play.release(i);
          }
        };
        return b;
      }),
    );
    const rec = button(
      recording ? "Stop recording" : "Record",
      recording ? Square : Circle,
      recording ? "Keep what you played" : "What you play stays in the song",
      () => play.record(!recording),
    );
    rec.className = "record" + (recording ? " on" : "");
    rec.setAttribute("aria-pressed", String(recording));
    const swap = button(
      editing ? "Done" : "Change pads",
      Pencil,
      "Tap a pad to give it something else",
      () => {
        editing = !editing;
        draw();
      },
    );
    tools.replaceChildren(
      rec,
      ...(take
        ? [
            button(
              "Undo take",
              Undo2,
              "Take back this recording",
              play.undoTake,
            ),
          ]
        : []),
      swap,
    );
    note.textContent = editing
      ? "Tap a pad to give it something else."
      : recording
        ? "Recording. Every pad and tap lands on the beat and stays in the song."
        : take
          ? "Kept " +
            take +
            (take === 1 ? " moment." : " moments.") +
            " They play back, share and export with the song."
          : "Press 1 to 9, or tap. Hold a pad to keep it going.";
  }
  function change(i, k, n) {
    const ask = (kind) =>
      play.choose({
        kind,
        title: "Pad " + (i + 1),
        value: n,
        extra: [
          [kind === "object" ? "Effects instead" : "Objects instead", "~"],
        ],
        pick: (v) =>
          v === "~"
            ? ask(kind === "object" ? "effect" : "object")
            : play.setPad(i, kind, v),
      });
    ask(k);
  }
  play.listen(draw);
  draw();
  return {
    box: el("div", { className: "perform" }, tools, grid, note),
    refresh() {
      made = "";
      draw();
    },
  };
}
