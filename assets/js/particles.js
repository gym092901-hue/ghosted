/**
 * GHOSTED — dust, embers, ash.
 *
 * The drifting motes in the air get thicker as the house gets angrier, and
 * when a soul is released the card collapses into a burst of ash.
 */

export class Dust {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: true });
    this.motes = [];
    this.embers = [];
    this.level = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.running = false;
    this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.last = 0;

    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize, { passive: true });
    this.resize();
    this._seed();
  }

  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  setLevel(level) {
    this.level = Math.max(0, Math.min(4, level | 0));
    this._seed();
  }

  _targetCount() {
    return 26 + this.level * 24;
  }

  _mote() {
    const warm = Math.random() < 0.34;
    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 0.5 + Math.random() * 1.7,
      vy: -(2 + Math.random() * 9),
      sway: 4 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      speed: 0.12 + Math.random() * 0.5,
      alpha: 0.1 + Math.random() * 0.32,
      warm,
    };
  }

  _seed() {
    const target = this._targetCount();
    while (this.motes.length < target) this.motes.push(this._mote());
    if (this.motes.length > target) this.motes.length = target;
  }

  burst(x, y, count = 46) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 20 + Math.random() * 150;
      this.embers.push({
        x,
        y,
        vx: Math.cos(angle) * speed * 0.6,
        vy: Math.sin(angle) * speed * 0.35 - 30 - Math.random() * 60,
        r: 0.7 + Math.random() * 2.2,
        life: 1,
        decay: 0.5 + Math.random() * 0.8,
        hue: Math.random() < 0.55 ? "ash" : "ember",
      });
    }
    if (this.reduced) this.embers.length = Math.min(this.embers.length, 10);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const frame = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this._draw(dt);
      this._raf = requestAnimationFrame(frame);
    };
    this._raf = requestAnimationFrame(frame);
  }

  stop() {
    this.running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
  }

  _draw(dt) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    const motion = this.reduced ? 0.15 : 1;

    for (const m of this.motes) {
      m.phase += m.speed * dt * motion;
      m.y += m.vy * dt * motion;
      if (m.y < -12) {
        m.y = this.height + 10;
        m.x = Math.random() * this.width;
      }
      const x = m.x + Math.sin(m.phase) * m.sway;
      ctx.beginPath();
      ctx.fillStyle = m.warm
        ? `rgba(255, 178, 110, ${m.alpha})`
        : `rgba(214, 226, 244, ${m.alpha * 0.8})`;
      ctx.arc(x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = this.embers.length - 1; i >= 0; i -= 1) {
      const e = this.embers[i];
      e.life -= dt * e.decay;
      if (e.life <= 0) {
        this.embers.splice(i, 1);
        continue;
      }
      e.vy += 26 * dt;
      e.vx *= 0.985;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      const alpha = Math.max(0, e.life) * 0.9;
      ctx.beginPath();
      ctx.fillStyle = e.hue === "ember"
        ? `rgba(255, 138, 61, ${alpha})`
        : `rgba(214, 208, 196, ${alpha * 0.75})`;
      ctx.arc(e.x, e.y, e.r * (0.4 + e.life * 0.8), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  destroy() {
    this.stop();
    window.removeEventListener("resize", this._onResize);
  }
}
