import {
  Output,
  Mp4OutputFormat,
  BufferTarget,
  CanvasSource,
  AudioBufferSource,
  canEncodeAudio,
} from "mediabunny";
import { draw } from "./scene";
import { coverReady } from "./record/cover.js";
import { propsFor } from "./record/props.js";
let registered = false;
async function aac() {
  if (!registered && !(await canEncodeAudio("aac"))) {
    (await import("@mediabunny/aac-encoder")).registerAacEncoder();
    registered = true;
  }
}
// A small copy of the recording, for uploads only. Exports use the original.
// Mono is plenty for finding words and keeps the Worker within free limits.
export async function compact(buffer, voice = false) {
  await aac();
  if (voice && buffer.numberOfChannels > 1) {
    const mono = new AudioBuffer({
      length: buffer.length,
      sampleRate: buffer.sampleRate,
    });
    const out = mono.getChannelData(0);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const x = buffer.getChannelData(c);
      for (let i = 0; i < x.length; i++) out[i] += x[i];
    }
    for (let i = 0; i < out.length; i++) out[i] /= buffer.numberOfChannels;
    buffer = mono;
  }
  const out = new Output({
    format: new Mp4OutputFormat({ fastStart: "in-memory" }),
    target: new BufferTarget(),
  });
  const track = new AudioBufferSource({
    codec: "aac",
    bitrate: voice ? 96000 : 128000,
  });
  out.addAudioTrack(track);
  await out.start();
  await track.add(buffer);
  track.close();
  await out.finalize();
  return new Blob([out.target.buffer], { type: "audio/mp4" });
}
export function sliceAudio(source, start, end) {
  const rate = source.sampleRate,
    first = Math.floor(start * rate),
    last = Math.min(source.length, Math.round(end * rate));
  const slice = new AudioBuffer({
    length: last - first,
    sampleRate: rate,
    numberOfChannels: source.numberOfChannels,
  });
  for (let j = 0; j < slice.numberOfChannels; j++)
    slice.copyToChannel(source.getChannelData(j).subarray(first, last), j);
  return slice;
}
export async function encode(buffer, state, progress, options = {}) {
  const {
    width = 1080,
    height = 1920,
    fps = 24,
    start = 0,
    end = buffer.duration,
    quality = 5,
    silent = false,
  } = options;
  if (!(end > start)) throw Error("Choose a longer range.");
  const sound = !silent && !!buffer.getChannelData;
  if (sound) await aac();
  // The label shows the cover from the first frame on.
  if (state.record?.on && state.cover) await coverReady(state.cover);
  await propsFor(state);
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const out = new Output({
    format: new Mp4OutputFormat(),
    target: new BufferTarget(),
  });
  const v = new CanvasSource(c, {
    codec: "avc",
    bitrate: Math.round(
      ((quality * 1e6 * width * height) / 2073600) * Math.sqrt(fps / 24),
    ),
  });
  const a = sound && new AudioBufferSource({ codec: "aac", bitrate: 160000 });
  out.addVideoTrack(v, { frameRate: fps });
  if (a) out.addAudioTrack(a);
  await out.start();
  if (a) {
    await a.add(
      start === 0 && end === buffer.duration
        ? buffer
        : sliceAudio(buffer, start, end),
    );
    a.close();
  }
  const frames = Math.ceil((end - start) * fps - 1e-7);
  state.rangeStart = start;
  state.rangeEnd = end;
  // Long breaks between lyrics follow the recording itself.
  if (buffer.getChannelData) state.sound = buffer;
  for (let i = 0; i < frames; i++) {
    if (options.signal?.aborted) {
      await out.cancel();
      throw Error("Render cancelled.");
    }
    draw(c, start + i / fps, state);
    await v.add(i / fps, Math.min(1 / fps, end - start - i / fps));
    progress((i + 1) / frames);
  }
  await out.finalize();
  return new File([out.target.buffer], filename(state.title), {
    type: "video/mp4",
  });
}
export function filename(title) {
  return (
    (title || "Nullverse")
      .replace(/[\\/:*?"<>|]/g, "-")
      .replace(/\.(wav|mp3|m4a|mp4)$/i, "") + ".mp4"
  );
}
