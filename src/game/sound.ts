import { SoundSettings } from './types';

const SOUND_SETTINGS_KEY = 'smash_hit_extreme_sound_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private settings: SoundSettings = {
    muted: false,
    masterVolume: 0.85,
    musicEnabled: true,
    sfxEnabled: true,
  };

  private musicRunning = false;
  private musicTimerId: number | null = null;
  private musicStep = 0;
  private currentLevel = 1;
  private padOsc1: OscillatorNode | null = null;
  private padOsc2: OscillatorNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private lastAlarmTime = 0;

  constructor() {
    this.loadSettings();
  }

  private loadSettings(): void {
    try {
      const raw = localStorage.getItem(SOUND_SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SoundSettings>;
        this.settings = {
          muted: Boolean(parsed.muted),
          masterVolume:
            typeof parsed.masterVolume === 'number'
              ? Math.max(0, Math.min(1, parsed.masterVolume))
              : 0.85,
          musicEnabled: parsed.musicEnabled !== false,
          sfxEnabled: parsed.sfxEnabled !== false,
        };
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(SOUND_SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore
    }
  }

  public getSettings(): SoundSettings {
    return { ...this.settings };
  }

  public updateSettings(patch: Partial<SoundSettings>): SoundSettings {
    this.settings = { ...this.settings, ...patch };
    this.saveSettings();
    this.applyVolumes();
    return this.getSettings();
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.settings.muted ? 0 : this.settings.masterVolume,
        now,
        0.03,
      );
    }
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(
        this.settings.musicEnabled ? 0.28 : 0,
        now,
        0.05,
      );
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(
        this.settings.sfxEnabled ? 0.82 : 0,
        now,
        0.03,
      );
    }
  }

  public initAndStartMusic(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);

      this.createNoiseBuffer();
      this.applyVolumes();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.musicRunning) {
      this.startAmbientMusic();
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = sr * 1.2;
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  public toggleMute(): boolean {
    this.updateSettings({ muted: !this.settings.muted });
    return this.settings.muted;
  }

  public setLevel(level: number): void {
    this.currentLevel = level;
    if (this.padFilter && this.ctx) {
      const targetFreq = 300 + level * 95;
      this.padFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.7);
    }
  }

  public setPaused(paused: boolean): void {
    if (!this.musicGain || !this.ctx) return;
    const base = this.settings.musicEnabled ? 0.28 : 0;
    this.musicGain.gain.setTargetAtTime(paused ? base * 0.3 : base, this.ctx.currentTime, 0.12);
  }

  private startAmbientMusic(): void {
    if (!this.ctx || !this.musicGain) return;
    this.musicRunning = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    filter.Q.value = 2.0;
    filter.connect(this.musicGain);
    this.padFilter = filter;

    const padGain = this.ctx.createGain();
    padGain.gain.value = 0.24;
    padGain.connect(filter);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.value = 110;
    osc1.connect(padGain);
    osc1.start();

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = 164.81;
    osc2.connect(padGain);
    osc2.start();

    this.padOsc1 = osc1;
    this.padOsc2 = osc2;

    const scales: number[][] = [
      [220, 277.18, 329.63, 440, 493.88, 329.63, 277.18, 220],
      [246.94, 293.66, 369.99, 440, 587.33, 440, 369.99, 293.66],
      [261.63, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63],
      [220, 261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 261.63],
      [233.08, 293.66, 349.23, 466.16, 587.33, 466.16, 349.23, 293.66],
      [246.94, 311.13, 369.99, 493.88, 622.25, 493.88, 369.99, 311.13],
      [261.63, 311.13, 392.0, 466.16, 587.33, 466.16, 392.0, 311.13],
      [220, 261.63, 311.13, 392.0, 523.25, 392.0, 311.13, 261.63],
      [246.94, 293.66, 349.23, 440, 587.33, 440, 349.23, 293.66],
      [196.0, 233.08, 293.66, 392.0, 466.16, 392.0, 293.66, 233.08],
    ];

    const scheduleStep = () => {
      if (!this.musicRunning || !this.ctx || !this.musicGain) return;
      if (this.ctx.state === 'running' && this.settings.musicEnabled) {
        const now = this.ctx.currentTime;
        const notes = scales[(this.currentLevel - 1) % scales.length];
        const freq = notes[this.musicStep % notes.length];

        if (this.musicStep % 8 === 0 && this.padOsc1 && this.padOsc2) {
          const base = notes[0] * 0.5;
          this.padOsc1.frequency.setTargetAtTime(base, now, 0.45);
          this.padOsc2.frequency.setTargetAtTime(base * 1.5, now, 0.45);
        }

        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const lp = this.ctx.createBiquadFilter();
        osc.type = this.currentLevel >= 6 ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(freq, now);

        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1100 + this.currentLevel * 210, now);

        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.13, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

        osc.connect(lp);
        lp.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.52);

        // Driving electronic kick/pulse on beats (stronger in higher levels)
        const pulseEvery = this.currentLevel >= 5 ? 2 : 4;
        if (this.musicStep % pulseEvery === 0) {
          const sub = this.ctx.createOscillator();
          const subG = this.ctx.createGain();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(82 + this.currentLevel * 2, now);
          sub.frequency.exponentialRampToValueAtTime(38, now + 0.16);
          subG.gain.setValueAtTime(0.14 + this.currentLevel * 0.012, now);
          subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
          sub.connect(subG);
          subG.connect(this.musicGain);
          sub.start(now);
          sub.stop(now + 0.2);
        }

        this.musicStep++;
      }

      const stepMs = Math.max(195, 390 - (this.currentLevel - 1) * 19);
      this.musicTimerId = window.setTimeout(scheduleStep, stepMs);
    };

    scheduleStep();
  }

  public playThrow(): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.095);

    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2100, now);
      bp.Q.value = 1.5;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.13, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.085);
    }
  }

  public playGlassShatter(intensity = 1): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2700, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.32 * intensity, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
      src.connect(hp);
      hp.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.29);
    }

    const freqs = [2250, 2940, 3680, 4490, 5320, 3310];
    const count = Math.min(freqs.length, Math.round(4 + intensity * 2));
    for (let i = 0; i < count; i++) {
      const delay = i * 0.016 + Math.random() * 0.018;
      const freq = freqs[i] * (0.9 + Math.random() * 0.2);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.84, now + delay + 0.16);
      g.gain.setValueAtTime(0.08 * intensity, now + delay);
      g.gain.exponentialRampToValueAtTime(0.0005, now + delay + 0.18);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + delay);
      osc.stop(now + delay + 0.19);
    }
  }

  public playReinforcedCrack(): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(780, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(950, now);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);

    this.playGlassShatter(0.45);
  }

  public playCrystalCollect(isGolden = false): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;
    this.playGlassShatter(0.65);

    const notes = isGolden
      ? [783.99, 987.77, 1174.66, 1567.98, 1975.53, 2349.32]
      : [659.25, 880.0, 1174.66, 1567.98];

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.042;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(isGolden ? 0.2 : 0.14, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.36);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playComboTick(multiplier: number): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const baseFreq = 440 + Math.min(multiplier, 6) * 110;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.11);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playWarningAlarm(): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastAlarmTime < 2200) return;
    this.lastAlarmTime = nowMs;

    const now = this.ctx.currentTime;
    [0, 0.16].forEach((offset) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(740, now + offset);
      osc.frequency.linearRampToValueAtTime(520, now + offset + 0.11);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1400;
      g.gain.setValueAtTime(0.09, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.13);
    });
  }

  public playMetalClang(): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;
    [320, 510, 820, 1210].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.13 / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.24);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.26);
    });
  }

  public playBossImpact(finalDestroy = false): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;

    // Heavy mechanical servo drop + explosion
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(finalDestroy ? 190 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + (finalDestroy ? 0.65 : 0.3));
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(580, now);
    g.gain.setValueAtTime(finalDestroy ? 0.45 : 0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (finalDestroy ? 0.7 : 0.32));
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.72);

    this.playGlassShatter(finalDestroy ? 1.6 : 1.15);
  }

  public playCollision(): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.3);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    g.gain.setValueAtTime(0.42, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.34);

    this.playGlassShatter(0.8);
  }

  public playLevelComplete(finalVictory = false): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const chord = finalVictory
      ? [440, 554.37, 659.25, 880, 1108.73, 1318.51, 1760]
      : [440, 554.37, 659.25, 880];

    chord.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.068;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.78);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }

  public playGameOver(): void {
    if (!this.ctx || !this.sfxGain || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime;
    [220, 196, 164.81, 130.81].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.14;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.88, t + 0.36);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(560, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.42);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  public dispose(): void {
    this.musicRunning = false;
    if (this.musicTimerId !== null) {
      clearTimeout(this.musicTimerId);
      this.musicTimerId = null;
    }
    try {
      this.padOsc1?.stop();
      this.padOsc2?.stop();
      void this.ctx?.close();
    } catch {
      // ignore
    }
  }
}

export const soundEngine = new SoundEngine();
