class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playTakeOff() {
    this.playTone(260, 0.22, 'triangle', 0.08, 0, 520);
    this.playTone(520, 0.16, 'sine', 0.06, 0.12, 660);
  }

  playLand() {
    this.playTone(420, 0.22, 'triangle', 0.07, 0, 190);
  }

  playCheckpoint(combo = 1) {
    const base = 520 + Math.min(combo, 6) * 45;
    this.playTone(base, 0.11, 'sine', 0.09, 0);
    this.playTone(base * 1.25, 0.16, 'sine', 0.09, 0.08);
  }

  playBatteryPickup() {
    this.playTone(440, 0.09, 'triangle', 0.08, 0);
    this.playTone(660, 0.09, 'triangle', 0.08, 0.07);
    this.playTone(880, 0.15, 'sine', 0.08, 0.14);
  }

  playShutter() {
    this.playTone(980, 0.04, 'square', 0.05, 0, 420);
    this.playTone(680, 0.06, 'triangle', 0.05, 0.04, 320);
  }

  playDamage() {
    this.playTone(170, 0.18, 'sawtooth', 0.08, 0, 85);
  }

  playVictory() {
    this.playTone(523.25, 0.12, 'triangle', 0.09, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.09, 0.1);
    this.playTone(783.99, 0.12, 'triangle', 0.09, 0.2);
    this.playTone(1046.5, 0.28, 'sine', 0.1, 0.3);
  }

  playGameOver() {
    this.playTone(340, 0.16, 'sawtooth', 0.07, 0, 260);
    this.playTone(250, 0.28, 'sawtooth', 0.07, 0.16, 140);
  }
}

export const soundFx = new SoundEngine();
