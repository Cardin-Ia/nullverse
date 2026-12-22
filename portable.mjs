import { build } from "vite";
import fs from "node:fs";
const res = await build({
  configFile: false,
  plugins: [
    {
      name: "portable",
      transform(code, id) {
        if (id.endsWith("/app.js"))
          return code.replace(
            "./gone.mp3",
            "data:audio/mpeg;base64," +
              fs.readFileSync("public/gone.mp3", "base64"),
          );
      },
    },
  ],
  build: {
    write: false,
    assetsInlineLimit: 1e8,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
let files = res.output;
console.log(files.map((f) => f.fileName));
let html = files
  .find((f) => f.fileName === "index.html")
  .source.replace(/<script .*?<\/script>/, "")
  .replace(
    /<link rel="stylesheet"[^>]*>/,
    () =>
      "<style>" +
      files.find((f) => f.fileName.endsWith(".css")).source +
      "</style>",
  );
for (const [name, type] of [
  ["nullverse.svg", "image/svg+xml"],
  ["touch.png", "image/png"],
]) {
  html = html.replaceAll(
    "./" + name,
    "data:" + type + ";base64," + fs.readFileSync("public/" + name, "base64"),
  );
}
fs.writeFileSync(
  "../Nullverse.html",
  html +
    '<script type="module">' +
    files
      .find((f) => f.type === "chunk")
      .code.replaceAll("</script", "<\\/script") +
    "</script>",
);
