// One file for the Cloudflare editor. Run after changing the Worker.
import { build } from "esbuild";
const result = await build({
  entryPoints: ["worker.mjs"],
  bundle: true,
  format: "esm",
  target: "es2022",
  charset: "utf8",
  write: false,
  banner: {
    js: "// Nullverse Worker, built from vocals.mjs and provider.mjs.\n// Paste all of this into the Cloudflare editor. It contains no keys.",
  },
});
export const code = result.outputFiles[0].text;
if (process.argv[2] === "write") {
  const { writeFileSync } = await import("node:fs");
  writeFileSync("nullverse-vocals.bundle.js", code);
}
