// Every line of the song with what each word shows. Tap a word to change it.
import { el } from "./dom.js";
import { iconOf } from "./icons.js";
import { spellOf } from "./spell.js";

export function wordList(host, play) {
  const box = el("div", { className: "wordlist" });
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Words and what they show");
  let made = "",
    now = -1;
  function draw(s, want) {
    const { list } = spellOf(s.cues, want),
      at = new Map();
    // Of a phrase, the longest word carries the picture.
    for (const e of list) {
      const words = s.cues[e.line].text.match(/\S+/gu) ?? [];
      let best = e.word;
      for (let j = e.word; j <= e.last; j++)
        if (words[j].length > words[best].length) best = j;
      at.set(e.line + "." + best, e);
    }
    box.replaceChildren(
      ...s.cues.flatMap((q, i) => {
        const words = q.text.match(/\S+/gu) ?? [];
        if (!words.length) return [];
        const go = el("button", {
          type: "button",
          className: "at",
          textContent:
            Math.floor(q.t / 60) +
            ":" +
            String(Math.floor(q.t % 60)).padStart(2, "0"),
          title: "Go to this line",
          onclick: () => host.seek(q.t),
        });
        const row = el("div", { className: "line" }, go);
        words.forEach((w, j) => {
          const e = at.get(i + "." + j),
            pin = want.pins[i + "." + j],
            mine = pin && pin[0] === w,
            b = el("button", { type: "button", className: "word" });
          if (e) b.append(iconOf(e.name, 64));
          b.append(el("span", {}, w));
          b.classList.toggle("has", !!e);
          b.classList.toggle("mine", !!mine);
          b.classList.toggle("off", !!mine && pin[1] === "None");
          b.title = e
            ? w + " shows " + e.name + (e.neg ? ", turned round" : "")
            : mine
              ? w + " shows nothing"
              : "Give “" + w + "” something to show";
          b.onclick = () => {
            host.seek(Math.max(0, (e?.t ?? q.words?.[j]?.start ?? q.t) - 0.05));
            play.pin(i, j);
          };
          row.append(b);
        });
        row.dataset.i = i;
        return [row];
      }),
    );
    if (!box.children.length)
      box.append(
        el("p", {}, "Add lyrics in Studio and every word shows up here."),
      );
  }
  return {
    box,
    refresh() {
      const s = host.state();
      if (!s) return;
      const want = s.record,
        key =
          want.onWords +
          JSON.stringify(want.pins) +
          s.cues.map((q) => q.t + q.text).join();
      if (key === made) return;
      made = key;
      const top = box.scrollTop;
      draw(s, want);
      box.scrollTop = top;
    },
    tick(t) {
      const s = host.state(),
        i = s ? s.cues.findLastIndex((q) => q.t <= t) : -1;
      if (i === now) return;
      now = i;
      for (const r of box.children)
        r.classList?.toggle("now", +r.dataset.i === i);
    },
  };
}
