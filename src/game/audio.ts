class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private coinCombo = 0;
  private lastCoinTime = 0;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  public playCoin() {
    const now = performance.now();
    if (now - this.lastCoinTime < 450) {
      this.coinCombo = Math.min(8, this.coinCombo + 1);
    } else {
      this.coinCombo = 0;
    }
    this.lastCoinTime = now;
    const semitoneFactor = Math.pow(1.05946, this.coinCombo);
    this.playTone(880 * semitoneFactor, 1320 * semitoneFactor, 0.11, 'triangle', 0.12);
  }

  public playKey() {
    this.playTone(740, 987, 0.1, 'sine', 0.14, 0);
    this.playTone(987, 1480, 0.18, 'triangle', 0.14, 0.08);
  }

  public playJump(superJump = false) {
    if (superJump) {
      this.playTone(280, 740, 0.2, 'triangle', 0.15);
    } else {
      this.playTone(240, 520, 0.14, 'sine', 0.13);
    }
  }

  public playLand() {
    this.playTone(130, 58, 0.08, 'triangle', 0.09);
  }

  public playSlide() {
    this.playTone(360, 150, 0.14, 'sawtooth', 0.06);
  }

  public playDodge() {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(320 * jitter, 460 * jitter, 0.075, 'sine', 0.07);
  }

  public playNearMiss() {
    this.playTone(620, 880, 0.09, 'sine', 0.09);
  }

  public playPowerup() {
    this.playTone(523.25, 659.25, 0.1, 'triangle', 0.13, 0);
    this.playTone(659.25, 783.99, 0.1, 'triangle', 0.13, 0.07);
    this.playTone(783.99, 1046.5, 0.18, 'triangle', 0.15, 0.14);
  }

  public playCrash() {
    this.playTone(180, 52, 0.28, 'sawtooth', 0.18, 0);
    this.playTone(110, 42, 0.34, 'square', 0.11, 0.04);
  }

  public playRevive() {
    this.playTone(440, 660, 0.12, 'sine', 0.14, 0);
    this.playTone(660, 880, 0.12, 'sine', 0.14, 0.09);
    this.playTone(880, 1320, 0.24, 'triangle', 0.16, 0.18);
  }

  public playBoardOpen() {
    this.playTone(360, 720, 0.11, 'triangle', 0.14, 0);
    this.playTone(540, 1080, 0.16, 'sine', 0.14, 0.06);
  }

  public playBoardBreak() {
    this.playTone(520, 180, 0.18, 'sawtooth', 0.13, 0);
    this.playTone(660, 990, 0.16, 'triangle', 0.14, 0.06);
  }
}

export const soundEngine = new SoundEngine();
