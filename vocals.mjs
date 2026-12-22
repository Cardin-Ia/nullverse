import { provider, ProviderError, audioTypes, base64 } from "./provider.mjs";
const origin = "https://cardin-ia.github.io";
const size = 14 * 1024 * 1024;
// Workers KV holds values up to 25 MiB. Shared songs expire on their own.
const shareSize = 24 * 1024 * 1024,
  shareDays = 90;
const digest = async (s) =>
  new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
  );
// Equal-length digests, compared without stopping at the first difference.
const same = (a, b) => a.reduce((d, v, i) => d | (v ^ b[i]), 0) === 0;
// Works without any binding. Cloudflare's rate limiter is used when bound.
export const recent = new Map();
export function throttle(key, limit, now = Date.now()) {
  if (recent.size > 5000) recent.clear();
  const hits = (recent.get(key) ?? []).filter((t) => now - t < 60000);
  if (hits.length >= limit) return true;
  recent.set(key, [...hits, now]);
  return false;
}
// Free songs for visitors. One row per song in D1, which counts exactly even
// when many requests arrive together. Without the binding there are none.
const guestSize = 6 * 1024 * 1024;
const whole = (v, fallback) => (/^\d{1,4}$/.test(v ?? "") ? +v : fallback);
const allowance = (env) => ({
  each: whole(env.GUEST_EACH, 2),
  daily: whole(env.GUEST_DAILY, 10),
});
const table = `CREATE TABLE IF NOT EXISTS claims
  (id TEXT PRIMARY KEY, day TEXT NOT NULL, who TEXT NOT NULL)`;
async function identity(env, address) {
  const day = new Date().toISOString().slice(0, 10);
  // Addresses are never stored. One IPv6 home counts as one visitor.
  const home = address.includes(":")
    ? address.split(":").slice(0, 4).join(":")
    : address;
  const who = base64(await digest(env.ACCESS_CODE + day + home)).slice(0, 22);
  return { day, who };
}
async function remaining(env, address) {
  const { each, daily } = allowance(env),
    { day, who } = await identity(env, address);
  const [, count] = await env.LIMITS.batch([
    env.LIMITS.prepare(table),
    env.LIMITS.prepare(
      "SELECT COUNT(*) AS total, COALESCE(SUM(who = ?2), 0) AS mine FROM claims WHERE day = ?1",
    ).bind(day, who),
  ]);
  const { total, mine } = count.results[0];
  return { each, left: Math.max(0, Math.min(each - mine, daily - total)) };
}
async function claim(env, address) {
  const { each, daily } = allowance(env),
    { day, who } = await identity(env, address),
    id = crypto.randomUUID();
  const done = await env.LIMITS.batch([
    env.LIMITS.prepare(table),
    env.LIMITS.prepare("DELETE FROM claims WHERE day < ?1").bind(day),
    env.LIMITS.prepare(
      `INSERT INTO claims (id, day, who) SELECT ?1, ?2, ?3
       WHERE (SELECT COUNT(*) FROM claims WHERE day = ?2) < ?4
       AND (SELECT COUNT(*) FROM claims WHERE day = ?2 AND who = ?3) < ?5`,
    ).bind(id, day, who, daily, each),
  ]);
  return done[2].meta.changes ? id : null;
}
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
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers":
        "Authorization, Content-Type, X-Nullverse",
      "Access-Control-Max-Age": "600",
    });
  const reply = (status, body) => Response.json(body, { status, headers });
  if (!allowed) return reply(403, { error: "Origin denied." });
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  const route = url.pathname.match(
    /^\/api\/(align|transcribe|status|share)(?:\/([\w-]{22}))?$/,
  );
  const [, kind, id] = route ?? [];
  if (!route || url.search || (id && kind !== "share")) return reply(404, {});
  const configured = !!env.ACCESS_CODE && env.ACCESS_CODE.length >= 32;
  const available = {
    align: configured && !!env.ELEVENLABS_API_KEY,
    transcribe: configured && !!(env.GEMINI_API_KEY || env.GEMENI_API_KEY),
    share: configured && !!env.SHARES,
  };
  const visitor = request.headers.get("cf-connecting-ip") || "unknown";
  const limited = async (key, bucket = env.REQUESTS, most = 6) =>
    throttle(key, most) || (bucket && !(await bucket.limit({ key })).success);
  const slow = () =>
    reply(429, { error: "Too many attempts. Please wait a minute." });
  if (kind === "status") {
    if (request.method !== "GET") return reply(405, {});
    const free =
      configured && env.LIMITS
        ? await remaining(env, visitor).catch(() => null)
        : null;
    return reply(200, { ...available, own: configured, free });
  }
  if (!available[kind]) return reply(503, { error: "Connection unavailable." });

  // Anyone holding a link may open it. The address is a 128-bit random name.
  if (kind === "share" && request.method === "GET" && id) {
    if (await limited("open:" + visitor, env.READS, 60)) return slow();
    const body = await env.SHARES.get(id, "stream");
    if (!body)
      return reply(404, {
        error: "This shared song has expired or was removed.",
      });
    return new Response(body, {
      headers: { ...headers, "Content-Type": "application/octet-stream" },
    });
  }
  if (
    request.method !== "POST" &&
    !(kind === "share" && request.method === "DELETE" && id)
  )
    return reply(405, {});

  const sent = request.headers.get("Authorization") || "";
  const own =
    kind === "align" ? /^Key ([\w-]{16,128})$/.exec(sent)?.[1] : undefined;
  const guest = !sent && kind !== "share" && !!env.LIMITS;
  if (
    !own &&
    !guest &&
    !same(await digest(sent), await digest("Bearer " + env.ACCESS_CODE))
  )
    return (await limited("denied:" + visitor))
      ? slow()
      : reply(401, { error: "Invalid Nullverse access code." });
  if (request.headers.get("x-nullverse") !== "confirm") return reply(403, {});

  if (kind === "share") {
    if (await limited("share")) return slow();
    if (request.method === "DELETE") {
      await env.SHARES.delete(id);
      return reply(200, { removed: true });
    }
    const length = Number(request.headers.get("content-length"));
    if (!length || length > shareSize)
      return reply(413, { error: "Share a song up to 24 MB." });
    if (request.headers.get("content-type") !== "application/octet-stream")
      return reply(415, {});
    const name =
      id ??
      base64(crypto.getRandomValues(new Uint8Array(16)))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .slice(0, 22);
    try {
      await env.SHARES.put(name, request.body, {
        expirationTtl: shareDays * 86400,
      });
    } catch {
      return reply(507, {
        error:
          "Free storage is full for now. Remove a shared song or try tomorrow.",
      });
    }
    return reply(200, { id: name, days: shareDays });
  }

  const length = Number(request.headers.get("content-length")),
    most = guest ? guestSize : size;
  if (!length || length > most + 128 * 1024)
    return reply(413, {
      error: guest
        ? "This song is too long for a free one. Use your own key or Tap sync."
        : "Send an audio file up to 14 MB.",
    });
  if (
    !/^multipart\/form-data;/i.test(request.headers.get("content-type") || "")
  )
    return reply(415, {});
  if (await limited(own || guest ? "visitor:" + visitor : "owner"))
    return slow();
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
    audio.size > most ||
    !(audio.type.toLowerCase() in audioTypes)
  )
    return reply(400, { error: "Upload MP3, M4A or WAV audio." });
  if (
    typeof text !== "string" ||
    text.length > 50000 ||
    (kind === "align" && !text.trim())
  )
    return reply(400, { error: "Check the pasted lyrics." });
  let ticket;
  if (guest) {
    try {
      ticket = await claim(env, visitor);
    } catch {
      return reply(503, { error: "Free songs are unavailable right now." });
    }
    if (!ticket)
      return reply(429, {
        error:
          "No free songs left today. They return at midnight UTC. Use your own ElevenLabs key, Tap sync or Gliss.",
      });
  }
  try {
    const account = own ? { ELEVENLABS_API_KEY: own, own: true } : env;
    const data = await provider(kind, audio, text, account, send);
    if (!Array.isArray(data.words) || !data.words.length)
      return reply(422, { error: "No timed vocals detected." });
    return reply(200, data);
  } catch (e) {
    if (ticket && e?.refused)
      await env.LIMITS.prepare("DELETE FROM claims WHERE id = ?1")
        .bind(ticket)
        .run()
        .catch(() => {});
    return reply(502, {
      error:
        e instanceof ProviderError
          ? e.message
          : e?.name === "TimeoutError"
            ? "The provider took longer than three minutes. Try again."
            : "Could not retrieve timed words. Try again.",
    });
  }
}
export default {
  fetch(request, env) {
    return handle(request, env);
  },
};
