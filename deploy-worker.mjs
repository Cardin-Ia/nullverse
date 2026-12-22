// Deploys the Worker and its owner code. Provider keys are optional here. Add
// them later in the Cloudflare dashboard and this script leaves them alone.
// No credentials enter Vite or the source tree.
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  rmSync,
  existsSync,
} from "node:fs";
import { randomBytes } from "node:crypto";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
const env = process.env;
const bindings = Object.fromEntries(
  Object.entries({
    ELEVENLABS_API_KEY: env.ELEVENLABS_API_KEY,
    GEMINI_API_KEY: env.GEMINI_API_KEY || env.GEMENI_API_KEY,
  }).filter(([, value]) => value),
);
const required = {
  CLOUDFLARE_API_TOKEN: env.CLOUDFLARE_API_TOKEN,
  CLOUDFLARE_ACCOUNT_ID: env.CLOUDFLARE_ACCOUNT_ID,
};
const missing = Object.keys(required).filter((k) => !required[k]);
if (missing.length)
  throw Error("Missing environment bindings for " + missing.join(", "));
const codePath = join(homedir(), ".nullverse-access");
if (!existsSync(codePath))
  writeFileSync(codePath, randomBytes(32).toString("hex"), {
    flag: "wx",
    mode: 0o600,
  });
bindings.ACCESS_CODE = readFileSync(codePath, "utf8").trim();
if (!/^[a-f0-9]{64}$/.test(bindings.ACCESS_CODE))
  throw Error("Invalid owner code");
const dir = mkdtempSync(join(tmpdir(), "nv-worker-"));
try {
  const path = join(dir, "bindings.json");
  writeFileSync(path, JSON.stringify(bindings), { mode: 0o600 });
  const result = spawnSync(
    "node_modules/.bin/wrangler",
    ["deploy", "--keep-vars", "--secrets-file", path],
    { stdio: "inherit", env: { ...env, WRANGLER_SEND_METRICS: "false" } },
  );
  if (result.status !== 0) throw Error("Deployment failed");
  console.log(
    "Owner code stored in " + codePath + ". Do not commit or publish it.",
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
