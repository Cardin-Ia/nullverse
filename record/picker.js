// Choosing one thing out of the whole library: search, a few that suit the
// moment, then everything.
import { el } from "./dom.js";
import { iconOf } from "./icons.js";
import { library, entryNames } from "./lexicon.js";
import { effects } from "./effects.js";
import { cameraNames } from "./camera.js";
import { sets } from "./sets/index.js";

export const kinds = {
  object: { title: "Object", names: () => entryNames },
  effect: {
    title: "Effect",
    names: () => Object.keys(effects),
    note: (n) => effects[n].note,
  },
  camera: { title: "Camera", names: () => cameraNames },
  set: { title: "World", names: () => Object.keys(sets) },
};
const plain = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "");
// ask: { kind, title, near: [names], extra: [[label, value]], value, pick, close }
export function picker(ask) {
  const { kind = "object" } = ask,
    names = kinds[kind].names(),
    list = el("div", { className: "found " + kind }),
    find = el("input", {
      type: "search",
      placeholder:
        kind === "object"
          ? "Search " + names.length + " things"
          : "Search " + kinds[kind].title.toLowerCase() + "s",
    });
  find.setAttribute("aria-label", find.placeholder);
  const item = (n) => {
    const b = el("button", { type: "button", title: n });
    if (kind === "object") b.append(iconOf(n, 64));
    b.append(el("span", {}, n));
    b.setAttribute("aria-pressed", String(ask.value === n));
    b.onclick = () => ask.pick(n);
    return b;
  };
  const show = () => {
    const q = plain(find.value.trim());
    let some = q
      ? names.filter(
          (n) =>
            plain(n).includes(q) ||
            (kind === "object" &&
              library[n].words.some((w) => plain(w).startsWith(q))),
        )
      : [...new Set([...(ask.near ?? []), ...names])];
    list.replaceChildren(
      ...some.map(item),
      ...(some.length ? [] : [el("p", {}, "Nothing by that name.")]),
    );
  };
  find.oninput = show;
  const top = el("div", { className: "rail" }, el("b", {}, ask.title), find);
  if (ask.close) {
    const x = el("button", { type: "button", textContent: "Close" });
    x.onclick = ask.close;
    top.append(x);
  }
  const extra = el("div", { className: "chips" });
  for (const [label, value] of ask.extra ?? []) {
    const b = el("button", {
      type: "button",
      className: "chip",
      textContent: label,
    });
    b.onclick = () => ask.pick(value);
    extra.append(b);
  }
  show();
  const box = el(
    "div",
    { className: "picker" },
    top,
    ...(ask.extra?.length ? [extra] : []),
    list,
  );
  box.onkeydown = (e) => {
    if (e.key === "Escape" && ask.close) {
      e.stopPropagation();
      ask.close();
    }
  };
  box.find = find;
  return box;
}
// Things that go well with a world come first.
export const nearTo = (themes) =>
  entryNames
    .map((n) => [
      n,
      library[n].themes.filter((k) => themes.includes(k)).length +
        (library[n].wonders.length ? 0.4 : 0),
    ])
    .filter(([, s]) => s >= 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24)
    .map(([n]) => n);
