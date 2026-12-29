import { THEME } from "../config.js";
import { sound } from "../audio/sound.js";

const STEP_RADIANS = Math.PI / 4; // Exact 45-degree rotation per toggle

export const MIRROR_ANCHORS = [
  { id: "NW", dx: -1, dy: -1, label: "NW" },
  { id: "NE", dx: 1, dy: -1, label: "NE" },
  { id: "SE", dx: 1, dy: 1, label: "SE" },
  { id: "SW", dx: -1, dy: 1, label: "SW" },
];

export function createInitialMirrors(onlyIds = null) {
  const list = onlyIds
    ? MIRROR_ANCHORS.filter((a) => onlyIds.includes(a.id))
    : MIRROR_ANCHORS;
  return list.map((anchor) => ({
    ...anchor,
    angle: 0,
    targetAngle: 0,
    isOn: false,
    switchProgress: 0,
    pulse: 0,
  }));
}

function getMirrorPosition(layout, mirror) {
  const offset = layout.outerRadius * 0.94;
  const x = layout.cx + mirror.dx * offset;
  const y = layout.cy + mirror.dy * offset;
  const radius = Math.max(18, layout.outerRadius * 0.115);

  // Mechanical switch mounted alongside the mirror housing
  const switchX = x + mirror.dx * (radius + 18);
  const switchY = y;

  return { x, y, radius, switchX, switchY };
}

export function getMirrorAtPoint(layout, mirrors, x, y) {
  for (const mirror of mirrors) {
    const pos = getMirrorPosition(layout, mirror);
    const hitMirror = Math.hypot(x - pos.x, y - pos.y) <= pos.radius + 8;
    const hitSwitch = Math.hypot(x - pos.switchX, y - pos.switchY) <= 18;
    if (hitMirror || hitSwitch) {
      return mirror;
    }
  }
  return null;
}

/**
 * Toggles a mirror panel's switch and rotates it by exactly 45 degrees.
 */
export function attachMirrorInput(canvas, renderer, state) {
  canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const mirror = getMirrorAtPoint(renderer.layout, state.mirrors, x, y);
    if (!mirror) return;

    mirror.isOn = !mirror.isOn;
    mirror.targetAngle += STEP_RADIANS;
    mirror.pulse = 1;
    sound.playSwitchToggle();
  });
}

export function updateMirrors(state, deltaSeconds) {
  const angleEase = 1 - Math.exp(-12 * deltaSeconds);
  const switchEase = 1 - Math.exp(-16 * deltaSeconds);

  for (const mirror of state.mirrors) {
    const diff = mirror.targetAngle - mirror.angle;
    if (Math.abs(diff) > 0.0005) {
      mirror.angle += diff * angleEase;
    } else {
      mirror.angle = mirror.targetAngle;
    }

    const switchTarget = mirror.isOn ? 1 : 0;
    const sDiff = switchTarget - mirror.switchProgress;
    if (Math.abs(sDiff) > 0.002) {
      mirror.switchProgress += sDiff * switchEase;
    } else {
      mirror.switchProgress = switchTarget;
    }

    if (mirror.pulse > 0) {
      mirror.pulse = Math.max(0, mirror.pulse - deltaSeconds * 2.2);
    }
  }
}

export function drawMirrorPanels(ctx, layout, state) {
  const { cx, cy, outerRadius } = layout;

  for (const mirror of state.mirrors) {
    const pos = getMirrorPosition(layout, mirror);

    // Subtle brass conduit connecting the mirror mount to the planisphere bezel
    const edgeAngle = Math.atan2(pos.y - cy, pos.x - cx);
    const edgeX = cx + Math.cos(edgeAngle) * outerRadius;
    const edgeY = cy + Math.sin(edgeAngle) * outerRadius;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(edgeX, edgeY);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = mirror.pulse > 0
      ? `rgba(242, 213, 139, ${0.4 + mirror.pulse * 0.5})`
      : "rgba(212, 175, 95, 0.3)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Circular brass mirror housing
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, pos.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(11, 20, 38, 0.9)";
    ctx.fill();
    ctx.strokeStyle =
      mirror.isOn || mirror.pulse > 0.05
        ? THEME.goldBright
        : THEME.goldCelestial;
    ctx.lineWidth = mirror.pulse > 0.05 ? 2.2 : 1.4;
    ctx.stroke();

    // Rotating mirror glass bar inside the housing
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(mirror.angle);

    const barHalf = pos.radius * 0.72;
    const barThick = Math.max(4, pos.radius * 0.2);

    ctx.fillStyle = mirror.isOn ? THEME.goldBright : "rgba(212, 175, 95, 0.72)";
    ctx.fillRect(-barHalf, -barThick / 2, barHalf * 2, barThick);

    // Crisp reflective silver-gold highlight line
    ctx.beginPath();
    ctx.moveTo(-barHalf + 2, -barThick * 0.2);
    ctx.lineTo(barHalf - 2, -barThick * 0.2);
    ctx.strokeStyle = "rgba(255, 248, 224, 0.85)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    // Degree readout below/above the housing
    const labelY = pos.y + (mirror.dy < 0 ? -pos.radius - 8 : pos.radius + 8);
    const deg = Math.round(((mirror.targetAngle * 180) / Math.PI) % 360);

    ctx.font = `500 10px ${THEME.fontMono}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = mirror.isOn ? THEME.goldBright : THEME.parchmentSoft;
    ctx.fillText(`${mirror.label} ${deg}°`, pos.x, labelY);

    // Connected mechanical toggle switch
    drawMechanicalSwitch(ctx, pos, mirror);

    ctx.restore();
  }
}

function drawMechanicalSwitch(ctx, pos, mirror) {
  const { switchX, switchY } = pos;
  const p = mirror.switchProgress;

  // Brass linkage rod from mirror housing to switch
  ctx.beginPath();
  ctx.moveTo(pos.x + mirror.dx * pos.radius, pos.y);
  ctx.lineTo(switchX, switchY);
  ctx.strokeStyle =
    p > 0.5 ? "rgba(242, 213, 139, 0.72)" : "rgba(212, 175, 95, 0.32)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Switch track pill
  const trackW = 14;
  const trackH = 26;
  ctx.save();
  ctx.translate(switchX, switchY);

  ctx.beginPath();
  ctx.roundRect(-trackW / 2, -trackH / 2, trackW, trackH, 7);
  ctx.fillStyle = "rgba(6, 11, 22, 0.92)";
  ctx.fill();
  ctx.strokeStyle = p > 0.5 ? THEME.goldBright : "rgba(212, 175, 95, 0.45)";
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Sliding brass knob (bottom = inactive, top = active)
  const knobY = 6 - p * 12;
  ctx.beginPath();
  ctx.arc(0, knobY, 4.6, 0, Math.PI * 2);
  ctx.fillStyle = p > 0.5 ? THEME.goldBright : THEME.goldAntique;
  ctx.fill();

  if (p > 0.2) {
    ctx.beginPath();
    ctx.arc(0, knobY, 7, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(242, 213, 139, ${p * 0.25})`;
    ctx.fill();
  }

  ctx.restore();
}
