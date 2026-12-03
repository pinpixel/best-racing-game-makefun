// main.js — boots Velocity Vale GP and runs its screen state machine:
// menu (over a live attract race) -> car/track select -> race -> results ->
// championship table -> champion, with the ?shot= scenes for screenshots.

import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { Race } from './race.js';
import { Championship } from './championship.js';
import { PLAYER_CARS } from './cars.js';
import { TRACKS as TRACK_DEFS, trackById } from './tracks.js';
import { buildWorldCanvas, drawWorld, drawNightShade } from './render.js';
import { drawCar } from './car.js';
import { SkidMarks, Particles } from './effects.js';
import { drawHud } from './hud.js';
import * as screens from './screens.js';
import { SHOT_SCENES, arrangeShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const view = { w: canvas.width, h: canvas.height };
screens.bindContext(ctx);

const input = new Input(canvas);
const sound = new SoundBank();
let muted = false;

let screen = 'menu';
let race = null;
let worldCanvas = null;
let skids = null;
let particles = new Particles(7);
let champ = null;
let sel = { mode: 'champ', carIdx: 0, trackIdx: 0, round: 0 };
let ui = [];
let cam = { x: 0, y: 0, w: view.w, h: view.h };
let clock = 0;
let seedCounter = 11;
let finishTimer = 0;
let attractSeed = 5;

function onRaceEvent(kind) {
  if (shotMode) return;
  if (kind === 'beep') sound.countBeep(false);
  else if (kind === 'go') sound.countBeep(true);
  else if (kind === 'lap') sound.lapChime();
  else if (kind === 'finish') sound.finishJingle();
}

function startRace(trackDef, demo) {
  seedCounter += 7;
  race = new Race(trackDef, seedCounter * 131 + 17, PLAYER_CARS[sel.carIdx], { demo, onEvent: onRaceEvent });
  worldCanvas = buildWorldCanvas(race.track, seedCounter * 977 + 3);
  skids = new SkidMarks(race.track.world);
  particles = new Particles(seedCounter * 31 + 5);
  finishTimer = 0;
}

function startAttract() {
  attractSeed += 13;
  race = new Race(trackById('meadows'), attractSeed * 71 + 3, PLAYER_CARS[0], { demo: true, onEvent: () => {} });
  worldCanvas = buildWorldCanvas(race.track, attractSeed * 613 + 9);
  skids = new SkidMarks(race.track.world);
  particles = new Particles(attractSeed * 19 + 1);
}

function playerControl() {
  return {
    throttle: input.held.up ? 1 : 0,
    brake: input.held.down ? 1 : 0,
    steer: (input.held.left ? -1 : 0) + (input.held.right ? 1 : 0),
    drift: input.held.drift,
  };
}

// One simulation step of the current race, with all its traces.
function stepRace(dt) {
  race.update(dt, playerControl());
  for (const car of race.cars) {
    skids.feed(car);
    if (car.offroad && car.speed > 90 && Math.random() < 0.5) {
      particles.spawn(car.x, car.y, {
        vx: -car.vx * 0.14, vy: -car.vy * 0.14, life: 0.55,
        size: 3.4, color: 'rgba(190,170,130,0.5)', grow: 2.4,
      });
    }
    if (car.slip > 0.62 && car.speed > 120 && Math.random() < 0.6) {
      particles.spawn(car.x - Math.cos(car.angle) * 12, car.y - Math.sin(car.angle) * 12, {
        vx: -car.vx * 0.1, vy: -car.vy * 0.1, life: 0.7,
        size: 4.2, color: 'rgba(220,220,220,0.34)', grow: 2.8,
      });
    }
  }
  particles.weather(race.track, cam, dt);
  particles.update(dt);
}

function updateCamera() {
  let tx;
  let ty;
  if (race.cameraOverride) {
    tx = race.cameraOverride.x - view.w / 2;
    ty = race.cameraOverride.y - view.h / 2;
  } else {
    const p = race.player;
    tx = p.x + p.vx * 0.34 - view.w / 2;
    ty = p.y + p.vy * 0.34 - view.h / 2;
  }
  cam.x = clamp(tx, 0, Math.max(0, race.track.world.w - view.w));
  cam.y = clamp(ty, 0, Math.max(0, race.track.world.h - view.h));
}

function renderRace(withHud) {
  updateCamera();
  ctx.clearRect(0, 0, view.w, view.h);
  drawWorld(ctx, worldCanvas, skids.canvas, cam);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  const sorted = [...race.cars].sort((a, b) => a.y - b.y);
  for (const car of sorted) drawCar(ctx, car);
  particles.draw(ctx);
  ctx.restore();
  drawNightShade(ctx, race.cars, cam, race.track.theme);
  if (withHud) drawHud(ctx, race, view);
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function handleAction(id) {
  sound.unlock();
  sound.click();
  if (id === 'championship') {
    champ = new Championship();
    sel = { mode: 'champ', carIdx: sel.carIdx, trackIdx: 0, round: 0 };
    screen = 'select';
  } else if (id === 'quick') {
    sel = { mode: 'quick', carIdx: sel.carIdx, trackIdx: sel.trackIdx, round: 0 };
    screen = 'select';
  } else if (id === 'howto') screen = 'howto';
  else if (id === 'back') screen = 'menu';
  else if (id.startsWith('car-')) sel.carIdx = Number(id.slice(4));
  else if (id.startsWith('track-')) sel.trackIdx = Number(id.slice(6));
  else if (id === 'start') {
    const def = sel.mode === 'champ' ? champ.currentTrackDef() : TRACK_DEFS[sel.trackIdx];
    startRace(def, false);
    screen = 'race';
  } else if (id === 'again') {
    startRace(TRACK_DEFS[sel.trackIdx], false);
    screen = 'race';
  } else if (id === 'standings') {
    screen = champ.isLastRound() ? 'standings-final' : 'standings';
  } else if (id === 'next') {
    champ.advance();
    sel.round = champ.round;
    screen = 'select';
  } else if (id === 'champion') screen = 'champion';
  else if (id === 'menu') {
    champ = null;
    startAttract();
    screen = 'menu';
  }
}

function routeClicks() {
  for (const click of input.takeClicks()) {
    sound.unlock();
    for (let i = ui.length - 1; i >= 0; i--) {
      const b = ui[i];
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
        handleAction(b.id);
        break;
      }
    }
  }
}

function routeKeys() {
  if (input.wasPressed('KeyM')) {
    muted = !muted;
    sound.setMuted(muted);
  }
  if (screen === 'race' && input.wasPressed('KeyR') && race && !race.player.finished) {
    race.player.resetToRoad(race.track);
  }
  if (input.wasPressed('Enter')) {
    if (screen === 'menu') handleAction('championship');
    else if (screen === 'select') handleAction('start');
    else if (screen === 'results') handleAction(champ ? 'standings' : 'again');
    else if (screen === 'standings') handleAction('next');
    else if (screen === 'standings-final') handleAction('champion');
    else if (screen === 'champion') handleAction('menu');
  }
  if (input.wasPressed('Escape')) {
    if (screen === 'select' || screen === 'howto') screen = 'menu';
    else if (screen === 'race' || screen === 'results') { champ = null; startAttract(); screen = 'menu'; }
  }
  if (screen === 'select') {
    if (input.wasPressed('ArrowLeft')) sel.carIdx = (sel.carIdx + PLAYER_CARS.length - 1) % PLAYER_CARS.length;
    if (input.wasPressed('ArrowRight')) sel.carIdx = (sel.carIdx + 1) % PLAYER_CARS.length;
    if (sel.mode === 'quick') {
      if (input.wasPressed('ArrowUp')) sel.trackIdx = (sel.trackIdx + TRACK_DEFS.length - 3) % TRACK_DEFS.length;
      if (input.wasPressed('ArrowDown')) sel.trackIdx = (sel.trackIdx + 3) % TRACK_DEFS.length;
    }
  }
}

// --- screenshot mode -------------------------------------------------------
const params = new URLSearchParams(window.location.search);
const shotMode = params.has('shot');
if (shotMode) {
  const name = params.get('shot');
  const seed = Number(params.get('seed') || 1);
  const scene = SHOT_SCENES[name] || SHOT_SCENES.cover;
  sel.carIdx = 0;
  race = new Race(trackById(scene.track), seed * 101 + 7, PLAYER_CARS[0], { demo: true, onEvent: () => {} });
  worldCanvas = buildWorldCanvas(race.track, seed * 613 + 9);
  skids = new SkidMarks(race.track.world);
  particles = new Particles(seed * 19 + 1);
  arrangeShot(race, name in SHOT_SCENES ? name : 'cover');
  for (let i = 0; i < scene.preroll; i++) stepRace(1 / 60);
  if (name === 'cover') race.player.slip = 0.85;
  renderRace(true);
  window.__SHOT_READY = true;
  document.title = 'SHOT READY';
} else {
  startAttract();
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
    last = now;
    clock += dt;
    ui = [];
    ui.hover = input.mouse;

    if (screen === 'menu' || screen === 'howto' || screen === 'select') {
      if (race.state !== 'finished') stepRace(dt);
      else startAttract();
      renderRace(false);
      if (screen === 'menu') screens.drawMenu(ctx, ui, view);
      else if (screen === 'howto') screens.drawHowto(ctx, ui, view);
      else screens.drawSelect(ctx, ui, view, sel);
    } else if (screen === 'race') {
      stepRace(dt);
      renderRace(true);
      const p = race.player;
      sound.engine(Math.abs(p.forwardSpeed) / p.spec.topSpeed, input.held.up);
      sound.skid(p.slip > 0.4 && p.speed > 100 ? p.slip : 0);
      if (race.state === 'finished') {
        finishTimer += dt;
        if (finishTimer > 1.5) {
          if (champ) champ.recordResults(race.results());
          screen = 'results';
          sound.stopAll();
        }
      }
    } else if (screen === 'results') {
      renderRace(false);
      screens.drawResults(ctx, ui, view, race, race.results(), !!champ);
    } else if (screen === 'standings' || screen === 'standings-final') {
      renderRace(false);
      screens.drawStandings(ctx, ui, view, champ, screen === 'standings-final');
    } else if (screen === 'champion') {
      renderRace(false);
      screens.drawChampion(ctx, ui, view, champ, clock);
    }

    routeClicks();
    routeKeys();
    input.endFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
