// Packs the pictures the lyric library asks for into one sheet.
//   node tools/bake-pictures.mjs <folder of 3D emoji .webp files> <libs>
// Run by hand when record/lexicon.js asks for a picture it did not before.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { library } from "../record/lexicon.js";
import { deskPictures } from "../record/desk.js";
const [from, libs = process.cwd()] = process.argv.slice(2),
  sharp = createRequire(path.resolve(libs, "x.js"))("sharp"),
  size = 168,
  across = 16;
// Asked for by the traveller, the effects and the tray.
const extra =
  "🎵 🎶 💭 ✨ ☂️ 📸 🏮 🎆 💥 🌼 🍄 🐟 🐙 🐬 ⚓ 🍕 🍔 🍩 🍓 🛸 🚗 🚕 🚲 🛹 ⚽ 🏀 🎯 🎲 🧨 🪴 🌵 🌴 🌲 ⛺ 🏰 🗿 🪵 🎐 🧿 💎 👀 🥳 😎 😱 🤯 🥶 🥵 🍿".split(
    " ",
  );
const names = [
  ...new Set([
    ...Object.values(library).flatMap((e) => e.pictures),
    ...deskPictures,
    ...extra,
  ]),
];
const file = (s) => {
  const code = [...s].map((c) => c.codePointAt(0).toString(16)).join("-");
  return [code, code.replace("-fe0f", ""), code + "-fe0f"]
    .map((c) => path.join(from, c + ".webp"))
    .find((f) => fs.existsSync(f));
};
const parts = [];
for (const [i, n] of names.entries())
  parts.push({
    input: await sharp(file(n))
      .resize(size - 6, size - 6, { fit: "contain", background: "#00000000" })
      .png()
      .toBuffer(),
    left: (i % across) * size + 3,
    top: Math.floor(i / across) * size + 3,
  });
await sharp({
  create: {
    width: across * size,
    height: Math.ceil(names.length / across) * size,
    channels: 4,
    background: "#00000000",
  },
})
  .composite(parts)
  .webp({ quality: 84, alphaQuality: 88, effort: 6 })
  .toFile("record/art/pictures.webp");
fs.writeFileSync(
  "record/art/pictures.js",
  `// Made by tools/bake-pictures.mjs. The order of the pictures on the sheet.\nexport const cell = ${size},\n  across = ${across};\nexport const order =\n  "${names.join(" ")}".split(" ");\n`,
);
console.log(names.length, fs.statSync("record/art/pictures.webp").size);
