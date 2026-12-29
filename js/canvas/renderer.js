import { PLANISPHERE_DEFAULTS, ROMAN_HOURS, THEME } from "../config.js";
import { CONSTELLATIONS, createStarfield } from "../data/celestialData.js";

export class PlanisphereRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.stars = createStarfield(PLANISPHERE_DEFAULTS.starCount);
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  render(state, elapsedSeconds) {
    const { ctx, width, height } = this;
    const cx = width / 2;
    const cy = height / 2;
    const outerRadius = Math.min(width, height) * 0.43;

    ctx.clearRect(0, 0, width, height);

    this.drawSkyDisc(cx, cy, outerRadius);
    this.drawOuterBezel(cx, cy, outerRadius);

    // Rotating celestial sphere
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.arc(0, 0, outerRadius * 0.92, 0, Math.PI * 2);
    ctx.clip();

    ctx.rotate(state.rotation);

    if (state.showGrid) {
      this.drawGraticule(outerRadius * 0.92);
    }

    this.drawStars(outerRadius * 0.92, elapsedSeconds);

    if (state.showConstellations) {
      this.drawConstellations(outerRadius * 0.92);
    }

    ctx.restore();

    this.drawHorizonRing(cx, cy, outerRadius);
    this.drawPolePivot(cx, cy);
  }

  drawSkyDisc(cx, cy, radius) {
    const { ctx } = this;
    const grad = ctx.createRadialGradient(
      cx,
      cy - radius * 0.12,
      radius * 0.08,
      cx,
      cy,
      radius
    );
    grad.addColorStop(0, THEME.navySlate);
    grad.addColorStop(0.55, THEME.navyMidnight);
    grad.addColorStop(1, THEME.navyAbyss);

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  drawOuterBezel(cx, cy, radius) {
    const { ctx } = this;

    // Outer engraved gold rim
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = THEME.goldCelestial;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner track ring
    const innerRim = radius * 0.92;
    ctx.beginPath();
    ctx.arc(cx, cy, innerRim, 0, Math.PI * 2);
    ctx.strokeStyle = THEME.goldAntique;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Degree tick marks
    const ticks = PLANISPHERE_DEFAULTS.tickCount;
    for (let i = 0; i < ticks; i += 1) {
      const angle = (i / ticks) * Math.PI * 2 - Math.PI / 2;
      const isMajor = i % 6 === 0;
      const isMid = i % 3 === 0;
      const tickLen = isMajor ? radius * 0.04 : isMid ? radius * 0.025 : radius * 0.015;

      const x1 = cx + Math.cos(angle) * innerRim;
      const y1 = cy + Math.sin(angle) * innerRim;
      const x2 = cx + Math.cos(angle) * (innerRim + tickLen);
      const y2 = cy + Math.sin(angle) * (innerRim + tickLen);

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = isMajor ? THEME.goldBright : THEME.goldCelestial;
      ctx.lineWidth = isMajor ? 1.4 : 0.85;
      ctx.stroke();
    }

    // Roman numeral hour markers
    ctx.font = `600 ${Math.max(10, Math.round(radius * 0.048))}px ${THEME.fontDisplay}`;
    ctx.fillStyle = THEME.goldBright;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ROMAN_HOURS.forEach((numeral, index) => {
      const angle = (index / ROMAN_HOURS.length) * Math.PI * 2 - Math.PI / 2;
      const labelRadius = radius * 0.962;
      const lx = cx + Math.cos(angle) * labelRadius;
      const ly = cy + Math.sin(angle) * labelRadius;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle + Math.PI / 2);
      ctx.fillText(numeral, 0, 0);
      ctx.restore();
    });
  }

  drawGraticule(radius) {
    const { ctx } = this;

    // Concentric declination rings
    for (let i = 1; i <= PLANISPHERE_DEFAULTS.ringCount; i += 1) {
      const r = (radius * i) / (PLANISPHERE_DEFAULTS.ringCount + 0.35);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = i === 2 ? THEME.goldGrid : THEME.goldFaint;
      ctx.lineWidth = i === 2 ? 1.1 : 0.85;
      ctx.stroke();
    }

    // Radial right-ascension spokes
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

    // Offset antique ecliptic circle
    ctx.beginPath();
    ctx.arc(radius * 0.14, -radius * 0.08, radius * 0.62, 0, Math.PI * 2);
    ctx.strokeStyle = THEME.goldGrid;
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.setLineDash([]);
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

  drawConstellations(radius) {
    const { ctx } = this;

    ctx.font = `400 ${Math.max(9, Math.round(radius * 0.042))}px ${THEME.fontDisplay}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (const constellation of CONSTELLATIONS) {
      const points = constellation.stars.map(({ r, a }) => ({
        x: Math.cos(a) * r * radius,
        y: Math.sin(a) * r * radius,
      }));

      // Constellation connecting lines
      ctx.beginPath();
      for (const [startIdx, endIdx] of constellation.edges) {
        const p1 = points[startIdx];
        const p2 = points[endIdx];
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      }
      ctx.strokeStyle = THEME.goldConstellation;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Anchor stars
      let sumX = 0;
      let sumY = 0;
      for (const p of points) {
        sumX += p.x;
        sumY += p.y;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.7, 0, Math.PI * 2);
        ctx.fillStyle = THEME.goldBright;
        ctx.fill();
      }

      // Subtle engraved label
      ctx.fillStyle = THEME.parchmentSoft;
      ctx.fillText(
        constellation.name,
        sumX / points.length,
        sumY / points.length - 12
      );
    }
  }

  drawHorizonRing(cx, cy, radius) {
    const { ctx } = this;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius * 0.88, radius * 0.68, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(212, 175, 95, 0.25)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  drawPolePivot(cx, cy) {
    const { ctx } = this;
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
