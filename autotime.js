// Line timing for songs that play through YouTube or Spotify. Their audio
// cannot be read, so published line times are matched onto the pasted lyrics.
const norm = (w) =>
  w
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
const split = (s) => (s.match(/\S+/gu) || []).filter(norm);

// Section labels are directions, not sung words.
export const isLabel = (s) =>
  /^\s*[[(]\s*(?:\d+\s*)?(?:(?:pre|post)[- ]?)?(?:intro|outro|verse|chorus|hook|bridge|refrain|interlude|instrumental|break(?:down)?|solo|drop|coda|tag|part|skit|spoken|beat|music)\b[^\])]*[\])]\s*:?\s*$/i.test(
    s,
  );

// [mm:ss.xx] lines, several stamps per line, [offset:] and other tags.
export function parseLRC(text) {
  const out = [];
  let offset = 0,
    plain = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const tag = line.match(/^\[([a-z#]+):([^\]]*)\]$/i);
    if (tag) {
      if (tag[1].toLowerCase() === "offset")
        offset = -Number(tag[2]) / 1000 || 0;
      continue;
    }
    const stamps = line.match(/^(?:\[\d+:\d+(?:[.:]\d+)?\]\s*)+/);
    if (!stamps) {
      plain++;
      continue;
    }
    const words = line
      .slice(stamps[0].length)
      .replace(/<\d+:\d+(?:[.:]\d+)?>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    for (const m of stamps[0].matchAll(/\[(\d+):(\d+)(?:[.:](\d+))?\]/g))
      out.push({
        t: +m[1] * 60 + +m[2] + Number("0." + (m[3] || 0)),
        text: words,
      });
  }
  if (plain) return null;
  for (const q of out) q.t = Math.max(0, q.t + offset);
  return out.length ? out.sort((a, b) => a.t - b.t) : null;
}

// Global alignment of both word sequences, so repeated choruses stay in order.
export function matchLines(lines, synced, duration) {
  const a = lines.flatMap((s, line) =>
    split(s).map((w, k) => ({ w: norm(w), line, k })),
  );
  const timed = synced.filter((q) => q.text && q.t < duration);
  const b = timed.flatMap((q, line) => {
    const all = split(q.text);
    return all.map((w, k) => ({ w: norm(w), line, k, n: all.length }));
  });
  if (!a.length || !b.length) return { score: 0, cues: [] };
  const wide = b.length + 1,
    score = new Float32Array((a.length + 1) * wide);
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) {
      const same = a[i].w === b[j].w;
      const near =
        !same &&
        a[i].w[0] === b[j].w[0] &&
        a[i].w.slice(0, 4) === b[j].w.slice(0, 4);
      // Matching line openings outweigh the same word elsewhere.
      const gain = same
        ? 1 + (a[i].k === 0 && b[j].k === 0 ? 0.6 : 0)
        : near
          ? 0.5
          : -1;
      score[i * wide + j] = Math.max(
        score[(i + 1) * wide + j],
        score[i * wide + j + 1],
        gain > 0 ? gain + score[(i + 1) * wide + j + 1] : 0,
      );
    }
  const pairs = [];
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    const here = score[i * wide + j];
    if (here === score[(i + 1) * wide + j]) i++;
    else if (here === score[i * wide + j + 1]) j++;
    else pairs.push([a[i++], b[j++]]);
  }
  const start = (q) => {
    const from = timed[q.line].t,
      until = timed[q.line + 1]?.t ?? duration;
    return from + (q.k / q.n) * Math.min(until - from, q.n * 0.42);
  };
  const cues = lines.map((text, line) => {
    const own = pairs.filter(([u]) => u.line === line),
      total = split(text).length;
    if (!own.length) return { text, t: null, review: true };
    const [u, s] = own[0];
    return {
      text,
      t: Math.max(0, start(s) - u.k * 0.36),
      review: own.length / total < 0.6 || u.k > 0,
    };
  });
  // Lines the source does not have share the space between their neighbors.
  for (let i = 0; i < cues.length; i++) {
    if (cues[i].t != null) continue;
    let j = i;
    while (j < cues.length && cues[j].t == null) j++;
    const left = i ? cues[i - 1].t : 0,
      right = cues[j]?.t ?? Math.min(duration, left + (j - i + 1) * 3.2);
    for (let k = i; k < j; k++)
      cues[k].t = left + ((right - left) * (k - i + 1)) / (j - i + 1);
  }
  separate(cues, duration);
  return { score: pairs.length / a.length, cues };
}
// Every cue needs its own moment inside the track.
export function separate(cues, duration, gap = 0.03) {
  cues.forEach((q, i) => {
    const floor = i ? cues[i - 1].t + gap : 0;
    if (q.t < floor) {
      q.t = floor;
      q.review = true;
    }
  });
  for (let i = cues.length - 1, cap = duration - gap; i >= 0; i--, cap -= gap)
    if (cues[i].t > cap) {
      cues[i].t = Math.max(0, cap);
      cues[i].review = true;
    } else cap = cues[i].t;
  return cues;
}

export const cleanTitle = (s) =>
  s
    .replace(/[([{][^)\]}]*[)\]}]/g, " ")
    .replace(
      /\b(?:official|lyrics?|music|audio|video|visuali[sz]er|remaster(?:ed)?|hd|4k|hq|mv)\b/gi,
      " ",
    )
    .replace(/\s[|·•].*$/, " ")
    .replace(/["“”]/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–—]+|[\s\-–—]+$/g, "");

// Only the title leaves the browser. Lyrics are compared here.
export async function findTiming({ title, lines, duration, send = fetch }) {
  const name = cleanTitle(title);
  if (!name) return null;
  const [artist, ...song] = name.split(/\s[-–—]\s/);
  const queries = [new URLSearchParams({ q: name })];
  if (song.length)
    queries.push(
      new URLSearchParams({ track_name: song.join(" "), artist_name: artist }),
    );
  const versions = [];
  for (const query of queries) {
    const response = await send("https://lrclib.net/api/search?" + query, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) continue;
    const found = await response.json();
    if (!Array.isArray(found)) continue;
    for (const r of found.slice(0, 20)) {
      const synced = r?.syncedLyrics && parseLRC(String(r.syncedLyrics));
      if (!synced) continue;
      const result = matchLines(lines, synced, duration);
      if (result.score >= 0.55)
        versions.push({
          ...result,
          off: Math.abs(r.duration - duration) || 0,
        });
    }
    if (versions.some((v) => v.off <= 2 && v.score > 0.8)) break;
  }
  // Several people time the same song. Trust the version most others back.
  const backing = (v) => {
    const others = versions.filter((o) => o !== v);
    const agree = others.filter((o) => {
      const gaps = v.cues
        .map((q, i) => Math.abs(q.t - o.cues[i].t))
        .sort((a, b) => a - b);
      return gaps[gaps.length >> 1] < 0.25;
    });
    return others.length ? agree.length / others.length : 0;
  };
  const rank = (v) => v.score - Math.min(0.3, v.off * 0.02) + backing(v) * 0.3;
  return (
    versions
      .map((v) => ({ ...v, rank: rank(v) }))
      .sort((a, b) => b.rank - a.rank)[0] ?? null
  );
}
// "Artist - Song (Official Video) [4K]" reads better without the packaging.
export const songName = (s) =>
  s
    .replace(
      /\s*[([][^)\]]*\b(?:official|lyrics?|audio|video|visuali[sz]er|remaster(?:ed)?|hd|4k|hq|mv)\b[^)\]]*[)\]]/gi,
      "",
    )
    .replace(/\s+/g, " ")
    .trim() || s;
