import {
  Output,
  Mp4OutputFormat,
  BufferTarget,
  CanvasSource,
  AudioBufferSource,
  canEncodeAudio,
} from "mediabunny";
import { draw } from "./scene";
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
export async function encode(buffer, state, progress) {
  // Web players expose a length but no samples. Those export without sound.
  const sound = !!buffer.getChannelData;
  if (sound) await aac();
  let c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1920;
  let out = new Output({
    format: new Mp4OutputFormat(),
    target: new BufferTarget(),
  });
  let v = new CanvasSource(c, { codec: "avc", bitrate: 5000000 }),
    a = sound && new AudioBufferSource({ codec: "aac", bitrate: 160000 });
  out.addVideoTrack(v, { frameRate: 24 });
  if (a) out.addAudioTrack(a);
  await out.start();
  if (a) {
    await a.add(buffer);
    a.close();
  }
  for (let i = 0; i < buffer.duration * 24; i++) {
    draw(c, i / 24, state);
    await v.add(i / 24, 1 / 24);
    progress((i + 1) / Math.ceil(buffer.duration * 24));
  }
  await out.finalize();
  return new File([out.target.buffer], "nullverse.mp4", { type: "video/mp4" });
}
