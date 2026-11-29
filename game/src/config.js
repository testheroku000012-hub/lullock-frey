// Lullock configuration: one place for every number that shapes the session's
// pace, palette and sound, so tuning the calm never means hunting through code.

export const PALETTE = {
  skyTop: '#191a38',
  skyMid: '#23244d',
  skyLow: '#2f2a5c',
  ground: '#0b0c22',
  moon: '#f2d492',
  moonGlow: 'rgba(242, 212, 146, 0.55)',
  moonbeam: 'rgba(242, 212, 146, 0.10)',
  lavender: '#b8aee0',
  softText: '#cfc8ec',
  faintText: '#a49cc8',
  ringOuter: '#6a5ea6',
  ringMiddle: '#8a7fc0',
  ringInner: '#a99bd8',
  notch: '#f2d492',
  lockedGlow: 'rgba(242, 212, 146, 0.35)',
  selected: 'rgba(184, 174, 224, 0.5)',
  dim: 'rgba(5, 6, 20, 1)',
};

export const TIMING = {
  // One turn of a ring: slow enough to feel unhurried, never a snap.
  rotateMs: 800,
  // How fast the darkness catches up to its target (per frame ease factor).
  dimEase: 0.012,
  // Slow dimming that creeps in just from sitting with the puzzle.
  idleDimPerSecond: 0.0006,
  idleDimMax: 0.08,
  // Darkness each settled ring adds.
  dimPerRing: 0.25,
  // Base darkness at the start of a session.
  dimBase: 0.04,
  // Pause after the third ring settles before the breathing cue begins.
  settlePauseMs: 1200,
};

export const AUDIO = {
  // Master gain: full at the start, barely a whisper by the end.
  gainStart: 0.15,
  gainEnd: 0.03,
  droneFreqs: [55, 82.5],
  droneGains: [0.05, 0.035],
  droneFilterHz: 240,
  nightNoiseGain: 0.014,
  nightNoiseFilterHz: 320,
  chimeFreqs: [523.25, 783.99],
  chimeGains: [0.055, 0.028],
  chimeDecaySeconds: 4,
};

export const BREATH = {
  inMs: 4000,
  holdMs: 2000,
  outMs: 6000,
  cycles: 3,
};

export const RINGS = [
  { name: 'hills', pattern: 'hills', color: PALETTE.ringOuter, radiusFrac: 0.36, widthFrac: 0.052 },
  { name: 'clouds', pattern: 'clouds', color: PALETTE.ringMiddle, radiusFrac: 0.265, widthFrac: 0.052 },
  { name: 'stars', pattern: 'stars', color: PALETTE.ringInner, radiusFrac: 0.17, widthFrac: 0.052 },
];

// A ring turns in fixed steps; the notch rests at the top (angle 0) when settled.
export const STEP_DEGREES = 30;
export const ALIGN_TOLERANCE_DEGREES = 0.5;
