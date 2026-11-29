// Ember Clash — render.js: everything the eye sees, drawn on one canvas.
// The stage is a sunset rooftop: gradient sky, low sun, a city skyline and
// a rooftop floor, all procedural so the game ships no images. Fighters
// are drawn as vector characters — Ember the flame-fox and Boulder the
// stone-badger, distinct in silhouette and colour — posed by their state:
// idle bob, walk cycle, punch, roundhouse kick, sweep, block guard, hit
// recoil, KO on the floor, victory pose. HUD: health bars, round pips,
// timer, meter bars, names, banners and the title screen.
import { ARENA, STAGE } from './config.js';
import { STATES } from './fighters.js';
import { mulberry32 } from './random.js';

const W = ARENA.width;
const H = ARENA.height;

function buildSkyline(rng) {
  const buildings = [];
  let x = -20;
  while (x < W + 40) {
    const w = 50 + rng() * 90;
    const h = 90 + rng() * 190;
    const windows = [];
    const cols = Math.floor(w / 18);
    const rows = Math.floor(h / 22);
    for (let i = 0; i < cols * rows; i += 1) {
      if (rng() < 0.35) windows.push(i);
    }
    buildings.push({ x, w, h, cols, rows, windows, antenna: rng() < 0.3 });
    x += w + 4 + rng() * 22;
  }
  const clouds = [];
  for (let i = 0; i < 7; i += 1) {
    clouds.push({ x: rng() * W, y: 40 + rng() * 150, s: 0.6 + rng() * 1.1, v: 0.12 + rng() * 0.25 });
  }
  const birds = [];
  for (let i = 0; i < 5; i += 1) birds.push({ x: rng() * W, y: 90 + rng() * 120, v: 0.5 + rng() * 0.7, ph: rng() * 6 });
  return { buildings, clouds, birds };
}

export class Renderer {
  constructor(seed = 1) {
    this.skyline = buildSkyline(mulberry32(seed));
    this.time = 0;
  }

  drawStage(ctx, time) {
    this.time = time;
    // Sunset gradient.
    const sky = ctx.createLinearGradient(0, 0, 0, ARENA.groundY);
    sky.addColorStop(0, STAGE.skyTop);
    sky.addColorStop(0.55, STAGE.skyMid);
    sky.addColorStop(1, STAGE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, ARENA.groundY + 2);
    // Low sun with glow.
    const sunX = 640;
    const sunY = 430;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255,215,107,0.9)');
    glow.addColorStop(1, 'rgba(255,215,107,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = STAGE.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,190,170,0.35)';
    for (const c of this.skyline.clouds) {
      const cx = ((c.x + time * c.v * 8) % (W + 240)) - 120;
      ctx.beginPath();
      ctx.ellipse(cx, c.y, 70 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40 * c.s, c.y + 6, 46 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Birds.
    ctx.strokeStyle = 'rgba(40,20,50,0.8)';
    ctx.lineWidth = 2;
    for (const b of this.skyline.birds) {
      const bx = ((b.x + time * b.v * 60) % (W + 80)) - 40;
      const flap = Math.sin(time * 6 + b.ph) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 9, b.y + flap);
      ctx.quadraticCurveTo(bx, b.y - 3, bx + 9, b.y + flap);
      ctx.stroke();
    }
    // City skyline silhouettes.
    for (const bld of this.skyline.buildings) {
      ctx.fillStyle = '#241a33';
      ctx.fillRect(bld.x, ARENA.groundY - bld.h, bld.w, bld.h);
      if (bld.antenna) {
        ctx.fillRect(bld.x + bld.w / 2 - 1, ARENA.groundY - bld.h - 26, 2, 26);
        ctx.fillStyle = '#ff5a5a';
        ctx.beginPath();
        ctx.arc(bld.x + bld.w / 2, ARENA.groundY - bld.h - 28, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,205,110,0.75)';
      for (const i of bld.windows) {
        const col = i % bld.cols;
        const row = Math.floor(i / bld.cols);
        ctx.fillRect(bld.x + 6 + col * 18, ARENA.groundY - bld.h + 10 + row * 22, 9, 12);
      }
    }
    // Rooftop floor.
    ctx.fillStyle = STAGE.floorTop;
    ctx.fillRect(0, ARENA.groundY, W, 12);
    ctx.fillStyle = STAGE.floor;
    ctx.fillRect(0, ARENA.groundY + 12, W, H - ARENA.groundY - 12);
    // Floor seams and a centre emblem.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let x = 90; x < W; x += 130) {
      ctx.beginPath();
      ctx.moveTo(x, ARENA.groundY + 14);
      ctx.lineTo(x - 24, H);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,215,107,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(640, ARENA.groundY + 62, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,215,107,0.5)';
    ctx.textAlign = 'center';
    ctx.fillText('EMBER CLASH', 640, ARENA.groundY + 67);
    // Back railing.
    ctx.fillStyle = STAGE.rail;
    ctx.fillRect(0, ARENA.groundY - 46, W, 6);
    for (let x = 30; x < W; x += 90) ctx.fillRect(x, ARENA.groundY - 46, 5, 46);
  }

  // ---- fighters ----
  drawFighter(ctx, f) {
    const d = f.def;
    const dir = f.facing;
    const flash = f.flash > 0;
    ctx.save();
    ctx.translate(f.x, f.y);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, f.width * 0.62, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (f.state === STATES.DOWN) {
      this.drawDown(ctx, f, d, dir, flash);
      ctx.restore();
      return;
    }
    const bob = f.state === STATES.IDLE ? Math.sin(f.animTime * 0.08) * 2 : 0;
    const crouch = f.state === STATES.BLOCK ? 14 : 0;
    ctx.translate(0, -crouch + bob);
    if (flash) ctx.filter = 'brightness(2.2)';
    if (d.id === 'ember') this.drawEmber(ctx, f, dir);
    else this.drawBoulder(ctx, f, dir);
    ctx.restore();
  }

  limb(ctx, x1, y1, x2, y2, w, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Ember: slim flame-fox — orange body, cream belly, big ears, tail flame.
  drawEmber(ctx, f, dir) {
    const d = f.def;
    const t = f.animTime;
    const attacking = f.state === STATES.ATTACK && f.attack;
    const move = attacking ? f.attack.move.name : null;
    const phase = attacking ? f.attack.phase : null;
    const walkSwing = f.state === STATES.WALK ? Math.sin(t * 0.35) * 14 : 0;
    const hipY = -96;
    const shoulderY = -138;
    // Tail with a flame tip.
    const tailWave = Math.sin(t * 0.12) * 8;
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-dir * 14, hipY + 12);
    ctx.quadraticCurveTo(-dir * 52, hipY + 6 + tailWave, -dir * 66, hipY - 22 + tailWave);
    ctx.stroke();
    ctx.fillStyle = '#ffd76b';
    ctx.beginPath();
    ctx.arc(-dir * 66, hipY - 24 + tailWave, 8, 0, Math.PI * 2);
    ctx.fill();
    // Legs.
    const legSpread = f.state === STATES.WALK ? 16 : 12;
    this.limb(ctx, -6, hipY, -legSpread + walkSwing, -6, 11, d.dark);
    this.limb(ctx, 6, hipY, legSpread - walkSwing, -6, 11, d.dark);
    // Torso.
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.ellipse(0, (shoulderY + hipY) / 2, 24, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.ellipse(dir * 6, (shoulderY + hipY) / 2 + 6, 13, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Arms — posed by state.
    const guard = f.state === STATES.BLOCK;
    const hit = f.state === STATES.HIT;
    if (move === 'jab' && phase !== 'recovery') {
      const ext = phase === 'active' ? 62 : 30;
      this.limb(ctx, dir * 10, shoulderY + 6, dir * (14 + ext), shoulderY - 2, 10, d.color);
      this.limb(ctx, -dir * 8, shoulderY + 8, -dir * 16, shoulderY + 26, 10, d.dark);
    } else if (move === 'kick') {
      const ext = phase === 'active' ? 74 : 34;
      this.limb(ctx, dir * 8, hipY - 6, dir * (16 + ext), hipY - 34, 12, d.color);
      this.limb(ctx, -dir * 10, hipY, -dir * 18, -4, 11, d.dark);
      this.limb(ctx, dir * 8, shoulderY + 6, dir * 26, shoulderY + 22, 10, d.dark);
    } else if (move === 'sweep') {
      const ext = phase === 'active' ? 66 : 28;
      this.limb(ctx, dir * 8, hipY - 4, dir * (14 + ext), -14, 11, d.color);
      this.limb(ctx, -dir * 8, hipY, -dir * 20, -6, 11, d.dark);
      this.limb(ctx, dir * 6, shoulderY + 6, dir * 24, shoulderY + 24, 10, d.dark);
    } else if (move === 'special') {
      const glow = phase === 'active' ? 1 : 0.5;
      ctx.fillStyle = `rgba(255,150,60,${glow})`;
      ctx.beginPath();
      ctx.arc(dir * 46, shoulderY - 6, phase === 'active' ? 18 : 11, 0, Math.PI * 2);
      ctx.fill();
      this.limb(ctx, dir * 10, shoulderY + 6, dir * 38, shoulderY - 4, 10, d.color);
      this.limb(ctx, -dir * 8, shoulderY + 8, -dir * 16, shoulderY + 26, 10, d.dark);
    } else if (guard) {
      this.limb(ctx, dir * 10, shoulderY + 4, dir * 26, shoulderY - 22, 10, d.color);
      this.limb(ctx, -dir * 8, shoulderY + 8, -dir * 22, shoulderY - 16, 10, d.dark);
    } else if (hit) {
      this.limb(ctx, dir * 8, shoulderY + 6, dir * 30, shoulderY - 26, 10, d.color);
      this.limb(ctx, -dir * 8, shoulderY + 8, -dir * 26, shoulderY - 20, 10, d.dark);
    } else if (f.state === STATES.WIN) {
      this.limb(ctx, dir * 8, shoulderY + 6, dir * 22, shoulderY - 46, 10, d.color);
      this.limb(ctx, -dir * 8, shoulderY + 8, -dir * 24, shoulderY - 40, 10, d.dark);
    } else {
      const swing = f.state === STATES.WALK ? Math.sin(t * 0.35) * 8 : Math.sin(t * 0.08) * 3;
      this.limb(ctx, dir * 10, shoulderY + 6, dir * 22, shoulderY + 26 + swing, 10, d.color);
      this.limb(ctx, -dir * 8, shoulderY + 8, -dir * 20, shoulderY + 26 - swing, 10, d.dark);
    }
    // Head with fox ears.
    const headY = -168;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(0, headY, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-16, headY - 14);
    ctx.lineTo(-22, headY - 40);
    ctx.lineTo(-4, headY - 22);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, headY - 22);
    ctx.lineTo(16, headY - 40);
    ctx.lineTo(20, headY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-14, headY - 16);
    ctx.lineTo(-18, headY - 32);
    ctx.lineTo(-7, headY - 21);
    ctx.closePath();
    ctx.fill();
    // Muzzle + eye.
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.ellipse(dir * 14, headY + 8, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1026';
    ctx.beginPath();
    ctx.arc(dir * 10, headY - 4, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dir * 24, headY + 6, 2.6, 0, Math.PI * 2);
    ctx.fill();
    if (f.state === STATES.WIN) {
      ctx.strokeStyle = '#1c1026';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dir * 10, headY - 4, 5, Math.PI, 0);
      ctx.stroke();
    }
  }

  // Boulder: broad stone-badger — blue-grey, wide shoulders, white head stripe.
  drawBoulder(ctx, f, dir) {
    const d = f.def;
    const t = f.animTime;
    const attacking = f.state === STATES.ATTACK && f.attack;
    const move = attacking ? f.attack.move.name : null;
    const phase = attacking ? f.attack.phase : null;
    const walkSwing = f.state === STATES.WALK ? Math.sin(t * 0.3) * 12 : 0;
    const hipY = -104;
    const shoulderY = -152;
    // Legs (thick).
    this.limb(ctx, -10, hipY, -20 + walkSwing, -6, 16, d.dark);
    this.limb(ctx, 10, hipY, 20 - walkSwing, -6, 16, d.dark);
    // Broad torso.
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.ellipse(0, (shoulderY + hipY) / 2, 34, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.light;
    ctx.beginPath();
    ctx.ellipse(dir * 8, (shoulderY + hipY) / 2 + 8, 18, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Stone shoulder pads.
    ctx.fillStyle = '#8a93a6';
    ctx.beginPath();
    ctx.arc(-dir * 22, shoulderY + 4, 13, 0, Math.PI * 2);
    ctx.arc(dir * 22, shoulderY + 4, 13, 0, Math.PI * 2);
    ctx.fill();
    // Arms.
    const guard = f.state === STATES.BLOCK;
    const hit = f.state === STATES.HIT;
    if (move === 'jab' && phase !== 'recovery') {
      const ext = phase === 'active' ? 58 : 28;
      this.limb(ctx, dir * 20, shoulderY + 8, dir * (24 + ext), shoulderY, 14, d.color);
      this.limb(ctx, -dir * 18, shoulderY + 10, -dir * 28, shoulderY + 30, 14, d.dark);
    } else if (move === 'kick') {
      const ext = phase === 'active' ? 70 : 32;
      this.limb(ctx, dir * 16, hipY - 8, dir * (22 + ext), hipY - 30, 15, d.color);
      this.limb(ctx, -dir * 18, hipY, -dir * 28, -6, 16, d.dark);
      this.limb(ctx, dir * 18, shoulderY + 8, dir * 34, shoulderY + 26, 14, d.dark);
    } else if (move === 'sweep') {
      const ext = phase === 'active' ? 62 : 26;
      this.limb(ctx, dir * 16, hipY - 6, dir * (20 + ext), -16, 15, d.color);
      this.limb(ctx, -dir * 18, hipY, -dir * 30, -6, 16, d.dark);
      this.limb(ctx, dir * 16, shoulderY + 8, dir * 34, shoulderY + 28, 14, d.dark);
    } else if (move === 'special') {
      const glow = phase === 'active' ? 1 : 0.5;
      ctx.fillStyle = `rgba(158,194,242,${glow})`;
      ctx.beginPath();
      ctx.arc(dir * 52, shoulderY - 4, phase === 'active' ? 20 : 12, 0, Math.PI * 2);
      ctx.fill();
      this.limb(ctx, dir * 20, shoulderY + 8, dir * 44, shoulderY - 2, 14, d.color);
      this.limb(ctx, -dir * 18, shoulderY + 10, -dir * 28, shoulderY + 30, 14, d.dark);
    } else if (guard) {
      this.limb(ctx, dir * 20, shoulderY + 6, dir * 36, shoulderY - 24, 14, d.color);
      this.limb(ctx, -dir * 18, shoulderY + 10, -dir * 32, shoulderY - 18, 14, d.dark);
    } else if (hit) {
      this.limb(ctx, dir * 18, shoulderY + 8, dir * 40, shoulderY - 28, 14, d.color);
      this.limb(ctx, -dir * 18, shoulderY + 10, -dir * 36, shoulderY - 22, 14, d.dark);
    } else if (f.state === STATES.WIN) {
      this.limb(ctx, dir * 18, shoulderY + 8, dir * 32, shoulderY - 50, 14, d.color);
      this.limb(ctx, -dir * 18, shoulderY + 10, -dir * 34, shoulderY - 44, 14, d.dark);
    } else {
      const swing = f.state === STATES.WALK ? Math.sin(t * 0.3) * 7 : Math.sin(t * 0.07) * 3;
      this.limb(ctx, dir * 20, shoulderY + 8, dir * 32, shoulderY + 30 + swing, 14, d.color);
      this.limb(ctx, -dir * 18, shoulderY + 10, -dir * 30, shoulderY + 30 - swing, 14, d.dark);
    }
    // Head: wide badger head with the white stripe.
    const headY = -182;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.ellipse(0, headY, 27, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2f5fa';
    ctx.beginPath();
    ctx.ellipse(dir * 4, headY - 4, 9, 20, dir * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1026';
    ctx.beginPath();
    ctx.arc(dir * 12, headY - 6, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dir * 26, headY + 6, 3, 0, Math.PI * 2);
    ctx.fill();
    // Small round ears.
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.arc(-16, headY - 20, 7, 0, Math.PI * 2);
    ctx.arc(16, headY - 20, 7, 0, Math.PI * 2);
    ctx.fill();
    if (f.state === STATES.WIN) {
      ctx.strokeStyle = '#1c1026';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dir * 12, headY - 6, 5.5, Math.PI, 0);
      ctx.stroke();
    }
  }

  drawDown(ctx, f, d, dir, flash) {
    // Lying flat on the rooftop, stars circling.
    if (flash) ctx.filter = 'brightness(2.2)';
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.ellipse(0, -16, f.width * 0.95, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(dir * f.width * 0.55, -18, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1026';
    ctx.beginPath();
    ctx.arc(dir * f.width * 0.55 + 6, -22, 3, 0, Math.PI * 2);
    ctx.fill();
    // Dizzy stars.
    ctx.fillStyle = '#ffd76b';
    for (let i = 0; i < 3; i += 1) {
      const a = f.animTime * 0.08 + (i * Math.PI * 2) / 3;
      const sx = dir * f.width * 0.55 + Math.cos(a) * 30;
      const sy = -44 + Math.sin(a) * 8;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.filter = 'none';
  }

  // ---- projectiles, sparks, HUD ----
  drawProjectiles(ctx, projectiles) {
    for (const pr of projectiles) {
      const grad = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, pr.r * 1.8);
      grad.addColorStop(0, '#fff6d8');
      grad.addColorStop(0.4, pr.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      // Trail.
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(pr.x - Math.sign(pr.vx) * pr.r * 2.4, pr.y);
      ctx.lineTo(pr.x - Math.sign(pr.vx) * pr.r * 0.8, pr.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  drawSparks(ctx, sparks) {
    for (const s of sparks) {
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  healthBar(ctx, x, y, w, h, frac, color, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.fillStyle = '#3d1420';
    ctx.fillRect(x, y, w, h);
    const fw = Math.max(0, w * frac);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#ffe08a');
    grad.addColorStop(0.5, color);
    grad.addColorStop(1, '#a3122e');
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w - fw, y, fw, h);
    else ctx.fillRect(x, y, fw, h);
    // Damage ticks.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 1; i < 4; i += 1) {
      ctx.fillRect(x + (w / 4) * i - 1, y, 2, h);
    }
  }

  meterBar(ctx, x, y, w, h, frac, color, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#101828';
    ctx.fillRect(x, y, w, h);
    const fw = Math.max(0, w * frac);
    ctx.fillStyle = color;
    if (flip) ctx.fillRect(x + w - fw, y, fw, h);
    else ctx.fillRect(x, y, fw, h);
    if (frac >= 0.5) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.textAlign = flip ? 'right' : 'left';
      ctx.fillText('SPECIAL READY', flip ? x + w - 4 : x + 4, y + h - 3);
    }
  }

  drawHud(ctx, match) {
    const p1 = match.p1;
    const p2 = match.p2;
    // Names.
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.fillText(p1.def.name, 40, 44);
    ctx.textAlign = 'right';
    ctx.fillText(p2.def.name, W - 40, 44);
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'left';
    ctx.fillText(p1.def.title, 40, 64);
    ctx.textAlign = 'right';
    ctx.fillText(p2.def.title, W - 40, 64);
    // Health bars drain toward the centre.
    this.healthBar(ctx, 40, 74, 480, 22, p1.health / 100, '#ff5a3c', false);
    this.healthBar(ctx, W - 40 - 480, 74, 480, 22, p2.health / 100, '#4f9dff', true);
    // Meter bars.
    this.meterBar(ctx, 40, 102, 220, 12, p1.meter / 100, '#ffb02e', false);
    this.meterBar(ctx, W - 40 - 220, 102, 220, 12, p2.meter / 100, '#7db4ff', true);
    // Timer in the middle.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(596, 66, 88, 44);
    ctx.strokeStyle = '#ffd76b';
    ctx.lineWidth = 2;
    ctx.strokeRect(596, 66, 88, 44);
    ctx.fillStyle = '#ffd76b';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(match.timerSeconds), 640, 99);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < p1.roundsWon ? '#ffd76b' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(48 + i * 26, 128, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < p2.roundsWon ? '#ffd76b' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(W - 48 - i * 26, 128, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.textAlign = 'left';
    ctx.fillText(`ROUND ${match.round}`, 40, 152);
    ctx.textAlign = 'right';
    ctx.fillText(match.cpuP2 ? 'P2: CPU' : 'P2: HUMAN', W - 40, 152);
  }

  drawBanner(ctx, text, sub) {
    if (!text) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;
    const grad = ctx.createLinearGradient(0, 250, 0, 340);
    grad.addColorStop(0, '#ffe08a');
    grad.addColorStop(1, '#ff5a3c');
    ctx.fillStyle = grad;
    ctx.fillText(text, W / 2, 320);
    ctx.shadowBlur = 0;
    if (sub) {
      ctx.font = '600 22px system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(sub, W / 2, 362);
    }
    ctx.restore();
  }

  button(ctx, x, y, w, h, label, hover) {
    ctx.fillStyle = hover ? '#ffd76b' : '#ff9a3d';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#241a33';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + 8);
    return { x, y, w, h };
  }

  drawTitle(ctx, match, mouse) {
    // Darken the stage a touch so the title reads.
    ctx.fillStyle = 'rgba(20,10,40,0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76b';
    ctx.font = '900 92px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 24;
    ctx.fillText('EMBER CLASH', W / 2, 190);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.font = '600 26px system-ui, sans-serif';
    ctx.fillText('A two-player fighting game on a sunset rooftop', W / 2, 232);
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('First to 2 rounds wins the match · 60-second rounds · build meter, spend it on a special', W / 2, 264);
    const fightBtn = this.button(ctx, W / 2 - 130, 300, 260, 56, '▶  FIGHT', this.inBox(mouse, W / 2 - 130, 300, 260, 56));
    const cpuBtn = this.button(ctx, W / 2 - 130, 372, 260, 48, match.cpuP2 ? 'CPU: ON (press C)' : 'CPU: OFF (press C)', this.inBox(mouse, W / 2 - 130, 372, 260, 48));
    ctx.font = '500 17px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('P1  Ember — A/D move · W jump · S block · F jab · G kick · V sweep · H special · Shift dash', W / 2, 470);
    ctx.fillText('P2  Boulder — ←/→ move · ↑ jump · ↓ block · , jab · . kick · M sweep · / special · Shift dash', W / 2, 498);
    ctx.fillText('Mouse: click FIGHT to start · R rematch · Mute button bottom-right', W / 2, 526);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '500 15px system-ui, sans-serif';
    ctx.fillText('An original game — Ember the Flame-Fox vs Boulder the Stone-Badger.', W / 2, 570);
    return { fightBtn, cpuBtn };
  }

  drawMatchEnd(ctx, match, mouse) {
    ctx.fillStyle = 'rgba(20,10,40,0.5)';
    ctx.fillRect(0, 0, W, H);
    const againBtn = this.button(ctx, W / 2 - 130, 420, 260, 56, '↻  REMATCH (R)', this.inBox(mouse, W / 2 - 130, 420, 260, 56));
    return { againBtn };
  }

  inBox(mouse, x, y, w, h) {
    return mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  }
}
