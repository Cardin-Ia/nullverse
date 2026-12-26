// Free lyric timing on the visitor's own device: isolate the voice, hear its
// letters, then find the one path that sings the supplied words in order.
import {
  RATE,
  STEP,
  CHUNK,
  TRIM,
  SYMBOLS,
  TICK,
  toSpeech,
  view,
  views,
  place,
  match,
} from "./voicedsp.js";
const HOST = "https://huggingface.co/";
const MODELS = {
  voice: {
    url: "masszhou/mdxnet/resolve/e92027d9204b00f71f5a52229bc6e9f890422aab/UVR-MDX-NET-Voc_FT.onnx",
    size: 66762490,
    hash: "534b2070fcc7df514b13ef660dc8cbb328679c2374d04354a5c42bb14ecce111",
  },
  letters: {
    url: "onnx-community/wav2vec2-base-960h-ONNX/resolve/729c1a6730fb549c20a1c73a3d3f96f11020225e/onnx/model_quantized.onnx",
    size: 95212816,
    hash: "1d9a366c27b2966625cd5035ac3db8847c53bba617169912bb251b42975a3a22",
  },
};
const STORE = "nullverse-listen-1";
const total = MODELS.voice.size + MODELS.letters.size;
// The engine that runs the models is another 29 MB.
export const megabytes = Math.round((total + 29e6) / 1e7) * 10;
export async function ready() {
  const store = await globalThis.caches?.open(STORE).catch(() => null);
  if (!store) return false;
  const kept = await Promise.all(
    Object.values(MODELS).map((m) => store.match(HOST + m.url)),
  );
  return kept.every(Boolean);
}
async function model(name, signal, heard) {
  const { url, size, hash } = MODELS[name],
    store = await globalThis.caches?.open(STORE).catch(() => null),
    kept = await store?.match(HOST + url);
  if (kept) return kept.arrayBuffer();
  const res = await fetch(HOST + url, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!res.ok)
    throw Error("The voice model could not be downloaded. Try again.");
  const bytes = new Uint8Array(size),
    reader = res.body.getReader();
  let at = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (at + value.length > size) throw Error("The voice model did not match.");
    bytes.set(value, at);
    at += value.length;
    heard(value.length);
  }
  const sum = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  if (at !== size || sum !== hash)
    throw Error("The voice model did not arrive whole. Try again.");
  // A full disk only means downloading again next time.
  await store?.put(HOST + url, new Response(bytes)).catch(() => {});
  return bytes.buffer;
}

function hire(count, signal, patience) {
  const staff = Array.from({ length: count }, () => {
    const worker = new Worker(new URL("./voice-worker.js", import.meta.url), {
      type: "module",
    });
    return {
      stop: () => worker.terminate(),
      ask: (data, move) =>
        new Promise((yes, no) => {
          const quit = () => no(signal.reason);
          signal.addEventListener("abort", quit, { once: true });
          const wait =
            patience &&
            setTimeout(() => end(no)(Error("No answer in time.")), patience);
          const end = (f) => (v) => {
            signal.removeEventListener("abort", quit);
            clearTimeout(wait);
            f(v);
          };
          worker.onmessage = ({ data: d }) =>
            d.error ? end(no)(Error(d.error)) : end(yes)(d);
          worker.onerror = (e) =>
            end(no)(Error(e.message || "The voice worker stopped."));
          worker.postMessage(data, move);
        }),
    };
  });
  return staff;
}
async function each(staff, count, make, take) {
  let next = 0;
  await Promise.all(
    staff.map(async (w) => {
      while (next < count) {
        const id = next++;
        take(id, (await w.ask(...make(id))).out);
      }
    }),
  );
}
export async function graphics() {
  try {
    const a = await navigator.gpu?.requestAdapter({
      powerPreference: "high-performance",
    });
    return !!a && !a.info?.isFallbackAdapter && !a.isFallbackAdapter;
  } catch {
    return false;
  }
}
const helpers = () =>
  Math.max(
    1,
    Math.min(
      3,
      Math.floor((navigator.hardwareConcurrency || 2) / 2),
      (navigator.deviceMemory || 4) < 8 ? 1 : 3,
    ),
  );

// How unlike the lyrics the voice sounded. Right songs score 0.3 to 3, a wrong
// song or broken sound mostly more.
export function doubt(words) {
  const list = words
    .map((w) => w.loss)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  return list.length ? list[list.length >> 1] : 9;
}
export async function listen(buffer, lines, options) {
  const gpu = options.gpu ?? (await graphics()),
    first = await hear(buffer, lines, { ...options, gpu });
  // Should a graphics chip garble the voice, the processor settles it.
  if (!gpu || first.doubt < 3.2) return first;
  const second = await hear(buffer, lines, { ...options, gpu: false });
  return second.doubt < first.doubt ? second : first;
}
async function hear(buffer, lines, { signal, progress, gpu }) {
  let staff = [];
  const use = async (name, count, onGPU) => {
    staff.forEach((w) => w.stop());
    let got = 0;
    const bytes = await model(name, signal, (n) =>
      progress("download", (got += n) / MODELS[name].size, name),
    );
    signal.throwIfAborted();
    progress("start", 0);
    // A graphics chip that stalls should not leave anyone waiting.
    staff = hire(count, signal, onGPU ? 90000 : 0);
    await Promise.all(
      staff.map((w) => {
        const copy = bytes.slice(0);
        return w.ask({ model: copy, kind: name, gpu: onGPU }, [copy]);
      }),
    );
  };
  try {
    // Everything is measured from 44.1 kHz stereo.
    const n = Math.ceil(buffer.duration * RATE);
    let song = buffer;
    if (buffer.sampleRate !== RATE) {
      const off = new OfflineAudioContext(2, n, RATE),
        src = off.createBufferSource();
      src.buffer = buffer;
      src.connect(off.destination);
      src.start();
      song = await off.startRendering();
    }
    const left = song.getChannelData(0),
      right = song.getChannelData(song.numberOfChannels > 1 ? 1 : 0),
      pieces = Math.ceil(left.length / STEP),
      solo = new Float32Array(left.length);
    const cut = (x, k) => {
      const out = new Float32Array(CHUNK),
        from = k * STEP - TRIM,
        a = Math.max(0, from),
        b = Math.min(x.length, from + CHUNK);
      if (b > a) out.set(x.subarray(a, b), a - from);
      return out;
    };
    const isolate = async () => {
      let done = 0;
      await each(
        staff,
        pieces,
        (id) => {
          const l = cut(left, id),
            r = cut(right, id);
          return [{ id, left: l, right: r }, [l.buffer, r.buffer]];
        },
        (id, y) => {
          // A voice cannot be far louder than the song it came from.
          let top = 0;
          for (const v of y) top = Math.max(top, v * v);
          if (!(top < 16) || !y.every(Number.isFinite))
            throw Error("The voice could not be separated.");
          solo.set(
            y.subarray(0, Math.max(0, Math.min(STEP, solo.length - id * STEP))),
            id * STEP,
          );
          progress("voice", ++done / pieces);
        },
      );
    };
    try {
      await use("voice", gpu ? 1 : helpers(), gpu);
      await isolate();
    } catch (e) {
      if (!gpu || signal.aborted) throw e;
      // Some graphics chips refuse the model. The processor always works.
      await use("voice", helpers(), false);
      await isolate();
    }
    const speech = toSpeech(solo),
      count = views(speech.length),
      ticks = Math.floor(speech.length / TICK),
      E = new Float32Array(ticks * SYMBOLS);
    if (ticks < 50) throw Error("This recording is too short.");
    await use("letters", helpers(), false);
    let done = 0;
    await each(
      staff,
      count,
      (id) => {
        const { from, to } = view(id, speech.length),
          x = speech.slice(from * TICK, to * TICK);
        return [{ id, speech: x }, [x.buffer]];
      },
      (id, y) => {
        place(E, y, id, view(id, speech.length).from);
        progress("letters", ++done / count);
      },
    );
    progress("match", 1);
    const words = lines.flatMap((line) =>
      line
        .trim()
        .split(/\s+/)
        .map((text, i, all) => ({ text, last: i === all.length - 1 })),
    );
    const timed = match(E, words);
    return { words: timed, doubt: doubt(timed) };
  } finally {
    staff.forEach((w) => w.stop());
  }
}
