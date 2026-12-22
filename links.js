export function resolveLink(raw) {
  const wrong =
    "Use a Spotify track link, a YouTube video link, or a direct link to an MP3, WAV or M4A file.";
  const uri = raw.trim().match(/^spotify:track:([a-zA-Z0-9]{22})$/);
  if (uri) raw = "https://open.spotify.com/track/" + uri[1];
  let u;
  try {
    u = new URL(raw.trim().replace(/^(?!https?:\/\/)/i, "https://"));
  } catch {
    throw Error(wrong);
  }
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
  throw Error(wrong);
}
// A Nullverse share link in any of its forms, as the part after #. Null for
// other links. home: this page, server: the Worker origin or "".
export function sharedHash(raw, home, server) {
  let u;
  try {
    u = new URL(raw.trim().replace(/^(?!https?:\/\/)/i, "https://"));
  } catch {
    return null;
  }
  if (u.username || u.password) return null;
  const page = u.pathname.match(/^\/s\/([\w-]{22})\/?$/);
  if (server && u.origin === server && page) return "#song=" + page[1];
  const own = [
    new URL(home),
    new URL("https://cardin-ia.github.io/nullverse/"),
  ];
  const folder = (v) => v.replace(/(index\.html)?$/, "").replace(/\/$/, "");
  return own.some(
    (o) => o.origin === u.origin && folder(o.pathname) === folder(u.pathname),
  ) && /^#(play=[\w-]{10,200000}|song=[\w-]{22})$/.test(u.hash)
    ? u.hash
    : null;
}
