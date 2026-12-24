export interface FixedStep {
  /**
   * Runs step() as many times as the elapsed time needs.
   * Returns how far we are into the next step (0..1), used to draw smoothly between two steps.
   */
  advance(elapsedMs: number, step: (stepSeconds: number) => void): number;
}

/**
 * Turns uneven frame times into equal simulation steps, so 30, 60 and 144 FPS play the same.
 * After a long pause (for example a hidden tab) at most maxSteps run; the rest is dropped.
 */
export function createFixedStep(stepsPerSecond: number, maxSteps: number): FixedStep {
  const stepMs = 1000 / stepsPerSecond;
  let waitingMs = 0;
  return {
    advance(elapsedMs, step) {
      waitingMs = Math.min(waitingMs + Math.max(0, elapsedMs), stepMs * maxSteps);
      // The tiny margin stops rounding errors from losing a step
      while (waitingMs >= stepMs - 1e-6) {
        waitingMs = Math.max(0, waitingMs - stepMs);
        step(stepMs / 1000);
      }
      return waitingMs / stepMs;
    },
  };
}
