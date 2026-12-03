// effects.js — the traces a race leaves behind: tyre skid marks burned into
// a world-sized canvas, dust and spray particles, and the ambient weather
// (falling snow on Snow Pass, rising embers over Ember Crater).

import { makeRng } from './random.js';

export class SkidMarks {
  constructor(world) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = world.w;
    this.canvas.height = world.h;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.strokeStyle = 'rgba(18,16,14,0.55)';
    this.ctx.lineWidth = 3.4;
    this.ctx.lineCap = 'round';
    this.last = new Map();
  }

  // Called every frame for every car; draws a segment only while it slides.
  feed(car) {
    const rearX = car.x - Math.cos(car.angle) * 12;
    const rearY = car.y - Math.sin(car.angle) * 12;
    const sideX = -Math.sin(car.angle) * 7;
    const sideY = Math.cos(car.angle) * 7;
    const prev = this.last.get(car);
    if (car.slip > 0.42 && car.speed > 60 && prev) {
      this.ctx.beginPath();
      this.ctx.moveTo(prev.lx, prev.ly);
      this.ctx.lineTo(rearX - sideX, rearY - sideY);
      this.ctx.moveTo(prev.rx, prev.ry);
      this.ctx.lineTo(rearX + sideX, rearY + sideY);
      this.ctx.stroke();
    }
    this.last.set(car, { lx: rearX - sideX, ly: rearY - sideY, rx: rearX + sideX, ry: rearY + sideY });
  }
}

export class Particles {
  constructor(seed) {
    this.list = [];
    this.rng = makeRng(seed ^ 0x9e3779b9);
  }

  spawn(x, y, opts) {
    if (this.list.length > 700) return;
    this.list.push({
      x, y,
      vx: opts.vx || 0, vy: opts.vy || 0,
      life: 0, maxLife: opts.life || 0.7,
      size: opts.size || 3,
      color: opts.color || '#ffffff',
      grav: opts.grav || 0, drag: opts.drag || 0,
      grow: opts.grow || 0,
    });
  }

  burst(x, y, color, count, speed, life) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const v = speed * (0.3 + this.rng() * 0.7);
      this.spawn(x, y, {
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: life * (0.6 + this.rng() * 0.7),
        size: 2 + this.rng() * 3.4, color, drag: 2.2,
      });
    }
  }

  // Per-frame weather inside the camera view, by track theme.
  weather(track, view, dt) {
    const kind = track.theme.decor;
    if (kind === 'snow') {
      for (let i = 0; i < 3; i++) {
        this.spawn(view.x + this.rng() * view.w, view.y - 8, {
          vx: -14 + this.rng() * 20, vy: 55 + this.rng() * 45,
          life: 9, size: 1.6 + this.rng() * 2.2, color: 'rgba(255,255,255,0.9)',
        });
      }
    } else if (kind === 'ember') {
      if (this.rng() < 0.6) {
        this.spawn(view.x + this.rng() * view.w, view.y + view.h + 8, {
          vx: (this.rng() - 0.5) * 16, vy: -34 - this.rng() * 30,
          life: 8, size: 1.4 + this.rng() * 2, color: 'rgba(255,140,50,0.85)',
        });
      }
    }
  }

  update(dt) {
    const keep = [];
    for (const p of this.list) {
      p.life += dt;
      if (p.life >= p.maxLife) continue;
      p.vy += p.grav * dt;
      if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      keep.push(p);
    }
    this.list = keep;
  }

  draw(ctx) {
    for (const p of this.list) {
      const fade = 1 - p.life / p.maxLife;
      ctx.globalAlpha = Math.min(1, fade * 1.4);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 + p.grow * p.life), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
