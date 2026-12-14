// Motor de Áudio Procedural Web Audio API para Antarctic Express
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.trainTimer = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setEnabled(val) {
    this.enabled = val;
  }

  playTone(freq, type, duration, gainVal = 0.15, slideFreq = null) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideFreq, now + duration);
    }

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playNoise(duration, gainVal = 0.12, filterFreq = 800) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();
  }

  shootRifle() {
    this.playNoise(0.14, 0.25, 1900);
    this.playTone(220, 'sawtooth', 0.12, 0.18, 55);
  }

  shootFlame() {
    this.playNoise(0.22, 0.18, 650);
  }

  repairWrench() {
    this.playTone(520, 'triangle', 0.08, 0.2, 880);
    setTimeout(() => this.playTone(760, 'square', 0.1, 0.14), 70);
  }

  stokeCoal() {
    this.playNoise(0.35, 0.22, 420);
    this.playTone(110, 'sawtooth', 0.3, 0.15, 180);
  }

  trainHorn() {
    this.playTone(146.8, 'sawtooth', 0.85, 0.16, 142);
    this.playTone(185.0, 'sawtooth', 0.85, 0.14, 180);
  }

  bossRoar() {
    this.playTone(95, 'sawtooth', 1.1, 0.28, 38);
    this.playNoise(0.9, 0.22, 320);
  }

  hurt() {
    this.playTone(150, 'square', 0.18, 0.22, 60);
  }

  collect() {
    this.playTone(587.3, 'sine', 0.1, 0.16);
    setTimeout(() => this.playTone(880, 'sine', 0.15, 0.16), 80);
  }

  updateTrainChug(dt, speedRatio, hasTracks) {
    if (!this.enabled || speedRatio <= 0.05) return;
    this.trainTimer += dt * (1.8 + speedRatio * 3.2);
    if (this.trainTimer >= 1) {
      this.trainTimer = 0;
      this.playNoise(0.11, 0.06 * speedRatio, hasTracks ? 520 : 280);
      if (!hasTracks) {
        // Som de impacto no gelo irregular a partir do Setor 7
        this.playTone(68, 'triangle', 0.09, 0.08, 42);
      }
    }
  }
}

window.soundFX = new SoundEngine();
