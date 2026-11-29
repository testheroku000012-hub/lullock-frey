// The closing breathing cue: three slow breaths, then Goodnight. One breath is
// four seconds in, two seconds held, six seconds out — twelve seconds a breath,
// thirty-six seconds in all. The circle grows as the breath comes in and shrinks
// as it leaves; the words say which part of the breath you are in.

import { BREATH } from './config.js';

export const BREATH_CYCLE_MS = BREATH.inMs + BREATH.holdMs + BREATH.outMs;
export const BREATH_TOTAL_MS = BREATH_CYCLE_MS * BREATH.cycles;

export function createBreath(startMs) {
  return { startMs, done: false };
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

// The cue's state at a moment: which phase, how far through it, how full the
// circle is (0 = empty, 1 = full), the words on screen, and whether it is over.
export function breathState(breath, nowMs) {
  const elapsed = nowMs - breath.startMs;
  if (elapsed >= BREATH_TOTAL_MS) {
    return { phase: 'done', cycle: BREATH.cycles, within: 1, fullness: 0, text: 'Goodnight', done: true };
  }
  const cycle = Math.floor(elapsed / BREATH_CYCLE_MS);
  const inCycle = elapsed - cycle * BREATH_CYCLE_MS;
  if (inCycle < BREATH.inMs) {
    const within = inCycle / BREATH.inMs;
    return { phase: 'in', cycle, within, fullness: easeInOut(within), text: 'breathe in…', done: false };
  }
  if (inCycle < BREATH.inMs + BREATH.holdMs) {
    return { phase: 'hold', cycle, within: (inCycle - BREATH.inMs) / BREATH.holdMs, fullness: 1, text: 'hold…', done: false };
  }
  const within = (inCycle - BREATH.inMs - BREATH.holdMs) / BREATH.outMs;
  return { phase: 'out', cycle, within, fullness: 1 - easeInOut(within), text: 'breathe out…', done: false };
}
