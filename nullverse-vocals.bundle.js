// Nullverse Worker, built from vocals.mjs and provider.mjs.
// Paste all of this into the Cloudflare editor. It contains no keys.

// provider.mjs
function base64(bytes) {
  if (bytes.toBase64) return bytes.toBase64();
  let s = "";
  for (let i = 0; i < bytes.length; i += 24576)
    s += btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)));
  return s;
}
var audioTypes = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/m4a": "m4a",
  "audio/x-m4a": "m4a",
  "audio/wav": "wav",
  "audio/wave": "wav",
  "audio/x-wav": "wav"
};
var names = { align: "ElevenLabs", transcribe: "Gemini" };
var ProviderError = class extends Error {
};
var Refused = class extends ProviderError {
  refused = true;
};
async function refuse(kind, response, own) {
  const who = names[kind];
  let code = "";
  try {
    const body = JSON.parse((await response.text()).slice(0, 4e3));
    code = String(body?.detail?.status ?? body?.error?.status ?? "");
  } catch {
  }
  const status = response.status;
  if (/quota|RESOURCE_EXHAUSTED/i.test(code) || status === 429 || status === 402)
    throw new Refused(
      who + " has no quota left or is limiting requests. Try again later."
    );
  if (status === 401 || status === 403 || /API_KEY|PERMISSION/i.test(code))
    throw new Refused(
      who + " refused " + (own ? "your" : "the saved") + " API key. Check the key and its permissions."
    );
  if (status === 404) throw new Refused(who + " no longer offers this model.");
  if (status < 500)
    throw new Refused(who + " could not process this recording.");
  throw new Refused(who + " is temporarily unavailable. Try again.");
}
async function provider(kind, file, text, env, send = fetch) {
  const ext = audioTypes[file.type.toLowerCase()] ?? "mp3";
  const signal = AbortSignal.timeout(18e4);
  let response;
  if (kind === "align") {
    const form = new FormData();
    form.append("file", file, "song." + ext);
    form.append("text", text);
    response = await send("https://api.elevenlabs.io/v1/forced-alignment", {
      method: "POST",
      headers: { "xi-api-key": env.ELEVENLABS_API_KEY },
      body: form,
      signal
    });
  } else {
    const [before, after] = JSON.stringify({
      model: "gemini-3.5-transcribe",
      store: false,
      input: [
        {
          type: "audio",
          mime_type: { mp3: "audio/mp3", m4a: "audio/m4a", wav: "audio/wav" }[ext],
          data: "@"
        }
      ],
      generation_config: {
        transcription_config: {
          mode: { type: "verbatim", timestamp_granularities: ["word"] }
        }
      }
    }).split("@");
    response = await send(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "x-goog-api-key": env.GEMINI_API_KEY || env.GEMENI_API_KEY,
          "Content-Type": "application/json"
        },
        body: new Blob([
          before,
          base64(new Uint8Array(await file.arrayBuffer())),
          after
        ]),
        signal
      }
    );
  }
  if (!response.ok) await refuse(kind, response, env.own);
  const data = await response.json();
  if (kind === "align") {
    const span = ({ text: text2, start, end, loss }) => ({ text: text2, start, end, loss });
    return {
      words: (data.words ?? []).map(span),
      characters: (data.characters ?? []).map(({ text: text2, start, end }) => [
        text2,
        start,
        end
      ]),
      loss: data.loss
    };
  }
  const parts = (data.steps ?? []).filter((s) => s.type === "model_output").flatMap((s) => s.content ?? []);
  const words = [...parts, ...data.outputs ?? []].flatMap((p) => p.annotations ?? []).filter((a) => a.type === "word_info");
  if (!words.length)
    throw new ProviderError("Gemini found no timed words in this recording.");
  return { words };
}

// vocals.mjs
var origin = "https://cardin-ia.github.io";
var size = 14 * 1024 * 1024;
var shareSize = 24 * 1024 * 1024;
var shareDays = 90;
var digest = async (s) => new Uint8Array(
  await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))
);
var same = (a, b) => a.reduce((d, v, i) => d | v ^ b[i], 0) === 0;
var recent = /* @__PURE__ */ new Map();
function throttle(key, limit, now = Date.now()) {
  if (recent.size > 5e3) recent.clear();
  const hits = (recent.get(key) ?? []).filter((t) => now - t < 6e4);
  if (hits.length >= limit) return true;
  recent.set(key, [...hits, now]);
  return false;
}
var guestSize = 6 * 1024 * 1024;
var whole = (v, fallback) => /^\d{1,4}$/.test(v ?? "") ? +v : fallback;
var allowance = (env) => ({
  each: whole(env.GUEST_EACH, 2),
  daily: whole(env.GUEST_DAILY, 10)
});
var table = `CREATE TABLE IF NOT EXISTS claims
  (id TEXT PRIMARY KEY, day TEXT NOT NULL, who TEXT NOT NULL)`;
async function identity(env, address) {
  const day = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const home = address.includes(":") ? address.split(":").slice(0, 4).join(":") : address;
  const who = base64(await digest(env.ACCESS_CODE + day + home)).slice(0, 22);
  return { day, who };
}
async function remaining(env, address) {
  const { each, daily } = allowance(env), { day, who } = await identity(env, address);
  const [, count] = await env.LIMITS.batch([
    env.LIMITS.prepare(table),
    env.LIMITS.prepare(
      "SELECT COUNT(*) AS total, COALESCE(SUM(who = ?2), 0) AS mine FROM claims WHERE day = ?1"
    ).bind(day, who)
  ]);
  const { total, mine } = count.results[0];
  return { each, left: Math.max(0, Math.min(each - mine, daily - total)) };
}
async function claim(env, address) {
  const { each, daily } = allowance(env), { day, who } = await identity(env, address), id = crypto.randomUUID();
  const done = await env.LIMITS.batch([
    env.LIMITS.prepare(table),
    env.LIMITS.prepare("DELETE FROM claims WHERE day < ?1").bind(day),
    env.LIMITS.prepare(
      `INSERT INTO claims (id, day, who) SELECT ?1, ?2, ?3
       WHERE (SELECT COUNT(*) FROM claims WHERE day = ?2) < ?4
       AND (SELECT COUNT(*) FROM claims WHERE day = ?2 AND who = ?3) < ?5`
    ).bind(id, day, who, daily, each)
  ]);
  return done[2].meta.changes ? id : null;
}
var escaped = (s) => s.replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
async function page(request, env, url, id, picture) {
  const visitor = request.headers.get("cf-connecting-ip") || "unknown";
  if (throttle("page:" + visitor, 120))
    return new Response("Too many requests.", { status: 429 });
  const safe = { "X-Content-Type-Options": "nosniff" };
  const { value, metadata } = await env.SHARES.getWithMetadata(
    id + ".card",
    "arrayBuffer"
  );
  if (picture)
    return value ? new Response(value, {
      headers: {
        ...safe,
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=3600"
      }
    }) : new Response("Not found.", { status: 404, headers: safe });
  const title = escaped(metadata?.title || "Nullverse"), text = "Lyrics typed out as code. Tap to watch.", self = url.origin + "/s/" + id, image = value ? self + ".jpg?v=" + (Number(metadata?.at) || 0) : origin + "/nullverse/preview.jpg", target = origin + "/nullverse/#song=" + id, nonce = base64(crypto.getRandomValues(new Uint8Array(12)));
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${title}</title>
<meta name="description" content="${text}">
<meta name="robots" content="noindex">
<meta property="og:site_name" content="Nullverse">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${text}">
<meta property="og:url" content="${self}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:image" content="${image}">
<style nonce="${nonce}">body{background:#0b0b10;color:#fff;font:16px sans-serif;padding:2em}a{color:#ff5978}</style>
</head><body><a href="${target}">Watch ${title}</a>
<script nonce="${nonce}">location.replace(${JSON.stringify(target)})<\/script></body></html>`,
    {
      headers: {
        ...safe,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=60",
        "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'`
      }
    }
  );
}
var cardSize = 700 * 1024;
async function saveCard(request, env, id) {
  if (!(Number(request.headers.get("content-length")) <= cardSize)) return 413;
  let title, bytes;
  try {
    const card = await request.json();
    title = String(card.title).slice(0, 150);
    bytes = Uint8Array.from(atob(card.image), (c) => c.charCodeAt(0));
  } catch {
    return 400;
  }
  if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) return 415;
  try {
    await env.SHARES.put(id + ".card", bytes, {
      expirationTtl: shareDays * 86400,
      metadata: { title, at: Date.now() }
    });
  } catch {
    return 507;
  }
  return 200;
}
async function handle(request, env, send = fetch) {
  const url = new URL(request.url);
  const shared = url.pathname.match(/^\/s\/([\w-]{22})(\.jpg)?$/);
  if (shared && env.SHARES && /^(GET|HEAD)$/.test(request.method))
    return page(request, env, url, shared[1], !!shared[2]);
  const allowed = request.headers.get("origin") === origin;
  const headers = {
    "Cache-Control": "no-store",
    Vary: "Origin",
    "X-Content-Type-Options": "nosniff"
  };
  if (allowed)
    Object.assign(headers, {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Nullverse",
      "Access-Control-Max-Age": "600"
    });
  const reply = (status, body) => Response.json(body, { status, headers });
  if (!allowed) return reply(403, { error: "Origin denied." });
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  const route = url.pathname.match(
    /^\/api\/(align|transcribe|status|share|card)(?:\/([\w-]{22}))?$/
  );
  const [, kind, id] = route ?? [];
  if (!route || url.search || id && !["share", "card"].includes(kind))
    return reply(404, {});
  const configured = !!env.ACCESS_CODE && env.ACCESS_CODE.length >= 32;
  const available = {
    align: configured && !!env.ELEVENLABS_API_KEY,
    transcribe: configured && !!(env.GEMINI_API_KEY || env.GEMENI_API_KEY),
    share: configured && !!env.SHARES,
    card: configured && !!env.SHARES
  };
  const visitor = request.headers.get("cf-connecting-ip") || "unknown";
  const limited = async (key, bucket = env.REQUESTS, most2 = 6) => throttle(key, most2) || bucket && !(await bucket.limit({ key })).success;
  const slow = () => reply(429, { error: "Too many attempts. Please wait a minute." });
  if (kind === "status") {
    if (request.method !== "GET") return reply(405, {});
    const free = configured && env.LIMITS ? await remaining(env, visitor).catch(() => null) : null;
    return reply(200, { ...available, own: configured, free });
  }
  if (!available[kind]) return reply(503, { error: "Connection unavailable." });
  if (kind === "share" && request.method === "GET" && id) {
    if (await limited("open:" + visitor, env.READS, 60)) return slow();
    const body = await env.SHARES.get(id, "stream");
    if (!body)
      return reply(404, {
        error: "This shared song has expired or was removed."
      });
    return new Response(body, {
      headers: { ...headers, "Content-Type": "application/octet-stream" }
    });
  }
  if (request.method !== "POST" && !(kind === "share" && request.method === "DELETE" && id))
    return reply(405, {});
  const sent = request.headers.get("Authorization") || "";
  const own = kind === "align" ? /^Key ([\w-]{16,128})$/.exec(sent)?.[1] : void 0;
  const guest = !sent && ["align", "transcribe"].includes(kind) && !!env.LIMITS;
  if (!own && !guest && !same(await digest(sent), await digest("Bearer " + env.ACCESS_CODE)))
    return await limited("denied:" + visitor) ? slow() : reply(401, { error: "Invalid Nullverse access code." });
  if (request.headers.get("x-nullverse") !== "confirm") return reply(403, {});
  if (kind === "card") {
    if (!id) return reply(404, {});
    if (await limited("card")) return slow();
    return reply(await saveCard(request, env, id), {});
  }
  if (kind === "share") {
    if (await limited("share")) return slow();
    if (request.method === "DELETE") {
      await env.SHARES.delete(id);
      await env.SHARES.delete(id + ".card");
      return reply(200, { removed: true });
    }
    const length2 = Number(request.headers.get("content-length"));
    if (!length2 || length2 > shareSize)
      return reply(413, { error: "Share a song up to 24 MB." });
    if (request.headers.get("content-type") !== "application/octet-stream")
      return reply(415, {});
    const name = id ?? base64(crypto.getRandomValues(new Uint8Array(16))).replaceAll("+", "-").replaceAll("/", "_").slice(0, 22);
    try {
      await env.SHARES.put(name, request.body, {
        expirationTtl: shareDays * 86400
      });
    } catch {
      return reply(507, {
        error: "Free storage is full for now. Remove a shared song or try tomorrow."
      });
    }
    return reply(200, { id: name, days: shareDays });
  }
  const length = Number(request.headers.get("content-length")), most = guest ? guestSize : size;
  if (!length || length > most + 128 * 1024)
    return reply(413, {
      error: guest ? "This song is too long for a free one. Use your own key or Tap sync." : "Send an audio file up to 14 MB."
    });
  if (!/^multipart\/form-data;/i.test(request.headers.get("content-type") || ""))
    return reply(415, {});
  if (await limited(own || guest ? "visitor:" + visitor : "owner"))
    return slow();
  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(400, { error: "Invalid upload." });
  }
  const audio = form.get("audio"), text = form.get("lyrics") ?? "";
  if (!(audio instanceof File) || !audio.size || audio.size > most || !(audio.type.toLowerCase() in audioTypes))
    return reply(400, { error: "Upload MP3, M4A or WAV audio." });
  if (typeof text !== "string" || text.length > 5e4 || kind === "align" && !text.trim())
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
        error: "No free songs left today. They return at midnight UTC. Use your own ElevenLabs key, Tap sync or Gliss."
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
      await env.LIMITS.prepare("DELETE FROM claims WHERE id = ?1").bind(ticket).run().catch(() => {
      });
    return reply(502, {
      error: e instanceof ProviderError ? e.message : e?.name === "TimeoutError" ? "The provider took longer than three minutes. Try again." : "Could not retrieve timed words. Try again."
    });
  }
}
var vocals_default = {
  fetch(request, env) {
    return handle(request, env);
  }
};
export {
  vocals_default as default
};
