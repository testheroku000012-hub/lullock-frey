// Boot and the one loop: the moon dial turns, the room dims, the sound quiets,
// and the session closes on three slow breaths. Screens: title, playing,
// breathing, done. Mouse: click a ring to turn it. Keyboard: Tab chooses a ring,
// Left and Right turn it. ?shot=start|play|end&seed=N stages one scene for a
// screenshot instead of starting at the title.

import { TIMING } from './config.js';
import { createAudioEngine } from './audio.js';
import { breathState, createBreath } from './breath.js';
import { advancePuzzle, createPuzzle, createStarField, puzzleSolved, settledCount, settleLandedRing, turnRing } from './puzzle.js';
import { createRenderer } from './render.js';
import { readShotParams, stageShot } from './shots.js';

const { shot, seed } = readShotParams();

const canvas = document.getElementById('game');
const titleOverlay = document.getElementById('title');
const beginButton = document.getElementById('begin');
const againButton = document.getElementById('again');
const muteButton = document.getElementById('mute');
const status = document.getElementById('status');

const audio = createAudioEngine();
const renderer = createRenderer(canvas);

const state = {
  phase: 'title',
  puzzle: createPuzzle(seed),
  stars: createStarField(seed, 150),
  dim: TIMING.dimBase,
  selected: 0,
  breath: null,
  breathView: null,
  settleAt: 0,
  playStartedAt: performance.now(),
};

function dimTarget() {
  const idle = Math.min(TIMING.idleDimMax, (performance.now() - state.playStartedAt) / 1000 * TIMING.idleDimPerSecond);
  if (state.phase === 'breathing' || state.phase === 'done') return 0.8;
  return TIMING.dimBase + idle + settledCount(state.puzzle) * TIMING.dimPerRing;
}

function announce(text) {
  status.textContent = text;
}

function beginSession() {
  audio.begin();
  state.phase = 'playing';
  state.playStartedAt = performance.now();
  titleOverlay.classList.add('hidden');
  againButton.classList.add('hidden');
  muteButton.classList.remove('hidden');
  announce('Lullock has begun. Turn the rings until every notch rests under the moon.');
  renderer.resize();
}

function beginAgain() {
  const nextSeed = (seed + Math.floor(Math.random() * 100000)) >>> 0;
  state.puzzle = createPuzzle(nextSeed);
  state.stars = createStarField(nextSeed, 150);
  state.dim = TIMING.dimBase;
  state.phase = 'playing';
  state.breath = null;
  state.breathView = null;
  state.selected = 0;
  state.playStartedAt = performance.now();
  againButton.classList.add('hidden');
  audio.setProgress(0);
  announce('A new night, a new puzzle. Turn the rings until every notch rests under the moon.');
}

function startBreathing(nowMs) {
  state.phase = 'breathing';
  state.breath = createBreath(nowMs);
  audio.setProgress(1);
  announce('The puzzle is settled. Breathe in, hold, breathe out — three slow breaths.');
}

function ringCenter() {
  const rect = canvas.getBoundingClientRect();
  const unit = Math.min(rect.width, rect.height);
  return { cx: rect.width / 2, cy: rect.height * 0.54, unit };
}

// A click picks the ring whose band the pointer lands on, then turns it.
function onPointerDown(event) {
  if (state.phase !== 'playing') return;
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const { cx, cy, unit } = ringCenter();
  const dist = Math.hypot(x - cx, y - cy);
  for (const ring of state.puzzle.rings) {
    const radius = unit * ring.radiusFrac;
    const halfWidth = Math.max(14, unit * ring.widthFrac) / 2 + 16;
    if (Math.abs(dist - radius) <= halfWidth) {
      state.selected = ring.index;
      const now = performance.now();
      if (turnRing(state.puzzle, ring.index, 1, now)) {
        audio.setProgress(settledCount(state.puzzle) / state.puzzle.rings.length);
      }
      return;
    }
  }
}

function onKeyDown(event) {
  if (event.key === 'Tab' && state.phase === 'playing') {
    event.preventDefault();
    state.selected = (state.selected + 1) % state.puzzle.rings.length;
    return;
  }
  if (state.phase !== 'playing') return;
  const now = performance.now();
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    turnRing(state.puzzle, state.selected, 1, now);
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    turnRing(state.puzzle, state.selected, -1, now);
  }
}

function frame(nowMs) {
  const landed = advancePuzzle(state.puzzle, nowMs, TIMING.rotateMs);
  for (const ring of landed) {
    if (settleLandedRing(ring)) {
      audio.chime();
      audio.setProgress(settledCount(state.puzzle) / state.puzzle.rings.length);
      announce(`A ring has settled under the moon. ${settledCount(state.puzzle)} of ${state.puzzle.rings.length} rest now.`);
      if (puzzleSolved(state.puzzle)) {
        state.settleAt = nowMs + TIMING.settlePauseMs;
      }
    }
  }
  if (state.settleAt && nowMs >= state.settleAt && state.phase === 'playing') {
    state.settleAt = 0;
    startBreathing(nowMs);
  }
  if (state.phase === 'breathing' && state.breath) {
    state.breathView = breathState(state.breath, nowMs);
    if (state.breathView.done) {
      state.phase = 'done';
      againButton.classList.remove('hidden');
      announce('Goodnight. Begin again whenever you like.');
    }
  }
  // The darkness eases toward its target a little each frame: never a jump.
  state.dim += (dimTarget() - state.dim) * TIMING.dimEase;
  renderer.render(state, nowMs);
  requestAnimationFrame(frame);
}

beginButton.addEventListener('click', beginSession);
againButton.addEventListener('click', beginAgain);
muteButton.addEventListener('click', () => {
  const muted = audio.toggleMute();
  muteButton.textContent = muted ? 'sound: off' : 'sound: on';
  muteButton.setAttribute('aria-pressed', String(muted));
});
canvas.addEventListener('pointerdown', onPointerDown);
window.addEventListener('keydown', onKeyDown);
window.addEventListener('resize', () => renderer.resize());

// Screenshot staging: skip the title, paint one fixed scene, and say so.
if (shot === 'start' || shot === 'play' || shot === 'end') {
  titleOverlay.classList.add('hidden');
  state.breathView = stageShot(state, shot);
  state.playStartedAt = performance.now();
  renderer.resize();
  renderer.render(state, performance.now());
  renderer.render(state, performance.now());
  window.__shotReady = true;
} else {
  renderer.resize();
  requestAnimationFrame(frame);
}
