// Procedural Web Audio API sound effects + gentle Indian raga (Bhairav/Yaman inspired) ambient tanpura/sitar synthesizer.
// Zero external copyrighted audio dependencies; works offline immediately.

class RoyalAudioEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private droneNodes: AudioNode[] = [];
  private soundEnabled = true;
  private musicEnabled = false;
  private volume = 0.7;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  configure(sound: boolean, music: boolean, volume: number) {
    this.soundEnabled = sound;
    this.volume = Math.max(0, Math.min(1, volume));
    if (music !== this.musicEnabled) {
      this.musicEnabled = music;
      if (music) this.startMusic();
      else this.stopMusic();
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainMult = 0.16,
    delay = 0,
    pitchEnd?: number
  ) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (pitchEnd) {
      osc.frequency.exponentialRampToValueAtTime(pitchEnd, now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainMult * this.volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.playTone(540, 0.06, 'triangle', 0.1, 0, 320);
  }

  move() {
    this.playTone(230, 0.08, 'sine', 0.18, 0, 120);
    this.playTone(460, 0.05, 'triangle', 0.07, 0.01, 280);
  }

  capture() {
    this.playTone(190, 0.12, 'sawtooth', 0.14, 0, 75);
    this.playTone(520, 0.09, 'triangle', 0.14, 0.015, 220);
  }

  check() {
    this.playTone(620, 0.18, 'triangle', 0.16, 0);
    this.playTone(880, 0.24, 'triangle', 0.14, 0.09);
  }

  checkmate() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => this.playTone(n, 0.55, 'triangle', 0.14, i * 0.1));
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.playTone(n, 0.55, 'triangle', 0.15, i * 0.11));
  }

  defeat() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => this.playTone(n, 0.45, 'sine', 0.14, i * 0.13));
  }

  coin() {
    this.playTone(987.77, 0.12, 'sine', 0.13, 0);
    this.playTone(1318.5, 0.28, 'sine', 0.13, 0.08);
  }

  purchase() {
    this.playTone(587.33, 0.14, 'triangle', 0.14, 0);
    this.playTone(783.99, 0.16, 'triangle', 0.14, 0.07);
    this.playTone(1174.66, 0.35, 'sine', 0.13, 0.14);
  }

  tournamentStart() {
    this.playTone(293.66, 0.4, 'sawtooth', 0.08, 0);
    this.playTone(440, 0.4, 'triangle', 0.11, 0.15);
    this.playTone(587.33, 0.65, 'triangle', 0.13, 0.3);
  }

  startMusic() {
    const ctx = this.ensureContext();
    if (!ctx || this.musicTimer !== null) return;

    // Gentle tanpura drone on Sa (D3 = 146.83) and Pa (A3 = 220)
    const freqs = [146.83, 220];
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      gain.gain.value = 0.018 * this.volume;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.droneNodes.push(osc, gain);
    });

    // Raga Yaman inspired gentle sitar-like pluck notes (D, E, F#, A, B, C#, D)
    const raga = [293.66, 329.63, 369.99, 440, 493.88, 554.37, 587.33];
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx) return;
      const freq = raga[Math.floor(Math.random() * raga.length)];
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.005, now + 0.35);
      filter.type = 'bandpass';
      filter.frequency.value = freq * 1.8;
      filter.Q.value = 2;
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.exponentialRampToValueAtTime(0.035 * this.volume, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 1.85);
    }, 1850);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.droneNodes.forEach((n) => {
      try {
        if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
          (n as OscillatorNode).stop();
        }
        n.disconnect();
      } catch {
        // ignore
      }
    });
    this.droneNodes = [];
  }
}

export const royalAudio = new RoyalAudioEngine();
