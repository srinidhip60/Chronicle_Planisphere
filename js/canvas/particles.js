/**
 * Lightweight celestial particle system for smooth golden sparkles on
 * constellation reveals, switch toggles, and portal activation.
 */
export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  burst(x, y, count = 18, color = "#f2d58b") {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 24 + Math.random() * 68;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.55,
        radius: 1.5 + Math.random() * 2.2,
        color,
      });
    }
  }

  update(deltaSeconds) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life += deltaSeconds;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * deltaSeconds;
      p.y += p.vy * deltaSeconds;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
  }

  draw(ctx) {
    ctx.save();
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
