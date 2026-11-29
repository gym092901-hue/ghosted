/**
 * GHOSTED — the house makes its own noises.
 *
 * Every sound here is synthesised at runtime with the Web Audio API: no mp3,
 * no wav, no licensing questions, nothing to download. Four ambient layers
 * fade in as the haunt level rises, plus one-shot sounds for a task arriving,
 * a night passing, a soul being released, a task being buried.
 */

const MIN_GAIN = 0.0001;

export class HauntAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverb = null;
    this.noiseBuffer = null;
    this.layers = {};
    this.muted = false;
    this.level = 0;
    this._randomTimer = null;
    this._heartbeatTimer = null;
    this._beatFlip = false;
  }

  get supported() {
    return typeof window !== "undefined" && Boolean(window.AudioContext || window.webkitAudioContext);
  }

  /** Must be called from a user gesture (the candle button). */
  async unlock() {
    if (!this.supported) return false;

    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      try {
        this.ctx = new Ctx();
        this._build();
      } catch {
        this.ctx = null;
        return false;
      }
    }

    try {
      if (this.ctx.state === "suspended") await this.ctx.resume();
    } catch {
      return false;
    }

    this._ramp(this.master.gain, this.muted ? 0 : 0.9, 2.4);
    this._startAmbientLoops();
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (!this.ctx) return;
    this._ramp(this.master.gain, muted ? 0 : 0.9, muted ? 0.6 : 1.4);
  }

  setLevel(level) {
    this.level = Math.max(0, Math.min(4, level | 0));
    if (!this.ctx) return;
    const targets = {
      wind: 0.055 + this.level * 0.012,
      presence: this.level >= 2 ? 0.05 : 0,
      dissonance: this.level >= 3 ? 0.032 : 0,
      shimmer: this.level >= 4 ? 0.028 : 0,
    };
    for (const [name, value] of Object.entries(targets)) {
      const layer = this.layers[name];
      if (layer) this._ramp(layer.gain, Math.max(MIN_GAIN, value), 3.5);
    }
    this._syncHeartbeat();
  }

  suspend() {
    if (this.ctx && this.ctx.state === "running") this.ctx.suspend().catch(() => {});
  }

  resume() {
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }

  /* ── one-shots ─────────────────────────────────────────────────────── */

  /** A new task is signed into the ledger. */
  rustle() {
    if (!this._live()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2100;
    filter.Q.value = 0.9;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(MIN_GAIN, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 0.22);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(now);
    src.stop(now + 0.26);
  }

  /** A night passes. */
  nightFall() {
    if (!this._live()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 1.5);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(MIN_GAIN, now);
    gain.gain.exponentialRampToValueAtTime(0.24, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 1.9);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + 2);
    this.creak(0.7);
  }

  /** One soul released: a bell, then the ghost lets go. */
  exorcism() {
    if (!this._live()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    [1180, 1770, 2360].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq * (1 + (Math.random() - 0.5) * 0.004);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(MIN_GAIN, now);
      gain.gain.exponentialRampToValueAtTime(0.16 / (i + 1), now + 0.008);
      gain.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 2.4 - i * 0.5);
      osc.connect(gain);
      gain.connect(this.master);
      if (this.reverb) gain.connect(this.reverb);
      osc.start(now);
      osc.stop(now + 2.6);
    });

    const ghost = ctx.createOscillator();
    ghost.type = "sine";
    ghost.frequency.setValueAtTime(640, now + 0.12);
    ghost.frequency.exponentialRampToValueAtTime(170, now + 2.2);
    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = 5.4;
    const vibratoGain = ctx.createGain();
    vibratoGain.gain.value = 14;
    vibrato.connect(vibratoGain).connect(ghost.frequency);
    const ghostGain = ctx.createGain();
    ghostGain.gain.setValueAtTime(MIN_GAIN, now + 0.12);
    ghostGain.gain.exponentialRampToValueAtTime(0.12, now + 0.35);
    ghostGain.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 2.4);
    ghost.connect(ghostGain);
    ghostGain.connect(this.master);
    if (this.reverb) ghostGain.connect(this.reverb);
    ghost.start(now + 0.12);
    ghost.stop(now + 2.5);
    vibrato.start(now + 0.12);
    vibrato.stop(now + 2.5);
  }

  /** A task is buried, not finished. The house disapproves. */
  bury() {
    if (!this._live()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.5);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(MIN_GAIN, now);
    gain.gain.exponentialRampToValueAtTime(0.3, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 0.7);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.8);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(MIN_GAIN, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
    noiseGain.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 0.5);
    src.connect(filter).connect(noiseGain).connect(this.master);
    src.start(now);
    src.stop(now + 0.55);
  }

  /** Old timber. Occasionally, on its own, at night. */
  creak(volume = 1) {
    if (!this._live()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 0.7 + Math.random() * 0.9;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    const base = 70 + Math.random() * 90;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * (0.7 + Math.random() * 0.7), now + dur);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 260 + Math.random() * 420;
    filter.Q.value = 7;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(MIN_GAIN, now);
    gain.gain.exponentialRampToValueAtTime(0.07 * volume, now + dur * 0.45);
    gain.gain.exponentialRampToValueAtTime(MIN_GAIN, now + dur);
    osc.connect(filter).connect(gain);
    gain.connect(this.master);
    if (this.reverb) gain.connect(this.reverb);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  wail() {
    if (!this._live()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    const startFreq = 380 + Math.random() * 160;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.linearRampToValueAtTime(startFreq * 1.18, now + 0.9);
    osc.frequency.linearRampToValueAtTime(startFreq * 0.62, now + 2.6);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(MIN_GAIN, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.8);
    gain.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 2.9);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 900;
    filter.Q.value = 1.4;
    osc.connect(filter).connect(gain);
    gain.connect(this.master);
    if (this.reverb) gain.connect(this.reverb);
    osc.start(now);
    osc.stop(now + 3);
  }

  /* ── construction ──────────────────────────────────────────────────── */

  _live() {
    return Boolean(this.ctx) && !this.muted && this.ctx.state === "running";
  }

  _ramp(param, value, seconds) {
    const now = this.ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(Math.max(MIN_GAIN, param.value), now);
    param.exponentialRampToValueAtTime(Math.max(MIN_GAIN, value), now + seconds);
  }

  _build() {
    const ctx = this.ctx;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 12;
    limiter.ratio.value = 6;
    limiter.connect(ctx.destination);

    this.master = ctx.createGain();
    this.master.gain.value = MIN_GAIN;
    this.master.connect(limiter);

    this.noiseBuffer = this._makeNoise(ctx, 2);

    // a cheap cathedral: noise with an exponential tail
    const convolver = ctx.createConvolver();
    convolver.buffer = this._makeImpulse(ctx, 2.6, 2.4);
    const wet = ctx.createGain();
    wet.gain.value = 0.42;
    convolver.connect(wet).connect(this.master);
    this.reverb = convolver;

    // drone: two sines a hair apart, so the room seems to breathe
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = "lowpass";
    droneFilter.frequency.value = 260;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.11;
    for (const [freq, detune] of [[55, -6], [55.6, 7], [82.5, -3]]) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.detune.value = detune;
      osc.connect(droneFilter);
      osc.start();
    }
    droneFilter.connect(droneGain).connect(this.master);

    // wind: filtered noise, slowly wandering
    const wind = ctx.createGain();
    wind.gain.value = MIN_GAIN;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 460;
    windFilter.Q.value = 0.8;
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;
    windSrc.connect(windFilter).connect(wind).connect(this.master);
    windSrc.start();

    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.06;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 220;
    windLfo.connect(windLfoGain).connect(windFilter.frequency);
    windLfo.start();
    this.layers.wind = wind;

    // presence (level 2+): a held note just behind the wind
    const presence = ctx.createGain();
    presence.gain.value = MIN_GAIN;
    const presenceFilter = ctx.createBiquadFilter();
    presenceFilter.type = "lowpass";
    presenceFilter.frequency.value = 900;
    const presenceOsc = ctx.createOscillator();
    presenceOsc.type = "triangle";
    presenceOsc.frequency.value = 110;
    presenceOsc.detune.value = 9;
    presenceOsc.connect(presenceFilter).connect(presence).connect(this.master);
    presenceOsc.start();
    this.layers.presence = presence;

    // dissonance (level 3+): a semitone clash, very quiet
    const dissonance = ctx.createGain();
    dissonance.gain.value = MIN_GAIN;
    for (const freq of [233, 247]) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = 0.5;
      osc.connect(g).connect(dissonance);
      osc.start();
    }
    const dissFilter = ctx.createBiquadFilter();
    dissFilter.type = "bandpass";
    dissFilter.frequency.value = 240;
    dissFilter.Q.value = 2.5;
    dissonance.connect(dissFilter).connect(this.master);
    this.layers.dissonance = dissonance;

    // shimmer (level 4): high, thin, wrong
    const shimmer = ctx.createGain();
    shimmer.gain.value = MIN_GAIN;
    const shimmerFilter = ctx.createBiquadFilter();
    shimmerFilter.type = "highpass";
    shimmerFilter.frequency.value = 4200;
    const shimmerSrc = ctx.createBufferSource();
    shimmerSrc.buffer = this.noiseBuffer;
    shimmerSrc.loop = true;
    shimmerSrc.connect(shimmerFilter).connect(shimmer).connect(this.master);
    shimmerSrc.start();
    const shimmerLfo = ctx.createOscillator();
    shimmerLfo.frequency.value = 4.2;
    const shimmerLfoGain = ctx.createGain();
    shimmerLfoGain.gain.value = 0.012;
    shimmerLfo.connect(shimmerLfoGain).connect(shimmer.gain);
    shimmerLfo.start();
    this.layers.shimmer = shimmer;
  }

  _makeNoise(ctx, seconds) {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  _makeImpulse(ctx, seconds, decay) {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return buffer;
  }

  _startAmbientLoops() {
    if (this._randomTimer) return;
    this._randomTimer = window.setInterval(() => {
      if (!this._live()) return;
      const chance = 0.3 + this.level * 0.14;
      if (Math.random() > chance) return;
      if (this.level >= 2 && Math.random() < 0.4) this.wail();
      else this.creak(0.6 + this.level * 0.15);
    }, 9000);
    this._syncHeartbeat();
  }

  _syncHeartbeat() {
    const wanted = this.level >= 2 && !this.muted;
    if (wanted && !this._heartbeatTimer) {
      this._heartbeatTimer = window.setInterval(() => this._thump(), 1250);
    } else if (!wanted && this._heartbeatTimer) {
      window.clearInterval(this._heartbeatTimer);
      this._heartbeatTimer = null;
    }
  }

  _thump() {
    if (!this._live()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + (this._beatFlip ? 0.16 : 0);
    this._beatFlip = !this._beatFlip;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(58, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.22);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(MIN_GAIN, now);
    gain.gain.exponentialRampToValueAtTime(0.09 + this.level * 0.012, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 0.34);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.4);
  }
}
