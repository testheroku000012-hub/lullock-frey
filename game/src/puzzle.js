// Moon-dial puzzle: three concentric rings, each carrying a piece of the night
// sky and one golden notch. Turn a ring until its notch rests under the moon at
// twelve o'clock. A ring that settles locks in place with a soft glow, and the
// scene dims a little further with every ring that comes home.

import { RINGS, STEP_DEGREES, ALIGN_TOLERANCE_DEGREES } from './config.js';

// Small deterministic random source so a seed always deals the same sky.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function normDegrees(degrees) {
  return ((degrees % 360) + 360) % 360;
}

// A fresh puzzle: each ring starts on a random 30-degree step, never already
// solved, and never with all three notches already under the moon.
export function createPuzzle(seed) {
  const rand = mulberry32(seed);
  const rings = RINGS.map((def, index) => {
    const steps = Math.floor(rand() * 12);
    return {
      index,
      name: def.name,
      pattern: def.pattern,
      color: def.color,
      radiusFrac: def.radiusFrac,
      widthFrac: def.widthFrac,
      offset: steps * STEP_DEGREES,
      target: steps * STEP_DEGREES,
      animFrom: steps * STEP_DEGREES,
      animStart: 0,
      animating: false,
      locked: false,
      // Pattern pieces seeded per ring so the sky keeps its own arrangement.
      marks: scatterMarks(rand, def.pattern),
    };
  });
  if (rings.every((ring) => normDegrees(ring.offset) === 0)) {
    rings[0].offset = STEP_DEGREES;
    rings[0].target = STEP_DEGREES;
    rings[0].animFrom = STEP_DEGREES;
  }
  return { seed, rings, startedAt: 0 };
}

function scatterMarks(rand, pattern) {
  const count = pattern === 'hills' ? 9 : pattern === 'clouds' ? 7 : 11;
  const marks = [];
  for (let i = 0; i < count; i++) {
    marks.push({
      angle: rand() * Math.PI * 2,
      size: 0.5 + rand() * 0.9,
      drift: (rand() - 0.5) * 0.35,
    });
  }
  return marks;
}

export function ringAngle(ring) {
  return normDegrees(ring.offset);
}

export function ringSettled(ring) {
  return normDegrees(ring.offset) <= ALIGN_TOLERANCE_DEGREES ||
    normDegrees(ring.offset) >= 360 - ALIGN_TOLERANCE_DEGREES;
}

// Begin a slow turn of one ring. Locked rings do not move.
export function turnRing(puzzle, index, steps, now) {
  const ring = puzzle.rings[index];
  if (!ring || ring.locked) return false;
  ring.animFrom = ring.offset;
  ring.target = ring.target + steps * STEP_DEGREES;
  ring.animStart = now;
  ring.animating = true;
  return true;
}

// Advance any ring still turning; returns the rings that just came to rest.
export function advancePuzzle(puzzle, now, rotateMs) {
  const landed = [];
  for (const ring of puzzle.rings) {
    if (!ring.animating) continue;
    const t = Math.min(1, (now - ring.animStart) / rotateMs);
    ring.offset = ring.animFrom + (ring.target - ring.animFrom) * easeInOutCubic(t);
    if (t >= 1) {
      ring.offset = ring.target;
      ring.animating = false;
      landed.push(ring);
    }
  }
  return landed;
}

// A ring that lands on the moon locks with a glow and can no longer turn.
export function settleLandedRing(ring) {
  if (ringSettled(ring) && !ring.animating) {
    ring.locked = true;
    return true;
  }
  return false;
}

export function settledCount(puzzle) {
  return puzzle.rings.filter((ring) => ring.locked).length;
}

export function puzzleSolved(puzzle) {
  return puzzle.rings.every((ring) => ring.locked);
}

// Star field for the sky behind the dial, dealt from the same seed.
export function createStarField(seed, count) {
  const rand = mulberry32(seed * 7919 + 13);
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rand(),
      y: rand() * 0.85,
      radius: 0.5 + rand() * 1.3,
      baseAlpha: 0.35 + rand() * 0.5,
      twinklePhase: rand() * Math.PI * 2,
      twinkleSpeed: 0.00012 + rand() * 0.00025,
    });
  }
  return stars;
}
