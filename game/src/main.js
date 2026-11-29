// Ember Clash — main.js: boot, game loop, HUD, and screenshot mode.
// In normal play the loop runs live. With ?shot=<name> in the URL the game
// stages that scene, steps it forward synchronously, draws one frame and
// stops — that is how the screenshots are taken, from the real game code.
import { Match, PHASES } from './match.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const overlayEl = document.getElementById('overlay');

const sounds = new SoundBank();
const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed') || '1');
const match = new Match(seedParam);
const renderer = new Renderer(seedParam);
// Exposed for play-testing and debugging in the browser console.
window.__emberClash = { match, renderer };
const input = new Input((action) => {
  if (action === 'start' && match.phase === PHASES.TITLE) match.startMatch();
  if (action === 'rematch' && (match.phase === PHASES.MATCH_END || match.phase === PHASES.ROUND_END)) match.startMatch();
  if (action === 'cpu') {
    match.cpuP2 = !match.cpuP2;
    statusLine.textContent = match.cpuP2 ? 'CPU plays Boulder (player 2).' : 'Player 2 is human.';
  }
});
input.attachCanvas(canvas);

function playSounds() {
  for (const e of match.events) {
    if (e === 'punch') sounds.punch(1);
    else if (e === 'kick') sounds.kick(1);
    else if (e === 'block') sounds.block();
    else if (e === 'jump') sounds.jump();
    else if (e === 'special') sounds.special();
    else if (e === 'bell') sounds.bell();
    else if (e === 'ko') sounds.ko();
    else if (e === 'roundWin') sounds.roundWin();
  }
  match.events.length = 0;
}

function drawFrame(time) {
  ctx.save();
  if (match.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  renderer.drawStage(ctx, time);
  renderer.drawProjectiles(ctx, match.projectiles);
  // Draw the farther fighter first so the nearer one overlaps correctly;
  // an attacking fighter is always drawn on top so its strike reads.
  const attacking = [match.p1, match.p2].find((f) => f.state === 'attack');
  const fighters = [match.p1, match.p2].sort((a, b) => {
    if (attacking) return a === attacking ? 1 : -1;
    return a.x < b.x ? -1 : 1;
  });
  for (const f of fighters) renderer.drawFighter(ctx, f);
  renderer.drawSparks(ctx, match.sparks);
  ctx.restore();
  if (match.phase !== PHASES.TITLE) renderer.drawHud(ctx, match);
  // Banners: ROUND / FIGHT / K.O. / winner, shown briefly by phase time.
  const showBanner = match.phase === PHASES.INTRO
    || (match.phase === PHASES.FIGHT && match.phaseTime < 40)
    || match.phase === PHASES.ROUND_END
    || match.phase === PHASES.MATCH_END;
  if (showBanner) renderer.drawBanner(ctx, match.banner, match.bannerSub);
  if (match.phase === PHASES.TITLE) {
    const buttons = renderer.drawTitle(ctx, match, input.mouse);
    match.titleButtons = buttons;
  } else if (match.phase === PHASES.MATCH_END) {
    const buttons = renderer.drawMatchEnd(ctx, match, input.mouse);
    match.endButtons = buttons;
  }
  // Screen-reader status line.
  if (match.phase === PHASES.FIGHT) {
    statusLine.textContent = `Ember ${match.p1.health} health, Boulder ${match.p2.health} health, ${match.timerSeconds} seconds left, round ${match.round}.`;
  }
}

function handleClick() {
  const click = input.readClick();
  if (!click) return;
  if (match.phase === PHASES.TITLE && match.titleButtons) {
    if (renderer.inBox(click, match.titleButtons.fightBtn.x, match.titleButtons.fightBtn.y, match.titleButtons.fightBtn.w, match.titleButtons.fightBtn.h)) {
      match.startMatch();
    } else if (renderer.inBox(click, match.titleButtons.cpuBtn.x, match.titleButtons.cpuBtn.y, match.titleButtons.cpuBtn.w, match.titleButtons.cpuBtn.h)) {
      match.cpuP2 = !match.cpuP2;
    }
  } else if (match.phase === PHASES.MATCH_END && match.endButtons) {
    const b = match.endButtons.againBtn;
    if (renderer.inBox(click, b.x, b.y, b.w, b.h)) match.startMatch();
  }
}

const shotName = params.get('shot');
if (shotName) {
  // Screenshot mode: stage, step, draw once, and stop. The help box is
  // hidden so the frame shows only the game and its caption.
  const helpEl = document.getElementById('help');
  if (helpEl) helpEl.style.display = 'none';
  const staged = stageShot(shotName, match);
  overlayEl.textContent = staged.line;
  overlayEl.classList.add('visible');
  drawFrame(4);
  document.title = `Ember Clash — ${shotName} shot`;
} else {
  // Live play.
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(1 / 30, Math.max(0.0001, (now - last) / 1000));
    last = now;
    handleClick();
    const { p1, p2 } = input.read();
    match.step(p1, p2);
    playSounds();
    drawFrame(now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Mute toggle, wired in the page footer.
const muteButton = document.getElementById('mute');
if (muteButton) {
  muteButton.addEventListener('click', () => {
    sounds.muted = !sounds.muted;
    muteButton.textContent = sounds.muted ? 'Unmute' : 'Mute';
  });
}
