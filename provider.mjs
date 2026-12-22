import { Buffer } from "node:buffer";
export async function provider(kind, file, text, env, send = fetch) {
  const form = new FormData();
  form.append("file", file);
  form.append("text", text);
  const alignment = kind === "align";
  const response = alignment
    ? await send("https://api.elevenlabs.io/v1/forced-alignment", {
        method: "POST",
        headers: { "xi-api-key": env.ELEVENLABS_API_KEY },
        body: form,
        signal: AbortSignal.timeout(180000),
      })
    : await send(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        {
          method: "POST",
          headers: {
            "x-goog-api-key": env.GEMINI_API_KEY || env.GEMENI_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "gemini-3.5-transcribe",
            store: false,
            input: [
              {
                type: "audio",
                mime_type: file.type,
                data: Buffer.from(await file.arrayBuffer()).toString("base64"),
              },
            ],
            generation_config: {
              transcription_config: {
                mode: { type: "verbatim", timestamp_granularities: ["word"] },
              },
            },
          }),
          signal: AbortSignal.timeout(180000),
        },
      );
  if (!response.ok) throw Error("Provider HTTP " + response.status);
  const data = await response.json();
  if (alignment) return { words: data.words };
  const parts = (data.steps ?? [])
    .filter((s) => s.type === "model_output")
    .flatMap((s) => s.content ?? []);
  const words = [...parts, ...(data.outputs ?? [])]
    .flatMap((p) => p.annotations ?? [])
    .filter((a) => a.type === "word_info");
  if (!words.length) throw Error("No word timestamps returned");
  return { words };
}
