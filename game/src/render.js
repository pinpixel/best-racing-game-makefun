// render.js — paints a track once into a world-sized canvas (terrain,
// road, kerbs, start line, scenery) and then blits the camera's slice of it
// each frame, with the night shading and headlights for the dark circuits.

import { makeRng } from './random.js';

export function buildWorldCanvas(track, seed) {
  const { world, theme } = track;
  const canvas = document.createElement('canvas');
  canvas.width = world.w;
  canvas.height = world.h;
  const ctx = canvas.getContext('2d');
  const rng = makeRng(seed ^ 0x51ab);

  ctx.fillStyle = theme.ground;
  ctx.fillRect(0, 0, world.w, world.h);
  // Terrain patches for a hand-made feel.
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = rng() < 0.5 ? theme.patch : theme.patchAlt;
    ctx.globalAlpha = 0.14 + rng() * 0.22;
    ctx.beginPath();
    ctx.ellipse(rng() * world.w, rng() * world.h, 40 + rng() * 150, 26 + rng() * 90, rng() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawRoad(ctx, track);
  for (const item of track.decor) drawDecor(ctx, item, theme);
  drawStartLine(ctx, track);
  return canvas;
}

function centrelinePath(ctx, track) {
  ctx.beginPath();
  track.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
}

function drawRoad(ctx, track) {
  const { theme } = track;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Pale edge band, then the asphalt itself, then a dashed centreline.
  ctx.strokeStyle = theme.roadEdge;
  ctx.lineWidth = track.halfWidth * 2 + 7;
  centrelinePath(ctx, track);
  ctx.stroke();
  ctx.strokeStyle = theme.road;
  ctx.lineWidth = track.halfWidth * 2;
  centrelinePath(ctx, track);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([26, 34]);
  centrelinePath(ctx, track);
  ctx.stroke();
  ctx.setLineDash([]);
  drawKerbs(ctx, track);
}

// Red/white (themed) kerb blocks on the outside and inside of real corners.
function drawKerbs(ctx, track) {
  const { theme } = track;
  const n = track.count;
  for (let i = 0; i < n; i += 2) {
    const p = track.pts[i];
    if (Math.abs(p.curve) < 0.02) continue;
    for (const side of [-1, 1]) {
      const ex = p.x + -p.ty * side * (track.halfWidth + 2);
      const ey = p.y + p.tx * side * (track.halfWidth + 2);
      ctx.fillStyle = (i >> 1) % 2 === 0 ? theme.kerbA : theme.kerbB;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(Math.atan2(p.ty, p.tx));
      ctx.fillRect(-7, -3.4, 14, 6.8);
      ctx.restore();
    }
  }
}

function drawStartLine(ctx, track) {
  const p = track.pts[0];
  const angle = Math.atan2(p.ty, p.tx);
  const cols = 10;
  const rows = 2;
  const cell = (track.halfWidth * 2) / cols;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(angle);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f4f4f4' : '#15161a';
      ctx.fillRect(-cell + r * cell, -track.halfWidth + c * cell, cell, cell);
    }
  }
  ctx.restore();
}

function drawDecor(ctx, item, theme) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.rot);
  const s = item.s;
  switch (item.kind) {
    case 'tree': {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(3, 4, 17 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = item.shade < 0.5 ? '#2e6b27' : '#387d2f';
      ctx.beginPath(); ctx.arc(0, 0, 15 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4c9440';
      ctx.beginPath(); ctx.arc(-4 * s, -3 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'pine': {
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.beginPath(); ctx.ellipse(3, 4, 13 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2c5f46';
      ctx.beginPath(); ctx.arc(0, 0, 12 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3d7a58';
      ctx.beginPath(); ctx.arc(-3 * s, -3 * s, 7.5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f4f8fa';
      ctx.beginPath(); ctx.arc(-1 * s, -1 * s, 4.4 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'bush':
      ctx.fillStyle = '#3a7d33';
      ctx.beginPath(); ctx.arc(0, 0, 8 * s, 0, Math.PI * 2); ctx.fill();
      break;
    case 'flowers':
      ctx.fillStyle = '#e86a92';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc((item.shade - 0.5) * 14 * i * 0.3, (i % 3 - 1) * 5, 2.2, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'rock': case 'stone': {
      ctx.fillStyle = theme.decor === 'snow' ? '#b9c6cf' : '#8d8578';
      ctx.beginPath();
      ctx.moveTo(-11 * s, 6 * s); ctx.lineTo(-4 * s, -8 * s); ctx.lineTo(7 * s, -6 * s); ctx.lineTo(12 * s, 5 * s); ctx.closePath(); ctx.fill();
      break;
    }
    case 'cactus':
      ctx.strokeStyle = '#3e7d44';
      ctx.lineWidth = 5 * s;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 10 * s); ctx.lineTo(0, -10 * s); ctx.moveTo(0, -2 * s); ctx.lineTo(-8 * s, -6 * s); ctx.moveTo(0, 2 * s); ctx.lineTo(8 * s, -3 * s); ctx.stroke();
      break;
    case 'mesa': case 'dune': case 'drift': {
      ctx.fillStyle = theme.patch;
      ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.ellipse(0, 0, 30 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }
    case 'scrub':
      ctx.strokeStyle = '#a8842f';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(-4 * s, -6 * s); ctx.moveTo(0, 4); ctx.lineTo(1, -8 * s); ctx.moveTo(0, 4); ctx.lineTo(5 * s, -5 * s); ctx.stroke();
      break;
    case 'lamp': {
      ctx.fillStyle = '#20242c';
      ctx.fillRect(-1.6, -1.6, 3.2, 3.2);
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 26 * s);
      glow.addColorStop(0, 'rgba(255,196,92,0.85)');
      glow.addColorStop(1, 'rgba(255,196,92,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 0, 26 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'crate': case 'container': {
      ctx.fillStyle = item.shade < 0.5 ? '#5a4632' : '#37505e';
      ctx.fillRect(-13 * s, -8 * s, 26 * s, 16 * s);
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.strokeRect(-13 * s, -8 * s, 26 * s, 16 * s);
      break;
    }
    case 'lava': {
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 22 * s);
      glow.addColorStop(0, 'rgba(255,110,30,0.95)');
      glow.addColorStop(0.55, 'rgba(210,60,16,0.55)');
      glow.addColorStop(1, 'rgba(210,60,16,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.ellipse(0, 0, 20 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'spire': {
      ctx.fillStyle = '#191210';
      ctx.beginPath(); ctx.moveTo(-8 * s, 8 * s); ctx.lineTo(0, -16 * s); ctx.lineTo(9 * s, 8 * s); ctx.closePath(); ctx.fill();
      break;
    }
  }
  ctx.restore();
}

// Blits the static world and the skid layer for the camera's view.
export function drawWorld(ctx, worldCanvas, skidCanvas, cam) {
  ctx.drawImage(worldCanvas, cam.x, cam.y, cam.w, cam.h, 0, 0, cam.w, cam.h);
  if (skidCanvas) ctx.drawImage(skidCanvas, cam.x, cam.y, cam.w, cam.h, 0, 0, cam.w, cam.h);
}

// A translucent dusk over the view plus a headlight wedge ahead of each car.
export function drawNightShade(ctx, cars, cam, theme) {
  if (!theme.night) return;
  ctx.fillStyle = 'rgba(8,10,26,0.28)';
  ctx.fillRect(0, 0, cam.w, cam.h);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const car of cars) {
    const x = car.x - cam.x;
    const y = car.y - cam.y;
    const fx = Math.cos(car.angle);
    const fy = Math.sin(car.angle);
    const grad = ctx.createRadialGradient(x, y, 6, x + fx * 60, y + fy * 60, 120);
    grad.addColorStop(0, 'rgba(255,230,160,0.20)');
    grad.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + fx * 120 - fy * 34, y + fy * 120 + fx * 34);
    ctx.lineTo(x + fx * 120 + fy * 34, y + fy * 120 - fx * 34);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
