// car.js — one racing car: arcade physics (engine force along the nose,
// lateral grip that drifting bleeds off, off-road drag, car-to-car bumps)
// and the top-down drawing of each silhouette.

import { advanceAlong } from './track-geometry.js';

export class Car {
  constructor(spec, name, isPlayer) {
    this.spec = spec;
    this.name = name;
    this.isPlayer = isPlayer;
    this.x = 0; this.y = 0; this.angle = 0;
    this.vx = 0; this.vy = 0;
    this.steerVis = 0;
    this.slip = 0;          // sideways slide, 0..1: drives skid marks + hiss
    this.offroad = false;
    this.trackState = { sample: 0, along: 0, offroad: false };
    this.finished = false;
    this.finishTime = 0;
    this.lapStart = 0;
    this.bestLap = Infinity;
    this.lastLap = 0;
  }

  place(pose) {
    this.x = pose.x; this.y = pose.y; this.angle = pose.angle;
    this.vx = 0; this.vy = 0;
    this.trackState.sample = pose.index;
    this.trackState.along = 0;
  }

  get speed() { return Math.hypot(this.vx, this.vy); }
  get forwardSpeed() { return this.vx * Math.cos(this.angle) + this.vy * Math.sin(this.angle); }

  // Physics step. control: {throttle 0..1, brake 0..1, steer -1..1, drift bool}
  update(dt, control, track) {
    const fx = Math.cos(this.angle);
    const fy = Math.sin(this.angle);
    const fwd = this.vx * fx + this.vy * fy;
    const lat = this.vx * -fy + this.vy * fx;

    // Steering bites harder as speed builds, then fades at the very top.
    const steerAuthority = Math.min(1, Math.abs(fwd) / 90) * (1 - Math.min(0.35, Math.abs(fwd) / 1400));
    this.angle += control.steer * 2.35 * steerAuthority * dt * (fwd < -1 ? -1 : 1);
    this.steerVis += ((control.steer) - this.steerVis) * Math.min(1, dt * 10);

    const nfx = Math.cos(this.angle);
    const nfy = Math.sin(this.angle);
    let newFwd = this.vx * nfx + this.vy * nfy;
    let newLat = this.vx * -nfy + this.vy * nfx;

    // Engine and brakes.
    const offroadCap = this.offroad ? 0.52 : 1;
    if (control.throttle > 0 && newFwd < this.spec.topSpeed * offroadCap) {
      newFwd += this.spec.accel * control.throttle * dt * (1 - Math.max(0, newFwd) / (this.spec.topSpeed * 1.25));
    }
    if (control.brake > 0) {
      if (newFwd > 4) newFwd -= 300 * control.brake * dt;
      else newFwd = Math.max(-70, newFwd - 120 * control.brake * dt);
    }

    // Grip: kill sideways velocity; the drift key (or a yank at speed) keeps it.
    const gripRate = this.spec.grip * (control.drift ? 0.32 : 1);
    newLat *= Math.exp(-gripRate * dt);
    this.slip = Math.min(1, Math.abs(newLat) / 130);

    // Rolling drag and off-road scrub.
    const drag = this.offroad ? 1.5 : 0.35;
    newFwd *= Math.exp(-drag * dt * (control.throttle > 0 ? 0.25 : 1));

    this.vx = nfx * newFwd + -nfy * newLat;
    this.vy = nfy * newFwd + nfx * newLat;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    advanceAlong(track, this.trackState, this.x, this.y);
    this.offroad = this.trackState.offroad;
  }

  // Simple circle bump against another car: separate and trade a little speed.
  collide(other) {
    const dx = other.x - this.x;
    const dy = other.y - this.y;
    const d2 = dx * dx + dy * dy;
    const min = 30;
    if (d2 >= min * min || d2 === 0) return;
    const d = Math.sqrt(d2);
    const push = (min - d) / 2;
    const nx = dx / d;
    const ny = dy / d;
    this.x -= nx * push; this.y -= ny * push;
    other.x += nx * push; other.y += ny * push;
    const rel = (other.vx - this.vx) * nx + (other.vy - this.vy) * ny;
    if (rel < 0) {
      const impulse = -rel * 0.4;
      this.vx -= nx * impulse; this.vy -= ny * impulse;
      other.vx += nx * impulse; other.vy += ny * impulse;
    }
  }

  resetToRoad(track) {
    const s = this.trackState.sample;
    const p = track.pts[s];
    this.x = p.x; this.y = p.y;
    this.angle = Math.atan2(p.ty, p.tx);
    this.vx = 0; this.vy = 0;
  }
}

const SHAPES = {
  wedge(ctx, w, l) { ctx.moveTo(l / 2, 0); ctx.lineTo(-l / 2, -w / 2); ctx.lineTo(-l / 2 + 5, 0); ctx.lineTo(-l / 2, w / 2); ctx.closePath(); },
  muscle(ctx, w, l) { ctx.roundRect(-l / 2, -w / 2, l, w, 6); },
  buggy(ctx, w, l) { ctx.roundRect(-l / 2, -w / 2 + 2, l - 4, w - 4, 8); },
  proto(ctx, w, l) { ctx.moveTo(l / 2, 0); ctx.quadraticCurveTo(0, -w / 2 - 2, -l / 2, -w / 2 + 3); ctx.lineTo(-l / 2, w / 2 - 3); ctx.quadraticCurveTo(0, w / 2 + 2, l / 2, 0); },
  hatch(ctx, w, l) { ctx.roundRect(-l / 2, -w / 2, l - 6, w, 7); },
};

// Draws the car at its position; the caller has already moved to world space.
export function drawCar(ctx, car) {
  const { spec } = car;
  const w = 17;
  const l = 34;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(2, 3, l / 2, w / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wheels (front pair turns with the steering).
  ctx.fillStyle = '#14161a';
  const wy = w / 2 - 1;
  ctx.fillRect(l / 2 - 11, -wy - 2, 9, 4);
  ctx.fillRect(l / 2 - 11, wy - 2, 9, 4);
  ctx.fillRect(-l / 2 + 2, -wy - 2, 9, 4);
  ctx.fillRect(-l / 2 + 2, wy - 2, 9, 4);
  ctx.save();
  ctx.translate(l / 2 - 7, 0);
  ctx.rotate(car.steerVis * 0.4);
  ctx.fillRect(-4, -wy - 2, 2, 4);
  ctx.restore();
  // Body in its silhouette.
  ctx.fillStyle = spec.color;
  ctx.beginPath();
  (SHAPES[spec.shape] || SHAPES.wedge)(ctx, w, l);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Trim stripe and cockpit.
  ctx.fillStyle = spec.trim;
  ctx.fillRect(-l / 2 + 4, -2, l - 12, 4);
  ctx.fillStyle = 'rgba(16,20,28,0.9)';
  ctx.beginPath();
  ctx.ellipse(-1, 0, 7, 5.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Rear wing on the sleek shapes.
  if (spec.shape === 'wedge' || spec.shape === 'proto') {
    ctx.fillStyle = spec.trim;
    ctx.fillRect(-l / 2 + 1, -w / 2 + 1, 3.4, w - 2);
  }
  ctx.restore();
}
