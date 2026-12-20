// audio-synth.js — every sound is synthesised with WebAudio: a puttering
// engine, wind rush, ring chimes, radio blips, touchdown thumps and a soft
// sunset pad on the menu. No audio files, fully offline.

export class Synth {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);
    // engine: two detuned saws through a lowpass, putter via AM
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc2 = ctx.createOscillator();
    this.engineOsc2.type = 'square';
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineOsc.start();
    this.engineOsc2.start();
    // wind: filtered noise
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.windSrc = ctx.createBufferSource();
    this.windSrc.buffer = buf;
    this.windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 700;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    this.windSrc.start();
  }

  setFlight(throttle, speed, flying) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const rpm = 46 + throttle * 88;
    this.engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(rpm * 0.5 + 2, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(300 + throttle * 900, t, 0.1);
    this.engineGain.gain.setTargetAtTime(flying ? 0.035 + throttle * 0.075 : 0, t, 0.12);
    this.windGain.gain.setTargetAtTime(flying ? Math.min(0.11, speed / 2400) : 0, t, 0.15);
    this.windFilter.frequency.setTargetAtTime(420 + speed * 3.4, t, 0.15);
  }

  tone(freq, dur, type = 'sine', vol = 0.16, delay = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  chime() { this.tone(880, 0.5, 'sine', 0.14); this.tone(1318, 0.7, 'sine', 0.10, 0.07); }
  radio() { this.tone(1240, 0.09, 'square', 0.045); this.tone(1240, 0.09, 'square', 0.045, 0.13); }
  thump() { this.tone(72, 0.4, 'sine', 0.34, 0, 40); }
  scrape() { this.tone(220, 0.5, 'sawtooth', 0.08, 0, 90); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.8, 'triangle', 0.13, i * 0.13)); }
  click() { this.tone(660, 0.07, 'triangle', 0.07); }
  stallWarn() { this.tone(980, 0.16, 'square', 0.05); }
}
