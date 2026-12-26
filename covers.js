// Cover art by song name, from Apple's public iTunes search. Needs no key.
// Only the song name leaves the browser.
import { cleanTitle } from "./autotime.js";

const words = (s) =>
  s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f'’]/g, "")
    .match(/[\p{L}\p{N}]+/gu) || [];

export const coverQuery = (title) =>
  cleanTitle(
    title.replace(/\.(mp3|m4a|wav|aac|flac|ogg|mp4)$/i, "").replace(/_/g, " "),
  ).replace(/^\d{1,2}[.\s]+(?=\D)/, "");

const picture = (raw, size) => {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && /^is\d-ssl\.mzstatic\.com$/.test(u.host)
      ? u.href.replace(/\/\d+x\d+(bb)?\.(jpg|png)$/, `/${size}x${size}bb.jpg`)
      : null;
  } catch {
    return null;
  }
};

export async function findCovers(title, send = fetch) {
  const term = coverQuery(title);
  if (!term) return [];
  const query = new URLSearchParams({
    term,
    // No "media" here: with it, Apple sends iPhones to its Music app instead.
    entity: "song",
    limit: "24",
  });
  const ask = () =>
    send("https://itunes.apple.com/search?" + query, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(9000),
    });
  // The service drops a request now and then.
  let res = await ask().catch(() => ask());
  if (!res.ok) {
    await new Promise((r) => setTimeout(r, 700));
    res = await ask();
  }
  if (!res.ok) throw Error("The cover search is busy. Try again in a minute.");
  const { results } = await res.json();
  const seen = new Set(),
    out = [];
  for (const r of Array.isArray(results) ? results : []) {
    const image = picture(r?.artworkUrl100, 300);
    if (!image || seen.has(image)) continue;
    seen.add(image);
    out.push({
      image,
      artist: String(r.artistName ?? ""),
      song: String(r.trackName ?? ""),
      album: String(r.collectionName ?? ""),
      genre: String(r.primaryGenreName ?? "").slice(0, 40),
      seconds: r.trackTimeMillis / 1000 || 0,
    });
  }
  return out;
}

// The cover to use without asking, or null when none clearly fits.
export function bestCover(found, title, duration = 0) {
  const have = new Set(words(coverQuery(title)));
  const part = (list) =>
    list.length ? list.filter((w) => have.has(w)).length / list.length : 0;
  let best = null;
  for (const c of found) {
    const song = part(words(cleanTitle(c.song) || c.song)),
      artist = part(words(c.artist)),
      off = c.seconds && duration ? Math.abs(c.seconds - duration) : 99;
    // A name alone fits many songs, so the length must agree as well.
    if (song < 1 || (artist < 0.5 && off > 2.5)) continue;
    const named = new Set([...words(c.song), ...words(c.artist)]);
    const covered = [...have].filter((w) => named.has(w)).length / have.size;
    if (covered < 0.6) continue;
    const extra = words(c.song).filter((w) => !have.has(w)).length;
    const score = covered + artist - extra * 0.2 - Math.min(off, 20) * 0.02;
    if (!best || score > best.score) best = { ...c, score };
  }
  return best;
}
