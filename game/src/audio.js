// Lullock's sound, all synthesised with WebAudio: a low drone, filtered night
// noise and a soft bell when a ring settles. No audio files, no network. The
// sound starts only after the player presses Begin, and the master gain falls
// from a murmur to a whisper as the puzzle settles.

import { AUDIO } from './config.js';

export function createAudioEngine() {
  let ctx = null;
  let master = null;
  let muted = false;
  let started = false;

  function buildGraph() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // The drone: two low sines through a gentle low-pass, barely there.
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = AUDIO.droneFilterHz;
    droneFilter.connect(master);
    AUDIO.droneFreqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.value = AUDIO.droneGains[i];
      osc.connect(gain);
      gain.connect(droneFilter);
      osc.start();
    });

    // Night noise: looped white noise through a slow-wandering band-pass.
    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = AUDIO.nightNoiseFilterHz;
    band.Q.value = 0.6;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = AUDIO.nightNoiseGain;
    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(master);
    noise.start();
    // The filter wanders slowly, like wind moving through leaves.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 120;
    lfo.connect(lfoGain);
    lfoGain.connect(band.frequency);
    lfo.start();
  }

  // Called from the Begin button: the only place sound is allowed to start.
  function begin() {
    if (!ctx) buildGraph();
    if (ctx.state === 'suspended') void ctx.resume();
    started = true;
    setProgress(0);
  }

  // progress is 0..1 (settled rings over all rings): the room gets quieter.
  function setProgress(progress) {
    if (!ctx || !started) return;
    const target = muted
      ? 0
      : AUDIO.gainStart + (AUDIO.gainEnd - AUDIO.gainStart) * progress;
    master.gain.setTargetAtTime(target, ctx.currentTime, 2.0);
  }

  // One soft bell when a ring settles: two sines fading over four seconds.
  function chime() {
    if (!ctx || !started || muted) return;
    const now = ctx.currentTime;
    AUDIO.chimeFreqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(AUDIO.chimeGains[i], now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + AUDIO.chimeDecaySeconds);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + AUDIO.chimeDecaySeconds + 0.1);
    });
  }

  function toggleMute() {
    muted = !muted;
    if (ctx && started) {
      master.gain.setTargetAtTime(muted ? 0 : AUDIO.gainStart, ctx.currentTime, 0.8);
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function isStarted() {
    return started;
  }

  return { begin, setProgress, chime, toggleMute, isMuted, isStarted };
}
