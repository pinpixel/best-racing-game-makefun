// ai.js — rival drivers: follow the centreline with a corner-cutting offset,
// brake for the curvature ahead at each driver's own nerve, keep the field
// honest with gentle rubber-banding, and back off rather than ram the car
// in front.

import { poseAt, maxCurveAhead } from './track-geometry.js';

export class DriverAI {
  constructor(skill, rng) {
    this.skill = skill;
    this.wander = (rng() - 0.5) * 0.24;      // personal line offset, -0.12..0.12 of the half width
    this.nerves = 0.9 + rng() * 0.25;          // cornering bravery multiplier
    this.reaction = 0.85 + rng() * 0.3;
  }

  control(car, track, allCars, playerCar) {
    const along = car.trackState.along;
    const speed = car.forwardSpeed;
    const look = 70 + Math.max(0, speed) * 0.62;

    // Aim at a point ahead, shifted toward the inside of the coming bend.
    const aheadCurve = signedCurveAhead(track, along + look * 0.4);
    const offset = clamp(-aheadCurve * 260, -0.55, 0.55) + this.wander;
    const target = poseAt(track, along + look, offset * track.halfWidth * 0.8);
    const dx = target.x - car.x;
    const dy = target.y - car.y;
    const want = Math.atan2(dy, dx);
    let diff = wrapAngle(want - car.angle);
    const steer = clamp(diff * 2.4, -1, 1);

    // Corner speed from the worst bend inside the braking window: curvature
    // per unit distance sets the lateral-acceleration limit each car can hold.
    const worst = maxCurveAhead(track, along + speed * 0.35, 26);
    const kappa = worst / Math.max(10, track.sampleSpacing);
    const cornerSpeed = Math.sqrt(250 / Math.max(0.0004, kappa)) * this.nerves;
    let top = car.spec.topSpeed * this.skill;
    // Rubber-band: a whisper of help for the tail, a whisper of drag for a runaway leader.
    if (playerCar && !car.isPlayer) {
      const gap = playerCar.trackState.along - along;
      if (gap > 260) top *= 1.045;
      if (gap < -420) top *= 0.965;
    }
    const targetSpeed = Math.min(top, cornerSpeed);

    let throttle = 0;
    let brake = 0;
    if (speed < targetSpeed - 6) throttle = 1;
    else if (speed > targetSpeed + 26) brake = 0.85;
    else if (speed > targetSpeed + 8) brake = 0.3;

    // Do not drive through the car ahead: lift, and shade to one side.
    for (const other of allCars) {
      if (other === car) continue;
      const gap = other.trackState.along - along;
      if (gap > 4 && gap < 58) {
        const latGap = Math.abs(lateralGap(track, car, other));
        if (latGap < 20) {
          if (speed > other.forwardSpeed) { throttle = 0; brake = Math.max(brake, 0.45); }
        }
      }
    }
    return { throttle, brake, steer, drift: Math.abs(diff) > 0.5 && speed > 200 };
  }
}

function signedCurveAhead(track, along) {
  const i = poseAt(track, along, 0).index;
  let sum = 0;
  for (let k = 0; k < 12; k += 3) sum += track.pts[(i + k) % track.count].curve;
  return sum / 4;
}

function lateralGap(track, a, b) {
  const p = track.pts[b.trackState.sample];
  const dx = b.x - p.x;
  const dy = b.y - p.y;
  const q = track.pts[a.trackState.sample];
  return dx * -q.ty + dy * q.tx;
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
