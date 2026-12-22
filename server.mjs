// Run only on loopback under the account that owns the API keys.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { pathToFileURL } from "node:url";
import { provider, ProviderError } from "./provider.mjs";
const host = "127.0.0.1:4389";
const types = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".mp3": "audio/mpeg",
  ".wasm": "application/wasm",
};
export function backend(env = process.env, send = fetch) {
  let busy = false;
  return http.createServer(async (req, res) => {
    const reply = (code, body) => {
      res.writeHead(code, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(body));
    };
    if (req.headers.host !== host) return reply(403, {});
    const path = req.url;
    if (
      req.method === "GET" &&
      /^\/(?:index\.html|gone\.mp3|nullverse\.svg|touch\.png|preview\.jpg|assets\/[\w.-]+)?$/.test(
        path,
      )
    ) {
      const file = path === "/" ? "/index.html" : path;
      try {
        const data = await readFile(new URL("./dist" + file, import.meta.url));
        res.writeHead(200, {
          "Content-Type": types[extname(file)] || "application/octet-stream",
          "Content-Security-Policy": "frame-ancestors 'none'",
        });
        return res.end(data);
      } catch {
        return reply(404, {});
      }
    }
    const enabled = {
      align: !!env.ELEVENLABS_API_KEY,
      transcribe: !!(env.GEMINI_API_KEY || env.GEMENI_API_KEY),
    };
    if (req.method === "GET" && path === "/api/status")
      return reply(200, enabled);
    if (
      req.method !== "POST" ||
      req.headers.origin !== "http://" + host ||
      req.headers["x-nullverse"] !== "confirm" ||
      !/^\/api\/(align|transcribe)$/.test(path)
    )
      return reply(403, {});
    const kind = path.slice(5);
    if (!enabled[kind]) return reply(503, { error: "Server key unavailable." });
    if (busy) return reply(429, { error: "Another request is running." });
    if (!(Number(req.headers["content-length"]) <= 15 * 1024 * 1024))
      return reply(413, { error: "Use a smaller recording (under 15 MB)." });
    busy = true;
    try {
      const form = await new Request("http://" + host + path, {
        method: "POST",
        headers: req.headers,
        body: req,
        duplex: "half",
      }).formData();
      const file = form.get("audio"),
        text = form.get("lyrics") || "";
      if (
        !file?.type?.startsWith("audio/") ||
        (kind === "align" && !text.trim())
      )
        return reply(400, { error: "Invalid audio or lyrics." });
      reply(200, await provider(kind, file, text, env, send));
    } catch (e) {
      reply(502, {
        error:
          e instanceof ProviderError
            ? e.message
            : "Provider request failed. Check connection and server configuration.",
      });
    } finally {
      busy = false;
    }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  backend().listen(4389, "127.0.0.1", () => console.log("Open http://" + host));
