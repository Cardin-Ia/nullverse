// Runs the two models away from the page. Nothing leaves the device.
import * as ort from "onnxruntime-web/webgpu";
import { picture, voice, level, letters, BINS, FRAMES } from "./voicedsp.js";
ort.env.wasm.numThreads = 1;
ort.env.logLevel = "error";
let session, kind;
self.onmessage = async ({ data }) => {
  try {
    if (data.model) {
      await session?.release();
      kind = data.kind;
      session = await ort.InferenceSession.create(new Uint8Array(data.model), {
        executionProviders: data.gpu ? ["webgpu"] : ["wasm"],
        enableMemPattern: !!data.gpu,
      });
      return postMessage({ ready: true });
    }
    if (kind === "voice") {
      const spec = picture(data.left, data.right);
      const input = new ort.Tensor("float32", spec, [1, 4, BINS, FRAMES]);
      const out = await session.run({ input });
      const y = voice(await out.output.getData());
      out.output.dispose();
      return postMessage({ id: data.id, out: y }, [y.buffer]);
    }
    const x = level(data.speech);
    const out = await session.run({
      [session.inputNames[0]]: new ort.Tensor("float32", x, [1, x.length]),
    });
    const t = out[session.outputNames[0]],
      y = letters(await t.getData(), t.dims[2]);
    t.dispose();
    postMessage({ id: data.id, out: y }, [y.buffer]);
  } catch (e) {
    postMessage({ id: data.id, error: String(e?.message ?? e) });
  }
};
