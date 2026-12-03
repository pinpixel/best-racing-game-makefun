// shots.js — deterministic scenes for the entry's screenshots, reached with
// ?shot=<scene>&seed=<n>. Each scene builds a real race, places the field
// by hand, pre-rolls the simulation so skid marks and weather settle, and
// leaves the game one render away from the photograph.

import { poseAt } from './track-geometry.js';

export const SHOT_SCENES = {
  // Cover: the pack cornering together on Vale Meadows, lap 2, player mid-field.
  cover: { track: 'meadows', preroll: 110 },
  // The grid on Redrock Canyon, lights filling, a breath before the start.
  grid: { track: 'canyon', preroll: 0 },
  // A Snow Pass chase: the player hunting two rivals through falling snow.
  snow: { track: 'snow', preroll: 130 },
  // Ember Crater: the player takes the flag at the end of lap 3.
  finish: { track: 'ember', preroll: 58 },
};

function placeAt(race, car, along, lateral, speed) {
  const pose = poseAt(race.track, along, lateral);
  car.place(pose);
  car.trackState.along = along;
  car.vx = Math.cos(pose.angle) * speed;
  car.vy = Math.sin(pose.angle) * speed;
  car.nextLapAt = (Math.floor(Math.max(0, along) / race.track.totalLen) + 1) * race.track.totalLen;
  car.lapStartAt = 0;
}

// Arranges `race` into the named scene. Returns nothing; main.js pre-rolls
// SHOT_SCENES[name].preroll fixed steps and renders.
export function arrangeShot(race, name) {
  const total = race.track.totalLen;
  const cars = race.cars;
  const player = race.player;
  const rivals = cars.filter((c) => c !== player);
  race.state = 'running';

  if (name === 'cover') {
    race.time = 71.6;
    const base = total * 1.38;
    const line = [
      [player, 0, -8, 252],
      [rivals[0], 34, 12, 258], [rivals[1], -30, 14, 246],
      [rivals[2], 62, -16, 262], [rivals[3], -64, -12, 238],
      [rivals[4], 96, 2, 266], [rivals[5], -102, 8, 230],
      [rivals[6], -140, -4, 224],
    ];
    for (const [car, ahead, lat, spd] of line) placeAt(race, car, base + ahead, lat, spd);
    // A breath of opposite lock for the photograph: the player is mid-drift.
    player.angle += 0.16;
  } else if (name === 'grid') {
    race.state = 'countdown';
    race.countdown = 2.55;
    race.time = 0;
    const pose = poseAt(race.track, -185, 0);
    race.cameraOverride = { x: pose.x, y: pose.y };
  } else if (name === 'snow') {
    race.time = 43.2;
    const base = total * 0.52;
    placeAt(race, rivals[0], base + 74, -10, 236);
    placeAt(race, rivals[1], base + 38, 12, 242);
    placeAt(race, player, base, -2, 252);
    placeAt(race, rivals[2], base - 44, 14, 228);
    placeAt(race, rivals[3], base - 88, -12, 222);
    placeAt(race, rivals[4], base - 150, 4, 214);
    placeAt(race, rivals[5], base - 210, -8, 206);
    placeAt(race, rivals[6], base - 280, 10, 198);
  } else if (name === 'finish') {
    race.time = 228.9;
    const base = total * 3 - 190;
    placeAt(race, player, base, -4, 268);
    placeAt(race, rivals[0], base - 96, 13, 244);
    placeAt(race, rivals[1], base - 170, -14, 236);
    placeAt(race, rivals[2], base - 260, 6, 226);
    placeAt(race, rivals[3], base - 350, -8, 218);
    placeAt(race, rivals[4], base - 470, 12, 208);
    placeAt(race, rivals[5], base - 580, -4, 200);
    placeAt(race, rivals[6], base - 700, 8, 194);
    for (const car of cars) {
      car.nextLapAt = total * 3;
      if (car !== player) car.finished = false;
    }
  }
}
