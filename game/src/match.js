// Ember Clash — match.js: the match itself. Phases: title → intro → fight
// → roundEnd → (next round or matchEnd). It owns the round timer, hit
// resolution (range, block, chip), projectiles, hitstop, screen shake and
// the particle sparks — the fighters only own their own state.
import { ARENA, FIGHTERS, MOVES } from './config.js';
import { Fighter, STATES } from './fighters.js';

export const PHASES = {
  TITLE: 'title', INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'roundEnd', MATCH_END: 'matchEnd',
};

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Match {
  constructor(seed = 1) {
    this.seed = seed;
    this.p1 = new Fighter(FIGHTERS.ember, 420, 1);
    this.p2 = new Fighter(FIGHTERS.boulder, 860, -1);
    this.phase = PHASES.TITLE;
    this.phaseTime = 0;
    this.round = 1;
    this.timerFrames = ARENA.roundSeconds * 60;
    this.banner = '';
    this.bannerSub = '';
    this.winner = null;
    this.hitstop = 0;
    this.shake = 0;
    this.sparks = []; // {x,y,vx,vy,life,maxLife,color,size}
    this.projectiles = []; // {x,y,vx,owner,damage,life,color,r}
    this.events = []; // sound events drained by main.js each frame
    this.cpuP2 = false; // press C: a simple AI plays Boulder
    this.cpuTimer = 0;
    this.lastRoundWinner = null;
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(420, 1);
    this.p2.reset(860, -1);
    this.projectiles = [];
    this.sparks = [];
    this.timerFrames = ARENA.roundSeconds * 60;
    this.phase = PHASES.INTRO;
    this.phaseTime = 0;
    this.banner = `ROUND ${this.round}`;
    this.bannerSub = 'First to 2 rounds takes the match';
    this.winner = null;
    this.events.push('bell');
  }

  endRound(winner, reason) {
    this.lastRoundWinner = winner;
    winner.roundsWon += 1;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    winner.state = STATES.WIN;
    winner.stateTime = 0;
    winner.attack = null;
    this.phase = PHASES.ROUND_END;
    this.phaseTime = 0;
    this.banner = reason === 'timeout' ? 'TIME UP' : 'K.O.!';
    this.bannerSub = `${winner.def.name} takes round ${this.round}`;
    this.events.push(reason === 'timeout' ? 'roundWin' : 'ko');
    if (loser.state !== STATES.DOWN) {
      loser.state = STATES.DOWN;
      loser.stateTime = 0;
    }
  }

  endMatch() {
    this.phase = PHASES.MATCH_END;
    this.phaseTime = 0;
    this.winner = this.p1.roundsWon >= ARENA.roundsToWin ? this.p1 : this.p2;
    this.winner.state = STATES.WIN;
    this.banner = `${this.winner.def.name} WINS!`;
    this.bannerSub = `${this.winner.def.name} ${this.winner.roundsWon} — ${this.winner === this.p1 ? this.p2.def.name : this.p1.def.name} ${this.winner === this.p1 ? this.p2.roundsWon : this.p1.roundsWon} · press R or click REMATCH`;
    this.events.push('roundWin');
  }

  spawnSpark(x, y, color, n = 10, power = 1) {
    for (let i = 0; i < n; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (1 + Math.random() * 4) * power;
      this.sparks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        life: 14 + Math.floor(Math.random() * 12),
        maxLife: 26,
        color,
        size: 2 + Math.random() * 3.5,
      });
    }
  }

  spawnProjectile(owner) {
    const dir = owner.facing;
    this.projectiles.push({
      x: owner.x + dir * (owner.width / 2 + 14),
      y: owner.y - owner.height * 0.62,
      vx: dir * 9,
      owner,
      damage: Math.round(14 * owner.def.damageMul),
      life: 150,
      color: owner.def.id === 'ember' ? '#ff9a3d' : '#9ec2f2',
      r: owner.def.id === 'ember' ? 13 : 16,
    });
    this.events.push('special');
  }

  // Resolve one attacker's active hitbox against the defender.
  resolveHit(attacker, defender) {
    const box = attacker.activeHitbox();
    if (!box || !attacker.attack || attacker.attack.hitDone) return;
    const body = defender.bodyBox();
    if (!overlaps(box, body)) return;
    attacker.attack.hitDone = true;
    const move = box.move;
    const blocking = defender.state === STATES.BLOCK || defender.state === STATES.BLOCKSTUN;
    // A low sweep beats a standing block.
    const blocked = blocking && !(move.low && defender.state === STATES.BLOCK);
    const dealt = defender.takeHit(move, attacker, blocked);
    defender.lastHitstun = move.hitstun;
    defender.lastBlockstun = move.blockstun;
    attacker.gainMeter(6);
    if (blocked) {
      this.events.push('block');
      this.spawnSpark(box.x + (attacker.facing === 1 ? box.w : 0), box.y + box.h / 2, '#bcd8ff', 6, 0.7);
      this.hitstop = 2;
    } else {
      this.events.push(move.name === 'kick' ? 'kick' : 'punch');
      this.spawnSpark(box.x + (attacker.facing === 1 ? box.w : 0), box.y + box.h / 2, '#ffd76b', 14, 1.2);
      this.hitstop = move.name === 'kick' ? 5 : 4;
      this.shake = move.name === 'kick' ? 7 : 5;
      if (dealt > 0 && defender.health <= 0) this.shake = 12;
    }
  }

  step(input1, input2) {
    this.phaseTime += 1;
    // Particles always animate.
    for (const s of this.sparks) {
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.25;
      s.life -= 1;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    if (this.shake > 0) this.shake -= 0.5;

    if (this.phase === PHASES.INTRO) {
      if (this.phaseTime > 75) {
        this.phase = PHASES.FIGHT;
        this.phaseTime = 0;
        this.banner = 'FIGHT!';
        this.bannerSub = '';
        this.events.push('bell');
      }
      return;
    }
    if (this.phase === PHASES.ROUND_END) {
      if (this.phaseTime > 150) {
        if (this.p1.roundsWon >= ARENA.roundsToWin || this.p2.roundsWon >= ARENA.roundsToWin) {
          this.endMatch();
        } else {
          this.round += 1;
          this.startRound();
        }
      }
      return;
    }
    if (this.phase !== PHASES.FIGHT) return;

    // Hitstop freezes the fighters but not the sparks.
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return;
    }

    // CPU plays Boulder when enabled.
    if (this.cpuP2) input2 = this.cpuInput();

    // Keep the fighters facing each other and apart.
    this.p1.facing = this.p1.x < this.p2.x ? 1 : -1;
    this.p2.facing = this.p2.x < this.p1.x ? 1 : -1;

    const events1 = [];
    const events2 = [];
    this.p1.step(input1, events1);
    this.p2.step(input2, events2);
    // 'special' is not sounded here: spawnProjectile sounds it when the
    // projectile actually leaves the fighter's hands.
    for (const e of [...events1, ...events2]) {
      if (e !== 'special') this.events.push(e);
    }
    // Specials fire their projectile once the swing reaches its active frames.
    for (const f of [this.p1, this.p2]) {
      if (f.attack && f.attack.move.name === 'special' && f.attack.phase === 'active' && !f.attack.projectileFired) {
        f.attack.projectileFired = true;
        this.spawnProjectile(f);
      }
    }

    // Push the fighters apart so they never stand inside each other.
    const minGap = (this.p1.width + this.p2.width) / 2 + 4;
    const gap = this.p2.x - this.p1.x;
    if (Math.abs(gap) < minGap) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      this.p1.x = Math.max(ARENA.leftWall + this.p1.width / 2, this.p1.x - push * dir);
      this.p2.x = Math.min(ARENA.rightWall - this.p2.width / 2, this.p2.x + push * dir);
    }

    this.resolveHit(this.p1, this.p2);
    this.resolveHit(this.p2, this.p1);

    // Projectiles travel, spark on hit, die on the wall.
    for (const pr of this.projectiles) {
      pr.x += pr.vx;
      pr.life -= 1;
      const target = pr.owner === this.p1 ? this.p2 : this.p1;
      const body = target.bodyBox();
      if (pr.x > body.x - pr.r && pr.x < body.x + body.w + pr.r
        && pr.y > body.y - pr.r && pr.y < body.y + body.h + pr.r) {
        const blocking = target.state === STATES.BLOCK;
        const fake = { ...MOVES.special, damage: pr.damage };
        const dealt = target.takeHit(fake, pr.owner, blocking);
        target.lastHitstun = 20;
        this.spawnSpark(pr.x, pr.y, pr.color, 12, 1);
        this.events.push(blocking ? 'block' : 'punch');
        this.hitstop = 3;
        this.shake = 5;
        pr.life = 0;
        if (dealt > 0 && target.health <= 0) this.shake = 12;
      }
      if (pr.x < ARENA.leftWall || pr.x > ARENA.rightWall) pr.life = 0;
    }
    this.projectiles = this.projectiles.filter((pr) => pr.life > 0);

    // Round timer.
    this.timerFrames -= 1;
    if (this.timerFrames <= 0) {
      const winner = this.p1.health >= this.p2.health ? this.p1 : this.p2;
      this.endRound(winner, 'timeout');
      return;
    }
    if (this.p1.health <= 0) { this.endRound(this.p2, 'ko'); return; }
    if (this.p2.health <= 0) { this.endRound(this.p1, 'ko'); return; }
  }

  // A simple AI for Boulder: walk into range, attack, block sometimes, jump
  // over projectiles. Enough to make single-player play real.
  cpuInput() {
    const me = this.p2;
    const foe = this.p1;
    const input = { left: false, right: false, jump: false, block: false, jab: false, kick: false, sweep: false, special: false, dash: false };
    if (me.busy) return input;
    this.cpuTimer -= 1;
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 'right' : 'left';
    const foeAttacking = foe.state === STATES.ATTACK && foe.attack?.phase === 'startup';
    if (foeAttacking && dist < 160 && Math.random() < 0.5) {
      input.block = true;
      return input;
    }
    if (this.projectiles.some((pr) => pr.owner === foe && Math.abs(pr.x - me.x) < 220)) {
      if (Math.random() < 0.4) input.jump = true;
      else input.block = true;
      return input;
    }
    if (this.cpuTimer <= 0) {
      this.cpuTimer = 18 + Math.floor(Math.random() * 30);
      if (dist > 130) {
        input[toward] = true;
        if (Math.random() < 0.25) input.dash = true;
      } else if (dist > 95) {
        input.kick = true;
      } else if (Math.random() < 0.55) {
        input.jab = true;
      } else if (Math.random() < 0.3) {
        input.sweep = true;
      } else if (me.meter >= 50 && Math.random() < 0.5) {
        input.special = true;
      }
    } else if (dist > 130) {
      input[toward] = true;
    }
    return input;
  }

  get timerSeconds() {
    return Math.max(0, Math.ceil(this.timerFrames / 60));
  }
}
