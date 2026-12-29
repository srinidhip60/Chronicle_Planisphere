import { THEME } from "../config.js";
import { sound } from "../audio/sound.js";

/**
 * Multi-layer star-wheel definitions. Each ring rotates independently and
 * carries golden celestial glyphs and engraved notch marks.
 */
export const STAR_WHEEL_LAYERS = [
  {
    id: "outer",
    innerFactor: 0.68,
    outerFactor: 0.86,
    symbols: ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"],
    tickCount: 48,
    direction: 1,
  },
  {
    id: "middle",
    innerFactor: 0.44,
    outerFactor: 0.64,
    symbols: ["☉", "☽", "☿", "♀", "♂", "♃", "♄", "✦"],
    tickCount: 32,
    direction: -1,
  },
  {
    id: "inner",
    innerFactor: 0.2,
    outerFactor: 0.4,
    symbols: ["✧", "✶", "◇", "✶", "✧", "◇"],
    tickCount: 24,
    direction: 1,
  },
];

/**
 * Returns the ring layer id at canvas coordinates (x, y), or null if outside.
 */
export function getRingAtPoint(layout, x, y, activeLayerIds = null) {
  const dx = x - layout.cx;
  const dy = y - layout.cy;
  const dist = Math.hypot(dx, dy);

  for (const layer of STAR_WHEEL_LAYERS) {
    if (activeLayerIds && !activeLayerIds.includes(layer.id)) continue;
    const rMin = layout.innerRadius * layer.innerFactor;
    const rMax = layout.innerRadius * layer.outerFactor;
    if (dist >= rMin && dist <= rMax) {
      return layer.id;
    }
  }
  return null;
}

/**
 * Attaches pointer drag & hover interactivity to the canvas so players can
 * grab and spin each concentric star-wheel ring directly.
 */
export function attachStarWheelInput(canvas, renderer, state) {
  let dragAngle = 0;

  const getPointerPos = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const getAngleFromCenter = (x, y) =>
    Math.atan2(y - renderer.layout.cy, x - renderer.layout.cx);

  canvas.addEventListener("pointerdown", (event) => {
    const { x, y } = getPointerPos(event);
    const ringId = getRingAtPoint(renderer.layout, x, y, state.activeLayerIds);
    if (!ringId) return;

    state.activeRing = ringId;
    state.targetRingAngles[ringId] = state.ringAngles[ringId];
    state.rotationDirection = null;
    dragAngle = getAngleFromCenter(x, y);
    canvas.setPointerCapture?.(event.pointerId);
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove", (event) => {
    const { x, y } = getPointerPos(event);

    if (state.activeRing) {
      const currentAngle = getAngleFromCenter(x, y);
      let delta = currentAngle - dragAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;

      if (Math.abs(delta) > 0.0005) {
        state.rotationDirection = delta > 0 ? "CW" : "CCW";
      }

      state.ringAngles[state.activeRing] += delta;
      state.targetRingAngles[state.activeRing] = state.ringAngles[state.activeRing];
      dragAngle = currentAngle;
      return;
    }

    const hovered = getRingAtPoint(renderer.layout, x, y, state.activeLayerIds);
    state.hoveredRing = hovered;
    canvas.style.cursor = hovered ? "grab" : "default";
  });

  const endDrag = () => {
    const ringId = state.activeRing;
    if (!ringId) return;

    const layer = STAR_WHEEL_LAYERS.find((l) => l.id === ringId);
    if (layer) {
      const step = (Math.PI * 2) / layer.symbols.length;
      state.targetRingAngles[ringId] =
        Math.round(state.ringAngles[ringId] / step) * step;
      state.snapFlash[ringId] = 1;
      sound.playWheelSnap();
    }

    state.activeRing = null;
    state.rotationDirection = null;
    canvas.style.cursor = state.hoveredRing ? "grab" : "default";
  };

  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("pointerleave", () => {
    if (!state.activeRing) {
      state.hoveredRing = null;
      canvas.style.cursor = "default";
    }
  });
}

/**
 * Smoothly eases each non-dragged ring toward its nearest snapped symbol
 * detent and decays snap-flash feedback over time.
 */
export function updateStarWheel(state, deltaSeconds) {
  const ease = 1 - Math.exp(-14 * deltaSeconds);

  for (const layer of STAR_WHEEL_LAYERS) {
    const id = layer.id;
    if (state.activeRing !== id) {
      const current = state.ringAngles[id];
      const target = state.targetRingAngles[id];
      const diff = target - current;
      if (Math.abs(diff) > 0.0004) {
        state.ringAngles[id] = current + diff * ease;
      } else {
        state.ringAngles[id] = target;
      }
    }

    if (state.snapFlash[id] > 0) {
      state.snapFlash[id] = Math.max(0, state.snapFlash[id] - deltaSeconds * 2.4);
    }
  }
}

/**
 * Draws the three concentric rotating brass/gold star-wheel rings with
 * engraved ticks, celestial symbols, and hover/active/snap highlights.
 */
export function drawStarWheelLayers(ctx, layout, state) {
  const { innerRadius } = layout;

  for (const layer of STAR_WHEEL_LAYERS) {
    if (state.activeLayerIds && !state.activeLayerIds.includes(layer.id)) {
      continue;
    }
    const rIn = innerRadius * layer.innerFactor;
    const rOut = innerRadius * layer.outerFactor;
    const rMid = (rIn + rOut) / 2;
    const angleOffset = state.ringAngles[layer.id] || 0;
    const isActive = state.activeRing === layer.id;
    const isHovered = state.hoveredRing === layer.id;
    const flash = state.snapFlash[layer.id] || 0;

    ctx.save();
    ctx.rotate(angleOffset);

    // Subtle translucent brass band fill with snap flash pulse
    ctx.beginPath();
    ctx.arc(0, 0, rOut, 0, Math.PI * 2);
    ctx.arc(0, 0, rIn, 0, Math.PI * 2, true);
    ctx.closePath();

    if (isActive) {
      ctx.fillStyle = "rgba(242, 213, 139, 0.18)";
    } else if (flash > 0.01) {
      ctx.fillStyle = `rgba(242, 213, 139, ${0.08 + flash * 0.16})`;
    } else if (isHovered) {
      ctx.fillStyle = "rgba(212, 175, 95, 0.1)";
    } else {
      ctx.fillStyle = "rgba(17, 31, 56, 0.22)";
    }
    ctx.fill();

    // Inner & outer engraved borders
    ctx.beginPath();
    ctx.arc(0, 0, rOut, 0, Math.PI * 2);
    ctx.strokeStyle = isActive
      ? THEME.goldBright
      : isHovered
        ? THEME.goldCelestial
        : "rgba(212, 175, 95, 0.42)";
    ctx.lineWidth = isActive ? 2 : isHovered ? 1.5 : 1.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, rIn, 0, Math.PI * 2);
    ctx.strokeStyle = isActive
      ? THEME.goldBright
      : isHovered
        ? THEME.goldCelestial
        : "rgba(212, 175, 95, 0.34)";
    ctx.lineWidth = isActive ? 1.6 : 1;
    ctx.stroke();

    // Engraved degree ticks along the outer edge of each ring
    for (let i = 0; i < layer.tickCount; i += 1) {
      const a = (i / layer.tickCount) * Math.PI * 2;
      const isMajor = i % 4 === 0;
      const tickLen = isMajor ? (rOut - rIn) * 0.22 : (rOut - rIn) * 0.12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
      ctx.lineTo(Math.cos(a) * (rOut - tickLen), Math.sin(a) * (rOut - tickLen));
      ctx.strokeStyle = isMajor
        ? "rgba(242, 213, 139, 0.62)"
        : "rgba(212, 175, 95, 0.28)";
      ctx.lineWidth = isMajor ? 1.1 : 0.75;
      ctx.stroke();
    }

    // Golden celestial glyphs
    const glyphSize = Math.max(10, Math.round((rOut - rIn) * 0.44));
    ctx.font = `500 ${glyphSize}px ${THEME.fontDisplay}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isActive || isHovered ? THEME.goldBright : THEME.goldCelestial;

    const count = layer.symbols.length;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.translate(Math.cos(a) * rMid, Math.sin(a) * rMid);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(layer.symbols[i], 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }
}

/**
 * Draws the ornate central astrolabe hub with a brass boss, cardinal needle
 * points, and glowing celestial core.
 */
export function drawCentralHub(ctx, layout) {
  const { cx, cy, innerRadius } = layout;
  const hubRadius = Math.max(16, innerRadius * 0.11);

  ctx.save();
  ctx.translate(cx, cy);

  // Subtle drop shadow under hub
  ctx.beginPath();
  ctx.arc(0, 0, hubRadius + 4, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(2, 5, 12, 0.55)";
  ctx.fill();

  // Four-point antique pointer star
  ctx.beginPath();
  const spike = hubRadius * 1.48;
  const waist = hubRadius * 0.34;
  ctx.moveTo(0, -spike);
  ctx.lineTo(waist, -waist);
  ctx.lineTo(spike, 0);
  ctx.lineTo(waist, waist);
  ctx.lineTo(0, spike);
  ctx.lineTo(-waist, waist);
  ctx.lineTo(-spike, 0);
  ctx.lineTo(-waist, -waist);
  ctx.closePath();
  ctx.fillStyle = THEME.goldAntique;
  ctx.fill();
  ctx.strokeStyle = THEME.goldBright;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Outer brass bezel of the hub
  const brassGrad = ctx.createRadialGradient(
    -hubRadius * 0.25,
    -hubRadius * 0.25,
    2,
    0,
    0,
    hubRadius
  );
  brassGrad.addColorStop(0, THEME.goldBright);
  brassGrad.addColorStop(0.55, THEME.goldCelestial);
  brassGrad.addColorStop(1, THEME.goldAntique);

  ctx.beginPath();
  ctx.arc(0, 0, hubRadius, 0, Math.PI * 2);
  ctx.fillStyle = brassGrad;
  ctx.fill();
  ctx.strokeStyle = THEME.navyAbyss;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Inner midnight navy jewel core
  ctx.beginPath();
  ctx.arc(0, 0, hubRadius * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = THEME.navyMidnight;
  ctx.fill();
  ctx.strokeStyle = THEME.goldBright;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Central luminous star dot
  ctx.beginPath();
  ctx.arc(0, 0, hubRadius * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = THEME.goldBright;
  ctx.fill();

  ctx.restore();
}
