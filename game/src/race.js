// race.js — one race: the grid, the countdown, lap counting from each car's
// along-track distance, live positions, finish times and the results table.

import { Car } from './car.js';
import { DriverAI } from './ai.js';
import { buildTrack, poseAt } from './track-geometry.js';
import { ROSTER, RIVAL_SPEC } from './cars.js';
import { makeRng } from './random.js';

export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];

export class Race {
  constructor(trackDef, seed, playerSpec, opts = {}) {
    this.track = buildTrack(trackDef, seed);
    this.seed = seed;
    this.lapsTotal = opts.laps || trackDef.laps;
    this.demo = !!opts.demo;             // attract mode: the AI drives everyone
    this.rng = makeRng(seed ^ 0x77aa);
    this.time = 0;
    this.state = 'countdown';           // countdown -> running -> finished
    this.countdown = 3.4;
    this.lastBeep = 4;
    this.finishGrace = 0;               // seconds since the player finished
    this.flash = null;                  // {text, sub, until} centre message
    this.onEvent = opts.onEvent || (() => {});

    const player = new Car(playerSpec, 'YOU', true);
    this.player = player;
    this.cars = [player];
    this.ais = new Map();
    for (const rival of ROSTER) {
      const car = new Car({ ...RIVAL_SPEC, color: rival.color, trim: rival.trim, shape: rival.shape }, rival.name, false);
      this.cars.push(car);
      this.ais.set(car, new DriverAI(rival.skill, this.rng));
    }
    if (this.demo) this.ais.set(player, new DriverAI(0.97, this.rng));

    // Grid: two columns behind the start line, player on the second row.
    const order = [this.cars[1], this.cars[2], player, ...this.cars.slice(3)];
    order.forEach((car, i) => {
      const row = Math.floor(i / 2);
      const col = i % 2;
      const along = -34 - row * 38;
      const lateral = (col === 0 ? -1 : 1) * this.track.halfWidth * 0.42;
      const pose = poseAt(this.track, along, lateral);
      car.place(pose);
      car.trackState.along = along;
      car.nextLapAt = this.track.totalLen;
      car.lapStartAt = 0;
    });
  }

  progressOf(car) {
    return car.trackState.along;
  }

  lapOf(car) {
    const lap = Math.floor(Math.max(0, car.trackState.along) / this.track.totalLen) + 1;
    return Math.min(lap, this.lapsTotal);
  }

  positions() {
    return [...this.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.trackState.along - a.trackState.along;
    });
  }

  playerPosition() {
    return this.positions().indexOf(this.player) + 1;
  }

  setFlash(text, sub, seconds) {
    this.flash = { text, sub, until: this.time + seconds };
  }

  controlFor(car, playerControl) {
    if (car.isPlayer && !this.demo) return playerControl;
    return this.ais.get(car).control(car, this.track, this.cars, this.player);
  }

  update(dt, playerControl) {
    if (this.state === 'countdown') {
      this.countdown -= dt;
      const whole = Math.ceil(this.countdown);
      if (whole < this.lastBeep && whole >= 1) { this.lastBeep = whole; this.onEvent('beep', whole); }
      if (this.countdown <= 0) {
        this.state = 'running';
        this.onEvent('go');
        this.setFlash('GO!', this.track.name, 0.9);
      }
      return;
    }
    if (this.state === 'finished') return;
    this.time += dt;

    for (const car of this.cars) {
      if (car.finished) {
        // Finished cars roll to a stop off the racing line.
        car.update(dt, { throttle: 0, brake: 0.4, steer: 0, drift: false }, this.track);
        continue;
      }
      const control = this.controlFor(car, playerControl);
      car.update(dt, control, this.track);
      this.checkLap(car);
    }
    // Bumps, in grid order for determinism.
    for (let i = 0; i < this.cars.length; i++) {
      for (let j = i + 1; j < this.cars.length; j++) this.cars[i].collide(this.cars[j]);
    }

    if (this.player.finished) {
      this.finishGrace += dt;
      if (this.finishGrace > 2.2 || this.cars.every((c) => c.finished)) {
        this.state = 'finished';
        this.onEvent('results');
      }
    }
  }

  checkLap(car) {
    const along = car.trackState.along;
    if (along < car.nextLapAt) return;
    const lapTime = this.time - car.lapStartAt;
    car.lastLap = lapTime;
    if (lapTime > 5 && lapTime < car.bestLap) car.bestLap = lapTime;
    car.lapStartAt = this.time;
    car.nextLapAt += this.track.totalLen;
    const lapDone = Math.round(along / this.track.totalLen);
    if (lapDone >= this.lapsTotal) {
      car.finished = true;
      car.finishTime = this.time;
      if (car.isPlayer) {
        this.setFlash('FINISH!', `Position ${this.playerPosition()} of ${this.cars.length}`, 2.4);
        this.onEvent('finish');
      }
    } else if (car.isPlayer) {
      if (lapDone === this.lapsTotal - 1) this.setFlash('FINAL LAP', '', 1.6);
      else this.setFlash(`LAP ${lapDone + 1}`, '', 1.4);
      this.onEvent('lap');
    }
  }

  results() {
    return this.positions().map((car, i) => ({
      pos: i + 1,
      car,
      name: car.name,
      isPlayer: car.isPlayer,
      totalTime: car.finished ? car.finishTime : null,
      bestLap: car.bestLap === Infinity ? null : car.bestLap,
      points: POINTS[i] || 0,
    }));
  }
}

export function formatTime(sec) {
  if (sec === null || sec === undefined || !isFinite(sec)) return '—';
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
