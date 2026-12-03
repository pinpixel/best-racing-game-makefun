// audio.js — procedural WebAudio sound: an engine hum that follows speed, a
// skid hiss while drifting, countdown beeps and small jingles. No audio
// files; everything is synthesised, and nothing starts before a user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.skidGain = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;

    // Engine: a sawtooth through a lowpass, gain follows throttle.
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(engineFilter).connect(this.engineGain).connect(ctx.destination);
    this.engineOsc.start();

    // Skid: looped noise through a bandpass, silent until the tyres slide.
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(ctx);
    noise.loop = true;
    const skidFilter = ctx.createBiquadFilter();
    skidFilter.type = 'bandpass';
    skidFilter.frequency.value = 900;
    this.skidGain = ctx.createGain();
    this.skidGain.gain.value = 0;
    noise.connect(skidFilter).connect(this.skidGain).connect(ctx.destination);
    noise.start();
  }

  noiseBuffer(ctx) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.engineGain) this.engineGain.gain.value = 0;
    if (this.skidGain) this.skidGain.gain.value = 0;
  }

  engine(speedRatio, throttleOn) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const target = throttleOn || speedRatio > 0.03 ? 0.05 + speedRatio * 0.05 : 0.012;
    this.engineGain.gain.setTargetAtTime(target, t, 0.08);
    this.engineOsc.frequency.setTargetAtTime(55 + speedRatio * 190, t, 0.05);
  }

  skid(amount) {
    if (!this.ctx || this.muted) return;
    this.skidGain.gain.setTargetAtTime(Math.min(0.14, amount * 0.14), this.ctx.currentTime, 0.05);
  }

  blip(freq, dur, type = 'square', vol = 0.12, when = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const start = ctx.currentTime + when;
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  countBeep(final) {
    this.blip(final ? 880 : 440, final ? 0.34 : 0.16, 'square', 0.14);
  }

  lapChime() {
    this.blip(660, 0.1, 'triangle', 0.12);
    this.blip(990, 0.16, 'triangle', 0.12, 0.09);
  }

  finishJingle() {
    [523, 659, 784, 1046].forEach((f, i) => this.blip(f, 0.22, 'triangle', 0.13, i * 0.13));
  }

  click() {
    this.blip(1200, 0.05, 'square', 0.06);
  }

  stopAll() {
    if (!this.ctx) return;
    this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    this.skidGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
  }
}
