// Web players keep their sound to themselves. With the visitor's say-so, given
// in the browser's own sharing prompt, this hears the tab while the song plays.
// The sound stays in memory for timing only and is never saved or sent.
import { RATE } from "./voicedsp.js";
export const canHear = () =>
  !!navigator.mediaDevices?.getDisplayMedia &&
  !!globalThis.AudioWorkletNode &&
  !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) &&
  /Chrom(e|ium)\//.test(navigator.userAgent);

// Where each heard stretch belongs on the song's own clock. Player clocks jump
// about a little, so every unbroken stretch uses its middle reading.
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
export function stretches(marks, end) {
  const out = [];
  let open = null;
  const close = (to) => {
    if (open && to - open.from > 0.3)
      out.push({ from: open.from, to, offset: middle(open.offsets) });
    open = null;
  };
  for (const { at, clock, playing } of marks) {
    const off = clock - at;
    if (open) {
      const { offsets } = open;
      if (!playing || Math.abs(off - middle(offsets.slice(-9))) > 0.6)
        close(at);
      // A busy computer can drop sound, which shows as a lasting small shift.
      else if (
        offsets.length > 21 &&
        Math.abs(middle(offsets.slice(-11)) - middle(offsets.slice(0, 11))) >
          0.1
      )
        close(at);
    }
    if (!playing) continue;
    open ??= { from: at, offsets: [] };
    open.offsets.push(off);
  }
  close(end);
  return out;
}
const TAP = `registerProcessor("tap", class extends AudioWorkletProcessor {
  constructor() { super(); this.n = 0; this.l = new Float32Array(4096); this.r = new Float32Array(4096); }
  process([input]) {
    const l = input[0], r = input[1] ?? l, size = l?.length ?? 128;
    for (let i = 0; i < size; i++) {
      this.l[this.n] = l ? l[i] : 0; this.r[this.n] = r ? r[i] : 0;
      if (++this.n === 4096) { this.port.postMessage([this.l, this.r]); this.n = 0; }
    }
    return true;
  }
});`;

export async function hearTab(player, duration, { signal, progress }) {
  let stream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 1 },
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        suppressLocalAudioPlayback: false,
      },
      preferCurrentTab: true,
      selfBrowserSurface: "include",
      systemAudio: "exclude",
    });
  } catch {
    throw Error("The tab was not shared, so nothing was heard.");
  }
  const ctx = new AudioContext({ sampleRate: RATE });
  let tap, timer;
  try {
    const track = stream.getAudioTracks()[0];
    if (!track)
      throw Error("Tab sound was off. Choose this tab and turn on its audio.");
    signal.throwIfAborted();
    const url = URL.createObjectURL(
      new Blob([TAP], { type: "text/javascript" }),
    );
    await ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    await ctx.resume();
    const from = ctx.createMediaStreamSource(new MediaStream([track]));
    tap = new AudioWorkletNode(ctx, "tap", {
      numberOfOutputs: 0,
      channelCount: 2,
      channelCountMode: "explicit",
    });
    const left = [],
      right = [],
      marks = [];
    let heard = 0;
    tap.port.onmessage = ({ data: [l, r] }) => {
      heard += l.length;
      left.push(l);
      right.push(r);
      marks.push({
        at: heard / RATE,
        clock: player.currentTime,
        playing: !player.paused,
      });
    };
    from.connect(tap);
    player.playbackRate = 1;
    player.currentTime = 0;
    await player.play();
    await new Promise((yes, no) => {
      let still = 0,
        top = 0;
      signal.addEventListener("abort", () => no(signal.reason), { once: true });
      track.onended = () =>
        no(Error("Tab sharing stopped before the song ended."));
      timer = setInterval(() => {
        const now = player.currentTime;
        top = Math.max(top, now);
        progress(Math.min(1, now / duration));
        still = player.paused ? still + 1 : 0;
        if (now >= duration - 0.6 || (still && top >= duration - 2)) yes();
        else if (still > 80)
          no(Error("The song stayed paused, so listening stopped."));
      }, 250);
    });
    player.pause();
    const buffer = new AudioBuffer({
      length: Math.ceil(duration * RATE),
      numberOfChannels: 2,
      sampleRate: RATE,
    });
    let loudest = 0;
    for (const s of stretches(marks, heard / RATE))
      [left, right].forEach((blocks, c) => {
        const out = buffer.getChannelData(c);
        blocks.forEach((b, i) => {
          const start = (i * 4096) / RATE;
          if (start + 4096 / RATE <= s.from || start >= s.to) return;
          const at = Math.round((start + s.offset) * RATE);
          for (let j = 0; j < b.length; j++) {
            if (at + j >= 0 && at + j < out.length) out[at + j] = b[j];
            loudest = Math.max(loudest, Math.abs(b[j]));
          }
        });
      });
    if (loudest < 0.002)
      throw Error(
        "No sound came through. Turn the volume up, share this tab with its audio, or use the song file.",
      );
    return buffer;
  } finally {
    clearInterval(timer);
    player.pause();
    stream.getTracks().forEach((t) => ((t.onended = null), t.stop()));
    tap?.disconnect();
    ctx.close().catch(() => {});
  }
}
