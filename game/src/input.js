// input.js — keyboard and mouse state for the game: held driving keys,
// one-shot pressed keys for menus, and canvas clicks with logical coords.

const DRIVE_KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'drift',
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = { up: false, down: false, left: false, right: false, drift: false };
    this.pressed = new Set();
    this.clicks = [];
    this.mouse = { x: 0, y: 0 };

    window.addEventListener('keydown', (ev) => {
      const drive = DRIVE_KEYS[ev.code];
      if (drive) {
        this.held[drive] = true;
        ev.preventDefault();
      }
      if (!ev.repeat) this.pressed.add(ev.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) ev.preventDefault();
    });
    window.addEventListener('keyup', (ev) => {
      const drive = DRIVE_KEYS[ev.code];
      if (drive) this.held[drive] = false;
    });
    canvas.addEventListener('mousemove', (ev) => {
      this.mouse = this.toLogical(ev);
    });
    canvas.addEventListener('mousedown', (ev) => {
      const p = this.toLogical(ev);
      this.clicks.push(p);
      this.mouse = p;
    });
  }

  toLogical(ev) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * this.canvas.height,
    };
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  takeClicks() {
    const out = this.clicks;
    this.clicks = [];
    return out;
  }

  endFrame() {
    this.pressed.clear();
  }
}
