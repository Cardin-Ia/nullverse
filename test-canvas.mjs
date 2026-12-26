import assert from "node:assert/strict";
import { createHash } from "node:crypto";

// A canvas that writes down what it is told instead of painting it.
export const ink = createHash.bind(null, "sha1");
let count = 0;
class Matrix {
  constructor(m = [1, 0, 0, 1, 0, 0]) {
    [this.a, this.b, this.c, this.d, this.e, this.f] = m;
  }
}
function context(canvas) {
  const values = {},
    tell = (...a) => canvas.log.push(a.map(plain).join(","));
  const plain = (v) => {
    if (typeof v === "number") {
      assert.ok(Number.isFinite(v), `a canvas was given ${v}`);
      return Math.round(v * 1e3) / 1e3;
    }
    return v && typeof v === "object"
      ? v.log
        ? "canvas" + v.width + "x" + v.height
        : Array.isArray(v)
          ? v.map(plain).join(" ")
          : (v.id ?? "object")
      : String(v);
  };
  const stops = (...a) => ({
    id: "gradient " + a.map(plain).join(" "),
    addColorStop(at, color) {
      assert.ok(at >= 0 && at <= 1, "a gradient stop outside 0 to 1");
      assert.ok(!/NaN|undefined/.test(color), "a broken color: " + color);
      this.id += plain(at) + color;
    },
  });
  const known = {
    canvas,
    getContextAttributes: () => ({}),
    measureText: (s) => ({
      width:
        String(s).length *
        0.6 *
        (parseFloat(/([\d.]+)px/.exec(values.font ?? "10px")?.[1]) || 10),
      actualBoundingBoxAscent: 8,
      actualBoundingBoxDescent: 2,
    }),
    createLinearGradient: stops,
    createRadialGradient: stops,
    createConicGradient: stops,
    createPattern: () => ({ id: "pattern", setTransform() {} }),
    getTransform: () => new Matrix(),
    getImageData: (x, y, w, h) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4).fill(120),
    }),
    createImageData: (w, h) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    }),
    putImageData() {},
    isPointInPath: () => false,
  };
  return new Proxy(known, {
    get: (o, k) =>
      k in o
        ? o[k]
        : k in values
          ? values[k]
          : canPaint.has(k)
            ? (...a) => (count++, tell(k, ...a))
            : undefined,
    set: (o, k, v) => {
      assert.ok(
        !/NaN|undefined/.test(String(v?.id ?? v)),
        `${String(k)} was set to ${v}`,
      );
      values[k] = v;
      tell(k, v);
      return true;
    },
  });
}
const canPaint = new Set(
  `save restore scale rotate translate transform setTransform resetTransform clearRect fillRect strokeRect
  beginPath closePath moveTo lineTo bezierCurveTo quadraticCurveTo arc arcTo ellipse rect roundRect fill stroke
  clip fillText strokeText drawImage setLineDash`.split(/\s+/),
);
export class Canvas {
  constructor(w = 300, h = 150) {
    Object.assign(this, { width: w, height: h, log: [] });
  }
  getContext() {
    return (this.g ??= context(this));
  }
}
globalThis.document ??= {
  createElement: () => new Canvas(),
  fonts: { check: () => true },
};
globalThis.OffscreenCanvas ??= Canvas;
globalThis.Path2D ??= class {
  constructor() {
    this.id = "path";
    for (const k of canPaint) this[k] = () => {};
    this.addPath = () => {};
  }
};
globalThis.DOMMatrix ??= Matrix;
globalThis.Image ??= class {};

export const strokes = () => count;
