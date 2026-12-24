export const palettes = {
  Rose: ["#ff5978", "#ffc18c", "#8bcaff", "#171321"],
  Glacier: ["#62dafb", "#c4fff6", "#afacff", "#092434"],
  Amber: ["#ffbb50", "#ffe7ab", "#fb928b", "#2a180d"],
  Orchid: ["#c790ff", "#f9b3e4", "#8de9fa", "#231032"],
  Terminal: ["#78efa7", "#d8ffbf", "#6fd8c9", "#072119"],
  Paper: ["#e4e6ee", "#ffffff", "#c1bfce", "#242429"],
};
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
