// Native where the runtime has it. Whole songs would be slow to encode by hand.
export function base64(bytes) {
  if (bytes.toBase64) return bytes.toBase64();
  let s = "";
  for (let i = 0; i < bytes.length; i += 24576)
    s += btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)));
  return s;
}
// Names both services accept, whatever the browser called the file.
export const audioTypes = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/m4a": "m4a",
  "audio/x-m4a": "m4a",
  "audio/wav": "wav",
  "audio/wave": "wav",
  "audio/x-wav": "wav",
};
const names = { align: "ElevenLabs", transcribe: "Gemini" };
// Only these sentences reach the browser. Provider text never does.
export class ProviderError extends Error {}
// Refused before any work was done, so a free song is given back.
class Refused extends ProviderError {
  refused = true;
}
async function refuse(kind, response, own) {
  const who = names[kind];
  let code = "";
  try {
    const body = JSON.parse((await response.text()).slice(0, 4000));
    code = String(body?.detail?.status ?? body?.error?.status ?? "");
  } catch {
    /* The status code is enough. */
  }
  const status = response.status;
  if (
    /quota|RESOURCE_EXHAUSTED/i.test(code) ||
    status === 429 ||
    status === 402
  )
    throw new Refused(
      who + " has no quota left or is limiting requests. Try again later.",
    );
  if (status === 401 || status === 403 || /API_KEY|PERMISSION/i.test(code))
    throw new Refused(
      who +
        " refused " +
        (own ? "your" : "the saved") +
        " API key. Check the key and its permissions.",
    );
  if (status === 404) throw new Refused(who + " no longer offers this model.");
  if (status < 500)
    throw new Refused(who + " could not process this recording.");
  throw new Refused(who + " is temporarily unavailable. Try again.");
}
export async function provider(kind, file, text, env, send = fetch) {
  const ext = audioTypes[file.type.toLowerCase()] ?? "mp3";
  const signal = AbortSignal.timeout(180000);
  let response;
  if (kind === "align") {
    const form = new FormData();
    form.append("file", file, "song." + ext);
    form.append("text", text);
    response = await send("https://api.elevenlabs.io/v1/forced-alignment", {
      method: "POST",
      headers: { "xi-api-key": env.ELEVENLABS_API_KEY },
      body: form,
      signal,
    });
  } else {
    // The audio is spliced in as text, so it is never escaped or copied twice.
    const [before, after] = JSON.stringify({
      model: "gemini-3.5-transcribe",
      store: false,
      input: [
        {
          type: "audio",
          mime_type: { mp3: "audio/mp3", m4a: "audio/m4a", wav: "audio/wav" }[
            ext
          ],
          data: "@",
        },
      ],
      generation_config: {
        transcription_config: {
          mode: { type: "verbatim", timestamp_granularities: ["word"] },
        },
      },
    }).split("@");
    response = await send(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "x-goog-api-key": env.GEMINI_API_KEY || env.GEMENI_API_KEY,
          "Content-Type": "application/json",
        },
        body: new Blob([
          before,
          base64(new Uint8Array(await file.arrayBuffer())),
          after,
        ]),
        signal,
      },
    );
  }
  if (!response.ok) await refuse(kind, response, env.own);
  const data = await response.json();
  if (kind === "align") {
    const span = ({ text, start, end, loss }) => ({ text, start, end, loss });
    return {
      words: (data.words ?? []).map(span),
      characters: (data.characters ?? []).map(({ text, start, end }) => [
        text,
        start,
        end,
      ]),
      loss: data.loss,
    };
  }
  const parts = (data.steps ?? [])
    .filter((s) => s.type === "model_output")
    .flatMap((s) => s.content ?? []);
  const words = [...parts, ...(data.outputs ?? [])]
    .flatMap((p) => p.annotations ?? [])
    .filter((a) => a.type === "word_info");
  if (!words.length)
    throw new ProviderError("Gemini found no timed words in this recording.");
  return { words };
}
