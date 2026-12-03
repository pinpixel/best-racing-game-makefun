// championship.js — the 4-round Velocity Vale GP championship: which track
// comes next, the points each race awards, and the standings table.

import { CHAMPIONSHIP_ORDER, trackById } from './tracks.js';
import { POINTS } from './race.js';

export class Championship {
  constructor() {
    this.round = 0;                 // index into CHAMPIONSHIP_ORDER
    this.table = new Map();         // name -> {name, points, wins, isPlayer}
    this.history = [];              // results per round, for the record
    this.recorded = false;          // whether the current race was scored
  }

  currentTrackDef() {
    return trackById(CHAMPIONSHIP_ORDER[this.round]);
  }

  isLastRound() {
    return this.round >= CHAMPIONSHIP_ORDER.length - 1;
  }

  isOver() {
    return this.round >= CHAMPIONSHIP_ORDER.length;
  }

  recordResults(results) {
    if (this.recorded) return;
    this.recorded = true;
    this.history.push(results);
    for (const row of results) {
      const entry = this.table.get(row.name) || { name: row.name, points: 0, wins: 0, isPlayer: row.isPlayer };
      entry.points += POINTS[row.pos - 1] || 0;
      if (row.pos === 1) entry.wins += 1;
      entry.isPlayer = row.isPlayer;
      this.table.set(row.name, entry);
    }
  }

  advance() {
    this.round += 1;
    this.recorded = false;
  }

  standings() {
    return [...this.table.values()].sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name));
  }

  champion() {
    return this.standings()[0] || null;
  }

  playerStanding() {
    const rows = this.standings();
    const idx = rows.findIndex((r) => r.isPlayer);
    return idx >= 0 ? { pos: idx + 1, row: rows[idx] } : null;
  }
}
