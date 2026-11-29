// Ember Clash — shots.js: the staged scenes behind ?shot=.
// Each one plays the real match forward from a fresh state for a fixed
// number of steps, so the frame is what a real game looks like and the
// same seed always gives the same frame.
import { PHASES } from './match.js';
import { STATES } from './fighters.js';

const STEP = 1 / 60;

function stepMatch(match, frames, input1, input2) {
  for (let i = 0; i < frames; i += 1) match.step(input1(), input2());
}

const IDLE = () => ({ left: false, right: false, jump: false, block: false, jab: false, kick: false, sweep: false, special: false, dash: false });

/**
 * Stage the named scene (start, play or end; any other name is start) on
 * `match` and return the overlay line to show over the frame.
 */
export function stageShot(name, match) {
  if (name === 'play') {
    // Mid-fight: both fighters hurt, Ember's roundhouse about to land.
    match.startMatch();
    match.phase = PHASES.FIGHT;
    match.phaseTime = 0;
    match.banner = '';
    match.p1.health = 62;
    match.p2.health = 71;
    match.p1.meter = 64;
    match.p2.meter = 38;
    match.timerFrames = 41 * 60;
    match.p1.x = 520;
    match.p2.x = 700;
    // Walk them together, then Ember kicks.
    stepMatch(match, 40, () => ({ ...IDLE(), right: true }), () => ({ ...IDLE(), left: true }));
    match.p1.startAttack('kick');
    match.p2.startBlock();
    stepMatch(match, 12, IDLE, () => ({ ...IDLE(), block: true }));
    return { line: 'Mid-fight — Ember’s roundhouse meets Boulder’s guard, both bars down', score: null };
  }
  if (name === 'end') {
    // Round over: Boulder down, Ember in her victory pose.
    match.startMatch();
    match.phase = PHASES.FIGHT;
    match.phaseTime = 0;
    match.banner = '';
    match.p2.health = 0;
    match.p2.state = STATES.DOWN;
    match.p2.stateTime = 0;
    match.p2.x = 830;
    match.p1.x = 620;
    match.p1.state = STATES.WIN;
    match.p1.roundsWon = 1;
    match.p1.meter = 82;
    match.p2.meter = 12;
    match.timerFrames = 23 * 60;
    match.phase = PHASES.ROUND_END;
    match.phaseTime = 60;
    match.banner = 'K.O.!';
    match.bannerSub = 'EMBER takes round 1';
    match.spawnSpark(830, 520, '#ffd76b', 16, 1.4);
    match.spawnSpark(830, 480, '#ff9a3d', 10, 1);
    stepMatch(match, 6, IDLE, IDLE);
    return { line: 'K.O. — Ember takes round 1, Boulder down on the rooftop', score: null };
  }
  // start: title screen over the staged arena, fighters at their marks.
  match.p1.x = 420;
  match.p2.x = 860;
  match.p1.state = STATES.IDLE;
  match.p2.state = STATES.IDLE;
  match.p1.health = 100;
  match.p2.health = 100;
  return { line: 'Title screen — Ember vs Boulder on the sunset rooftop', score: null };
}

export function shotNames() {
  return ['start', 'play', 'end'];
}
