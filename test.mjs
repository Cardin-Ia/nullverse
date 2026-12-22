import assert from "node:assert/strict";
import { current } from "./scene.js";
import { shift, beat, rhythm, demoCues, estimate } from "./timing.js";
import { resolveLink, sharedHash } from "./links.js";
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
import { tracking } from "./tape.js";
import { events, accentFor } from "./emotions.js";
for (const lang of ["JavaScript", "Python", "Java", "C"]) {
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

import { toHash, fromHash, pack, unpack } from "./sharelink.js";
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
        accents: { 1: "Tears" },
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
  const box = pack(project, new Blob(["song bytes"], { type: "audio/mpeg" }));
  const opened = await unpack(box, options);
  assert.equal(await opened.media.text(), "song bytes");
  assert.equal(opened.media.type, "audio/mpeg");
  await assert.rejects(unpack(new Blob(["junk"]), options));
}

import { envelope, mood, feelings } from "./emotions.js";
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
  const extra = { motion: ["Editor Crash", "Restrained"], effects: ["Off"] };
  for (const [id, list, first] of [
    ["theme", look.themes, "Auto"],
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
  for (const auth of [undefined, "Key " + mine])
    assert.equal((await ask("share", { auth, env: hosted })).status, 401);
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
console.log("All checks passed");
