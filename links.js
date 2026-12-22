export function resolveLink(raw) {
  const u = new URL(raw.trim().replace(/^(?!https?:\/\/)/i, "https://"));
  if (u.protocol !== "https:" || u.username || u.password)
    throw Error("Use an HTTPS link.");
  let host = u.hostname.replace(/^(www|m|music)\./, ""),
    path = u.pathname.split("/").filter(Boolean);
  if (host === "open.spotify.com") {
    let id = path[path.indexOf("track") + 1];
    if (path.includes("track") && /^[a-zA-Z0-9]{22}$/.test(id))
      return {
        src: "https://open.spotify.com/embed/track/" + id,
        href: "https://open.spotify.com/track/" + id,
      };
  } else if (
    ["youtube.com", "youtube-nocookie.com", "youtu.be"].includes(host)
  ) {
    let id = u.searchParams.get("v") || path.at(-1);
    if (/^[\w-]{11}$/.test(id))
      return {
        src: "https://www.youtube-nocookie.com/embed/" + id,
        href: "https://www.youtube.com/watch?v=" + id,
      };
  } else if (/\.(mp3|m4a|wav)$/i.test(u.pathname)) return { audio: u.href };
  else if (
    /^https:\/\//i.test(raw.trim()) &&
    host.includes(".") &&
    !u.searchParams.has("v") &&
    !host.endsWith("spotify.link")
  )
    return { audio: u.href };
  throw Error(
    "Use a full Spotify track or YouTube video link, or a direct HTTPS MP3, WAV or M4A file.",
  );
}
