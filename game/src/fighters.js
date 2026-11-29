// Ember Clash — fighters.js: one Fighter, its state machine and its moves.
// States: idle, walk, jump, crouch, block, attack (startup/active/recovery),
// hitstun, blockstun, down, win. An attack only lands during its active
// frames, inside its range, and only once per swing.
import { ARENA, MOVES } from './config.js';

export const STATES = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', CROUCH: 'crouch', BLOCK: 'block',
  ATTACK: 'attack', HIT: 'hit', BLOCKSTUN: 'blockstun', DOWN: 'down', WIN: 'win',
};

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.state = STATES.IDLE;
    this.stateTime = 0;
    this.animTime = 0;
    this.health = ARENA.maxHealth;
    this.meter = 0;
    this.roundsWon = 0;
    this.attack = null; // { move, phase, timer, hitDone }
    this.airborne = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.flash = 0; // white hit flash timer
    this.tauntLine = def.taunt;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get alive() { return this.health > 0; }
  get busy() {
    return this.state === STATES.ATTACK || this.state === STATES.HIT
      || this.state === STATES.BLOCKSTUN || this.state === STATES.DOWN || this.state === STATES.WIN;
  }

  reset(x, facing) {
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.state = STATES.IDLE;
    this.stateTime = 0;
    this.attack = null;
    this.airborne = false;
    this.health = ARENA.maxHealth;
    this.meter = 0;
    this.flash = 0;
  }

  startAttack(moveName) {
    if (this.busy || this.airborne) return null;
    const base = MOVES[moveName];
    if (!base) return null;
    if (moveName === 'special') {
      if (this.meter < base.meterCost) return null;
      this.meter -= base.meterCost;
    }
    const move = { ...base, damage: Math.round(base.damage * this.def.damageMul) };
    this.attack = { move, phase: 'startup', timer: move.startup, hitDone: false };
    this.state = STATES.ATTACK;
    this.stateTime = 0;
    this.vx = 0;
    return move;
  }

  startBlock() {
    if (this.busy || this.airborne) return;
    this.state = STATES.BLOCK;
    this.stateTime = 0;
    this.vx = 0;
  }

  takeHit(move, attacker, blocked) {
    if (this.state === STATES.DOWN || this.state === STATES.WIN) return 0;
    if (blocked) {
      this.state = STATES.BLOCKSTUN;
      this.stateTime = 0;
      this.attack = null;
      this.lastBlockstun = move.blockstun;
      this.health = Math.max(0, this.health - 1); // chip damage
      this.meter = Math.min(ARENA.maxMeter, this.meter + 4);
      this.vx = attacker.facing * move.pushback * 0.7;
      return 1;
    }
    this.state = STATES.HIT;
    this.stateTime = 0;
    this.attack = null;
    this.lastHitstun = move.hitstun;
    this.health = Math.max(0, this.health - move.damage);
    this.meter = Math.min(ARENA.maxMeter, this.meter + move.meter);
    this.flash = 6;
    this.vx = attacker.facing * move.pushback;
    if (this.health <= 0) {
      this.state = STATES.DOWN;
      this.stateTime = 0;
      this.vy = -9;
      this.airborne = true;
    }
    return move.damage;
  }

  gainMeter(amount) {
    this.meter = Math.min(ARENA.maxMeter, this.meter + amount);
  }

  // Advance one 60fps frame. `input` is {left,right,jump,block,jab,kick,sweep,special,dash}
  // from a human or the CPU; `events` collects sounds the match should play.
  step(input, events) {
    this.stateTime += 1;
    this.animTime += 1;
    if (this.flash > 0) this.flash -= 1;
    if (this.dashCooldown > 0) this.dashCooldown -= 1;

    // Attack phases run their own clock.
    if (this.state === STATES.ATTACK && this.attack) {
      const a = this.attack;
      a.timer -= 1;
      if (a.phase === 'startup' && a.timer <= 0) { a.phase = 'active'; a.timer = a.move.active; }
      else if (a.phase === 'active' && a.timer <= 0) { a.phase = 'recovery'; a.timer = a.move.recovery; }
      else if (a.phase === 'recovery' && a.timer <= 0) {
        this.attack = null;
        this.state = STATES.IDLE;
        this.stateTime = 0;
      }
      this.vx = 0;
    } else if (this.state === STATES.HIT) {
      if (this.stateTime >= (this.lastHitstun || 13)) { this.state = STATES.IDLE; this.stateTime = 0; }
    } else if (this.state === STATES.BLOCKSTUN) {
      if (this.stateTime >= (this.lastBlockstun || 7)) { this.state = STATES.IDLE; this.stateTime = 0; }
    } else if (this.state === STATES.DOWN) {
      // stays down until the match resets the round
    } else if (this.state === STATES.WIN) {
      // victory pose holds
    } else if (!this.airborne) {
      // Free states: walk, jump, crouch, block, attacks.
      if (input.block) {
        if (this.state !== STATES.BLOCK) this.startBlock();
      } else if (input.jab) {
        this.startAttack('jab');
        events.push('jab');
      } else if (input.kick) {
        this.startAttack('kick');
        events.push('kick');
      } else if (input.sweep) {
        this.startAttack('sweep');
        events.push('sweep');
      } else if (input.special) {
        const m = this.startAttack('special');
        if (m) events.push('special');
      } else if (input.jump) {
        this.vy = this.def.jumpVelocity;
        this.airborne = true;
        this.state = STATES.JUMP;
        this.stateTime = 0;
        events.push('jump');
      } else if (input.left || input.right) {
        const dir = input.left ? -1 : 1;
        this.facing = dir;
        this.vx = dir * this.def.walkSpeed * this.def.speedMul;
        this.state = STATES.WALK;
        if (input.dash && this.dashCooldown <= 0 && this.dashTimer <= 0) {
          this.dashTimer = 10;
          this.dashCooldown = 40;
          events.push('dash');
        }
      } else {
        this.state = STATES.IDLE;
        this.vx = 0;
      }
      if (this.state === STATES.BLOCK && !input.block) {
        this.state = STATES.IDLE;
        this.stateTime = 0;
      }
      if (this.dashTimer > 0) {
        this.dashTimer -= 1;
        this.vx = this.facing * ARENA.dashSpeed;
      }
    }

    // Physics: gravity and the floor, then the walls.
    if (this.airborne) {
      // A little air control: drift toward the held direction.
      if (input.left || input.right) {
        const dir = input.left ? -1 : 1;
        this.vx = dir * this.def.walkSpeed * 0.55 * this.def.speedMul;
      }
      this.vy += ARENA.gravity;
      this.y += this.vy;
      if (this.y >= ARENA.groundY) {
        this.y = ARENA.groundY;
        this.vy = 0;
        this.airborne = false;
        if (this.state === STATES.JUMP) { this.state = STATES.IDLE; this.stateTime = 0; }
        if (this.state === STATES.DOWN) { this.vy = 0; }
      }
    }
    this.x += this.vx;
    const half = this.width / 2;
    if (this.x < ARENA.leftWall + half) this.x = ARENA.leftWall + half;
    if (this.x > ARENA.rightWall - half) this.x = ARENA.rightWall - half;
    if (this.state === STATES.ATTACK || this.state === STATES.HIT || this.state === STATES.BLOCKSTUN) {
      this.vx *= 0.6; // friction while stunned or swinging
    }
  }

  // The attack's hitbox this frame, or null outside its active frames.
  activeHitbox() {
    if (this.state !== STATES.ATTACK || !this.attack || this.attack.phase !== 'active') return null;
    const m = this.attack.move;
    const reach = m.range * (this.def.id === 'ember' ? 1.05 : 1.0);
    const front = this.x + this.facing * (this.width / 2);
    return {
      x: this.facing === 1 ? front : front - reach,
      y: this.y - this.height + (m.low ? 46 : 10),
      w: reach,
      h: m.low ? 46 : 96,
      move: m,
    };
  }

  bodyBox() {
    const crouch = this.state === STATES.CROUCH || this.state === STATES.BLOCK;
    return {
      x: this.x - this.width / 2,
      y: this.y - (crouch ? this.height * 0.72 : this.height),
      w: this.width,
      h: crouch ? this.height * 0.72 : this.height,
    };
  }
}
