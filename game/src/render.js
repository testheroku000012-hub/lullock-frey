// Drawing only: the session's state in, pixels out. The canvas paints a night
// sky, the moon at the top, and three concentric rings carrying hills, clouds
// and stars. As rings settle the scene darkens in one smooth wash and the stars
// come out; the closing breathing cue is a circle that swells and shrinks with
// the breath. Nothing here changes state; it only shows it.

import { PALETTE, RINGS } from './config.js';
import { ringAngle } from './puzzle.js';

function dialGeometry(width, height) {
  const unit = Math.min(width, height);
  return {
    cx: width / 2,
    cy: height * 0.54,
    unit,
    moonY: height * 0.54 - unit * 0.36 - unit * 0.085,
    ringRadius: (frac) => unit * frac,
    ringWidth: (frac) => Math.max(14, unit * frac),
  };
}

function drawSky(ctx, width, height) {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  // The ground the dial sits on: a quiet hill line at the bottom.
  ctx.fillStyle = PALETTE.ground;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.94);
  ctx.quadraticCurveTo(width * 0.25, height * 0.88, width * 0.5, height * 0.93);
  ctx.quadraticCurveTo(width * 0.78, height * 0.98, width, height * 0.9);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}

function drawStars(ctx, stars, width, height, nowMs, brightness) {
  for (const star of stars) {
    const twinkle = 0.7 + 0.3 * Math.sin(nowMs * star.twinkleSpeed + star.twinklePhase);
    ctx.globalAlpha = star.baseAlpha * twinkle * brightness;
    ctx.fillStyle = '#e8e4ff';
    ctx.beginPath();
    ctx.arc(star.x * width, star.y * height, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, cx, moonY, unit) {
  const glow = ctx.createRadialGradient(cx, moonY, unit * 0.01, cx, moonY, unit * 0.16);
  glow.addColorStop(0, PALETTE.moonGlow);
  glow.addColorStop(1, 'rgba(242, 212, 146, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, moonY, unit * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(cx, moonY, unit * 0.045, 0, Math.PI * 2);
  ctx.fill();
  // A soft shaft of moonlight falls from the moon onto the dial.
  const beam = ctx.createLinearGradient(cx, moonY, cx, moonY + unit * 0.5);
  beam.addColorStop(0, PALETTE.moonbeam);
  beam.addColorStop(1, 'rgba(242, 212, 146, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(cx - unit * 0.03, moonY);
  ctx.lineTo(cx + unit * 0.03, moonY);
  ctx.lineTo(cx + unit * 0.11, moonY + unit * 0.5);
  ctx.lineTo(cx - unit * 0.11, moonY + unit * 0.5);
  ctx.closePath();
  ctx.fill();
}

function drawRingPattern(ctx, ring, radius, width, cx, cy) {
  const angle = (ringAngle(ring) * Math.PI) / 180;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = ring.color;
  ctx.fillStyle = ring.color;
  for (const mark of ring.marks) {
    const x = Math.cos(mark.angle) * radius;
    const y = Math.sin(mark.angle) * radius;
    if (ring.pattern === 'hills') {
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(x, y + mark.drift * width, width * 0.34 * mark.size, Math.PI, 0);
      ctx.fill();
    } else if (ring.pattern === 'clouds') {
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.ellipse(x, y + mark.drift * width, width * 0.62 * mark.size, width * 0.26 * mark.size, mark.angle, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = 0.9;
      drawSparkle(ctx, x, y + mark.drift * width, width * 0.22 * mark.size);
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawSparkle(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.fill();
}

function drawRingBand(ctx, ring, radius, width, cx, cy) {
  // The band itself.
  ctx.strokeStyle = ring.color;
  ctx.globalAlpha = ring.locked ? 0.95 : 0.75;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  drawRingPattern(ctx, ring, radius, width, cx, cy);

  // The moon gate: a small golden tick fixed at twelve o'clock on the band,
  // marking where the notch belongs. It never moves, so the goal is always
  // visible, even in a still screenshot.
  ctx.fillStyle = PALETTE.notch;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(cx, cy - radius, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// Painted after the dimming wash, so the notch, the glow of a settled ring and
// the chosen ring's outline shine through the dark like the stars do.
function drawRingAccents(ctx, ring, radius, width, cx, cy, selected) {
  // The notch: a small golden crescent on the band, at the ring's own zero.
  const angle = (ringAngle(ring) * Math.PI) / 180 - Math.PI / 2;
  const nx = cx + Math.cos(angle) * radius;
  const ny = cy + Math.sin(angle) * radius;
  ctx.save();
  ctx.translate(nx, ny);
  ctx.rotate(angle + Math.PI / 2);
  ctx.fillStyle = PALETTE.notch;
  ctx.shadowColor = PALETTE.notch;
  ctx.shadowBlur = ring.locked ? 18 : 6;
  ctx.beginPath();
  ctx.moveTo(0, -width * 0.42);
  ctx.quadraticCurveTo(width * 0.3, 0, 0, width * 0.42);
  ctx.quadraticCurveTo(-width * 0.3, 0, 0, -width * 0.42);
  ctx.fill();
  ctx.restore();

  // A settled ring keeps a soft golden glow; the chosen ring a faint outline.
  if (ring.locked) {
    ctx.strokeStyle = PALETTE.lockedGlow;
    ctx.lineWidth = width + 10;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  } else if (selected) {
    ctx.strokeStyle = PALETTE.selected;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, radius + width / 2 + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// When rings settle, their stars join into one quiet constellation under the moon.
function drawConstellation(ctx, puzzle, cx, cy, unit, settled) {
  if (settled === 0) return;
  const alpha = 0.12 + 0.2 * settled;
  ctx.strokeStyle = `rgba(242, 212, 146, ${alpha})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const top = cy - unit * RINGS[0].radiusFrac;
  ctx.moveTo(cx, cy - unit * 0.45);
  ctx.lineTo(cx - unit * 0.02, top + unit * 0.02);
  ctx.lineTo(cx + unit * 0.015, cy - unit * 0.265);
  ctx.lineTo(cx - unit * 0.01, cy - unit * 0.17);
  ctx.lineTo(cx, cy - unit * 0.05);
  ctx.stroke();
  ctx.fillStyle = `rgba(242, 212, 146, ${Math.min(0.9, alpha + 0.25)})`;
  for (const [x, y] of [
    [cx, cy - unit * 0.45],
    [cx - unit * 0.02, top + unit * 0.02],
    [cx + unit * 0.015, cy - unit * 0.265],
    [cx - unit * 0.01, cy - unit * 0.17],
    [cx, cy - unit * 0.05],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHint(ctx, width, height, phase, settled, total) {
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.faintText;
  ctx.font = `15px Georgia, 'Times New Roman', serif`;
  if (phase === 'playing') {
    const remaining = total - settled;
    const line = remaining === 0
      ? 'the night is settled…'
      : remaining === 1
        ? 'one ring still turning — click a ring, or use ← → and Tab'
        : `${remaining} rings still turning — click a ring, or use ← → and Tab`;
    ctx.fillText(line, width / 2, height - 28);
    // Three small dots: one lit per settled ring.
    for (let i = 0; i < total; i++) {
      ctx.beginPath();
      ctx.arc(width / 2 + (i - 1) * 22, height - 52, 4, 0, Math.PI * 2);
      ctx.fillStyle = i < settled ? PALETTE.notch : 'rgba(143, 136, 184, 0.5)';
      ctx.fill();
    }
  }
}

// The breathing cue: a circle that swells with the in-breath and shrinks with
// the out-breath, the words underneath, and the count of breaths still to come.
function drawBreath(ctx, width, height, breath, nowMs) {
  const cx = width / 2;
  const cy = height * 0.46;
  const unit = Math.min(width, height);
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, unit * 0.3);
  halo.addColorStop(0, 'rgba(184, 174, 224, 0.10)');
  halo.addColorStop(1, 'rgba(184, 174, 224, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, unit * 0.3, 0, Math.PI * 2);
  ctx.fill();

  const radius = unit * (0.10 + 0.15 * breath.fullness);
  ctx.strokeStyle = 'rgba(207, 200, 236, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(207, 200, 236, 0.12)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.softText;
  ctx.font = `italic 30px Georgia, 'Times New Roman', serif`;
  ctx.fillText(breath.text, cx, cy + unit * 0.24);
  if (!breath.done) {
    ctx.fillStyle = PALETTE.faintText;
    ctx.font = `15px Georgia, 'Times New Roman', serif`;
    ctx.fillText(`breath ${breath.cycle + 1} of 3`, cx, cy + unit * 0.24 + 30);
  }
  void nowMs;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // state: { phase, puzzle, stars, dim, selected, breath }
  function render(state, nowMs) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.floor(width * Math.min(2, window.devicePixelRatio || 1))) resize();
    const geo = dialGeometry(width, height);
    const settled = state.puzzle.rings.filter((ring) => ring.locked).length;

    drawSky(ctx, width, height);
    drawMoon(ctx, geo.cx, geo.moonY, geo.unit);

    // The dial, unless the breathing cue has taken the whole screen.
    if (state.phase !== 'breathing' && state.phase !== 'done') {
      for (const ring of state.puzzle.rings) {
        drawRingBand(
          ctx, ring,
          geo.ringRadius(ring.radiusFrac), geo.ringWidth(ring.widthFrac),
          geo.cx, geo.cy,
        );
      }
    }

    // The dimming wash: one smooth layer, never a jump. The stars, the moon's
    // glow, the notches and the constellation are painted after it, so they
    // seem to come out as the room gets darker.
    if (state.dim > 0.001) {
      ctx.fillStyle = PALETTE.dim;
      ctx.globalAlpha = Math.min(0.85, state.dim);
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }
    const starBrightness = 0.5 + state.dim * 0.9;
    drawStars(ctx, state.stars, width, height, nowMs, starBrightness);
    // The moon keeps a little of its light through the dark.
    ctx.globalAlpha = 0.35 + 0.65 * (1 - state.dim);
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(geo.cx, geo.moonY, geo.unit * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (state.phase !== 'breathing' && state.phase !== 'done') {
      for (const ring of state.puzzle.rings) {
        drawRingAccents(
          ctx, ring,
          geo.ringRadius(ring.radiusFrac), geo.ringWidth(ring.widthFrac),
          geo.cx, geo.cy, state.selected === ring.index,
        );
      }
      drawConstellation(ctx, state.puzzle, geo.cx, geo.cy, geo.unit, settled);
    }

    // The name, small in the corner, so a still frame says what game this is.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(207, 200, 236, 0.55)';
    ctx.font = `italic 22px Georgia, 'Times New Roman', serif`;
    ctx.fillText('Lullock', 28, 44);

    if (state.phase === 'breathing' || state.phase === 'done') {
      drawBreath(ctx, width, height, state.breathView, nowMs);
    } else {
      drawHint(ctx, width, height, state.phase, settled, state.puzzle.rings.length);
    }
  }

  return { render, resize };
}
