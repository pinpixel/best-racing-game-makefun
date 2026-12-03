// track-geometry.js — turns a track definition's control points into a
// smooth closed centreline (Catmull-Rom), precomputes lengths, tangents and
// curvature, places the scenery, and answers distance/progress questions
// the physics, AI and lap counting all share.

import { makeRng } from './random.js';

// Chaikin corner-cutting on the closed control polygon: it never overshoots
// the way a spline through unevenly spaced points does, and it rounds every
// corner into a drivable arc. Five rounds turn a dozen points into a ribbon.
function smoothClosed(points, rounds) {
  let pts = points.map(([x, y]) => ({ x, y }));
  for (let r = 0; r < rounds; r++) {
    const next = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % pts.length];
      next.push({ x: p.x * 0.75 + q.x * 0.25, y: p.y * 0.75 + q.y * 0.25 });
      next.push({ x: p.x * 0.25 + q.x * 0.75, y: p.y * 0.25 + q.y * 0.75 });
    }
    pts = next;
  }
  return pts;
}

// Walks a dense polyline and picks `count` samples evenly by arc length.
function resampleEven(dense, count) {
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1];
    const b = dense[i % dense.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = cum[cum.length - 1];
  const out = [];
  let seg = 0;
  for (let k = 0; k < count; k++) {
    const target = (total * k) / count;
    while (seg < dense.length - 1 && cum[seg + 1] < target) seg++;
    const a = dense[seg % dense.length];
    const b = dense[(seg + 1) % dense.length];
    const span = cum[seg + 1] - cum[seg] || 1;
    const f = (target - cum[seg]) / span;
    out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
  }
  return out;
}

export function buildTrack(def, seed) {
  const rng = makeRng(seed);
  const raw = resampleEven(smoothClosed(def.points, 5), 220);
  const n = raw.length;
  const pts = raw.map((p, i) => {
    const prev = raw[(i - 1 + n) % n];
    const next = raw[(i + 1) % n];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: p.x, y: p.y, tx: dx / len, ty: dy / len, cum: 0, curve: 0 };
  });
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    a.cum = total;
    total += Math.hypot(b.x - a.x, b.y - a.y);
  }
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 2 + n) % n];
    const b = pts[(i + 2) % n];
    const cross = a.tx * b.ty - a.ty * b.tx;
    const dot = a.tx * b.tx + a.ty * b.ty;
    pts[i].curve = Math.atan2(cross, dot) / 4; // signed bend per sample step
  }
  const track = {
    def, name: def.name, theme: def.theme, world: def.world,
    halfWidth: def.halfWidth, laps: def.laps,
    pts, count: n, totalLen: total, sampleSpacing: total / n,
    decor: [], startAngle: Math.atan2(pts[0].ty, pts[0].tx),
  };
  track.decor = scatterDecor(track, rng);
  return track;
}

function scatterDecor(track, rng) {
  const { world, theme } = track;
  const items = [];
  const kinds = {
    meadow: ['tree', 'tree', 'bush', 'flowers'],
    canyon: ['rock', 'cactus', 'rock', 'mesa'],
    harbor: ['lamp', 'crate', 'lamp', 'container'],
    snow: ['pine', 'pine', 'drift', 'rock'],
    dunes: ['stone', 'scrub', 'stone', 'dune'],
    ember: ['lava', 'rock', 'lava', 'spire'],
  }[theme.decor] || ['tree'];
  let tries = 0;
  while (items.length < 240 && tries < 3000) {
    tries++;
    const x = 60 + rng() * (world.w - 120);
    const y = 60 + rng() * (world.h - 120);
    const near = nearestSample(track, x, y, -1, 60);
    const clear = track.halfWidth + 26 + rng() * 190;
    if (near.dist < clear) continue;
    items.push({
      kind: kinds[Math.floor(rng() * kinds.length)],
      x, y, s: 0.7 + rng() * 0.9, rot: rng() * Math.PI * 2, shade: rng(),
    });
  }
  return items;
}

// Nearest centreline sample to a point. With a hint index, searches a window
// around it (fast, for cars in motion); without, scans the whole lap.
export function nearestSample(track, x, y, hint, window) {
  const n = track.count;
  let best = -1;
  let bestD2 = Infinity;
  const scan = (i) => {
    const p = track.pts[i];
    const d2 = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d2 < bestD2) { bestD2 = d2; best = i; }
  };
  if (hint >= 0 && window) {
    for (let k = -window; k <= window; k++) scan((hint + k + n * 2) % n);
  } else {
    for (let i = 0; i < n; i++) scan(i);
  }
  const p = track.pts[best];
  return { index: best, dist: Math.sqrt(bestD2), px: p.x, py: p.y };
}

// Advance a car's unwrapped along-track distance using its last sample.
export function advanceAlong(track, state, x, y) {
  const near = nearestSample(track, x, y, state.sample, 26);
  let delta = track.pts[near.index].cum - track.pts[state.sample].cum;
  if (delta < -track.totalLen / 2) delta += track.totalLen;
  if (delta > track.totalLen / 2) delta -= track.totalLen;
  state.sample = near.index;
  state.along += delta;
  state.offroad = near.dist > track.halfWidth - 6;
  return near;
}

// Point and heading at an along-track distance (grid slots, AI targets).
export function poseAt(track, along, lateral) {
  const total = track.totalLen;
  const d = ((along % total) + total) % total;
  let lo = 0;
  let hi = track.count - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (track.pts[mid].cum < d) lo = mid + 1; else hi = mid;
  }
  const i = lo % track.count;
  const p = track.pts[i];
  return {
    x: p.x + (-p.ty) * lateral,
    y: p.y + (p.tx) * lateral,
    angle: Math.atan2(p.ty, p.tx),
    index: i,
  };
}

// Worst curvature in the samples just ahead of an along distance.
export function maxCurveAhead(track, along, samples) {
  const start = poseAt(track, along, 0).index;
  let worst = 0;
  for (let k = 0; k < samples; k += 2) {
    const c = Math.abs(track.pts[(start + k) % track.count].curve);
    if (c > worst) worst = c;
  }
  return worst;
}
