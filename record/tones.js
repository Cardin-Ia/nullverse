// All the colors of one scene, worked out from the set, the color theme and the
// time of day, so every piece of it agrees.
import { blend, clamp, dark, light, textSeed } from "./space.js";
import { palettes } from "../colors.js";

// What each time of day does to a night-time set.
export const hours = {
  Night: { night: 1, note: "moonlit" },
  Dawn: {
    night: 0.55,
    note: "first light",
    wall: ["#d58fa6", 0.32],
    body: ["#8a7396", 0.3],
    air: "#ffb8a8",
  },
  Day: {
    night: 0.08,
    note: "daylight",
    wall: ["#bcd6ee", 0.66],
    body: ["#c9c3cc", 0.62],
    air: "#dff0ff",
  },
  Sunset: {
    night: 0.6,
    note: "low sun",
    wall: ["#ff8a57", 0.36],
    body: ["#7d4350", 0.34],
    air: "#ff9a5c",
  },
};
const usual = {
  wall: "#1c1238",
  shelf: "#5a3b9e",
  trim: "#8466cf",
  desk: "#120d22",
  a: "#ff3fa8",
  b: "#3fe3d6",
  warm: "#ffb04f",
  glass: "#ffe2a0",
  cream: "#efe8cf",
  ink: "#07060b",
  body: "#0c0a14",
  line: "#e9e2ff",
};
const made = new Map();
export function tones(set, { theme, palette, cover, hour, custom }) {
  const p =
    theme === "Set"
      ? null
      : theme === "Custom"
        ? custom
        : theme === "Cover"
          ? (cover ?? palette)
          : theme === "Studio"
            ? palette
            : palettes[theme];
  const when = hours[hour] ?? hours.Night;
  const key = set.name + "|" + hour + "|" + (p ? p.join() : "");
  let c = made.get(key);
  if (c) return c;
  c = { ...usual, ...set.tones };
  if (p) {
    const [a, warm, b, deep] = p;
    c.a = a;
    c.b = b;
    c.warm = blend(warm, c.warm, 0.35);
    c.glass = light(blend(warm, c.glass, 0.5), 0.25);
    c.trim = blend(a, "#8a86a8", 0.35);
    c.shelf = blend(a, deep, 0.42);
    c.wall = blend(dark(deep, 0.25), a, 0.1);
    c.desk = blend(dark(deep, 0.5), "#000000", 0.2);
    c.body = blend(c.body, deep, 0.25);
    c.line = light(a, 0.72);
  }
  if (when.wall) {
    c.wall = blend(c.wall, ...when.wall);
    c.shelf = blend(c.shelf, when.wall[0], when.wall[1] * 0.7);
    c.desk = blend(c.desk, when.wall[0], when.wall[1] * 0.42);
    c.trim = blend(c.trim, when.wall[0], when.wall[1] * 0.5);
    c.body = blend(c.body, ...when.body);
    c.ink = blend(c.ink, when.wall[0], when.wall[1] * 0.12);
  }
  c.night = when.night;
  c.air = when.air ?? blend(c.wall, c.a, 0.3);
  c.hour = hour;
  c.key = "c" + textSeed(key).toString(36);
  const shade = blend(c.wall, "#0b0a16", 0.55);
  // A plain color as it looks in this light. lit adds the glow of lamps.
  c.see = (color, lit = 0) =>
    blend(blend(color, shade, 0.56 * c.night), color, clamp(lit * 1.6));
  if (made.size > 200) made.clear();
  made.set(key, c);
  return c;
}
