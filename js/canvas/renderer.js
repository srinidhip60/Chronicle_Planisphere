import { PLANISPHERE_DEFAULTS, ROMAN_HOURS, THEME } from "../config.js";
import { CONSTELLATIONS, createStarfield } from "../data/celestialData.js";
import { computeBoardLayout } from "./board.js";
import {
  createPlanisphereTexture,
  drawManuscriptBorder,
  drawMarginalia,
} from "./ornaments.js";
import { drawCentralHub, drawStarWheelLayers, STAR_WHEEL_LAYERS } from "./starWheel.js";
import { drawMirrorPanels } from "./mirrors.js";

function normalizeAngle(angle) {
  const full = Math.PI * 2;
  return ((angle % full) + full) % full;
}

export function updateConstellationAlignments(state, deltaSeconds) {
  if (!state.constellationReveal) {
    state.constellationReveal = {};
  }

  for (const constellation of CONSTELLATIONS) {
    let aligned = true;
    for (const layer of STAR_WHEEL_LAYERS) {
      const targetStep = constellation.targetSteps[layer.id];
      const stepSize = (Math.PI * 2) / layer.symbols.length;
      const targetAngle = normalizeAngle(targetStep * stepSize);
      const currentAngle = normalizeAngle(state.ringAngles[layer.id] || 0);
      let diff = Math.abs(currentAngle - targetAngle);
      diff = Math.min(diff, Math.PI * 2 - diff);
      if (diff > 0.14) {
        aligned = false;
        break;
      }
    }

    const prev = state.constellationReveal[constellation.id] || 0;
    const goal = aligned ? 1 : 0;
    const rate = aligned ? 2.4 : 1.6;
    state.constellationReveal[constellation.id] =
      prev + (goal - prev) * Math.min(1, deltaSeconds * rate);
  }
}

export class PlanisphereRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.stars = createStarfield(PLANISPHERE_DEFAULTS.starCount);
    this.texture = createPlanisphereTexture(256);
    this.texturePattern = null;
    this.layout = computeBoardLayout(1, 1);
    this.dpr = 1;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);

    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.layout = computeBoardLayout(width, height);
  }

  /**
   * Main frame render entrypoint called from the requestAnimationFrame loop.
   */
  render(state, elapsedSeconds) {
    const { ctx, layout } = this;
    ctx.clearRect(0, 0, layout.width, layout.height);

    const inkRatio = state.inkMaxSeconds
      ? Math.max(0, state.inkRemaining / state.inkMaxSeconds)
      : 1;

    this.drawBackground(layout);
    drawManuscriptBorder(ctx, layout, inkRatio);
    drawMarginalia(ctx, layout, inkRatio);
    this.drawGameAreaFrame(layout);
    this.drawSkyDisc(layout);
    this.drawOuterBezel(layout);

    // Clipped rotating celestial sphere & centered puzzle board
    ctx.save();
    ctx.translate(layout.cx, layout.cy);
    ctx.beginPath();
    ctx.arc(0, 0, layout.innerRadius, 0, Math.PI * 2);
    ctx.clip();

    ctx.rotate(state.rotation);

    if (state.showGrid) {
      this.drawGraticule(layout.innerRadius);
    }

    drawStarWheelLayers(ctx, layout, state);
    this.drawStars(layout.innerRadius, elapsedSeconds);

    if (state.showConstellations) {
      this.drawConstellations(layout.innerRadius, state);
    }

    ctx.restore();

    this.drawHorizonRing(layout);
    this.drawAlignmentIndex(layout, state);
    drawMirrorPanels(ctx, layout, state);
    this.drawCelestialPortal(layout, state, elapsedSeconds);
    drawCentralHub(ctx, layout);
  }

  drawBackground(layout) {
    const { ctx } = this;
    const glow = ctx.createRadialGradient(
      layout.cx,
      layout.cy,
      layout.outerRadius * 0.25,
      layout.cx,
      layout.cy,
      Math.max(layout.width, layout.height) * 0.65
    );
    glow.addColorStop(0, "rgba(28, 47, 79, 0.34)");
    glow.addColorStop(0.55, "rgba(11, 20, 38, 0.22)");
    glow.addColorStop(1, "rgba(6, 11, 22, 0.55)");

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, layout.width, layout.height);
  }

  drawGameAreaFrame(layout) {
    const { ctx } = this;
    const { frameLeft, frameTop, frameSize } = layout;
    const corner = Math.max(14, frameSize * 0.045);

    ctx.save();
    ctx.strokeStyle = "rgba(212, 175, 95, 0.28)";
    ctx.lineWidth = 1.25;

    // Subtle brass corner brackets marking the centered game area
    const corners = [
      [frameLeft, frameTop, 1, 1],
      [frameLeft + frameSize, frameTop, -1, 1],
      [frameLeft, frameTop + frameSize, 1, -1],
      [frameLeft + frameSize, frameTop + frameSize, -1, -1],
    ];

    ctx.beginPath();
    for (const [x, y, dx, dy] of corners) {
      ctx.moveTo(x + dx * corner, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * corner);
    }
    ctx.stroke();
    ctx.restore();
  }

  drawSkyDisc(layout) {
    const { ctx } = this;
    const { cx, cy, outerRadius } = layout;
    const grad = ctx.createRadialGradient(
      cx,
      cy - outerRadius * 0.12,
      outerRadius * 0.08,
      cx,
      cy,
      outerRadius
    );
    grad.addColorStop(0, THEME.navySlate);
    grad.addColorStop(0.55, THEME.navyMidnight);
    grad.addColorStop(1, THEME.navyAbyss);

    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle procedural copperplate/parchment grain overlay
    if (!this.texturePattern && this.texture) {
      this.texturePattern = ctx.createPattern(this.texture, "repeat");
    }
    if (this.texturePattern) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = this.texturePattern;
      ctx.fillRect(
        cx - outerRadius,
        cy - outerRadius,
        outerRadius * 2,
        outerRadius * 2
      );
      ctx.restore();
    }
  }

  drawOuterBezel(layout) {
    const { ctx } = this;
    const { cx, cy, outerRadius, innerRadius } = layout;

    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
    ctx.strokeStyle = THEME.goldCelestial;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, innerRadius, 0, Math.PI * 2);
    ctx.strokeStyle = THEME.goldAntique;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    const ticks = PLANISPHERE_DEFAULTS.tickCount;
    for (let i = 0; i < ticks; i += 1) {
      const angle = (i / ticks) * Math.PI * 2 - Math.PI / 2;
      const isMajor = i % 6 === 0;
      const isMid = i % 3 === 0;
      const tickLen = isMajor
        ? outerRadius * 0.04
        : isMid
          ? outerRadius * 0.025
          : outerRadius * 0.015;

      ctx.beginPath();
      ctx.moveTo(
        cx + Math.cos(angle) * innerRadius,
        cy + Math.sin(angle) * innerRadius
      );
      ctx.lineTo(
        cx + Math.cos(angle) * (innerRadius + tickLen),
        cy + Math.sin(angle) * (innerRadius + tickLen)
      );
      ctx.strokeStyle = isMajor ? THEME.goldBright : THEME.goldCelestial;
      ctx.lineWidth = isMajor ? 1.4 : 0.85;
      ctx.stroke();
    }

    ctx.font = `600 ${Math.max(10, Math.round(outerRadius * 0.048))}px ${THEME.fontDisplay}`;
    ctx.fillStyle = THEME.goldBright;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ROMAN_HOURS.forEach((numeral, index) => {
      const angle = (index / ROMAN_HOURS.length) * Math.PI * 2 - Math.PI / 2;
      const labelRadius = outerRadius * 0.962;

      ctx.save();
      ctx.translate(
        cx + Math.cos(angle) * labelRadius,
        cy + Math.sin(angle) * labelRadius
      );
      ctx.rotate(angle + Math.PI / 2);
      ctx.fillText(numeral, 0, 0);
      ctx.restore();
    });
  }

  drawGraticule(radius) {
    const { ctx } = this;

    for (let i = 1; i <= PLANISPHERE_DEFAULTS.ringCount; i += 1) {
      const r = (radius * i) / (PLANISPHERE_DEFAULTS.ringCount + 0.35);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = i === 2 ? THEME.goldGrid : THEME.goldFaint;
      ctx.lineWidth = i === 2 ? 1.1 : 0.85;
      ctx.stroke();
    }

    const spokes = 12;
    for (let i = 0; i < spokes; i += 1) {
      const angle = (i / spokes) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      ctx.strokeStyle = THEME.goldFaint;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(radius * 0.14, -radius * 0.08, radius * 0.62, 0, Math.PI * 2);
    ctx.strokeStyle = THEME.goldGrid;
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawPuzzleRings(puzzleRings) {
    const { ctx } = this;

    for (const ring of puzzleRings) {
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(212, 175, 95, 0.28)";
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Small engraved socket nodes along each puzzle ring
      for (let i = 0; i < ring.segments; i += 1) {
        const angle = (i / ring.segments) * Math.PI * 2;
        const nx = Math.cos(angle) * ring.radius;
        const ny = Math.sin(angle) * ring.radius;

        ctx.beginPath();
        ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = THEME.navyMidnight;
        ctx.fill();
        ctx.strokeStyle = THEME.goldCelestial;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  drawStars(radius, elapsedSeconds) {
    const { ctx } = this;

    for (const star of this.stars) {
      const x = star.x * radius;
      const y = star.y * radius;
      const twinkle =
        0.72 +
        0.28 * Math.sin(elapsedSeconds * star.twinkleSpeed + star.twinklePhase);
      const alpha = Math.min(1, star.baseAlpha * twinkle);

      ctx.beginPath();
      ctx.arc(x, y, star.radius, 0, Math.PI * 2);
      ctx.fillStyle =
        star.tint === "gold"
          ? `rgba(242, 213, 139, ${alpha})`
          : `rgba(239, 229, 207, ${alpha})`;
      ctx.fill();
    }
  }

  drawConstellations(radius, state) {
    const { ctx } = this;

    ctx.font = `400 ${Math.max(9, Math.round(radius * 0.042))}px ${THEME.fontDisplay}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (const constellation of CONSTELLATIONS) {
      const reveal = state.constellationReveal?.[constellation.id] ?? 0;
      const points = constellation.stars.map(({ r, a }) => ({
        x: Math.cos(a) * r * radius,
        y: Math.sin(a) * r * radius,
      }));

      ctx.save();
      ctx.beginPath();
      for (const [startIdx, endIdx] of constellation.edges) {
        const p1 = points[startIdx];
        const p2 = points[endIdx];
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      }

      if (reveal > 0.05) {
        ctx.strokeStyle = `rgba(242, 213, 139, ${0.35 + reveal * 0.6})`;
        ctx.lineWidth = 1 + reveal * 1.1;
        ctx.shadowColor = "rgba(242, 213, 139, 0.8)";
        ctx.shadowBlur = reveal * 10;
      } else {
        ctx.strokeStyle = "rgba(212, 175, 95, 0.24)";
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 0.85;
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;

      let sumX = 0;
      let sumY = 0;
      for (const p of points) {
        sumX += p.x;
        sumY += p.y;
        if (reveal > 0.1) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4.5 + reveal * 3, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(242, 213, 139, ${reveal * 0.22})`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.3 + reveal * 1.2, 0, Math.PI * 2);
        ctx.fillStyle =
          reveal > 0.1 ? THEME.goldBright : "rgba(239, 229, 207, 0.55)";
        ctx.fill();
      }

      ctx.fillStyle =
        reveal > 0.15
          ? `rgba(242, 213, 139, ${0.65 + reveal * 0.35})`
          : "rgba(239, 229, 207, 0.42)";
      ctx.fillText(
        constellation.name,
        sumX / points.length,
        sumY / points.length - 13
      );
      ctx.restore();
    }
  }

  drawHorizonRing(layout) {
    const { ctx } = this;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(
      layout.cx,
      layout.cy,
      layout.outerRadius * 0.88,
      layout.outerRadius * 0.68,
      0,
      0,
      Math.PI * 2
    );
    ctx.strokeStyle = "rgba(212, 175, 95, 0.25)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  drawAlignmentIndex(layout, state) {
    const { ctx } = this;
    const { cx, cy, outerRadius, innerRadius } = layout;

    // 12 o'clock brass alignment pointer
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy - innerRadius + 6);
    ctx.lineTo(cx - 5, cy - innerRadius - 6);
    ctx.lineTo(cx + 5, cy - innerRadius - 6);
    ctx.closePath();
    ctx.fillStyle = state.activeRing ? THEME.goldBright : THEME.goldCelestial;
    ctx.fill();

    // Subtle CW / CCW direction badge at the bottom of the outer bezel when dragging
    if (state.activeRing && state.rotationDirection) {
      const label = state.rotationDirection === "CW" ? "↻ CW" : "↺ CCW";
      ctx.font = `600 11px ${THEME.fontMono}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = THEME.goldBright;
      ctx.fillText(label, cx, cy + outerRadius + 16);
    }

    ctx.restore();
  }

  drawCelestialPortal(layout, state, elapsedSeconds) {
    const progress = state.portalProgress || 0;
    if (progress <= 0.005) return;

    const { ctx } = this;
    const { cx, cy, innerRadius } = layout;
    const maxR = innerRadius * 0.42 * progress;

    ctx.save();
    ctx.translate(cx, cy);

    // Expanding luminous golden vortex glow
    const vortex = ctx.createRadialGradient(0, 0, maxR * 0.05, 0, 0, maxR);
    vortex.addColorStop(0, `rgba(255, 246, 206, ${0.85 * progress})`);
    vortex.addColorStop(0.45, `rgba(242, 213, 139, ${0.42 * progress})`);
    vortex.addColorStop(0.78, `rgba(110, 168, 254, ${0.24 * progress})`);
    vortex.addColorStop(1, "rgba(6, 11, 22, 0)");

    ctx.beginPath();
    ctx.arc(0, 0, maxR, 0, Math.PI * 2);
    ctx.fillStyle = vortex;
    ctx.fill();

    // Rotating dashed portal aperture rings
    for (let i = 0; i < 2; i += 1) {
      ctx.save();
      ctx.rotate(elapsedSeconds * (i === 0 ? 1.4 : -0.9));
      ctx.beginPath();
      ctx.arc(0, 0, maxR * (0.58 + i * 0.24), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(242, 213, 139, ${0.75 * progress})`;
      ctx.lineWidth = i === 0 ? 2 : 1.25;
      ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.restore();
    }

    ctx.setLineDash([]);
    ctx.restore();
  }

  drawPolePivot(layout) {
    const { ctx } = this;
    const { cx, cy } = layout;

    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = THEME.goldCelestial;
    ctx.fill();
    ctx.strokeStyle = THEME.navyAbyss;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 2, 0, Math.PI * 2);
    ctx.fillStyle = THEME.goldBright;
    ctx.fill();
  }
}
