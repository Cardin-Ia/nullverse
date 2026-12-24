// Camera poses. Each is a pure function of the clock, so a frame can be drawn
// alone. scene.js blends from one line's pose to the next while it travels.
import { ease, mix } from "./glyphs.js";

// age and length: seconds into the line and its duration. beat: seconds.
export function pose(motion, { i, t, age, length, wi = 0, beat, phase, bar }) {
  const a = Math.max(0, age),
    p = ease(a / Math.max(0.6, length)),
    side = i % 2 ? 1 : -1;
  const still = { tilt: 0, zoom: 1, x: 0, y: 0, arc: 0.27 };
  switch (motion) {
    case "Restrained":
      return { ...still, zoom: 0.77, arc: 0.08 };
    case "Beat Snap":
      return {
        ...still,
        tilt: i % 2 ? 0.058 : -0.1,
        zoom: wi % 2 ? 1.08 : 0.93,
      };
    case "Push In":
      return { ...still, tilt: side * 0.03, zoom: mix(0.8, 1.2, p) };
    case "Pull Back":
      return { ...still, tilt: side * -0.04, zoom: mix(1.24, 0.82, p) };
    case "Orbit":
      return {
        ...still,
        tilt: 0.1 * Math.sin(t * 0.9),
        zoom: 0.99 + 0.07 * Math.cos(t * 0.9),
        x: 44 * Math.cos(t * 0.9),
        y: 74 * Math.sin(t * 0.9),
      };
    case "Handheld":
      return {
        ...still,
        tilt: -0.02 + 0.017 * Math.sin(t * 1.9) + 0.011 * Math.sin(t * 3.7 + 1),
        zoom: 1.02 + 0.02 * Math.sin(t * 1.1),
        x: 17 * Math.sin(t * 2.3) + 9 * Math.sin(t * 4.9 + 2),
        y: 20 * Math.sin(t * 1.7 + 1) + 10 * Math.sin(t * 5.3),
      };
    case "Whip Pan": {
      const w = Math.exp(-a * 8);
      return {
        ...still,
        tilt: side * 0.035,
        zoom: 1.04 - 0.14 * w,
        x: 380 * w,
      };
    }
    case "Crane":
      return {
        ...still,
        tilt: -0.045,
        zoom: 0.98,
        y: side * mix(150, -120, p),
      };
    case "Drop": {
      const w = Math.exp(-a * 5.5);
      return {
        ...still,
        tilt: side * (0.02 + 0.05 * w),
        zoom: 1.02 + 0.08 * w,
        y: -250 * w * Math.cos(a * 11),
      };
    }
    case "Pendulum": {
      const swing = Math.sin((bar * Math.PI) / 2);
      return {
        ...still,
        tilt: 0.12 * swing,
        zoom: 0.96 + 0.04 * swing * swing,
        x: -26 * swing,
      };
    }
    case "Pulse":
      return {
        ...still,
        tilt: side * 0.025,
        zoom:
          0.95 + 0.11 * ease(phase / 0.05) * Math.exp((-phase / beat) * 3.4),
      };
    case "Dolly Zoom":
      return {
        ...still,
        zoom: 1.17 - 0.44 * p,
        x: side * 95 * (p - 0.5),
        y: 95 * (0.5 - p),
        arc: 0.12,
      };
    case "Corkscrew":
      return {
        ...still,
        tilt: side * 0.19 * Math.cos(p * Math.PI),
        zoom: 0.83 + 0.22 * Math.sin(p * Math.PI),
        y: side * 54 * Math.sin(t * 2),
      };
    case "Aftershock": {
      const kick = Math.exp(-a * 4);
      return {
        ...still,
        x: 77 * kick * Math.sin(32 * a),
        y: 100 * kick * Math.cos(27 * a),
        tilt: side * 0.12 * kick,
        zoom: 0.91 + 0.24 * kick,
      };
    }
    case "Float":
      return {
        ...still,
        x: 65 * Math.sin(t * 0.87),
        y: 133 * Math.sin(t * 0.72),
        tilt: 0.05 * Math.sin(t * 0.91),
        zoom: 0.84 + 0.07 * Math.cos(t * 0.67),
        arc: 0.1,
      };
    case "Rack Slide":
      return {
        ...still,
        x: side * (246 * p - 123),
        y: side * 55 * Math.cos(p * Math.PI),
        zoom: 0.88,
        tilt: -side * 0.048,
        arc: 0.17,
      };
    case "Heartbeat Cam": {
      const u = ((bar % 2) + 2) % 2;
      const kick =
        Math.exp(-(((u - 0.17) / 0.11) ** 2)) +
        0.6 * Math.exp(-(((u - 0.58) / 0.16) ** 2));
      return {
        ...still,
        zoom: 0.91 + 0.22 * kick,
        tilt: side * 0.035,
        y: -35 * kick,
      };
    }
    case "Stair Step":
      return {
        ...still,
        y: [70, 0, -70, 0][wi % 4] ?? 0,
        x: wi % 2 ? 65 : -65,
        zoom: wi % 2 ? 0.87 : 1.03,
        tilt: side * 0.024,
      };
    case "Slingshot": {
      const f = Math.sin(Math.PI * p);
      return {
        ...still,
        x: side * 138 * Math.sin(2 * Math.PI * p),
        tilt: side * 0.09 * f,
        zoom: 1.06 - 0.37 * f,
        arc: 0.19,
      };
    }
    case "Dutch Tilt":
      return {
        ...still,
        tilt: side * mix(0.17, 0.12, p),
        zoom: 0.97 + 0.07 * p,
      };
    default:
      return {
        ...still,
        tilt: -0.072 + 0.049 * Math.sin(0.86 * t),
        zoom: 1 + 0.027 * Math.sin(t * 1.4),
      };
  }
}
