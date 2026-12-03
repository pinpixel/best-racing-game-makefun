// screens.js — every non-racing screen: the title menu, car and track
// select, race results, championship standings and the champion podium.
// Each draw registers its buttons into `ui` so main.js can route clicks.

import { PLAYER_CARS, statBars } from './cars.js';
import { TRACKS } from './tracks.js';
import { trackById } from './tracks.js';
import { buildTrack } from './track-geometry.js';
import { drawCar } from './car.js';
import { formatTime } from './race.js';

const INK = '#eef3f8';
const DIM = '#9fb0c3';
const ACCENT = '#ffb340';

export function button(ui, id, x, y, w, h, label, opts = {}) {
  ui.push({ id, x, y, w, h });
  const hover = ui.hover && ui.hover.x >= x && ui.hover.x <= x + w && ui.hover.y >= y && ui.hover.y <= y + h;
  ctx2d.fillStyle = opts.primary
    ? (hover ? '#ffc563' : ACCENT)
    : (hover ? 'rgba(70,84,104,0.92)' : 'rgba(38,48,64,0.92)');
  ctx2d.beginPath();
  ctx2d.roundRect(x, y, w, h, 9);
  ctx2d.fill();
  ctx2d.fillStyle = opts.primary ? '#23180a' : INK;
  ctx2d.font = `700 ${opts.size || 17}px system-ui, sans-serif`;
  ctx2d.textAlign = 'center';
  ctx2d.fillText(label, x + w / 2, y + h / 2 + (opts.size || 17) * 0.36);
  return hover;
}

let ctx2d = null;
export function bindContext(ctx) { ctx2d = ctx; }

function veil(ctx, view, alpha) {
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, `rgba(6,9,15,${alpha})`);
  grad.addColorStop(1, `rgba(6,9,15,${alpha + 0.18})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);
}

export function drawMenu(ctx, ui, view) {
  veil(ctx, view, 0.34);
  ctx.textAlign = 'center';
  ctx.fillStyle = ACCENT;
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('V E L O C I T Y   V A L E', view.w / 2, 120);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 22;
  ctx.fillText('GRAND PRIX', view.w / 2, 205);
  ctx.shadowBlur = 0;
  ctx.fillStyle = INK;
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillText('6 tracks · 8 racers · 3 laps a race · a 4-round championship', view.w / 2, 248);
  button(ui, 'championship', view.w / 2 - 170, 320, 340, 58, 'CHAMPIONSHIP', { primary: true, size: 20 });
  button(ui, 'quick', view.w / 2 - 170, 392, 340, 52, 'QUICK RACE');
  button(ui, 'howto', view.w / 2 - 170, 458, 340, 52, 'HOW TO PLAY');
  ctx.fillStyle = DIM;
  ctx.font = '500 14px system-ui, sans-serif';
  ctx.fillText('Win the championship across Vale Meadows, Redrock Canyon, Snow Pass and Ember Crater.', view.w / 2, 560);
}

export function drawHowto(ctx, ui, view) {
  veil(ctx, view, 0.72);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillText('HOW TO PLAY', view.w / 2, 150);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '500 19px system-ui, sans-serif';
  const lines = [
    'Drive with the arrow keys or WASD. Up accelerates, Down brakes',
    'and reverses. Brake BEFORE the corner, not in it: the field is',
    'close and the kerbs are unforgiving.',
    '',
    'Hold SPACE to drift through hairpins — watch the skid marks.',
    'Grass, sand and snow off the road edge slow you hard.',
    'Press R to reset onto the road if you end up backwards.',
    '',
    'A race is 3 laps against 7 rival drivers. In the championship',
    'points pay 10-8-6-5-4-3-2-1 over four rounds; the driver with',
    'the most points after Ember Crater takes the Vale crown.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, view.w / 2 - 330, 215 + i * 30));
  button(ui, 'back', view.w / 2 - 110, 540, 220, 50, 'BACK', { primary: true });
}

const previewCache = new Map();
function trackPreview(def) {
  if (!previewCache.has(def.id)) previewCache.set(def.id, buildTrack(def, 42));
  return previewCache.get(def.id);
}

export function drawTrackGlyph(ctx, def, x, y, w, h) {
  const track = trackPreview(def);
  ctx.fillStyle = def.theme.ground;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.clip();
  const s = Math.min((w - 16) / track.world.w, (h - 16) / track.world.h);
  const ox = x + (w - track.world.w * s) / 2;
  const oy = y + (h - track.world.h * s) / 2;
  ctx.strokeStyle = def.theme.road;
  ctx.lineWidth = Math.max(3, track.halfWidth * 2 * s);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  track.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(ox + p.x * s, oy + p.y * s) : ctx.lineTo(ox + p.x * s, oy + p.y * s)));
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function drawSelect(ctx, ui, view, sel) {
  veil(ctx, view, 0.78);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 36px system-ui, sans-serif';
  ctx.fillText(sel.mode === 'champ' ? 'CHAMPIONSHIP — PICK YOUR CAR' : 'QUICK RACE — PICK YOUR CAR', view.w / 2, 84);
  // Car cards.
  PLAYER_CARS.forEach((car, i) => {
    const x = view.w / 2 - 480 + i * 330;
    const y = 116;
    const w = 300;
    const h = 196;
    const chosen = sel.carIdx === i;
    ctx.fillStyle = chosen ? 'rgba(255,179,64,0.16)' : 'rgba(24,30,42,0.92)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = chosen ? ACCENT : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = chosen ? 2.6 : 1.2;
    ctx.stroke();
    ui.push({ id: `car-${i}`, x, y, w, h });
    const ghost = { spec: car, x: 0, y: 0, angle: -0.5, steerVis: 0.3 };
    ctx.save();
    ctx.translate(x + w / 2, y + 52);
    ctx.scale(1.7, 1.7);
    drawCar(ctx, ghost);
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText(car.name, x + w / 2, y + 108);
    const bars = statBars(car);
    statBar(ctx, 'SPD', bars.speed, x + 26, y + 128, w - 52);
    statBar(ctx, 'ACC', bars.accel, x + 26, y + 148, w - 52);
    statBar(ctx, 'GRP', bars.grip, x + 26, y + 168, w - 52);
  });
  ctx.fillStyle = DIM;
  ctx.font = '500 14.5px system-ui, sans-serif';
  ctx.fillText(PLAYER_CARS[sel.carIdx].blurb, view.w / 2, 336);

  if (sel.mode === 'quick') {
    ctx.fillStyle = INK;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('AND THE TRACK', view.w / 2, 384);
    TRACKS.forEach((def, i) => {
      const x = view.w / 2 - 480 + (i % 3) * 330;
      const y = 402 + Math.floor(i / 3) * 138;
      const w = 300;
      const h = 122;
      const chosen = sel.trackIdx === i;
      drawTrackGlyph(ctx, def, x, y, w, h - 24);
      if (chosen) {
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.roundRect(x, y, w, h - 24, 8); ctx.stroke();
      }
      ui.push({ id: `track-${i}`, x, y, w, h: h - 24 });
      ctx.fillStyle = chosen ? ACCENT : INK;
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText(def.name, x + w / 2, y + h - 4);
    });
    button(ui, 'start', view.w / 2 - 130, 700, 260, 54, 'START RACE', { primary: true, size: 19 });
  } else {
    const def = trackById(['meadows', 'canyon', 'snow', 'ember'][sel.round || 0]);
    drawTrackGlyph(ctx, def, view.w / 2 - 190, 372, 380, 190);
    ctx.fillStyle = INK;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`Round ${(sel.round || 0) + 1} of 4 — ${def.name}`, view.w / 2, 592);
    ctx.fillStyle = DIM;
    ctx.font = '500 15px system-ui, sans-serif';
    ctx.fillText(def.tagline, view.w / 2, 618);
    button(ui, 'start', view.w / 2 - 130, 648, 260, 54, 'START RACE', { primary: true, size: 19 });
  }
  button(ui, 'back', 26, view.h - 66, 150, 44, 'BACK');
}

function statBar(ctx, label, value, x, y, w) {
  ctx.fillStyle = DIM;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x + 34, y - 4, w - 34, 8);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(x + 34, y - 4, (w - 34) * Math.max(0.05, Math.min(1, value / 100)), 8);
  ctx.textAlign = 'center';
}

export function drawResults(ctx, ui, view, race, rows, champ) {
  veil(ctx, view, 0.62);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillText('RACE RESULTS', view.w / 2, 108);
  ctx.fillStyle = ACCENT;
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText(`${race.track.name} — ${race.lapsTotal} laps`, view.w / 2, 140);
  drawTable(ctx, view.w / 2 - 330, 168, 660, rows, (row) => [
    `${row.pos}`,
    row.name,
    row.totalTime ? formatTime(row.totalTime) : 'DNF',
    row.bestLap ? formatTime(row.bestLap) : '—',
    champ ? `+${row.points}` : '',
  ], ['POS', 'DRIVER', 'TOTAL', 'BEST LAP', champ ? 'PTS' : '']);
  if (champ) {
    button(ui, 'standings', view.w / 2 - 140, 560, 280, 54, 'CHAMPIONSHIP TABLE', { primary: true, size: 16 });
  } else {
    button(ui, 'again', view.w / 2 - 290, 560, 270, 54, 'RACE AGAIN', { primary: true, size: 16 });
    button(ui, 'menu', view.w / 2 + 20, 560, 270, 54, 'MAIN MENU');
  }
}

export function drawStandings(ctx, ui, view, champ, final) {
  veil(ctx, view, 0.66);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 38px system-ui, sans-serif';
  ctx.fillText(final ? 'FINAL STANDINGS' : 'CHAMPIONSHIP TABLE', view.w / 2, 108);
  ctx.fillStyle = DIM;
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(final ? 'Four rounds complete' : `After round ${champ.round + 1} of 4`, view.w / 2, 138);
  const rows = champ.standings().map((r, i) => ({ ...r, pos: i + 1 }));
  drawTable(ctx, view.w / 2 - 300, 168, 600, rows, (row) => [
    `${row.pos}`, row.isPlayer ? 'YOU' : row.name, `${row.points} pts`, row.wins ? `${row.wins} win${row.wins > 1 ? 's' : ''}` : '',
  ], ['POS', 'DRIVER', 'POINTS', '']);
  if (final) {
    button(ui, 'champion', view.w / 2 - 140, 560, 280, 54, 'THE CHAMPION', { primary: true, size: 17 });
  } else {
    button(ui, 'next', view.w / 2 - 140, 560, 280, 54, `ROUND ${champ.round + 2} — ${trackById(['meadows', 'canyon', 'snow', 'ember'][champ.round + 1]).name.toUpperCase()}`, { primary: true, size: 15 });
  }
  button(ui, 'menu', 26, view.h - 66, 150, 44, 'MENU');
}

function drawTable(ctx, x, y, w, rows, cells, heads) {
  const rowH = 40;
  ctx.fillStyle = 'rgba(16,21,30,0.9)';
  ctx.beginPath(); ctx.roundRect(x, y, w, rowH * (rows.length + 1) + 8, 12); ctx.fill();
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.textAlign = 'left';
  const colX = [x + 22, x + 74, x + w * 0.52, x + w * 0.72, x + w * 0.88];
  heads.forEach((h, i) => { if (h) ctx.fillText(h, colX[i], y + 26); });
  rows.forEach((row, ri) => {
    const ry = y + rowH * (ri + 1);
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255,179,64,0.15)';
      ctx.fillRect(x + 6, ry + 5, w - 12, rowH - 4);
    }
    const vals = cells(row);
    ctx.font = ri === 0 ? '700 17px system-ui, sans-serif' : '500 16px system-ui, sans-serif';
    vals.forEach((v, i) => {
      ctx.fillStyle = i === 1 && row.isPlayer ? ACCENT : (ri === 0 && i === 0 ? ACCENT : INK);
      if (v) ctx.fillText(v, colX[i], ry + 27);
    });
    ctx.fillStyle = row.car ? row.car.spec.color : (row.isPlayer ? ACCENT : '#5a6a7d');
    if (row.car) ctx.fillRect(colX[1] - 16, ry + 16, 9, 9);
  });
}

export function drawChampion(ctx, ui, view, champ, t) {
  veil(ctx, view, 0.55);
  // Confetti.
  for (let i = 0; i < 70; i++) {
    const px = ((i * 173.3 + t * (26 + (i % 5) * 9)) % (view.w + 40)) - 20;
    const py = ((i * 97.7 + t * (44 + (i % 7) * 11)) % (view.h + 30)) - 15;
    ctx.fillStyle = ['#ffb340', '#e0483e', '#3f8fd2', '#39c26d', '#ecf0f1'][i % 5];
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(t * 2 + i);
    ctx.fillRect(-4, -2.4, 8, 4.8);
    ctx.restore();
  }
  const winner = champ.champion();
  ctx.textAlign = 'center';
  ctx.fillStyle = ACCENT;
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('★  VELOCITY VALE CHAMPION  ★', view.w / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 68px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 20;
  ctx.fillText(winner ? (winner.isPlayer ? 'YOU!' : winner.name.toUpperCase()) : '—', view.w / 2, 268);
  ctx.shadowBlur = 0;
  const mine = champ.playerStanding();
  ctx.fillStyle = INK;
  ctx.font = '600 21px system-ui, sans-serif';
  if (mine) ctx.fillText(`You finished ${mine.pos}${mine.pos === 1 ? 'st' : mine.pos === 2 ? 'nd' : mine.pos === 3 ? 'rd' : 'th'} overall with ${mine.row.points} points.`, view.w / 2, 322);
  ctx.fillStyle = DIM;
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText('Four rounds. Six tracks in the vale. One crown.', view.w / 2, 356);
  button(ui, 'menu', view.w / 2 - 130, 430, 260, 54, 'MAIN MENU', { primary: true, size: 18 });
}
