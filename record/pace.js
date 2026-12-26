// Keeps the preview smooth. When frames start to arrive late it draws a smaller
// picture, and goes back once there is room. Exports never use this.
const steps = [1, 0.82, 0.66, 0.54, 0.44];
export function pacer() {
  let step = 0,
    last = 0,
    late = 0,
    early = 0,
    floor = 0;
  return {
    get detail() {
      return steps[step];
    },
    // Frames per second over the last moment, for tests.
    rate: 0,
    // now: the time of this frame. A pause in between does not count.
    tick(now) {
      const gap = now - last;
      last = now;
      if (gap <= 0 || gap > 400) return;
      this.rate = this.rate
        ? this.rate * 0.95 + (1000 / gap) * 0.05
        : 1000 / gap;
      late = Math.max(0, late + (gap > 27 ? 1 : -0.6));
      early = gap < 19 ? early + 1 : Math.max(0, early - 6);
      if (late > 9 && step < steps.length - 1) {
        step++;
        // Climbing back to a size that was too much would only flicker.
        floor = step;
        late = early = 0;
      } else if (early > 420 && step > floor) {
        step--;
        late = early = 0;
      }
    },
    rest() {
      last = 0;
      late = 0;
    },
    reset() {
      step = floor = 0;
      late = early = last = 0;
    },
  };
}
