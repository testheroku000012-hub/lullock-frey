// The screenshot scenes behind ?shot=start|play|end. Each one stages the real
// game in a fixed state from a seed, so the same seed always gives the same
// frame: start is the bright opening with a fresh puzzle, play is two rings
// settled and the room half-dark, end is the breathing cue mid-breath.

import { STEP_DEGREES } from './config.js';
import { breathState, createBreath } from './breath.js';

// Start the breathing cue part-way through its second breath, so the frame
// shows the circle half-grown and the words "breathe in…".
const END_BREATH_MS = 12000 + 2000;

export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
  const seed = Number.isInteger(seedParam) ? seedParam : 1;
  return { shot, seed };
}

// Stages `state` for a shot and returns the breath view the renderer needs, or
// null when the shot leaves the puzzle on screen. The puzzle itself is already
// built from the seed by the caller.
export function stageShot(state, shot) {
  if (shot === 'play') {
    // Two rings settled under the moon, one still turning.
    const rings = state.puzzle.rings;
    rings[0].offset = 0;
    rings[0].target = 0;
    rings[0].animFrom = 0;
    rings[0].locked = true;
    rings[1].offset = 0;
    rings[1].target = 0;
    rings[1].animFrom = 0;
    rings[1].locked = true;
    rings[2].offset = STEP_DEGREES * 4;
    rings[2].target = STEP_DEGREES * 4;
    rings[2].animFrom = STEP_DEGREES * 4;
    rings[2].locked = false;
    state.dim = 0.55;
    state.phase = 'playing';
    return null;
  }
  if (shot === 'end') {
    for (const ring of state.puzzle.rings) {
      ring.offset = 0;
      ring.target = 0;
      ring.animFrom = 0;
      ring.locked = true;
    }
    state.dim = 0.8;
    state.phase = 'breathing';
    state.breath = createBreath(performance.now() - END_BREATH_MS);
    return breathState(state.breath, performance.now());
  }
  // start: a fresh puzzle, bright, as if Begin was just pressed.
  state.dim = 0.04;
  state.phase = 'playing';
  return null;
}
