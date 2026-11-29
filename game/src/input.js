// Ember Clash — input.js: keyboard and mouse. Held keys are read every
// frame; attack keys are edge-triggered (one press = one swing) so a held
// key never auto-combos. Mouse clicks drive the on-screen buttons
// (FIGHT, REMATCH, CPU toggle) and the mute button.
import { KEYS } from './config.js';

function blankInput() {
  return { left: false, right: false, jump: false, block: false, jab: false, kick: false, sweep: false, special: false, dash: false };
}

export class Input {
  constructor(onAction) {
    this.held = new Set();
    this.pressed = new Set(); // codes pressed since last frame, drained by read()
    this.onAction = onAction; // (action) => void for Enter/R/C/M keys
    this.mouse = { x: 0, y: 0 };
    this.clicked = null; // {x,y} drained by readClick()
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.held.add(e.code);
      this.pressed.add(e.code);
      if (e.code === 'Enter') this.onAction('start');
      if (e.code === 'KeyR') this.onAction('rematch');
      if (e.code === 'KeyC') this.onAction('cpu');
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      this.held.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
      this.pressed.clear();
    });
  }

  playerInput(map) {
    const input = blankInput();
    input.left = this.held.has(map.left);
    input.right = this.held.has(map.right);
    input.jump = this.pressed.has(map.jump);
    input.block = this.held.has(map.block);
    input.jab = this.pressed.has(map.jab);
    input.kick = this.pressed.has(map.kick);
    input.sweep = this.pressed.has(map.sweep);
    input.special = this.pressed.has(map.special);
    input.dash = this.held.has(map.dash);
    return input;
  }

  read() {
    const p1 = this.playerInput(KEYS.p1);
    const p2 = this.playerInput(KEYS.p2);
    this.pressed.clear();
    return { p1, p2 };
  }

  // Drain one mouse click, if any, and report its canvas coordinates.
  readClick() {
    const c = this.clicked;
    this.clicked = null;
    return c;
  }

  attachCanvas(canvas) {
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    });
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.clicked = {
        x: (e.clientX - rect.left) * (canvas.width / rect.width),
        y: (e.clientY - rect.top) * (canvas.height / rect.height),
      };
    });
  }
}
