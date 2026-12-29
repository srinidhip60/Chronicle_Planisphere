import { THEME } from "../config.js";

/**
 * Generates a subtle, cached grain & brushed-ink texture on an offscreen
 * canvas to give the midnight navy sky disc an antique engraved feel.
 */
export function createPlanisphereTexture(size = 256) {
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const ctx = off.getContext("2d");

  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Faint parchment/copperplate stipple specks
  for (let i = 0; i < 650; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = rand() < 0.85 ? 0.8 : 1.3;
    const alpha = 0.015 + rand() * 0.025;
    ctx.fillStyle = rand() > 0.45
      ? `rgba(242, 213, 139, ${alpha})`
      : `rgba(239, 229, 207, ${alpha * 0.8})`;
    ctx.fillRect(x, y, r, r);
  }

  return off;
}

/**
 * Draws a subtle illuminated manuscript border and corner rosettes framing
 * the centered game area without distracting from the puzzle board.
 */
export function drawManuscriptBorder(ctx, layout, inkRatio = 1) {
  const { frameLeft, frameTop, frameSize } = layout;
  const inset = 8;
  const alphaScale = Math.max(0, Math.min(1, inkRatio));

  ctx.save();
  ctx.globalAlpha = alphaScale;

  // Outer hairline border
  ctx.strokeStyle = "rgba(212, 175, 95, 0.24)";
  ctx.lineWidth = 1;
  ctx.strokeRect(frameLeft, frameTop, frameSize, frameSize);

  // Inner fine border
  ctx.strokeStyle = "rgba(212, 175, 95, 0.14)";
  ctx.lineWidth = 0.85;
  ctx.strokeRect(
    frameLeft + inset,
    frameTop + inset,
    frameSize - inset * 2,
    frameSize - inset * 2
  );

  // Corner illuminated diamond rosettes
  const corners = [
    [frameLeft, frameTop],
    [frameLeft + frameSize, frameTop],
    [frameLeft, frameTop + frameSize],
    [frameLeft + frameSize, frameTop + frameSize],
  ];

  for (const [cx, cy] of corners) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = THEME.navyMidnight;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.strokeStyle = "rgba(242, 213, 139, 0.55)";
    ctx.lineWidth = 1;
    ctx.strokeRect(-5, -5, 10, 10);

    ctx.fillStyle = "rgba(242, 213, 139, 0.7)";
    ctx.beginPath();
    ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draws delicate antique marginalia (lunar phases, compass needles, and tiny
 * celestial flourishes) in the outer margins when screen space allows.
 */
export function drawMarginalia(ctx, layout, inkRatio = 1) {
  const { width, height, cx, cy, outerRadius, frameLeft, frameSize } = layout;
  const sideSpace = frameLeft;
  const alphaScale = Math.max(0, Math.min(1, inkRatio));

  ctx.save();
  ctx.globalAlpha = alphaScale;
  ctx.strokeStyle = "rgba(212, 175, 95, 0.22)";
  ctx.fillStyle = "rgba(242, 213, 139, 0.26)";
  ctx.lineWidth = 0.9;

  // Top & bottom subtle diamond flourishes centered along the border
  const drawDiamondMotif = (x, y) => {
    ctx.beginPath();
    ctx.moveTo(x - 24, y);
    ctx.lineTo(x - 6, y);
    ctx.moveTo(x + 6, y);
    ctx.lineTo(x + 24, y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x + 4, y);
    ctx.lineTo(x, y + 4);
    ctx.lineTo(x - 4, y);
    ctx.closePath();
    ctx.fill();
  };

  drawDiamondMotif(cx, layout.frameTop);
  drawDiamondMotif(cx, layout.frameTop + frameSize);

  // Only draw side marginalia when the viewport is wide enough to stay uncluttered
  if (sideSpace > 72) {
    const leftX = frameLeft * 0.5;
    const rightX = width - frameLeft * 0.5;

    // Lunar phase study on the left margin
    drawLunarPhaseStudy(ctx, leftX, cy);

    // Compass star & degree arc on the right margin
    drawCompassRose(ctx, rightX, cy, Math.min(26, outerRadius * 0.12));

    // Faint corner star glints
    drawFourPointStar(ctx, leftX, Math.max(46, height * 0.2), 5);
    drawFourPointStar(ctx, rightX, Math.min(height - 46, height * 0.8), 5);
  }

  ctx.restore();
}

function drawLunarPhaseStudy(ctx, x, cy) {
  const offsets = [-68, -34, 0, 34, 68];
  const r = 7;

  offsets.forEach((dy, index) => {
    const y = cy + dy;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(212, 175, 95, 0.28)";
    ctx.stroke();

    if (index === 2) {
      // Full moon
      ctx.fillStyle = "rgba(242, 213, 139, 0.32)";
      ctx.fill();
    } else if (index === 1 || index === 3) {
      // Half moon
      ctx.beginPath();
      ctx.arc(
        x,
        y,
        r,
        index === 1 ? -Math.PI / 2 : Math.PI / 2,
        index === 1 ? Math.PI / 2 : (Math.PI * 3) / 2
      );
      ctx.closePath();
      ctx.fillStyle = "rgba(242, 213, 139, 0.24)";
      ctx.fill();
    } else {
      // Crescent dot
      ctx.beginPath();
      ctx.arc(x + (index === 0 ? -2.2 : 2.2), y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(242, 213, 139, 0.2)";
      ctx.fill();
    }
  });
}

function drawCompassRose(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(212, 175, 95, 0.22)";
  ctx.stroke();

  // Four cardinal points
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.18, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.18, 0);
  ctx.closePath();
  ctx.strokeStyle = "rgba(242, 213, 139, 0.35)";
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(0, r * 0.18);
  ctx.lineTo(r, 0);
  ctx.lineTo(0, -r * 0.18);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(242, 213, 139, 0.45)";
  ctx.fill();

  ctx.restore();
}

function drawFourPointStar(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.closePath();
  ctx.fillStyle = "rgba(242, 213, 139, 0.34)";
  ctx.fill();
}
