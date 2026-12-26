// A project folded into a link. Lyrics, timing and look travel in the address
// itself. Browsers never send the part after # to a server.
import { cleanTheme } from "./worlds.js";
import { resolveLink } from "./links.js";
import { kinds } from "./genre.js";
import { clean, slim } from "./record/settings.js";
const cs = (t) => Math.round(t * 100);
async function pipe(data, stream) {
  return new Uint8Array(
    await new Response(
      new Blob([data]).stream().pipeThrough(stream),
    ).arrayBuffer(),
  );
}
const shown = [...kinds, "Mixed"];
const looks = ["lang", "syntax", "motion", "effects", "theme"];

// A small picture written out as text, never an address to load.
const cover =
  /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]{40,400000}={0,2}$/;
export function fold(p, precise = false) {
  return {
    v: 1,
    ...(p.direction ? { direction: p.direction } : {}),
    n: p.title.slice(0, 200),
    d: cs(p.duration),
    b: [p.bpm, cs(p.origin)],
    s: looks.map((k) => p[k]),
    g: p.glow ? 1 : 0,
    x: +p.crash,
    ...(p.palette ? { p: p.palette } : {}),
    // A thumbnail for the record's label, small enough for an address.
    ...(cover.test(p.tiny) ? { i: p.tiny } : {}),
    ...(p.link ? { l: p.link } : {}),
    ...(p.demo ? { m: 1 } : {}),
    ...(p.hidePlayer ? { h: 1 } : {}),
    c: p.cues.map((q) => {
      const o = [cs(q.t), q.text];
      // Durations and gaps in hundredths, so numbers stay short.
      let at = cs(q.t);
      o.push(
        q.words
          ? q.words.flatMap((w) => {
              const start = cs(w.start),
                pair = [start - at, cs(w.end) - start];
              at = start;
              return pair;
            })
          : 0,
      );
      const extra = {};
      for (const key of [
        "impact",
        "trick",
        "delay",
        "motion",
        "effect",
        "code",
        "stop",
        "review",
        "fixed",
      ])
        if (q[key]) extra[key] = q[key];
      if (precise && q.words?.some((w) => w.review))
        extra.check = q.words.map((w) => !!w.review);
      if (q.syntax) extra.s = q.syntax;
      const chosen = { ...q.felt, ...q.accents };
      if (Object.keys(chosen).length) extra.a = chosen;
      if (precise && q.words?.some((w) => w.letters))
        extra.l = q.words.map((w) => w.letters?.map((v) => +v.toFixed(3)) ?? 0);
      if (Object.keys(extra).length) o.push(extra);
      return o;
    }),
  };
}
const number = (v, low, high) => {
  if (typeof v !== "number" || !(v >= low && v <= high)) throw Error("range");
  return v;
};
const text = (v, max) => {
  if (typeof v !== "string") throw Error("text");
  return v.slice(0, max);
};
// Links come from strangers. Rebuild every field instead of trusting it.
export function unfold(o, options) {
  try {
    if (o?.v !== 1 || !Array.isArray(o.c) || o.c.length > 1500)
      throw Error("shape");
    // Only a record can play without words.
    if (!o.c.length && o.direction?.record?.on !== true) throw Error("empty");
    const duration = number(o.d / 100, 0.1, 36000);
    const out = {
      title: text(o.n, 200),
      duration,
      bpm: number(o.b[0], 30, 300),
      origin: number(o.b[1] / 100, -60, 60),
      glow: !!o.g,
      demo: !!o.m,
      hidePlayer: !!o.h,
      crash: String(number(o.x, 0, 1500)),
    };
    if (o.direction) {
      const d = o.direction;
      out.direction = {
        ...Object.fromEntries(
          [
            "world",
            "screen",
            "impact",
            "format",
            "view",
            "weather",
            "trail",
            "light",
          ]
            .filter((k) => d[k])
            .map((k) => [k, text(d[k], 32)]),
        ),
        ...(d.world === "Custom" ? { custom: cleanTheme(d.custom) } : {}),
        writing: text(d.writing, 20),
        intensity: number(d.intensity, 0, 1.4),
        ending: text(d.ending, 20),
        intro: text(d.intro, 20),
        hints: !!d.hints,
        ...(d.breaks === false ? { breaks: false } : {}),
        ...(shown.includes(d.songType) ? { songType: d.songType } : {}),
        ...(shown.includes(d.kind) ? { kind: d.kind } : {}),
        ...(d.genre ? { genre: text(d.genre, 40) } : {}),
        watermark: !!d.watermark,
        ...(d.record && slim(clean(d.record))
          ? { record: slim(clean(d.record)) }
          : {}),
        keys: d.keys.slice(0, 5000).map((k) => ({
          t: number(k.t, 0, 36000),
          x: number(k.x, -130, 130),
          y: number(k.y, -150, 150),
          zoom: number(k.zoom, 0.55, 1.3),
        })),
      };
    }
    looks.forEach((k, i) => {
      out[k] = options[k].includes(o.s[i]) ? o.s[i] : options[k][0];
    });
    if (
      Array.isArray(o.p) &&
      o.p.length === 4 &&
      o.p.every((c) => /^#[0-9a-f]{6}$/i.test(c))
    )
      out.palette = o.p;
    if (o.l) {
      const link = resolveLink(text(o.l, 2000));
      out.link = link.href ?? link.audio;
      out.direct = !!link.audio;
    }
    let last = -1;
    out.cues = o.c.map(([t, words, times, extra]) => {
      const q = { t: number(t / 100, 0, duration), text: text(words, 600) };
      if (q.t < last) throw Error("order");
      last = q.t;
      const count = q.text.match(/\S+/gu)?.length ?? 0;
      if (Array.isArray(times) && times.length === count * 2 && count) {
        let at = t;
        q.words = Array.from({ length: count }, (_, i) => {
          at += number(times[i * 2], -5, 360000);
          return {
            start: at / 100,
            end: (at + number(times[i * 2 + 1], 0, 360000)) / 100,
          };
        });
      }
      if (extra) {
        if (options.motion.includes(extra.motion)) q.motion = extra.motion;
        if (options.effects.includes(extra.effect)) q.effect = extra.effect;
        if (extra.code) q.code = text(extra.code, 6000);
        if (extra.impact) q.impact = text(extra.impact, 20);
        if (extra.trick) q.trick = text(extra.trick, 48);
        if (extra.delay) q.delay = number(extra.delay, 0, 36000);
        if (extra.stop) q.stop = number(extra.stop, 0, 36000);
        if (extra.review) q.review = true;
        if (extra.fixed) q.fixed = true;
        if (Array.isArray(extra.check))
          q.words?.forEach((w, i) => (w.review = !!extra.check[i]));
      }
      if (options.syntaxes.includes(extra?.s)) q.syntax = extra.s;
      for (const [i, a] of Object.entries(extra?.a ?? {}))
        if (/^\d{1,3}$/.test(i) && options.accents.includes(a))
          (q.accents ??= {})[i] = a;
      if (q.words && Array.isArray(extra?.l))
        q.words.forEach((w, i) => {
          const l = extra.l[i];
          if (
            Array.isArray(l) &&
            l.length < 60 &&
            l.every((v) => typeof v === "number" && v >= 0 && v <= 1)
          )
            w.letters = l;
        });
      return q;
    });
    return out;
  } catch {
    throw Error("This Nullverse link is incomplete or damaged.");
  }
}

export async function toHash(project) {
  const bytes = await pipe(
    JSON.stringify(fold(project)),
    new CompressionStream("deflate-raw"),
  );
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192)
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return (
    "#play=" +
    btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")
  );
}
export async function fromHash(hash, options) {
  const code = hash.slice(6);
  if (!/^[\w-]{10,200000}$/.test(code))
    throw Error("This Nullverse link is incomplete or damaged.");
  let data;
  try {
    const raw = atob(code.replaceAll("-", "+").replaceAll("_", "/"));
    data = JSON.parse(
      new TextDecoder().decode(
        await pipe(
          Uint8Array.from(raw, (c) => c.charCodeAt(0)),
          new DecompressionStream("deflate-raw"),
        ),
      ),
    );
  } catch {
    throw Error("This Nullverse link is incomplete or damaged.");
  }
  const project = unfold(data, options);
  if (typeof data.i === "string" && data.i.length < 9000 && cover.test(data.i))
    project.art = data.i;
  return project;
}

// Hosted shares: a length, the folded project, then the recording as is.
export function pack(project, audio) {
  const head = new TextEncoder().encode(
    JSON.stringify({
      ...fold(project, true),
      // Too big for a link, so only hosted songs carry their cover.
      ...(cover.test(project.art) ? { i: project.art } : {}),
      ...(audio ? { t: audio.type } : {}),
    }),
  );
  const size = new Uint8Array(4);
  new DataView(size.buffer).setUint32(0, head.length);
  return new Blob([size, head, ...(audio ? [audio] : [])], {
    type: "application/octet-stream",
  });
}
export async function unpack(blob, options) {
  const head = await blob.slice(0, 4).arrayBuffer();
  const n = head.byteLength === 4 ? new DataView(head).getUint32(0) : 0;
  if (!n || n > 3e6 || 4 + n > blob.size)
    throw Error("This Nullverse link is incomplete or damaged.");
  const data = JSON.parse(await blob.slice(4, 4 + n).text());
  const project = unfold(data, options);
  if (typeof data.i === "string" && cover.test(data.i)) project.art = data.i;
  if (blob.size > 4 + n)
    // A copy, not a slice. Safari saves the whole file behind a slice, so the
    // Album would get the lyrics in front of the sound.
    project.media = new Blob([await blob.slice(4 + n).arrayBuffer()], {
      type: /^audio\/[\w.+-]{1,30}$/.test(data.t) ? data.t : "audio/mpeg",
    });
  return project;
}
// Songs Safari saved that way still hold their sound, after the lyrics.
export async function mend(media) {
  const bytes = await media.arrayBuffer();
  const n = bytes.byteLength > 5 ? new DataView(bytes).getUint32(0) : 0;
  if (!n || n > 3e6 || 4 + n >= bytes.byteLength) return media;
  try {
    const head = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(
        new Uint8Array(bytes, 4, n),
      ),
    );
    if (typeof head.n !== "string" || !Array.isArray(head.c)) return media;
  } catch {
    return media;
  }
  return new Blob([bytes.slice(4 + n)], { type: media.type });
}
