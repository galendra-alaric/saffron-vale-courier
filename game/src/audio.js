// audio.js — every sound is synthesised with WebAudio: footsteps, the
// scooter's putter, oar splashes, pickup chimes, delivery fanfares and a
// soft vale ambience of birds and waves. No audio files, no network.

export class ValeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this.scooterOsc = null;
    this.scooterGain = null;
    this.ambienceTimer = 0;
  }

  // Browsers require a user gesture before audio; call on first key/click.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = "sine", vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol, filterFreq, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  footstep(onRoad) {
    this.noise(0.07, onRoad ? 0.05 : 0.035, onRoad ? 900 : 500);
  }

  splash() {
    this.noise(0.22, 0.08, 1400);
    this.tone(320, 0.18, "sine", 0.04, 180);
  }

  pickupChime() {
    this.tone(880, 0.16, "sine", 0.16);
    this.tone(1318, 0.24, "sine", 0.14, null, 0.09);
  }

  featherChime() {
    this.tone(1174, 0.14, "triangle", 0.16);
    this.tone(1568, 0.2, "triangle", 0.14, null, 0.08);
    this.tone(2093, 0.3, "sine", 0.1, null, 0.16);
  }

  deliveryFanfare() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => {
      this.tone(f, 0.34, "triangle", 0.2, null, i * 0.13);
      this.tone(f / 2, 0.34, "sine", 0.1, null, i * 0.13);
    });
    this.tone(1318, 0.6, "triangle", 0.16, null, 0.55);
  }

  viewpointBell() {
    this.tone(740, 0.9, "sine", 0.14);
    this.tone(1480, 0.7, "sine", 0.05);
  }

  uiClick() {
    this.tone(660, 0.07, "triangle", 0.1);
  }

  // The scooter's puttering engine, pitch following speed.
  setScooterEngine(running, speedRatio) {
    if (!this.ctx) return;
    if (running && !this.scooterOsc) {
      this.scooterOsc = this.ctx.createOscillator();
      this.scooterOsc.type = "sawtooth";
      this.scooterGain = this.ctx.createGain();
      this.scooterGain.gain.value = 0.028;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 520;
      this.scooterOsc.connect(filter).connect(this.scooterGain).connect(this.master);
      this.scooterOsc.start();
    }
    if (this.scooterOsc) {
      const putter = 58 + speedRatio * 74 + Math.sin(performance.now() / 47) * 6;
      this.scooterOsc.frequency.setTargetAtTime(putter, this.ctx.currentTime, 0.05);
      this.scooterGain.gain.setTargetAtTime(running ? 0.028 : 0, this.ctx.currentTime, 0.08);
    }
  }

  // Occasional birdsong by day, soft waves near the shore.
  updateAmbience(dt, isNight, nearWater) {
    if (!this.ctx || this.muted) return;
    this.ambienceTimer -= dt;
    if (this.ambienceTimer > 0) return;
    this.ambienceTimer = 2.4 + Math.random() * 3.6;
    if (!isNight && Math.random() < 0.75) {
      const base = 1900 + Math.random() * 900;
      this.tone(base, 0.12, "sine", 0.035, base * 1.25);
      this.tone(base * 1.1, 0.1, "sine", 0.03, base * 0.9, 0.16);
    }
    if (nearWater) this.noise(1.4, 0.03, 700);
  }
}
