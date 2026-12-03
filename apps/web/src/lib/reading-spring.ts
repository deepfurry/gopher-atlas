export type Spring = { position: number; velocity: number };

export const at = (position: number): Spring => ({ position, velocity: 0 });

// Critically damped step from the TuneShape Rail TOC and Scroll Progress exports.
export function follow(
  state: Spring,
  target: number,
  elapsed: number,
  rate: number,
  precision: number,
) {
  const offset = state.position - target;
  const impulse = state.velocity + rate * offset;
  const decay = Math.exp(-rate * elapsed);
  state.position = target + (offset + impulse * elapsed) * decay;
  state.velocity = (state.velocity - rate * impulse * elapsed) * decay;
  if (
    Math.abs(state.position - target) > precision ||
    Math.abs(state.velocity) > precision * 3
  )
    return true;
  state.position = target;
  state.velocity = 0;
  return false;
}

export function springFrames(tick: (seconds: number) => boolean) {
  let frame = 0;
  let previous = 0;
  function step(now: number) {
    frame = 0;
    const elapsed = Math.min(0.064, (now - previous) / 1000);
    previous = now;
    if (tick(elapsed)) frame = requestAnimationFrame(step);
  }
  return {
    start() {
      if (frame) return;
      previous = performance.now();
      frame = requestAnimationFrame(step);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
