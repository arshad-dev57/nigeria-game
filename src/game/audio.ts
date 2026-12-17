import { BiomeId, GameSettings } from './types';

/**
 * Procedural Web Audio API sound & adventure music synthesizer.
 * Zero external audio files — generates percussion, marimba motifs, and SFX in real time.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private musicVolume: number;
  private sfxVolume: number;
  private muted: boolean;

  private coinCombo = 0;
  private lastCoinTime = 0;

  // Procedural music sequencer state
  private musicTimerId: number | null = null;
  private musicStep = 0;
  private musicTempoMode: 'menu' | 'run' | 'paused' = 'menu';

  constructor(settings: GameSettings) {
    this.musicVolume = settings.musicVolume;
    this.sfxVolume = settings.sfxVolume;
    this.muted = settings.muted;
  }

  public applySettings(settings: GameSettings): void {
    this.musicVolume = settings.musicVolume;
    this.sfxVolume = settings.sfxVolume;
    this.muted = settings.muted;
    this.syncGains();
  }

  public setMusicMode(mode: 'menu' | 'run' | 'paused'): void {
    this.musicTempoMode = mode;
    this.syncGains();
  }

  private syncGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.03);
    const modeScale = this.musicTempoMode === 'run' ? 1.0 : this.musicTempoMode === 'menu' ? 0.68 : 0.22;
    this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.34 * modeScale, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.03);
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      this.syncGains();
      this.startMusicSequencer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.6);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private startMusicSequencer(): void {
    if (this.musicTimerId !== null) return;
    // 16th-note pulse (~136 BPM -> ~110ms per 16th note)
    const D_MINOR_PENTATONIC = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33];
    const MARIMBA_PATTERN = [0, -1, 2, 3, -1, 4, 2, -1, 1, -1, 3, 2, 5, -1, 3, 1];
    const BASS_PATTERN = [146.83, 0, 0, 146.83, 0, 0, 130.81, 0, 116.54, 0, 0, 116.54, 0, 0, 130.81, 0];

    this.musicTimerId = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      if (this.muted || this.musicVolume <= 0.01 || this.musicTempoMode === 'paused') return;

      const now = this.ctx.currentTime;
      const step = this.musicStep % 16;
      this.musicStep++;

      // Warm hand-drum pulse on beats 0, 4, 6, 8, 12, 14
      if (step === 0 || step === 8 || (this.musicTempoMode === 'run' && (step === 4 || step === 6 || step === 12 || step === 14))) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const isDownbeat = step === 0 || step === 8;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(isDownbeat ? 112 : 148, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.11);
        gain.gain.setValueAtTime(isDownbeat ? 0.36 : 0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain).connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.13);
      }

      // Light shaker tick on off-beats during active run
      if (this.musicTempoMode === 'run' && step % 2 === 1 && this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 5200;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        src.connect(filter).connect(gain).connect(this.musicGain);
        src.start(now);
        src.stop(now + 0.045);
      }

      // Wooden marimba melody
      const noteIdx = MARIMBA_PATTERN[step];
      if (noteIdx >= 0) {
        const freq = D_MINOR_PENTATONIC[noteIdx];
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain).connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.19);
      }

      // Deep temple bass pulse
      const bassFreq = BASS_PATTERN[step];
      if (bassFreq > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(bassFreq, now);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain).connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.25);
      }
    }, 115);
  }

  private ensureSfxReady(): { ctx: AudioContext; out: GainNode } | null {
    if (this.muted || this.sfxVolume <= 0.01) return null;
    if (!this.ctx) {
      this.unlock();
    }
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return null;
    return { ctx: this.ctx, out: this.sfxGain };
  }

  public playUiClick(): void {
    const ready = this.ensureSfxReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.055);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playUnlock(): void {
    const ready = this.ensureSfxReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.055;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
      osc.connect(gain).connect(out);
      osc.start(start);
      osc.stop(start + 0.33);
    });
  }

  public playFootstep(biome: BiomeId): void {
    const ready = this.ensureSfxReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (biome === 'bridge') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(145 + Math.random() * 25, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.065);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    } else if (biome === 'underground' || biome === 'passage') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(168 + Math.random() * 22, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.055);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115 + Math.random() * 18, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.05);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    }

    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playLaneShift(): void {
    const ready = this.ensureSfxReady();
    if (!ready || !this.noiseBuffer) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.exponentialRampToValueAtTime(1350, now + 0.08);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    src.connect(filter).connect(gain).connect(out);
    src.start(now);
    src.stop(now + 0.1);
  }

  public playJump(): void {
    const ready = this.ensureSfxReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(215, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSlide(): void {
    const ready = this.ensureSfxReady();
    if (!ready || !this.noiseBuffer) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.24);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    src.connect(filter).connect(gain).connect(out);
    src.start(now);
    src.stop(now + 0.26);
  }

  public playCoin(): void {
    const ready = this.ensureSfxReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    if (now - this.lastCoinTime < 0.7) {
      this.coinCombo = Math.min(this.coinCombo + 1, 8);
    } else {
      this.coinCombo = 0;
    }
    this.lastCoinTime = now;

    const semitones = [0, 2, 4, 7, 9, 12, 14, 16, 19][this.coinCombo];
    const baseFreq = 880 * Math.pow(2, semitones / 12);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc1.frequency.setValueAtTime(baseFreq * 1.5, now + 0.055);
    osc2.frequency.setValueAtTime(baseFreq * 2, now);
    osc2.frequency.setValueAtTime(baseFreq * 3, now + 0.055);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(out);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.23);
    osc2.stop(now + 0.23);
  }

  public playNearMiss(): void {
    const ready = this.ensureSfxReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(990, now + 0.09);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playMilestone(): void {
    const ready = this.ensureSfxReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.065;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(gain).connect(out);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  }

  public playCrash(isChasm = false): void {
    const ready = this.ensureSfxReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = isChasm ? 'sine' : 'sawtooth';
    osc.frequency.setValueAtTime(isChasm ? 280 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + (isChasm ? 0.55 : 0.34));
    oscGain.gain.setValueAtTime(0.24, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + (isChasm ? 0.58 : 0.36));
    osc.connect(oscGain).connect(out);
    osc.start(now);
    osc.stop(now + 0.6);

    if (!isChasm && this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + 0.25);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.22, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      src.connect(filter).connect(nGain).connect(out);
      src.start(now);
      src.stop(now + 0.28);
    }
  }

  public dispose(): void {
    if (this.musicTimerId !== null) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
