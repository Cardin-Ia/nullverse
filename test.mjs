import { palettes } from "./colors.js";
import assert from "node:assert/strict";
import { current } from "./scene.js";
import { shift, beat, rhythm, demoCues, estimate } from "./timing.js";
import { resolveLink, sharedHash } from "./links.js";
import { effects } from "./provider.mjs";
import { bestCover, coverQuery, findCovers } from "./covers.js";
const cues = demoCues(),
  second = cues[1].t;
shift(cues, 0, 1, false, 19);
assert.equal(cues[1].t, second);
shift(cues, 0, 1.12, true, 19);
assert.ok(Math.abs(cues[1].words[0].start - second - 0.12) < 1e-5);
assert.equal(beat(1.28, { bpm: 120, origin: 0 }), 1.5);
const pulses = new Float32Array(480000);
for (let i = 0; i < pulses.length; i += 24000) pulses.fill(0.4, i, i + 600);
assert.equal(
  rhythm({ sampleRate: 48000, getChannelData: () => pulses }).bpm,
  120,
);
assert.equal(estimate("I hear you", 0, 2, { origin: 0, bpm: 120 })[2].start, 1);
assert.equal(
  resolveLink("https://www.youtube.com/watch?v=u6MvE6nypdA").src,
  "https://www.youtube-nocookie.com/embed/u6MvE6nypdA",
);
assert.ok(
  resolveLink("open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=test").src,
);
assert.throws(() => resolveLink("https://notyoutube.com/watch?v=u6MvE6nypdA"));
assert.equal(
  resolveLink("https://audio.example.org/file?track=1").audio,
  "https://audio.example.org/file?track=1",
);
assert.throws(() => resolveLink("invalid"));
import { expression, typed } from "./scene.js";
const sample = "Jingle bells jingle bells jingle bell rock";
const asCode = (lang) =>
  expression(sample, lang)
    .map((x) => x.lead + x.value + x.tail)
    .join("");
assert.equal(asCode("JavaScript"), "jingle.bellsJingleBells(jingleBellRock)");
assert.equal(asCode("Python"), "jingle.bells_jingle_bells(jingle_bell_rock)");
assert.equal(asCode("C"), "jingle->bells_jingle_bells(jingle_bell_rock);");
assert.equal(asCode("Java"), "Jingle.bellsJingleBells(jingleBellRock);");
assert.equal(asCode("TypeScript"), "jingle!.bellsJingleBells(jingleBellRock)");
assert.equal(asCode("Ruby"), "jingle&.bells_jingle_bells(jingle_bell_rock)");
assert.equal(asCode("HTML"), '<jingle bells-jingle-bells="jingle-bell-rock">');
assert.equal(
  asCode("Assembly"),
  "mov jingle, [bells_jingle_bells + jingle_bell_rock]",
);
const phrase = {
  text: "Love won't wait",
  t: 1,
  words: [
    { start: 1, end: 1.4 },
    { start: 2, end: 2.2 },
    { start: 3, end: 4 },
  ],
};
const visible = (t) =>
  typed(phrase, t, 4, "JavaScript")
    .parts.map((p) => p[1])
    .join("");
assert.equal(visible(0.99), "");
assert.equal(visible(1), "l");
assert.equal(visible(1.99), "love");
assert.equal(visible(2), "love.w");
assert.equal(visible(3), "love.wont(w");
assert.equal(visible(3.99), "love.wont(wait)");
assert.equal(phrase.text, "Love won't wait");
assert.equal(
  estimate("time me", 0, 2, { origin: 0, bpm: 120, peaks: [0.46] })[1].start,
  0.46,
);
import { importTiming } from "./sync.js";
import { backend } from "./server.mjs";
const gliss = {
  words: [
    { word: "Hello", start: 1, end: 1.48 },
    { word: "world", start: 1.5, end: 2 },
  ],
};
const imported = importTiming(JSON.stringify(gliss), 3, ["HELLO,", "world!"]);
assert.deepEqual(
  imported.map((q) => q.text),
  ["HELLO,", "world!"],
);
assert.equal(imported[1].t, 1.5);
assert.equal(current(imported, 1.5), 1);
assert.throws(() => importTiming(gliss, 1));
assert.throws(() => importTiming(gliss, 10, ["Wrong words"], true));
assert.throws(() => importTiming({ words: [] }, 10));
assert.equal(
  importTiming([{ text: "day", start_ms: 1300, end_ms: 1900 }], 2)[0].t,
  1.3,
);
assert.equal(
  importTiming(
    [{ text: "day", start_offset: "1.300s", end_offset: "1.9s" }],
    2,
  )[0].t,
  1.3,
);
let calls = 0;
const api = backend(
  { ELEVENLABS_API_KEY: "test-only", GEMINI_API_KEY: "test-only" },
  async (url, opts) => {
    calls++;
    if (url.includes("elevenlabs.io")) {
      assert.equal(opts.body.get("text"), "Hello world");
      assert.equal(opts.headers["xi-api-key"], "test-only");
      return Response.json({
        words: gliss.words.map(({ word, ...w }) => ({ ...w, text: word })),
      });
    }
    const body = JSON.parse(await new Response(opts.body).text());
    assert.equal(body.model, "gemini-3.5-transcribe");
    assert.equal(body.store, false);
    assert.equal(body.input[0].data, "YWJj");
    assert.equal(body.input[0].mime_type, "audio/mp3");
    assert.equal(opts.headers["x-goog-api-key"], "test-only");
    return Response.json({
      steps: [
        {
          type: "model_output",
          content: [
            {
              annotations: [
                {
                  type: "word_info",
                  text: "Hello",
                  start_offset: "0.1s",
                  end_offset: "0.6s",
                },
              ],
            },
          ],
        },
      ],
    });
  },
);
await new Promise((r) => api.listen(0, "127.0.0.1", r));
try {
  const { request } = await import("node:http");
  async function post(path, origin) {
    const f = new FormData();
    f.append("audio", new Blob(["abc"], { type: "audio/mpeg" }), "song.mp3");
    f.append("lyrics", "Hello world");
    const mock = new Request("http://localhost", { method: "POST", body: f });
    const bytes = Buffer.from(await mock.arrayBuffer());
    return new Promise((resolve, reject) => {
      const r = request(
        {
          hostname: "127.0.0.1",
          port: api.address().port,
          path: "/api/" + path,
          method: "POST",
          headers: {
            host: "127.0.0.1:4389",
            origin,
            "x-nullverse": "confirm",
            "content-length": bytes.length,
            "content-type": mock.headers.get("content-type"),
          },
        },
        (res) => {
          let data = "";
          res.on("data", (x) => (data += x));
          res.on("end", () => resolve([res.statusCode, JSON.parse(data)]));
        },
      );
      r.on("error", reject);
      r.end(bytes);
    });
  }
  assert.equal((await post("align", "https://example.org"))[0], 403);
  const host = "http://127.0.0.1:4389";
  const aligned = await post("align", host);
  assert.equal(aligned[0], 200);
  assert.equal(
    importTiming(aligned[1], 3, ["Hello world"], true)[0].words[1].start,
    1.5,
  );
  const generated = await post("transcribe", host);
  assert.equal(importTiming(generated[1], 3)[0].t, 0.1);
  assert.equal(calls, 2);
} finally {
  api.close();
}
import { styles, resolveStyle } from "./syntax.js";
import { languages } from "./looks.js";
import { tracking } from "./tape.js";
import { events, accentFor } from "./emotions.js";
for (const lang of languages) {
  for (const style of styles) {
    for (const text of [
      "Stay",
      "hold me",
      "I miss you every night",
      "You're still my light!",
    ]) {
      const words = text.split(" ");
      const tokens = expression(text, lang, style);
      const norm = (v) => v.toLowerCase().replace(/[^a-z]/g, "");
      assert.deepEqual(
        tokens.map((w) => norm(w.value)),
        words.map(norm),
      );
      const q = {
        text,
        words: words.map((_, i) => ({ start: i + 1, end: i + 2 })),
      };
      for (let i = 0; i < words.length; i++) {
        const before = typed(q, i + 0.99, 10, lang, style),
          after = typed(q, i + 1, 10, lang, style);
        assert.equal(before.parts.length, 3 * i);
        assert.equal(after.parts.length, 3 * (i + 1));
        assert.equal(after.parts.at(-2)[1], tokens[i].value[0]);
      }
    }
  }
}
assert.equal(
  new Set(styles.map((_, i) => resolveStyle("Mixed", i))).size,
  styles.length,
);
assert.equal(accentFor({}, 0, "Tears!"), "Tears");
assert.equal(accentFor({}, 0, "bleeding"), "Blood");
assert.equal(accentFor({ accents: { 0: "None" } }, 0, "bleeding"), "None");
assert.equal(
  events([{ text: "broken", words: [{ start: 1 }] }], 0, 0.99).length,
  0,
);
assert.equal(
  events([{ text: "broken", words: [{ start: 1 }] }], 0, 1)[0].effect,
  "Fracture",
);
assert.deepEqual(tracking(5.821), tracking(5.821));
assert.notEqual(tracking(2).y, tracking(8.4).y);
import { handle, recent, throttle } from "./vocals.mjs";
const cloudEnv = {
  ACCESS_CODE: "a".repeat(64),
  GEMENI_API_KEY: "dummy",
  ELEVENLABS_API_KEY: "dummy",
  REQUESTS: { limit: async () => ({ success: true }) },
};
const allowed = "https://cardin-ia.github.io";
const form = new FormData();
form.append("audio", new File(["abc"], "test.mp3", { type: "audio/mpeg" }));
form.append("lyrics", "Hello");
let sent = 0;
async function invoke(
  route,
  code,
  origin = allowed,
  env = cloudEnv,
  method = "POST",
) {
  const req = new Request("https://test.invalid/api/" + route, {
    method,
    headers: {
      origin,
      authorization: "Bearer " + code,
      "x-nullverse": "confirm",
    },
    body: method === "POST" ? form : undefined,
  });
  if (req.body)
    req.headers.set(
      "Content-Length",
      String((await req.clone().arrayBuffer()).byteLength),
    );
  recent.clear();
  return handle(req, env, async (url, init) => {
    sent++;
    assert(!JSON.stringify(init.headers).includes(cloudEnv.ACCESS_CODE));
    return url.includes("elevenlabs")
      ? Response.json({ words: [{ text: "Hello", start: 0, end: 1 }] })
      : Response.json({
          steps: [
            {
              type: "model_output",
              content: [
                {
                  annotations: [
                    {
                      type: "word_info",
                      text: "Hello",
                      start_offset: "0s",
                      end_offset: "1s",
                    },
                  ],
                },
              ],
            },
          ],
        });
  });
}
assert.equal(
  (await invoke("align", "", allowed, cloudEnv, "OPTIONS")).status,
  204,
);
assert.equal(
  (await invoke("align", cloudEnv.ACCESS_CODE, "https://example.org")).status,
  403,
);
assert.equal((await invoke("align", "x".repeat(64))).status, 401);
assert.equal((await invoke("align", "", allowed, {})).status, 503);
assert.equal(
  (
    await invoke("align", cloudEnv.ACCESS_CODE, allowed, {
      ...cloudEnv,
      REQUESTS: { limit: async () => ({ success: false }) },
    })
  ).status,
  429,
);
assert.equal(sent, 0);
for (const route of ["transcribe", "align"]) {
  const response = await invoke(route, cloudEnv.ACCESS_CODE);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), allowed);
  assert.equal((await response.json()).words[0].text, "Hello");
}
assert.equal(sent, 2);

// A rejected key, an empty quota and a missing model each say so. No provider
// text or credential is ever echoed.
for (const [status, body, expected] of [
  [
    401,
    { detail: { status: "invalid_api_key", message: "sk_secret" } },
    /refused the saved API key/,
  ],
  [401, { detail: { status: "quota_exceeded" } }, /no quota left/],
  [429, {}, /no quota left/],
  [422, "oops", /could not process/],
  [503, {}, /temporarily unavailable/],
]) {
  const f = new FormData();
  f.append("audio", new File(["abc"], "x.mp3", { type: "audio/mpeg" }));
  f.append("lyrics", "Hello");
  const probe = new Request("https://test.invalid/api/align", {
    method: "POST",
    headers: {
      origin: allowed,
      authorization: "Bearer " + cloudEnv.ACCESS_CODE,
      "x-nullverse": "confirm",
      "content-length": "400",
    },
    body: f,
  });
  recent.clear();
  const r = await handle(probe, cloudEnv, async () =>
    Response.json(body, { status }),
  );
  assert.equal(r.status, 502);
  const { error } = await r.json();
  assert.match(error, expected);
  assert.ok(!error.includes("sk_secret"));
}

// Shared songs: owner writes, anyone with the exact address reads.
{
  const store = new Map();
  let blocked = false;
  const env = {
    ...cloudEnv,
    READS: { limit: async () => ({ success: !blocked }) },
    SHARES: {
      put: async (k, v, o) => {
        assert.ok(o.expirationTtl > 86400);
        store.set(k, await new Response(v).arrayBuffer());
      },
      get: async (k) =>
        store.has(k) ? new Blob([store.get(k)]).stream() : null,
      delete: async (k) => store.delete(k),
    },
  };
  const call = (
    method,
    path,
    { code = cloudEnv.ACCESS_CODE, body, from = allowed } = {},
  ) =>
    recent.clear() ??
    handle(
      new Request("https://test.invalid/api/" + path, {
        method,
        headers: {
          origin: from,
          ...(code ? { authorization: "Bearer " + code } : {}),
          "x-nullverse": "confirm",
          ...(body
            ? {
                "content-type": "application/octet-stream",
                "content-length": String(body.length),
              }
            : {}),
        },
        body,
      }),
      env,
    );
  assert.equal(
    (await call("POST", "share", { code: "nope", body: "song" })).status,
    401,
  );
  assert.equal(store.size, 0);
  const made = await (await call("POST", "share", { body: "song" })).json();
  assert.match(made.id, /^[\w-]{22}$/);
  const read = await call("GET", "share/" + made.id, { code: "" });
  assert.equal(await read.text(), "song");
  assert.equal(
    (await call("GET", "share/" + made.id, { from: "https://example.org" }))
      .status,
    403,
  );
  assert.equal(
    (await call("GET", "share/" + "x".repeat(22), { code: "" })).status,
    404,
  );
  assert.equal((await call("GET", "share", { code: "" })).status, 405);
  assert.equal(
    (await call("DELETE", "share/" + made.id, { code: "" })).status,
    401,
  );
  blocked = true;
  assert.equal(
    (await call("GET", "share/" + made.id, { code: "" })).status,
    429,
  );
  blocked = false;
  {
    const cards = new Map();
    Object.assign(env.SHARES, {
      getWithMetadata: async (k) =>
        cards.get(k) ?? { value: null, metadata: null },
    });
    const put = env.SHARES.put;
    env.SHARES.put = async (k, v, o) =>
      k.endsWith(".card")
        ? cards.set(k, { value: v, metadata: o.metadata })
        : put(k, v, o);
    const card = (code, image, id = made.id) => {
      const body = JSON.stringify({ title: `<b>"Night" & 'day'`, image });
      return call("POST", "card/" + id, { code, body });
    };
    const jpeg = Buffer.from([255, 216, 255, 1, 2]).toString("base64");
    assert.equal((await card("nope", jpeg)).status, 401);
    assert.equal((await card("", jpeg)).status, 401);
    assert.equal((await card(undefined, btoa("<svg onload>"))).status, 415);
    assert.equal(cards.size, 0);
    // Chat apps send no Origin header.
    const visit = (path) =>
      handle(new Request("https://w.example" + path), env);
    const plain = await (await visit("/s/" + made.id)).text();
    assert.match(plain, /og:image" content="[^"]+preview\.jpg"/);
    assert.equal((await card(undefined, jpeg)).status, 200);
    const seen = await visit("/s/" + made.id),
      html = await seen.text();
    assert.match(html, /og:title" content="&#60;b&#62;&#34;Night/);
    assert.ok(!html.includes("<b>"));
    assert.ok(html.includes("https://w.example/s/" + made.id + ".jpg?v="));
    assert.ok(html.includes("/nullverse/#song=" + made.id));
    const shot = await visit("/s/" + made.id + ".jpg");
    assert.equal(shot.headers.get("content-type"), "image/jpeg");
    assert.equal((await shot.arrayBuffer()).byteLength, 5);
    assert.equal((await visit("/s/short")).status, 403);
  }
  assert.equal((await call("DELETE", "share/" + made.id)).status, 200);
  assert.equal(store.size, 0);
  assert.equal(
    (await call("POST", "share/../align", { body: "x" })).status,
    415,
  );
}

import { fit, phrases, sung, loudness } from "./vocalfit.js";
{
  // Letters carry the sung rhythm into the typing. Spelling stays as pasted.
  const lyric = "Hold on, don't go";
  const characters = Array.from(lyric, (c, i) => [
    c,
    1 + i * 0.1,
    1.08 + i * 0.1,
  ]);
  const at = (a, b) => ({ start: 1 + a * 0.1, end: 1 + b * 0.1, loss: 0.1 });
  const words = [
    { text: "Hold", ...at(0, 4) },
    { text: "on,", ...at(5, 8) },
    { text: "don't", ...at(9, 14) },
    { text: "go", ...at(15, 17) },
  ];
  const [q] = fit(
    { words, characters },
    {
      duration: 9,
      cues: [
        { t: 0, text: "[Verse 1]" },
        { t: 1, text: lyric },
      ],
    },
  );
  assert.equal(q.text, lyric);
  assert.equal(q.words.length, 4);
  assert.equal(q.words[2].letters.length, 4);
  assert.equal(q.review, false);
  const mid = typed(q, q.words[0].start + 0.21, 9, "JavaScript", "Calls");
  assert.equal(mid.parts[1][1], "hol");
  assert.throws(() =>
    fit(
      { words: [{ text: "Other", start: 0, end: 1 }] },
      { duration: 9, cues: [{ t: 0, text: lyric }] },
    ),
  );

  // Repeated choruses keep their own times. Corrected lines are untouched.
  const chorus = ["Stay with me", "Stay with me"];
  const timed = chorus.flatMap((s, k) =>
    s.split(" ").map((text, i) => ({
      text,
      start: 2 + k * 40 + i,
      end: 2.8 + k * 40 + i,
    })),
  );
  const cues = [
    { t: 1.5, text: chorus[0], fixed: true, syntax: "Loops" },
    { t: 5, text: chorus[1], accents: { 0: "Hope" } },
  ];
  const kept = fit({ words: timed }, { duration: 60, cues });
  assert.equal(kept[0].t, 1.5);
  assert.equal(kept[0].syntax, "Loops");
  assert.ok(Math.abs(kept[0].words[1].start - 2.5) < 1e-6);
  assert.equal(kept[1].t, 42);
  assert.deepEqual(kept[1].accents, { 0: "Hope" });
  assert.equal(
    fit({ words: timed }, { duration: 60, cues, keep: false })[0].t,
    2,
  );

  // A word stretched over an instrumental is capped and flagged.
  const [held] = fit(
    { words: [{ text: "Stay", start: 1, end: 30 }] },
    { duration: 60, cues: [{ t: 0, text: "Stay" }] },
  );
  assert.ok(held.review && held.words[0].end <= 10.001);
  // Slightly reversed times are repaired instead of rejecting the song.
  const bent = fit(
    {
      words: [
        { text: "a", start: 2, end: 2.4 },
        { text: "b", start: 1.95, end: 2.6 },
      ],
    },
    { duration: 9, cues: [{ t: 0, text: "a b" }] },
  )[0];
  assert.ok(bent.words[1].start > bent.words[0].start && bent.review);

  // Transcripts: directions dropped, phrases follow breath and punctuation.
  const talk =
    "[Music] I never meant to hurt you, I only wanted to be near (applause) You know that I would wait forever".split(
      " ",
    );
  let clock = 0;
  const annotations = talk.map((text) => {
    clock += /^(I|You)$/.test(text) ? 1.1 : 0.32;
    return {
      type: "word_info",
      text,
      start_offset: clock + "s",
      end_offset: clock + 0.3 + "s",
    };
  });
  const lines = fit({ words: annotations }, { duration: 40 }).map(
    (q) => q.text,
  );
  assert.ok(
    !lines.join(" ").includes("Music") && !lines.join(" ").includes("applause"),
  );
  assert.ok(
    lines.length >= 3 && lines[0].startsWith("I never meant"),
    lines.join(" / "),
  );
  assert.ok(lines.every((s) => s.length <= 46));
  assert.throws(() =>
    fit({ words: [{ text: "[Music]", start: 0, end: 4 }] }, { duration: 9 }),
  );
  const loop = fit(
    {
      words: Array.from({ length: 12 }, (_, i) => ({
        text: "la",
        start: i,
        end: i + 0.6,
      })),
    },
    { duration: 20 },
  );
  assert.ok(loop.every((q) => q.review));
  const sound = new Float32Array(48000 * 2);
  for (let i = 0; i < 48000; i++) sound[i] = Math.sin(i / 9) * 0.5;
  const silent = loudness({ sampleRate: 48000, getChannelData: () => sound });
  assert.ok(!silent(0.2, 0.6) && silent(1.2, 1.7));
}

import {
  parseLRC,
  matchLines,
  cleanTitle,
  isLabel,
  findTiming,
  songName,
} from "./autotime.js";
{
  assert.deepEqual(
    parseLRC("[ar:Someone]\n[00:12.50]Hello there\n[00:05]First"),
    [
      { t: 5, text: "First" },
      { t: 12.5, text: "Hello there" },
    ],
  );
  assert.equal(parseLRC("Hello\n[00:05]First"), null);
  assert.ok(
    isLabel("[Chorus]") &&
      isLabel("(Verse 2)") &&
      isLabel("[Pre-Chorus: Both]"),
  );
  assert.ok(!isLabel("(I love you)") && !isLabel("Bridge over water"));
  assert.equal(
    cleanTitle("Someone - Her Song (Official Video) [HD]"),
    "Someone - Her Song",
  );
  const synced = parseLRC(
    "[00:10]Walking home alone tonight\n[00:14]Every star is out of sight\n[00:20]Hold me now\n[00:40]Walking home alone tonight\n[00:44]Hold me now",
  );
  const { cues, score } = matchLines(
    [
      "Walking home alone tonight",
      "Every star is out of sight",
      "Hold me now",
      "Something only I wrote",
      "Walking home alone tonight",
      "Hold me now",
    ],
    synced,
    60,
  );
  assert.deepEqual(
    cues.map((q) => Math.round(q.t)),
    [10, 14, 20, 30, 40, 44],
  );
  assert.ok(score > 0.7 && cues[3].review && !cues[4].review);
  const asked = [];
  const found = await findTiming({
    title: "Someone - Her Song (Official Video)",
    lines: ["Walking home alone tonight", "Every star is out of sight"],
    duration: 60,
    send: async (url) => {
      asked.push(url);
      return Response.json([
        { duration: 200, syncedLyrics: "[00:01]Unrelated words entirely" },
        {
          duration: 61,
          syncedLyrics:
            "[00:10]Walking home alone tonight\n[00:14]Every star is out of sight",
        },
      ]);
    },
  });
  assert.equal(found.cues[1].t, 14);
  assert.ok(asked.every((u) => !/alone|star/i.test(u)));
  assert.equal(
    await findTiming({
      title: "x",
      lines: ["Nothing alike"],
      duration: 60,
      send: async () => Response.json([]),
    }),
    null,
  );
}

{
  // One late outlier loses to the versions that agree with each other.
  const lrc = (d) =>
    `[00:${10 + d}.00]Walking home alone\n[00:${20 + d}.00]Hold me now`;
  const found = await findTiming({
    title: "A - B",
    lines: ["Walking home alone", "Hold me now"],
    duration: 60,
    send: async () =>
      Response.json([
        { duration: 60, syncedLyrics: lrc(3) },
        { duration: 58, syncedLyrics: lrc(0) },
        { duration: 58, syncedLyrics: lrc(0) },
        { duration: 58, syncedLyrics: lrc(0) },
      ]),
  });
  assert.equal(found.cues[0].t, 10);
  assert.equal(
    songName("Some One - A Song (Live) (Official Video) [4K Remaster]"),
    "Some One - A Song (Live)",
  );
}

import { toHash, fromHash, pack, unpack, mend } from "./sharelink.js";
import { accents } from "./emotions.js";
{
  const options = {
    lang: ["JavaScript", "Python"],
    syntax: ["Mixed", ...styles],
    motion: ["Macro Track", "Beat Snap"],
    effects: ["Cinema", "Rain"],
    theme: ["Auto", "Rose"],
    syntaxes: styles,
    accents,
  };
  const project = {
    title: "Night — été ✶",
    duration: 21.4,
    bpm: 92,
    origin: 0.13,
    lang: "Python",
    syntax: "Mixed",
    motion: "Beat Snap",
    effects: "Rain",
    theme: "Rose",
    glow: true,
    crash: "1",
    link: "https://www.youtube.com/watch?v=u6MvE6nypdA",
    cues: [
      {
        t: 1.25,
        text: "Hold me",
        words: [
          { start: 1.25, end: 1.6 },
          { start: 1.75, end: 2.5 },
        ],
        accents: { 0: "Butterflies", 1: "Tears" },
        syntax: styles[2],
      },
      { t: 4, text: "<img src=x onerror=alert(1)>" },
    ],
  };
  const hash = await toHash(project);
  assert.match(hash, /^#play=[\w-]+$/);
  const back = await fromHash(hash, options);
  assert.deepEqual(back.cues, project.cues);
  assert.equal(back.title, project.title);
  assert.equal(back.link, project.link);
  assert.equal(back.effects, "Rain");
  assert.equal(back.hidePlayer, false);
  assert.equal(
    (await fromHash(await toHash({ ...project, hidePlayer: true }), options))
      .hidePlayer,
    true,
  );
  await assert.rejects(fromHash(hash.slice(0, -9), options));
  await assert.rejects(fromHash("#play=<script>", options));
  const evil = await toHash({
    ...project,
    link: "https://user:pw@evil.example/a.mp3",
  });
  await assert.rejects(fromHash(evil, options));
  const odd = await fromHash(
    await toHash({ ...project, effects: "Nope" }),
    options,
  );
  assert.equal(odd.effects, "Cinema");
  const directed = structuredClone(project);
  Object.assign(directed.cues[0], {
    code: "say({words})",
    trick: "Backspace",
    impact: "Iris",
    review: true,
    stop: 3.12,
    delay: 0.15,
    motion: "Beat Snap",
    effect: "Rain",
  });
  directed.direction = {
    writing: "Mixed",
    world: "Orbital",
    impact: "Burst",
    screen: "Noir",
    format: "16:9",
    intensity: 1.2,
    ending: "Loop",
    intro: "Title",
    watermark: false,
    hints: true,
    keys: [{ t: 1, x: -1, y: 10, zoom: 1.2 }],
  };
  directed.direction.breaks = false;
  Object.assign(directed.direction, {
    songType: "Auto2",
    kind: "Rock",
    genre: "Hard Rock",
  });
  directed.hosted = { remove: "test-only-marker" };
  const portable = pack(directed);
  assert.ok(!(await portable.text()).includes("test-only-marker"));
  const restored = await unpack(portable, options);
  assert.deepEqual(restored.cues, directed.cues);
  // Unknown choices from a link are dropped.
  delete directed.direction.songType;
  assert.deepEqual(restored.direction, directed.direction);
  const box = pack(project, new Blob(["song bytes"], { type: "audio/mpeg" }));
  const opened = await unpack(box, options);
  assert.equal(await opened.media.text(), "song bytes");
  // Safari kept the lyrics in front of the sound. Such copies are repaired,
  // and real recordings pass through untouched.
  assert.equal(await (await mend(box)).text(), "song bytes");
  for (const fine of [opened.media, new Blob(["ID3\x04 music"]), new Blob([])])
    assert.equal(await mend(fine), fine);
  assert.equal(opened.media.type, "audio/mpeg");
  await assert.rejects(unpack(new Blob(["junk"]), options));
  // The cover travels inside hosted songs, as picture data only.
  const art = "data:image/jpeg;base64," + "A".repeat(400);
  const cover = async (v) =>
    (await unpack(pack({ ...project, art: v }), options)).art;
  assert.equal(await cover(art), art);
  for (const bad of [
    "https://evil.example/x.jpg",
    'data:image/svg+xml,<svg onload="x">',
    art + ") url(https://evil.example",
    undefined,
  ])
    assert.equal(await cover(bad), undefined);
  assert.equal(
    (await fromHash(await toHash({ ...project, art }), options)).art,
    undefined,
  );
}

import { envelope, mood, feelings } from "./emotions.js";
import { catalog } from "./catalog.js";
import { moments } from "./moments.js";
import { allWords, feelingOf } from "./feelings.js";
for (const effect of accents.slice(1, -1)) {
  const curve = Array.from({ length: 900 }, (_, i) =>
    envelope(effect, i / 100, 0.5),
  );
  const peak = Math.max(...curve);
  assert.ok(curve[0] === 0 && peak > 0.98 && curve.at(-1) === 0, effect);
  // Builds, peaks once and lets go. Never jumps between frames.
  const top = curve.indexOf(peak);
  assert.ok(
    curve.every(
      (v, i) =>
        !i || (i <= top ? v >= curve[i - 1] - 1e-9 : v <= curve[i - 1] + 1e-9),
    ),
    effect,
  );
}
{
  // Every effect is drawn, reachable from sung words, and moves the camera
  // only through values the grade knows.
  const known = Object.keys(mood([]));
  const reached = new Set(allWords.map((w) => feelingOf(w)));
  for (const effect of accents.slice(1, -1))
    assert.ok(reached.has(effect), effect);
  assert.equal(accents.length, new Set(accents).size);
  for (const [name, own] of Object.entries(moments)) {
    assert.ok(catalog[name] && own.paint && own.ink.length === 3, name);
    for (const k of Object.keys({ ...own.feel, ...own.punch }))
      assert.ok(known.includes(k), name + " " + k);
    for (const age of [0, 0.3, 1.7])
      for (const i of [0, 5])
        assert.ok(
          (
            own.letters?.({ age, strength: 1 }, 1, i, () => 0.5, 3, 6) ?? [0, 0]
          ).every(Number.isFinite),
          name,
        );
  }
}
for (const [word, effect] of Object.entries({
  lonely: "Loneliness",
  rage: "Anger",
  afraid: "Fear",
  hope: "Hope",
  remember: "Nostalgia",
  love: "Heartbeat",
  broken: "Fracture",
  crying: "Tears",
  stars: "Stars",
}))
  assert.equal(accentFor({}, 0, word), effect);
for (const [word, effect] of Object.entries({
  "burnin’": "Fire",
  "cryin'": "Tears",
  "heart's": "Heartbeat",
  drowned: "Tears",
  cherishes: "Heartbeat",
  corazón: "Heartbeat",
  betrayed: "Fracture",
  thorns: "Blood",
  moonlight: "Moon",
  petals: "Petals",
  wings: "Flying",
  creeping: "Fear",
  vengeance: "Anger",
  solitude: "Loneliness",
  grandma: "Nostalgia",
  frozen: "Ice",
  oceans: "Ocean",
  "fallin'": "Falling",
  whispered: "Whisper",
  "queen's": "Royal",
  dancing: "Music",
  kissing: "Kisses",
  prayed: "Holy",
  liar: "Glitch",
  darkness: "Shadow",
  diamonds: "Diamond",
}))
  assert.equal(accentFor({}, 0, word), effect, word);
// Ordinary words and look-alikes stay plain.
for (const word of "the staring string during nothing thing seed bed need button bring someone number is his this us because again train against song belong start guess less thinking singer single likely only time begin's now".split(
  " ",
))
  if (word !== "begin's") assert.equal(accentFor({}, 0, word), "None", word);
assert.equal(accentFor({ felt: { 0: "None" } }, 0, "blue"), "None");
assert.equal(accentFor({ felt: { 0: "Fear" } }, 0, "door"), "Fear");
assert.equal(
  accentFor({ felt: { 0: "Fear" }, accents: { 0: "Hope" } }, 0, "door"),
  "Hope",
);
{
  // Three sad words in a row share one swell. Never more than three layers.
  const q = {
    text: "tears rain cry sad",
    t: 0,
    words: [0, 0.4, 0.8, 1.2].map((start) => ({ start, end: start + 0.3 })),
  };
  const active = events([q], 0, 1.6);
  assert.ok(active.length <= 3 && active[0].strength < 0.5);
  assert.deepEqual(events([q], 0, 1.6), active);
  assert.ok(
    Object.values(mood(active)).every((v) => v >= 0 && Number.isFinite(v)),
  );
}
import { base64 } from "./provider.mjs";
import { code } from "./bundle-worker.mjs";
import { readFileSync } from "node:fs";
{
  // Limits hold even when no rate limiter is bound.
  const hits = Array.from({ length: 8 }, (_, i) => throttle("t", 6, 1000 + i));
  assert.deepEqual(hits, [...Array(6).fill(false), true, true]);
  assert.equal(throttle("t", 6, 62000), false);
  const bytes = Uint8Array.from({ length: 70001 }, (_, i) => (i * 37) % 256);
  assert.equal(base64(bytes), Buffer.from(bytes).toString("base64"));
  // The file people paste into Cloudflare is the code tested here.
  assert.equal(
    readFileSync("nullverse-vocals.bundle.js", "utf8"),
    code,
    "Run npm run worker",
  );
  assert.ok(!/node:|import /.test(code));
}
import * as look from "./looks.js";
import { pose } from "./motion.js";
{
  const page = readFileSync("index.html", "utf8");
  const menu = (id) =>
    [
      ...page
        .slice(page.indexOf('id="' + id + '"'))
        .split("</select")[0]
        .matchAll(/<option>([^<]+)/g),
    ].map((m) => m[1]);
  const extra = {
    motion: ["Editor Crash", "Restrained"],
    effects: ["Off", "Clear"],
  };
  for (const [id, list, first] of [
    ["theme", Object.keys(palettes), "Auto"],
    ["lang", look.languages, "JavaScript"],
    ["motion", look.motions, "Macro Track"],
    ["effects", look.scenes, "Cinema"],
  ]) {
    const shown = menu(id);
    assert.equal(shown[0], first, id + " default");
    assert.deepEqual(
      new Set(shown),
      new Set([first, "Mixed", ...list, ...(extra[id] ?? [])]),
    );
    const run = Array.from({ length: list.length * 40 }, (_, n) =>
      look.cycle(list, n, 23),
    );
    for (let p = 0; p < run.length; p += list.length)
      assert.equal(new Set(run.slice(p, p + list.length)).size, list.length);
    assert.ok(run.every((v, n) => v !== run[n - 1]));
  }
  for (let i = 0; i < 300; i++)
    assert.notEqual(look.motionAt("Mixed", i, 5), "Restrained");
  assert.equal(look.motionAt("Mixed", 5, 5), "Editor Crash");
  assert.equal(look.languageAt("Java", 9), "Java");
  const fixed = ["#000000"];
  assert.equal(look.paletteAt("Auto", 3, fixed), fixed);
  // Every camera keeps the word being typed inside the portrait frame.
  for (const motion of [...look.motions, "Editor Crash", "Restrained"])
    for (let i = 0; i < 2; i++)
      for (let age = 0; age < 6; age += 0.02) {
        const beat = 0.5,
          t = 40 + age;
        const s = {
          i,
          t,
          age,
          length: 5,
          beat,
          phase: t % beat,
          bar: t / beat,
        };
        const k = pose(motion, s);
        assert.ok(Object.values(k).every(Number.isFinite));
        const reach = Math.min(255, -356 + 78 * 12 * age);
        const right =
          540 + k.x + reach * k.zoom * Math.cos(k.tilt) + 45 * k.zoom;
        const down = k.y + 255 * k.zoom * Math.sin(k.tilt);
        assert.ok(right < 1060 && Math.abs(down) < 330, motion + age);
      }
}
import { DatabaseSync } from "node:sqlite";
{
  const db = new DatabaseSync(":memory:");
  const D1 = {
    prepare: (sql) => {
      let args = [];
      const s = {
        bind: (...a) => ((args = a), s),
        run: async () => {
          const q = db.prepare(sql);
          if (/^SELECT/.test(sql)) return { results: q.all(...args) };
          return { meta: { changes: Number(q.run(...args).changes) } };
        },
      };
      return s;
    },
    batch: async (list) => {
      const out = [];
      for (const s of list) out.push(await s.run());
      return out;
    },
  };
  const base = { ...cloudEnv, LIMITS: D1, GEMINI_API_KEY: "gem-owner" };
  let keys = [];
  const good = () =>
    Response.json({ words: [{ text: "a", start: 0, end: 1 }] });
  const ask = (
    path,
    { ip = "1.1.1.1", auth, env = base, answer = good, big } = {},
  ) => {
    const f = new FormData();
    f.append("audio", new File(["abc"], "x.mp3", { type: "audio/mpeg" }));
    f.append("lyrics", "Hello");
    recent.clear();
    const get = path === "status";
    return handle(
      new Request("https://test.invalid/api/" + path, {
        method: get ? "GET" : "POST",
        headers: {
          origin: allowed,
          "cf-connecting-ip": ip,
          "x-nullverse": "confirm",
          "content-length": big ? "7000000" : "400",
          ...(auth ? { authorization: auth } : {}),
        },
        body: get ? undefined : f,
      }),
      env,
      async (url, init) => {
        keys.push(init.headers["xi-api-key"]);
        return answer();
      },
    );
  };
  const free = async (ip) => (await (await ask("status", { ip })).json()).free;
  assert.deepEqual(await free(), { each: 2, left: 2 });
  // Five at once from one visitor: exactly two get through.
  const burst = await Promise.all(
    Array.from({ length: 5 }, () => ask("align")),
  );
  assert.deepEqual(
    burst.map((r) => r.status).sort(),
    [200, 200, 429, 429, 429],
  );
  assert.equal(keys.length, 2);
  assert.equal((await free()).left, 0);
  assert.equal((await free("2.2.2.2")).left, 2);
  // A refused request gives the song back.
  const refuse = () => Response.json({}, { status: 503 });
  assert.equal(
    (await ask("align", { ip: "2.2.2.2", answer: refuse })).status,
    502,
  );
  assert.equal((await free("2.2.2.2")).left, 2);
  // Too long is turned away before anything is counted or sent.
  assert.equal((await ask("align", { ip: "2.2.2.2", big: true })).status, 413);
  // The daily total holds across visitors, IPv6 homes count once.
  let ok = 0;
  for (let i = 0; i < 20; i++)
    ok += (await ask("align", { ip: "9.9.9." + i })).status === 200;
  assert.equal(ok, 8);
  assert.equal((await free("8.8.8.8")).left, 0);
  // Owner and own keys are not counted. Own keys never mix with the owner's.
  keys = [];
  const mine = "sk_visitor_0123456789";
  assert.equal((await ask("align", { auth: "Key " + mine })).status, 200);
  assert.deepEqual(keys, [mine]);
  assert.equal(
    (await ask("align", { auth: "Bearer " + cloudEnv.ACCESS_CODE })).status,
    200,
  );
  const bad = await ask("align", {
    auth: "Key " + mine,
    answer: () => Response.json({ detail: mine }, { status: 401 }),
  });
  assert.match((await bad.json()).error, /refused your API key/);
  for (const path of ["transcribe", "share"])
    assert.equal(
      (await ask(path, { auth: "Key " + mine })).status,
      path === "share" ? 503 : 401,
    );
  const hosted = { ...base, SHARES: {} };
  assert.equal(
    (await ask("share", { auth: "Key " + mine, env: hosted })).status,
    401,
  );
  // The AI word check. Answers are matched against the real lyrics.
  {
    assert.deepEqual(new Set(Object.keys(effects)), new Set(accents.slice(1)));
    let sentBody;
    const picks = [
      { line: 0, word: "door", effect: "Fear" },
      { line: 0, word: "Close", effect: "Explode" },
      { line: 1, word: "blue", effect: "None" },
      { line: 1, word: "invented", effect: "Tears" },
      { line: 9, word: "door", effect: "Tears" },
      { line: 2, word: "gone", effect: "Glow" },
      { line: 2, word: "gone", effect: "Tears" },
    ];
    const answer = (value) => () =>
      Response.json({
        steps: [
          { type: "thought", content: [{ type: "text", text: "hm" }] },
          {
            type: "model_output",
            content: [{ type: "text", text: JSON.stringify(value) }],
          },
        ],
      });
    const check = (o = {}) => {
      recent.clear();
      const body =
        o.body ??
        JSON.stringify({
          lines: ["Close the door", "My blue jeans", "Gone, gone"],
        });
      return handle(
        new Request("https://test.invalid/api/feel", {
          method: "POST",
          headers: {
            origin: allowed,
            "cf-connecting-ip": o.ip ?? "1.1.1.1",
            "x-nullverse": "confirm",
            "content-length": String(body.length),
            ...(o.auth ? { authorization: o.auth } : {}),
          },
          body,
        }),
        { ...base, ...o.env },
        async (url, init) => {
          sentBody = [url, init];
          return (o.answer ?? answer({ picks }))();
        },
      );
    };
    const got = await check();
    assert.equal(got.status, 200);
    assert.deepEqual((await got.json()).picks, [
      [0, 2, "Fear"],
      [1, 1, "None"],
      [2, 0, "Glow"],
      [2, 1, "Tears"],
    ]);
    assert.equal(sentBody[1].headers["x-goog-api-key"], "gem-owner");
    assert.ok(!sentBody[0].includes("gem-owner"));
    assert.ok(!sentBody[1].body.includes("gem-owner"));
    for (const body of ["nope", "{}", '{"lines":[]}', '{"lines":[1]}'])
      assert.equal((await check({ body })).status, 400);
    assert.equal(
      (await check({ answer: () => Response.json({ steps: [] }) })).status,
      502,
    );
    const leak = await check({
      answer: () =>
        Response.json({ error: { message: "gem-owner" } }, { status: 403 }),
    });
    assert.ok(!(await leak.text()).includes("gem-owner"));
    assert.equal((await check({ auth: "Bearer wrong" })).status, 401);
    let passed = 0;
    for (let i = 0; i < 13; i++)
      passed += (await check({ ip: "2.2.2.9" })).status === 200;
    assert.equal(passed, 10);
    assert.equal(
      (await check({ auth: "Bearer " + cloudEnv.ACCESS_CODE, ip: "2.2.2.9" }))
        .status,
      200,
    );
    assert.equal((await check({ env: { FEEL_DAILY: "0" } })).status, 429);
    assert.equal(
      (await check({ env: { GEMINI_API_KEY: "", GEMENI_API_KEY: "" } })).status,
      503,
    );
  }
  // Sharing without the owner code.
  {
    const kept = new Map();
    const SHARES = {
      put: async (k, v, o) => kept.set(k, { v, days: o.expirationTtl / 86400 }),
      get: async (k) =>
        kept.has(k) ? new Blob([kept.get(k).v]).stream() : null,
      delete: async (k) => kept.delete(k),
    };
    const env = { ...base, SHARES };
    const song = (bytes = 400, type = "audio/mpeg") => {
      const audio = new Uint8Array(bytes);
      if (bytes) audio.set([0xff, 0xfb]);
      const head = Buffer.from(
        JSON.stringify({ n: "Song", c: [], ...(bytes ? { t: type } : {}) }),
      );
      const size = Buffer.alloc(4);
      size.writeUInt32BE(head.length);
      return Buffer.concat([size, head, audio]);
    };
    const go = (method, path, o = {}) => {
      recent.clear();
      const body = method === "DELETE" ? undefined : (o.body ?? song());
      return handle(
        new Request("https://test.invalid/api/" + path, {
          method,
          headers: {
            origin: allowed,
            "cf-connecting-ip": o.ip ?? "1.1.1.1",
            "x-nullverse": "confirm",
            ...(body
              ? {
                  "content-type": "application/octet-stream",
                  "content-length": String(o.claimed ?? body.length),
                }
              : {}),
            ...(o.auth ? { authorization: o.auth } : {}),
          },
          body,
        }),
        { ...env, ...o.env },
      );
    };
    const left = async (extra) =>
      (await (await ask("status", { env: { ...env, ...extra } })).json())
        .shares;
    assert.equal((await left()).left, 10);
    assert.equal((await ask("status").then((r) => r.json())).shares, null);
    const made = await (await go("POST", "share")).json();
    assert.equal(made.days, 30);
    assert.equal(kept.get(made.id).days, 30);
    assert.match(made.key, /^[\w-]{43}$/);
    assert.equal((await left()).left, 9);
    const other = await (await go("POST", "share", { ip: "5.5.5.5" })).json();
    // Only a link's own key or the owner may change or remove it.
    for (const auth of [undefined, "Share " + other.key, "Bearer nope"])
      for (const [method, path] of [
        ["POST", "share/" + made.id],
        ["DELETE", "share/" + made.id],
        ["POST", "card/" + made.id],
      ])
        assert.equal((await go(method, path, { auth })).status, 401);
    const auth = "Share " + made.key;
    assert.equal(
      (await go("POST", "share/" + made.id, { auth, body: song(900) })).status,
      200,
    );
    assert.equal(
      db
        .prepare("SELECT SUM(bytes) AS n FROM shares WHERE share = ?")
        .get(made.id).n,
      song(900).length,
    );
    // A key is only good for its link, never for AI or new links.
    assert.equal((await go("POST", "share", { auth })).status, 401);
    assert.equal((await ask("align", { auth, env })).status, 401);
    // Not a general file host.
    for (const body of [
      Buffer.from("<html>hello</html>"),
      song(400, "text/html"),
      Buffer.concat([song(0), Buffer.from("PK\x03\x04 archive")]),
    ])
      assert.equal((await go("POST", "share", { body })).status, 415);
    assert.equal(
      (await go("POST", "share", { claimed: 15 * 1048576 })).status,
      413,
    );
    assert.equal((await go("POST", "share", { body: song(0) })).status, 200);
    // Storage and daily limits hold, also for a burst.
    assert.equal((await left({ SHARE_ROOM_MB: "0" })).left, 0);
    assert.equal(
      (await go("POST", "share", { env: { SHARE_ROOM_MB: "0" } })).status,
      429,
    );
    const many = await Promise.all(
      Array.from({ length: 14 }, () => go("POST", "share", { ip: "7.7.7.7" })),
    );
    assert.equal(many.filter((r) => r.status === 200).length, 10);
    assert.equal(
      (await go("POST", "share", { ip: "6.6.6.6", env: { SHARE_DAILY: "5" } }))
        .status,
      429,
    );
    assert.equal(
      (await go("POST", "share", { env: { SHARE_DAILY: "0" } })).status,
      401,
    );
    // The owner keeps longer links and is not counted.
    const owner = "Bearer " + cloudEnv.ACCESS_CODE;
    const rows = () => db.prepare("SELECT COUNT(*) AS n FROM shares").get().n;
    const had = rows();
    const big = await (await go("POST", "share", { auth: owner })).json();
    assert.equal(big.days, 90);
    assert.equal(rows(), had);
    assert.equal(
      (await go("DELETE", "share/" + other.id, { auth: owner })).status,
      200,
    );
    // Removing works even after open sharing is switched off.
    assert.equal(
      (
        await go("DELETE", "share/" + made.id, {
          auth,
          env: { SHARE_DAILY: "0" },
        })
      ).status,
      200,
    );
    assert.ok(!kept.has(made.id));
    // A failed save gives the turn back.
    const before = rows();
    assert.equal(
      (
        await go("POST", "share", {
          ip: "4.4.4.4",
          env: {
            SHARES: {
              put: async () => {
                throw Error("full");
              },
            },
          },
        })
      ).status,
      507,
    );
    assert.equal(rows(), before);
    assert.ok(
      !JSON.stringify(db.prepare("SELECT * FROM shares").all()).includes(
        "7.7.7.7",
      ),
    );
  }
  // No database, a zero limit or a broken database: no free songs.
  const { LIMITS, ...bare } = base;
  assert.equal((await ask("align", { env: bare })).status, 401);
  assert.equal(
    (await ask("align", { ip: "3.3.3.3", env: { ...base, GUEST_DAILY: "0" } }))
      .status,
    429,
  );
  const broken = {
    prepare: D1.prepare,
    batch: async () => {
      throw Error("down");
    },
  };
  keys = [];
  assert.equal(
    (await ask("align", { env: { ...base, LIMITS: broken } })).status,
    503,
  );
  assert.equal(keys.length, 0);
  db.exec("UPDATE claims SET day = '2020-01-01'");
  assert.equal((await free()).left, 2);
  await ask("align");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM claims").get().n, 1);
  assert.ok(
    !JSON.stringify(db.prepare("SELECT * FROM claims").all()).includes(
      "1.1.1.1",
    ),
  );
}
{
  const home = "http://127.0.0.1:5173/",
    server = "https://w.example",
    id = "A_-".repeat(7) + "b",
    site = "https://cardin-ia.github.io/nullverse/";
  const at = (raw) => sharedHash(raw, home, server);
  for (const raw of [
    server + "/s/" + id,
    "w.example/s/" + id + "?x=1",
    site + "#song=" + id,
    " " + site.slice(0, -1) + "#song=" + id + "\n",
    home + "#song=" + id,
  ])
    assert.equal(at(raw), "#song=" + id, raw);
  assert.equal(at(site + "#play=abcdefghijkl"), "#play=abcdefghijkl");
  for (const raw of [
    "",
    "https://youtu.be/u6MvE6nypdA",
    "https://evil.example/s/" + id,
    "https://evil.example/nullverse/#song=" + id,
    "https://cardin-ia.github.io/calyx/#song=" + id,
    site,
    site + "#song=short",
  ])
    assert.equal(at(raw), null, raw);
}
{
  const title = "The Neighbourhood - Sweater Weather (Official Video).mp3";
  assert.equal(coverQuery(title), "The Neighbourhood - Sweater Weather");
  assert.equal(coverQuery("03. some_song.wav"), "some song");
  const entry = (
    artistName,
    trackName,
    seconds,
    n,
    host = "is1-ssl.mzstatic.com",
  ) => ({
    artistName,
    trackName,
    collectionName: "Album " + n,
    trackTimeMillis: seconds * 1000,
    artworkUrl100: `https://${host}/image/thumb/${n}.jpg/100x100bb.jpg`,
  });
  const results = [
    entry("The Neighbourhood", "Sweater Weather (Sped Up)", 218, 1),
    entry("The Neighbourhood", "Sweater Weather", 240, 2),
    entry("The Neighbourhood", "Sweater Weather", 240, 2),
    entry("Someone Else", "Weather", 100, 3),
    entry("Bad", "Bad", 1, 4, "evil.example"),
  ];
  let asked,
    tries = 0;
  const found = await findCovers(title, async (url, init) => {
    if (!tries++) throw Error("dropped");
    asked = [url, init];
    return Response.json({ results });
  });
  assert.equal(tries, 2);
  assert.equal(new URL(asked[0]).searchParams.get("term"), coverQuery(title));
  assert.equal(asked[1].referrerPolicy, "no-referrer");
  assert.equal(found.length, 3);
  assert.ok(found.every((c) => c.image.endsWith("/300x300bb.jpg")));
  assert.equal(bestCover(found, title, 236).album, "Album 2");
  assert.equal(bestCover(found, "Sweater Weather", 240).album, "Album 2");
  // No clear match keeps the default cover.
  assert.equal(bestCover(found, "Sweater Weather", 100), null);
  assert.equal(bestCover(found, "Untitled recording 7", 240), null);
  // The song itself, not a remix, unless the remix was asked for.
  const takes = ["Glow (Live)", 'Glow (From "A Film")', "Glow (Beach Mix)"].map(
    (song) => ({ song, artist: "Some Singer", seconds: 200 }),
  );
  const chosen = (title) => bestCover(takes, title, 200).song;
  assert.equal(chosen("Some Singer - Glow"), takes[1].song);
  assert.equal(chosen("Some Singer - Glow (Live)"), takes[0].song);
  assert.deepEqual(await findCovers(" .mp3"), []);
}

{
  const { tokens, keyAt } = await import("./direction.js"),
    { moveCue, cut } = await import("./timeline.js");
  const lines = demoCues(),
    q = lines[0];
  const custom = tokens(
    { ...q, code: "message(\n{words}\n)" },
    "JavaScript",
    "Mixed",
    0,
  );
  assert.deepEqual(
    custom.map((x) => x.value),
    q.text.split(" "),
  );
  assert.equal(
    custom.map((x) => x.lead + x.value + x.tail).join(""),
    "message(\n" + q.text + "\n)",
  );
  assert.equal(
    tokens({ ...q, voice: "Literal" }, "Python", "Mixed", 0)[0].lead,
    "# ",
  );
  assert.match(
    tokens({ ...q, voice: "Emotional" }, "JavaScript", "Mixed", 0)[0].lead,
    /^(if|while|else if|function) .*\{\n {2}/,
  );
  assert.deepEqual(keyAt([{ t: 2, x: 10, y: -8, zoom: 0.6 }], 1), {
    x: 5,
    y: -4,
    zoom: 0.8,
  });
  assert.throws(() => cut(lines, 0, 0, 19, q.words));
  cut(lines, 0, 1.62, 19, q.words);
  assert.equal(lines[0].text + " " + lines[1].text, q.text);
  assert.ok(
    Math.abs(lines[0].words.at(-1).end - lines[1].words[0].start) < 1e-9,
  );
  lines[1].stop = 3;
  moveCue(lines[1], 0.25);
  assert.equal(lines[1].stop, 3.25);
  assert.equal(lines[1].words[0].start, lines[1].t);
  shift(lines, 1, lines[1].t + 0.5, false, 19);
  assert.equal(lines[1].stop, 3.75);
}

{
  const { groups } = await import("./catalog.js");
  const { writingAt, tokens } = await import("./direction.js");
  const { impactAt } = await import("./scenography.js");
  const uses = Array.from({ length: 90 }, (_, i) => writingAt("Mixed", i));
  for (let j = 0; j < 90; j += 3)
    assert.equal(new Set(uses.slice(j, j + 3)).size, 3);
  for (const [i, voice] of uses.entries()) {
    const q = { text: "I miss you" };
    // Emotional blocks take turns of their own in Mixed. The words match.
    const plain = (v) =>
      tokens({ ...q, voice: v }, "Python", "Mixed", i).map((w) =>
        voice === "Emotional" ? [w.value, w.role] : w,
      );
    assert.deepEqual(plain("Mixed"), plain(voice));
  }
  for (const accent of Object.keys(groups["Emotional impact"]))
    assert.equal(feelingOf(accent), accent);
  const q = {
    text: "I miss you",
    words: [{ start: 0 }, { start: 1 }, { start: 1.7 }],
  };
  assert.equal(accentFor(q, 2, "you"), "Longing");
  q.accents = { 1: "None", 2: "Collision" };
  const pulse = events([q], 0, 1.74);
  assert.equal(impactAt(pulse, "Auto").kind, "Burst");
  assert.equal(impactAt(pulse, "Off"), null);
  assert.equal(impactAt(events([q], 0, 1.69), "Auto"), null);
  assert.equal(impactAt(events([q], 0, 2.3), "Auto"), null);
  assert.equal(
    impactAt(
      [
        { age: 0.02, effect: "Panic" },
        { age: 0.5, effect: "Panic" },
      ],
      "Slash",
    ),
    null,
  );
}
console.log("All checks passed");

// Only stretches of more than 15 seconds without a sung word count as breaks.
{
  const { gaps, interludeAt } = await import("./interlude.js");
  const cue = (t, end) => ({ t, text: "la", words: [{ start: t, end }] });
  const list = gaps([cue(15, 16), cue(31, 32), cue(47.1, 48)], 63);
  assert.deepEqual(
    list.map((g) => [g.from, g.to]),
    [[32, 47.1]],
  );
  const wide = [cue(20, 22), cue(60, 62)];
  assert.deepEqual(
    gaps(wide, 90).map((g) => [g.from, g.to, g.after, g.before]),
    [
      [0, 20, -1, 0],
      [22, 60, 0, 1],
      [62, 90, 1, -1],
    ],
  );
  // The screen belongs to the lyrics whenever somebody sings.
  for (const t of [20, 21, 22, 23.5, 59.7, 60, 61])
    assert.equal(interludeAt(wide, 90, t)?.level ?? 0, 0);
  for (const t of [10, 40, 89]) assert.equal(interludeAt(wide, 90, t).level, 1);
  // Hidden or empty lines are not lyrics, and nothing jumps.
  assert.equal(gaps([cue(1, 2), { t: 9, text: " " }], 30).length, 1);
  let was = 0;
  for (let t = 0; t < 90; t += 1 / 24) {
    const now = interludeAt(wide, 90, t)?.level ?? 0;
    assert.ok(Math.abs(now - was) < 0.09, "jump at " + t);
    was = now;
  }
}
// A tone lights its own band, silence lights none, and seeking changes nothing.
{
  const { levels, bands } = await import("./sound.js");
  const rate = 44100,
    x = new Float32Array(rate * 12);
  for (let i = 0; i < rate * 6; i++)
    x[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / rate);
  const sound = {
    sampleRate: rate,
    duration: 12,
    numberOfChannels: 1,
    getChannelData: () => x,
  };
  const tone = levels(sound, 3),
    band = Math.floor((bands * Math.log(440 / 45)) / Math.log(11000 / 45));
  assert.ok(tone[band] > 0.8);
  assert.ok(levels(sound, 10).every((v) => v === 0));
  assert.deepEqual(levels(sound, 3), tone);
}

// Long breaks suit the song: its genre, its lyrics and its sound.
{
  const { kindOf, kinds, prior } = await import("./genre.js");
  const { shows, interludes } = await import("./interlude.js");
  const lines = (...l) => l.map((text, t) => ({ t, text }));
  const sad = lines(
    "I'm crying alone and broken hearted",
    "I miss you, goodbye, my tears won't stop",
    "Lost without you, so lonely tonight",
  );
  assert.equal(kindOf({ genre: "House" }), "Electronic");
  assert.equal(kindOf({ genre: "Dance", cues: sad }), "Electronic");
  assert.equal(kindOf({ genre: "Hip-Hop/Rap" }), "Hip-Hop");
  assert.equal(kindOf({ genre: "Hard Rock" }), "Rock");
  assert.equal(kindOf({ genre: "Pop" }), "Pop");
  assert.equal(kindOf({ genre: "Pop", cues: sad }), "Emotional");
  assert.equal(kindOf({ cues: sad }), "Emotional");
  assert.equal(kindOf({ genre: "Ambient" }), "Chill");
  assert.deepEqual(prior(undefined), {});
  // Every kind has its own show, and every scene is used somewhere.
  for (const k of kinds) assert.ok(shows[k].list.length >= 4);
  const used = new Set(kinds.flatMap((k) => shows[k].list));
  assert.deepEqual(
    interludes.filter((s) => !used.has(s)),
    [],
  );
  for (const s of used) assert.ok(interludes.includes(s), s);
  // The same recording always gives the same answer, silence included.
  const rate = 44100,
    make = (f) => {
      const x = Float32Array.from({ length: rate * 24 }, (_, i) => f(i / rate));
      return {
        sampleRate: rate,
        duration: 24,
        numberOfChannels: 1,
        getChannelData: () => x,
      };
    };
  const soft = (t) =>
    0.1 * Math.sin(t * 1382) * (0.6 + 0.4 * Math.sin(t)) +
    0.05 * Math.sin(t * 2073);
  assert.equal(
    kindOf({ sound: make(soft), bpm: 90 }),
    kindOf({ sound: make(soft), bpm: 90 }),
  );
  assert.ok(kinds.includes(kindOf({ sound: make(() => 0) })));
}

// Emotional blocks follow the words, and hardly ever say the same thing twice.
{
  const { block, stateOf, stateCount } = await import("./states.js");
  const { catalog } = await import("./catalog.js");
  assert.ok(stateCount > 350);
  assert.match(stateOf({ text: "She knew honey" }, 0), /^[a-z]+\.[\w.]+$/);
  const honey = Array.from({ length: 4 }, (_, k) =>
    stateOf({ text: "honey" }, k),
  );
  assert.equal(new Set(honey).size, 4);
  assert.ok(honey.includes("honey.drips"));
  // A feeling picked by hand wins over the words.
  assert.match(
    stateOf({ text: "my honey", accents: { 1: "Quake" } }, 0),
    /shakes|tremble|dust/,
  );
  for (const name in catalog)
    if (name !== "Glow")
      assert.notEqual(
        stateOf({ text: "xq", accents: { 0: name } }, 0),
        stateOf({ text: "xq", accents: { 0: name } }, 1),
        name,
      );
  // Lines without a known word get the whole pool before anything returns.
  const plain = Array.from({ length: 30 }, (_, k) =>
    stateOf({ text: "la la" }, k),
  );
  assert.equal(new Set(plain).size, 30);
  for (const lang of [
    "JavaScript",
    "TypeScript",
    "Python",
    "Ruby",
    "Java",
    "C",
    "HTML",
    "Assembly",
  ])
    for (let k = 0; k < 40; k++) {
      const q = { text: "You were so particular", t: 0 };
      const [open, close] = block(q, lang, k);
      assert.ok(open && close && !/undefined|\n/.test(open + close));
      assert.deepEqual(block(q, lang, k), [open, close]);
      assert.ok(open.length < 34, open);
    }
}

// Designed themes survive a shared link, and nothing odd gets through.
{
  const { cleanTheme, plainTheme, worlds } = await import("./worlds.js");
  const { finishes, impacts } = await import("./finishes.js");
  const { readFileSync } = await import("node:fs");
  assert.deepEqual(cleanTheme("x"), plainTheme);
  assert.deepEqual(
    cleanTheme({ top: "red;}", pattern: "__proto__", speed: 1e9, label: 4 }),
    { ...plainTheme, speed: 3 },
  );
  const page = readFileSync("index.html", "utf8");
  for (const name of [worlds, finishes, impacts].flatMap(Object.keys))
    assert.ok(page.includes("<option>" + name + "</option>"), name);
  const options = {
    lang: ["Python"],
    syntax: ["Mixed", ...styles],
    motion: ["Macro Track"],
    effects: ["Cinema"],
    theme: ["Auto"],
    syntaxes: styles,
    accents,
  };
  const custom = cleanTheme({ top: "#102030", pattern: "Stars", label: "hi" });
  const back = await fromHash(
    await toHash({
      title: "A",
      duration: 9,
      bpm: 90,
      origin: 0,
      lang: "Python",
      syntax: "Templates",
      motion: "Macro Track",
      effects: "Cinema",
      theme: "Auto",
      crash: "0",
      cues: [{ t: 1, text: "Hold me" }],
      direction: {
        world: "Custom",
        custom,
        screen: "8mm Film",
        impact: "Glyph Blast",
        writing: "Creative",
        intensity: 1,
        ending: "Fade",
        intro: "None",
        keys: [],
      },
    }),
    options,
  );
  assert.deepEqual(back.direction.custom, custom);
  assert.equal(back.direction.screen, "8mm Film");
  assert.equal(back.syntax, "Templates");
}

// Every template names real options, and the new looks travel with a link.
{
  const { templates, groups } = await import("./templates.js");
  const { weathers } = await import("./weather.js");
  const { trailNames, lightNames } = await import("./cursor.js");
  const { palettes, inksOf } = await import("./colors.js");
  const { readFileSync } = await import("node:fs");
  const page = readFileSync("index.html", "utf8");
  const lists = {
    weather: ["None", ...weathers, "Mixed"],
    trail: ["None", ...trailNames, "Mixed"],
    light: ["None", ...lightNames, "Mixed"],
  };
  for (const id of [
    "view",
    "world",
    "theme",
    "motion",
    "effects",
    "screen",
    "impact",
  ])
    lists[id] = [
      ...page
        .slice(page.indexOf('id="' + id + '"'))
        .split("</select")[0]
        .matchAll(/<option[^>]*>([^<]+)/g),
    ].map((m) => m[1].trim());
  assert.equal(new Set(templates.map((v) => v.name)).size, templates.length);
  for (const { name, set, tags } of templates) {
    for (const [id, value] of Object.entries(set))
      assert.ok(lists[id].includes(value), name + " " + id + " " + value);
    assert.ok(
      tags.every((v) => groups.includes(v)),
      name,
    );
  }
  for (const v of groups)
    assert.ok(v === "All" || templates.some((x) => x.tags.includes(v)), v);
  for (const v of Object.values(palettes))
    assert.ok(
      inksOf(v).length === 6 &&
        inksOf(v).every((c) => /^#[0-9a-f]{6}$/.test(c)),
    );
  const direction = {
    view: "3D Editor",
    weather: "Snow",
    trail: "Fire",
    light: "Halo",
  };
  const back = await fromHash(
    await toHash({
      title: "A",
      duration: 9,
      bpm: 90,
      origin: 0,
      lang: "Python",
      syntax: "Calls",
      motion: "Macro Track",
      effects: "Clear",
      theme: "Winter",
      crash: "0",
      cues: [{ t: 1, text: "Hold me" }],
      direction: {
        ...direction,
        writing: "Creative",
        intensity: 1,
        ending: "Fade",
        intro: "None",
        keys: [],
      },
    }),
    {
      lang: ["Python"],
      syntax: ["Calls"],
      motion: ["Macro Track"],
      effects: ["Clear"],
      theme: ["Winter"],
      syntaxes: styles,
      accents,
    },
  );
  for (const [k, v] of Object.entries(direction))
    assert.equal(back.direction[k], v);
}

// "media" in the cover search sends iPhones to Apple's Music app, so it stays out.
{
  const asked = [];
  let busy = true;
  const found = await findCovers("Sia - Snowman (Lyrics)", async (url) => {
    asked.push(new URL(url).searchParams);
    if (busy) return ((busy = false), { ok: false });
    return { ok: true, json: async () => ({ results: [] }) };
  });
  assert.deepEqual(found, []);
  assert.equal(asked.length, 2);
  assert.ok(asked.every((q) => !q.has("media") && q.get("entity") === "song"));
}

// Free on-device alignment: the maths, without the downloaded models.
{
  const dsp = await import("./voicedsp.js");
  const { stretches } = await import("./tabsound.js");
  const left = Float32Array.from(
      { length: dsp.CHUNK },
      (_, i) => Math.sin(i * 0.05) * 0.5 + Math.sin(i * 0.31) * 0.2,
    ),
    right = left.map((v, i) => v * 0.5 + Math.cos(i * 0.11) * 0.1),
    back = dsp.voice(dsp.picture(left, right));
  assert.equal(back.length, dsp.STEP);
  for (let i = 0; i < back.length; i += 7) {
    const want = (left[i + dsp.TRIM] + right[i + dsp.TRIM]) / 2;
    assert.ok(Math.abs(back[i] / 1.021 - want) < 0.001);
  }
  const tone = dsp.toSpeech(
    Float32Array.from({ length: 22050 }, (_, i) =>
      Math.sin((2 * Math.PI * 440 * i) / 44100),
    ),
  );
  assert.equal(tone.length, 8000);
  assert.ok(Math.abs(tone[4000] - Math.sin((2 * Math.PI * 440) / 4)) < 0.01);
  // "hi" at 1 s, a break, then "hi" and "yo" at 3 s and 3.2 s.
  const ticks = 250,
    E = new Float32Array(ticks * dsp.SYMBOLS).fill(-9),
    say = (t, c) => {
      E[t * dsp.SYMBOLS] = -9;
      E[t * dsp.SYMBOLS + dsp.spell(c)[0]] = -0.01;
    };
  for (let t = 0; t < ticks; t++) E[t * dsp.SYMBOLS] = -0.01;
  [
    [50, "h"],
    [52, "i"],
    [150, "h"],
    [152, "i"],
    [160, "y"],
    [163, "o"],
  ].forEach(([t, c]) => say(t, c));
  const got = dsp.match(
    E,
    [
      { text: "Hi,", last: true },
      { text: "hi" },
      { text: "7" },
      { text: "YO!", last: true },
    ],
    { early: 0 },
  );
  assert.deepEqual(
    got.map((w) => w.text),
    ["Hi,", "hi", "7", "YO!"],
  );
  [1, 3, 3.06, 3.2].forEach((t, i) =>
    assert.ok(Math.abs(got[i].start - t) < 0.001, i + ": " + got[i].start),
  );
  assert.ok(Number.isNaN(got[2].loss));
  const { doubt } = await import("./listen.js");
  // Views cover every tick once, and never reach past the song.
  for (const samples of [40000, 330000, 1000000]) {
    const all = Math.floor(samples / dsp.TICK),
      sheet = new Float32Array(all * dsp.SYMBOLS);
    for (let k = 0; k < dsp.views(samples); k++) {
      const { from, to } = dsp.view(k, samples);
      assert.ok(from >= 0 && to <= all && to - from <= 1000);
      const rows = new Float32Array((to - from) * dsp.SYMBOLS);
      for (let t = from; t < to; t++) rows[(t - from) * dsp.SYMBOLS] = t + 1;
      dsp.place(sheet, rows, k, from);
    }
    for (let t = 0; t < all; t++) assert.equal(sheet[t * dsp.SYMBOLS], t + 1);
  }
  assert.ok(doubt(got) < 0.1);
  assert.equal(doubt([]), 9);
  // The result goes straight through the same checks as every other provider.
  const { fit } = await import("./vocalfit.js");
  const cues = fit(
    { words: got },
    { duration: 5, cues: [{ text: "Hi," }, { text: "hi 7 YO!" }] },
  );
  assert.deepEqual(
    cues.map((q) => [q.text, q.t]),
    [
      ["Hi,", 1],
      ["hi 7 YO!", 3],
    ],
  );
  // A song heard from 2 s in, an ad for 3 s, then the rest.
  const marks = [];
  for (let at = 0.1; at < 12; at += 0.1)
    marks.push({
      at,
      clock:
        at < 2
          ? 0
          : at < 5
            ? at - 2 + (Math.round(at * 10) % 3) * 0.05
            : at < 8
              ? 3
              : at - 5,
      playing: at >= 2 && (at < 5 || at >= 8),
    });
  const parts = stretches(marks, 12);
  assert.equal(parts.length, 2);
  assert.ok(Math.abs(parts[0].offset + 1.95) < 0.06);
  assert.ok(Math.abs(parts[1].offset + 5) < 0.001);
  // Half a second of sound lost at 10 s does not shift what follows.
  const lossy = stretches(
    Array.from({ length: 200 }, (_, i) => ({
      at: i / 10,
      clock: i / 10 + (i < 100 ? 0 : 0.5),
      playing: true,
    })),
    20,
  );
  assert.equal(lossy[0].offset, 0);
  assert.ok(Math.abs(lossy.at(-1).offset - 0.5) < 0.001);
  assert.ok(lossy.at(-1).from < 11.5);
}
