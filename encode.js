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
export async function encode(buffer, state, progress) {
  if (!registered && !(await canEncodeAudio("aac"))) {
    (await import("@mediabunny/aac-encoder")).registerAacEncoder();
    registered = true;
  }
  let c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1920;
  let out = new Output({
    format: new Mp4OutputFormat(),
    target: new BufferTarget(),
  });
  let v = new CanvasSource(c, { codec: "avc", bitrate: 5000000 }),
    a = new AudioBufferSource({ codec: "aac", bitrate: 160000 });
  out.addVideoTrack(v, { frameRate: 24 });
  out.addAudioTrack(a);
  await out.start();
  await a.add(buffer);
  a.close();
  for (let i = 0; i < buffer.duration * 24; i++) {
    draw(c, i / 24, state);
    await v.add(i / 24, 1 / 24);
    progress((i + 1) / Math.ceil(buffer.duration * 24));
  }
  await out.finalize();
  return new File([out.target.buffer], "nullverse.mp4", { type: "video/mp4" });
}
