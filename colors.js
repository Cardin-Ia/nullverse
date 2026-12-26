export const palettes = {
  Rose: ["#ff5978", "#ffc18c", "#8bcaff", "#171321"],
  Glacier: ["#62dafb", "#c4fff6", "#afacff", "#092434"],
  Amber: ["#ffbb50", "#ffe7ab", "#fb928b", "#2a180d"],
  Orchid: ["#c790ff", "#f9b3e4", "#8de9fa", "#231032"],
  Terminal: ["#78efa7", "#d8ffbf", "#6fd8c9", "#072119"],
  Paper: ["#e4e6ee", "#ffffff", "#c1bfce", "#242429"],
  Winter: ["#7fdcff", "#ffe7b5", "#c39bff", "#0e1235"],
  Inferno: ["#ff7a33", "#ffd76e", "#ff4b4b", "#2a0b08"],
  Ocean: ["#4fb4ff", "#9ff0e6", "#7f93ff", "#061c36"],
  Candy: ["#ff74b8", "#ffe07a", "#7ee0ff", "#2a0f2e"],
  Forest: ["#8fe388", "#f2f0a8", "#5fd0b0", "#0a2016"],
  Nightfall: ["#ff79c6", "#8be9fd", "#bd93f9", "#1a1730"],
  Gold: ["#f5c451", "#fff2cc", "#e08f4f", "#241a08"],
};
// One color per word in the 3D Editor. Palettes without a list, such as those
// from a cover, get theirs by walking around the color wheel.
const wordInks = {
  Amber: ["#f4a261", "#ffe1c4", "#e56b6f", "#f7c873", "#d9a5b3", "#ffb38a"],
  Gold: ["#f5c451", "#fff2cc", "#e08f4f", "#ffd98a", "#e8a9a0", "#d9b98a"],
  Winter: ["#c78bff", "#4fb3ff", "#ffd98f", "#49e0c4", "#ff6f9f", "#fff0c4"],
  Nightfall: ["#ff79c6", "#8be9fd", "#f1fa8c", "#bd93f9", "#50fa7b", "#ffb86c"],
  Candy: ["#ff74b8", "#7ee0ff", "#ffe07a", "#b691ff", "#7bf0b4", "#ff9d7a"],
  Rose: ["#ff5978", "#8bcaff", "#ffc18c", "#d78bff", "#6fe0cf", "#ffe3a8"],
  Inferno: ["#ff7a33", "#ffd76e", "#ff4b4b", "#ffb0a0", "#ffa62e", "#fff0c9"],
  Paper: ["#ffffff", "#c9cede", "#eceff8", "#a9b1c6", "#dfe3ee", "#f6f1e6"],
};
const named = new Map(
  Object.entries(wordInks).map(([k, v]) => [palettes[k].join(), v]),
);
function turn(hex, degrees) {
  const [r, g, b] = [1, 3, 5].map(
      (i) => parseInt(hex.slice(i, i + 2), 16) / 255,
    ),
    high = Math.max(r, g, b),
    low = Math.min(r, g, b),
    d = high - low,
    l = (high + low) / 2;
  if (!d) return hex;
  const s = d / (1 - Math.abs(2 * l - 1));
  let h =
    high === r ? (g - b) / d : high === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + degrees + 720) % 360;
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return Math.round(
      255 *
        (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))),
    )
      .toString(16)
      .padStart(2, "0");
  };
  return "#" + f(0) + f(8) + f(4);
}
export function inksOf(palette) {
  const key = palette.join();
  let list = named.get(key);
  if (!list) {
    const [a, b, c] = palette;
    list = [a, c, b, turn(a, 48), turn(c, 62), turn(a, -56)];
    if (named.size > 200) named.delete([...named.keys()].at(-1));
    named.set(key, list);
  }
  return list;
}
export async function artwork(blob) {
  const { parseBlob } = await import("music-metadata");
  let { common } = await parseBlob(blob, { skipPostHeaders: true });
  let pic = common.picture?.[0];
  return pic ? swatch(new Blob([pic.data], { type: pic.format })) : null;
}
// A small square cover and the colors the Auto theme takes from it.
export async function swatch(image) {
  let full = await createImageBitmap(image),
    side = Math.min(full.width, full.height);
  let img = await createImageBitmap(
    full,
    (full.width - side) / 2,
    (full.height - side) / 2,
    side,
    side,
    { resizeWidth: 360, resizeHeight: 360, resizeQuality: "high" },
  );
  full.close();
  let c = document.createElement("canvas");
  c.width = c.height = 360;
  let g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  img.close();
  // Colors come from a small copy.
  const small = document.createElement("canvas");
  small.width = small.height = 128;
  const s = small.getContext("2d");
  s.imageSmoothingQuality = "high";
  s.drawImage(c, 0, 0, 128, 128);
  let pixels = s.getImageData(0, 0, 128, 128).data,
    bins = new Map();
  for (let i = 0; i < pixels.length; i += 16) {
    let rgb = [...pixels.slice(i, i + 3)],
      key = rgb.map((v) => v >> 5).join();
    let count = (bins.get(key)?.count || 0) + 1;
    bins.set(key, {
      count,
      rgb,
      weight: count * (20 + Math.max(...rgb) - Math.min(...rgb)),
    });
  }
  let { rgb } = [...bins.values()].sort((a, b) => b.weight - a.weight)[0];
  let tint = (v) =>
    "#" +
    rgb
      .map((x) =>
        Math.round(v > 0 ? x + (255 - x) * v : x * -v)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");
  return {
    grey: Math.max(...rgb) - Math.min(...rgb) < 28,
    url: c.toDataURL("image/jpeg", 0.84),
    palette: [tint(0.48), tint(0.76), "#cee4ff", tint(-0.16)],
  };
}
