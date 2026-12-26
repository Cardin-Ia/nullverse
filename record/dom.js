// The few helpers every Record panel is made of.
import { createElement } from "lucide";
export const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
export const icon = (shape) => createElement(shape, { "aria-hidden": "true" });
export const button = (label, shape, title, act) => {
  const b = el("button", { type: "button", title, onclick: act });
  if (shape) b.append(icon(shape));
  b.append(label);
  return b;
};
export const chip = (label, on, act, title = "") => {
  const b = el("button", {
    type: "button",
    className: "chip",
    textContent: label,
    title,
  });
  b.setAttribute("aria-pressed", String(!!on));
  b.onclick = act;
  return b;
};
export const head = (title, ...more) => el("h3", {}, title, ...more);
export const clockOf = (t) =>
  Math.floor(t / 60) +
  ":" +
  String(Math.floor(t % 60)).padStart(2, "0") +
  "." +
  Math.floor((t * 10) % 10);
