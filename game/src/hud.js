// hud.js — everything drawn over the race: lap and time, position, the
// speed readout, the live standings strip, the track minimap, countdown
// lights and the big centre flashes. All of it hugs the screen edges so the
// interface stays off the road.

import { formatTime } from './race.js';

const PANEL = 'rgba(10,14,22,0.66)';
const INK = '#eef3f8';
const DIM = '#9fb0c3';
const ACCENT = '#ffb340';

export function drawHud(ctx, race, view) {
  const { player } = race;
  panel(ctx, 14, 14, 216, 64);
  ctx.fillStyle = DIM;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(race.track.name.toUpperCase(), 28, 36);
  ctx.fillStyle = INK;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(`LAP ${race.lapOf(player)}/${race.lapsTotal}`, 28, 66);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(formatTime(race.time), 138, 66);

  // Position, big at the top right.
  const pos = race.playerPosition();
  panel(ctx, view.w - 150, 14, 136, 64);
  ctx.textAlign = 'center';
  ctx.fillStyle = ACCENT;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(`${pos}${suffix(pos)}`, view.w - 82, 56);
  ctx.fillStyle = DIM;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText(`OF ${race.cars.length} RACERS`, view.w - 82, 72);

  drawStandings(ctx, race, view);
  drawMinimap(ctx, race, view);
  drawSpeedo(ctx, race, view);
  if (race.state === 'countdown') drawCountdown(ctx, race, view);
  if (race.flash && race.time < race.flash.until) drawFlash(ctx, race.flash, view);
  else if (race.flash && race.state === 'countdown') drawFlash(ctx, race.flash, view);
}

function suffix(n) { return n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'; }

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();
}

function drawStandings(ctx, race, view) {
  const rows = race.positions();
  const x = view.w - 168;
  const y = 92;
  panel(ctx, x, y, 154, 22 + rows.length * 19);
  ctx.font = '600 12.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  rows.forEach((car, i) => {
    const ry = y + 24 + i * 19;
    ctx.fillStyle = car.spec.color;
    ctx.fillRect(x + 10, ry - 9, 10, 10);
    ctx.fillStyle = car.isPlayer ? ACCENT : INK;
    const label = car.isPlayer ? 'YOU' : car.name.split(' ')[0].toUpperCase();
    ctx.fillText(`${i + 1}  ${label}`, x + 26, ry);
    if (car.finished) {
      ctx.fillStyle = DIM;
      ctx.textAlign = 'right';
      ctx.fillText('FIN', x + 146, ry);
      ctx.textAlign = 'left';
    }
  });
}

function drawMinimap(ctx, race, view) {
  const w = 196;
  const h = 138;
  const x = 14;
  const y = view.h - h - 14;
  panel(ctx, x, y, w, h);
  const track = race.track;
  const pad = 14;
  const sx = (w - pad * 2) / track.world.w;
  const sy = (h - pad * 2) / track.world.h;
  const s = Math.min(sx, sy);
  const ox = x + (w - track.world.w * s) / 2;
  const oy = y + (h - track.world.h * s) / 2;
  ctx.strokeStyle = 'rgba(240,244,248,0.85)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  track.pts.forEach((p, i) => {
    const mx = ox + p.x * s;
    const my = oy + p.y * s;
    return i === 0 ? ctx.moveTo(mx, my) : ctx.lineTo(mx, my);
  });
  ctx.closePath();
  ctx.stroke();
  // Start tick.
  const sp = track.pts[0];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + sp.x * s - 3, oy + sp.y * s - 1.4, 6, 2.8);
  for (const car of race.cars) {
    ctx.fillStyle = car.isPlayer ? ACCENT : car.spec.color;
    ctx.beginPath();
    ctx.arc(ox + car.x * s, oy + car.y * s, car.isPlayer ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
    if (car.isPlayer) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke(); }
  }
}

function drawSpeedo(ctx, race, view) {
  const kmh = Math.round(Math.abs(race.player.forwardSpeed) * 0.56);
  const w = 168;
  const x = view.w - w - 14;
  const y = view.h - 84;
  panel(ctx, x, y, w, 70);
  ctx.textAlign = 'right';
  ctx.fillStyle = INK;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(`${kmh}`, x + w - 44, y + 46);
  ctx.fillStyle = DIM;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('km/h', x + w - 12, y + 46);
  // Throttle-to-redline bar.
  const ratio = Math.min(1, Math.abs(race.player.forwardSpeed) / race.player.spec.topSpeed);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x + 12, y + 56, w - 24, 6);
  ctx.fillStyle = ratio > 0.88 ? '#e0483e' : ACCENT;
  ctx.fillRect(x + 12, y + 56, (w - 24) * ratio, 6);
}

function drawCountdown(ctx, race, view) {
  const n = Math.ceil(race.countdown);
  // Start lights: three red lamps filling, then green at GO (flash covers it).
  const cx = view.w / 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(cx - 44 + i * 44, 92, 15, 0, Math.PI * 2);
    ctx.fillStyle = race.countdown <= 3 - i ? '#e0483e' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.stroke();
  }
  if (n >= 1 && n <= 3) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 92px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 18;
    ctx.fillText(`${n}`, cx, view.h / 2 - 30);
    ctx.shadowBlur = 0;
  }
}

function drawFlash(ctx, flash, view) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 16;
  ctx.fillText(flash.text, view.w / 2, view.h / 2 - 60);
  ctx.shadowBlur = 0;
  if (flash.sub) {
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(flash.sub, view.w / 2, view.h / 2 - 26);
  }
}
