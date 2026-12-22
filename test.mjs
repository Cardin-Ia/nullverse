import assert from "node:assert/strict";
import { current } from "./scene.js";
import { shift, beat, rhythm, demoCues, estimate } from "./timing.js";
import { resolveLink } from "./links.js";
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
    const body = JSON.parse(opts.body);
    assert.equal(body.model, "gemini-3.5-transcribe");
    assert.equal(body.store, false);
    assert.equal(body.input[0].data, "YWJj");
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
import { handle } from "./vocals.mjs";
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
