// Ember Clash — audio.js: every sound is synthesized with WebAudio, so the
// game ships no audio files and plays offline. One SoundBank, one method
// per sound: punch, block, jump, special, round bell, KO boom.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  }

  punch(power = 1) {
    this.noise(0.09, 0.5 * power, 900);
    this.tone(140, 0.1, 'square', 0.25 * power, 60);
  }

  kick(power = 1) {
    this.noise(0.14, 0.6 * power, 600);
    this.tone(90, 0.16, 'square', 0.3 * power, 45);
  }

  block() {
    this.tone(1400, 0.06, 'triangle', 0.18, 900);
    this.noise(0.05, 0.15, 3000);
  }

  jump() {
    this.tone(300, 0.12, 'sine', 0.12, 620);
  }

  special() {
    this.noise(0.35, 0.35, 1800);
    this.tone(220, 0.3, 'sawtooth', 0.14, 880);
  }

  bell() {
    this.tone(880, 0.5, 'sine', 0.22);
    this.tone(1320, 0.4, 'sine', 0.12);
  }

  ko() {
    this.noise(0.6, 0.7, 400);
    this.tone(70, 0.6, 'sine', 0.4, 30);
  }

  roundWin() {
    this.tone(523, 0.14, 'triangle', 0.2);
    setTimeout(() => this.tone(659, 0.14, 'triangle', 0.2), 130);
    setTimeout(() => this.tone(784, 0.3, 'triangle', 0.22), 260);
  }
}
