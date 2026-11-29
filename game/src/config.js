// Ember Clash — config.js: arena, fighters, moves and match rules.
// One clear job: every number the game balances on lives here, so a move's
// reach, damage and recovery can be read (and tuned) in one place.
export const ARENA = {
  width: 1280,
  height: 720,
  groundY: 606,
  leftWall: 70,
  rightWall: 1210,
  gravity: 0.85,
  roundSeconds: 60,
  roundsToWin: 2,
  maxHealth: 100,
  maxMeter: 100,
  walkSpeed: 4.6,
  dashSpeed: 11,
  jumpVelocity: -16.5,
};

// A move: how far it reaches, how hard it hits, how long it takes to come
// out and to recover. Jab is fast and short; roundhouse is slow and long;
// the special is a projectile that costs meter.
export const MOVES = {
  jab: { name: 'jab', damage: 6, range: 78, startup: 4, active: 3, recovery: 9, hitstun: 13, blockstun: 7, pushback: 5, meter: 8 },
  kick: { name: 'kick', damage: 11, range: 118, startup: 9, active: 4, recovery: 16, hitstun: 18, blockstun: 10, pushback: 9, meter: 12 },
  sweep: { name: 'sweep', damage: 8, range: 96, startup: 12, active: 4, recovery: 20, hitstun: 22, blockstun: 11, pushback: 7, meter: 10, low: true },
  special: { name: 'special', damage: 14, range: 0, startup: 14, active: 2, recovery: 22, hitstun: 20, blockstun: 12, pushback: 10, meterCost: 50 },
};

// Two original fighters. Ember the flame-fox is quick and light; Boulder the
// stone-badger is slow, heavy and hits harder. Same move set, different
// numbers: the match-up is learning which range belongs to whom.
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'the Flame-Fox',
    color: '#ff7a2f',
    dark: '#c33d00',
    light: '#ffc46b',
    accent: '#ffe9a8',
    walkSpeed: 5.2,
    jumpVelocity: -17.5,
    damageMul: 0.9,
    speedMul: 1.12,
    height: 178,
    width: 56,
    taunt: 'Catch me if you can!',
  },
  boulder: {
    id: 'boulder',
    name: 'BOULDER',
    title: 'the Stone-Badger',
    color: '#5f8fd0',
    dark: '#2e4a7a',
    light: '#9ec2f2',
    accent: '#d8e6ff',
    walkSpeed: 4.0,
    jumpVelocity: -15.0,
    damageMul: 1.25,
    speedMul: 0.92,
    height: 196,
    width: 74,
    taunt: 'The mountain does not move.',
  },
};

// Keyboard map. Player 1 fights from the left on WASD + F/G/H; player 2
// from the right on the arrow keys + , . / — both on one keyboard, one screen.
export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', kick: 'KeyG', sweep: 'KeyV', special: 'KeyH', dash: 'ShiftLeft' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', kick: 'Period', sweep: 'KeyM', special: 'Slash', dash: 'ShiftRight' },
};

export const STAGE = {
  name: 'SUNSET ROOFTOP',
  skyTop: '#2b1e4f',
  skyMid: '#b23a5e',
  skyLow: '#ff9a3d',
  sun: '#ffd76b',
  floor: '#3a2f4a',
  floorTop: '#57456e',
  rail: '#241a33',
};
