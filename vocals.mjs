import { provider } from "./provider.mjs";
import { timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";
const origin = "https://cardin-ia.github.io";
const size = 14 * 1024 * 1024;
export async function handle(request, env, send = fetch) {
  const url = new URL(request.url);
  const allowed = request.headers.get("origin") === origin;
  const headers = {
    "Cache-Control": "no-store",
    Vary: "Origin",
    "X-Content-Type-Options": "nosniff",
  };
  if (allowed)
    Object.assign(headers, {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers":
        "Authorization, Content-Type, X-Nullverse",
      "Access-Control-Max-Age": "600",
    });
  const reply = (status, body) => Response.json(body, { status, headers });
  if (!allowed) return reply(403, { error: "Origin denied." });
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  const kind = url.pathname.slice(5);
  if (!/^\/api\/(align|transcribe|status)$/.test(url.pathname) || url.search)
    return reply(404, {});
  const configured = !!env.ACCESS_CODE && env.ACCESS_CODE.length >= 32;
  const available = {
    align: configured && !!env.ELEVENLABS_API_KEY,
    transcribe: configured && !!(env.GEMINI_API_KEY || env.GEMENI_API_KEY),
  };
  if (kind === "status" && request.method === "GET")
    return reply(200, available);
  if (request.method !== "POST" || kind === "status") return reply(405, {});
  if (!available[kind]) return reply(503, { error: "Connection unavailable." });
  const expected = Buffer.from("Bearer " + env.ACCESS_CODE);
  const actual = Buffer.from(request.headers.get("Authorization") || "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return reply(401, { error: "Invalid Nullverse access code." });
  if (request.headers.get("x-nullverse") !== "confirm") return reply(403, {});
  const length = Number(request.headers.get("content-length"));
  if (!length || length > size + 128 * 1024)
    return reply(413, { error: "Send an audio file up to 14 MB." });
  if (
    !/^multipart\/form-data;/i.test(request.headers.get("content-type") || "")
  )
    return reply(415, {});
  const { success } = await env.REQUESTS.limit({ key: "owner" });
  if (!success)
    return reply(429, { error: "Too many attempts. Please wait a minute." });
  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(400, { error: "Invalid upload." });
  }
  const audio = form.get("audio"),
    text = form.get("lyrics") ?? "";
  if (
    !(audio instanceof File) ||
    !audio.size ||
    audio.size > size ||
    !/^audio\/(mpeg|mp3|mp4|m4a|x-m4a|wav|wave|x-wav)$/i.test(audio.type)
  )
    return reply(400, { error: "Upload MP3, M4A or WAV audio." });
  if (
    typeof text !== "string" ||
    text.length > 50000 ||
    (kind === "align" && !text.trim())
  )
    return reply(400, { error: "Check the pasted lyrics." });
  try {
    const data = await provider(kind, audio, text, env, send);
    if (!Array.isArray(data.words) || !data.words.length)
      return reply(422, { error: "No timed vocals detected." });
    return reply(200, data);
  } catch (e) {
    return reply(502, {
      error: /^Provider HTTP \d+$/.test(e.message)
        ? e.message
        : "Could not retrieve timed words. Check the provider and try again.",
    });
  }
}
export default {
  fetch(request, env) {
    return handle(request, env);
  },
};
