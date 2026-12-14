// Tiny WebAudio synth: no audio files, everything is oscillators + filtered noise.
export class SoundBank {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  tone(freq, dur = 0.15, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    const ctx = this.ensure(); if (!ctx || this.muted) return;
    const t = ctx.currentTime + delay, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination); osc.start(t); osc.stop(t + dur + 0.02);
  }
  noise(dur = 0.25, gain = 0.1, freq = 900) {
    const ctx = this.ensure(); if (!ctx || this.muted) return;
    const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(f).connect(g).connect(ctx.destination); src.start();
  }
  cast()    { this.noise(0.35, 0.06, 2400); this.tone(520, 0.3, 'sine', 0.05, 980); }
  splash()  { this.noise(0.4, 0.14, 700); this.tone(220, 0.25, 'sine', 0.08, 90); }
  bite()    { this.tone(1180, 0.12, 'square', 0.06); this.tone(1560, 0.16, 'square', 0.06, null, 0.1); }
  hook()    { this.tone(340, 0.18, 'triangle', 0.14, 720); }
  reelTick(){ this.tone(1900, 0.03, 'square', 0.018); }
  lift()    { this.tone(300, 0.5, 'sine', 0.07, 1200); }
  snap()    { this.noise(0.15, 0.16, 3200); this.tone(900, 0.3, 'sawtooth', 0.07, 140); }
  catchFanfare(legendary) {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.12, null, i * 0.11));
    if (legendary) [1318, 1568, 2093].forEach((f, i) => this.tone(f, 0.4, 'sine', 0.1, null, 0.45 + i * 0.13));
  }
  ui() { this.tone(740, 0.08, 'triangle', 0.07); }
}
