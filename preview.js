// Songs that came as a link have no sound of their own here. Apple's half
// minute preview tells how fast, how strong and how bright they are. The sound
// is thrown away at once: nothing but a few numbers is kept.
import { bestCover, findCovers } from "./covers.js";
import { listen } from "./record/ear.js";

export async function earOf(url, send = fetch) {
  const res = await send(url, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw Error("The preview did not load.");
  const bytes = await res.arrayBuffer();
  if (bytes.byteLength > 6e6) throw Error("The preview is too long.");
  // An offline context decodes without touching the speakers.
  const sound = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(
      bytes,
    ),
    { bpm, energy, mood } = listen(sound);
  return { bpm, energy, mood };
}
// Fast songs are easily heard at half their speed. A driving one below 95 that
// is not hip-hop or reggae is one of those.
export const inStep = ({ bpm, energy }, genre) =>
  bpm > 60 && bpm < 95 && energy > 0.2 && !/hip|rap|reggae|dub/i.test(genre)
    ? Math.round(bpm * 20) / 10
    : bpm;
// { ear, genre, match } for a song name, or null when nothing clearly fits.
export async function hearSong(title, duration = 0, send = fetch) {
  const match = bestCover(await findCovers(title, send), title, duration);
  if (!match) return null;
  const ear = match.preview ? await earOf(match.preview, send) : null;
  if (ear) ear.bpm = inStep(ear, match.genre);
  return { match, genre: match.genre, ear };
}
