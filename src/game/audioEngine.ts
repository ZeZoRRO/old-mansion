import type { SurfaceType } from './mansionLayout.ts';

export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private heartTimer = 0;
  private muted = false;
  private volume = 0.75;
  private initialized = false;

  public init(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);

    this.startAmbientWind();
    this.initialized = true;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.05
      );
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.05
      );
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public updateListener(
    pos: [number, number, number],
    forward: [number, number, number],
    up: [number, number, number]
  ): void {
    if (!this.ctx) return;
    const l = this.ctx.listener;
    if (l.positionX) {
      const t = this.ctx.currentTime;
      l.positionX.setValueAtTime(pos[0], t);
      l.positionY.setValueAtTime(pos[1], t);
      l.positionZ.setValueAtTime(pos[2], t);
      l.forwardX.setValueAtTime(forward[0], t);
      l.forwardY.setValueAtTime(forward[1], t);
      l.forwardZ.setValueAtTime(forward[2], t);
      l.upX.setValueAtTime(up[0], t);
      l.upY.setValueAtTime(up[1], t);
      l.upZ.setValueAtTime(up[2], t);
    }
  }

  private startAmbientWind(): void {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.2;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.14;

    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    src.start();
  }

  private createPanner(pos: [number, number, number], maxDist = 26): PannerNode | null {
    if (!this.ctx || !this.masterGain) return null;
    const p = this.ctx.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = 1.6;
    p.maxDistance = maxDist;
    p.rolloffFactor = 1.45;
    p.positionX.value = pos[0];
    p.positionY.value = pos[1];
    p.positionZ.value = pos[2];
    p.connect(this.masterGain);
    return p;
  }

  public playFootstep(surface: SurfaceType, sprinting: boolean, crouching: boolean): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    let freq = 110;
    let q = 2;
    let dur = 0.08;
    let vol = sprinting ? 0.22 : crouching ? 0.07 : 0.14;

    if (surface === 'wood') {
      freq = 92 + Math.random() * 24;
      osc.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.value = 480;
    } else if (surface === 'tile') {
      freq = 240 + Math.random() * 40;
      osc.type = 'square';
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      dur = 0.055;
      vol *= 0.85;
    } else if (surface === 'carpet') {
      freq = 65 + Math.random() * 14;
      osc.type = 'sine';
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      vol *= 0.55;
    } else {
      freq = 155 + Math.random() * 30;
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      q = 1.5;
    }

    filter.Q.value = q;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + dur);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playDoorCreak(pos: [number, number, number], opening: boolean, locked = false): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const panner = this.createPanner(pos, 20);
    if (!panner) return;
    const now = this.ctx.currentTime;

    if (locked) {
      for (let i = 0; i < 2; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(140 - i * 25, now + i * 0.09);
        g.gain.setValueAtTime(0.14, now + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.07);
        osc.connect(g).connect(panner);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.08);
      }
      return;
    }

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    filter.type = 'bandpass';
    filter.frequency.value = 540;
    filter.Q.value = 4.5;

    osc.frequency.setValueAtTime(opening ? 185 : 240, now);
    osc.frequency.linearRampToValueAtTime(opening ? 265 : 155, now + 0.36);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(filter).connect(gain).connect(panner);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public playMusicBoxLullaby(pos: [number, number, number]): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const panner = this.createPanner(pos, 24) ?? this.masterGain;
    const now = this.ctx.currentTime;
    // Tender nostalgia melody (music box chimes)
    const notes = [
      659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 659.25,
      587.33, 523.25, 440.0, 523.25, 587.33, 523.25,
    ];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.42;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      overtone.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      overtone.frequency.setValueAtTime(freq * 2, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(g);
      overtone.connect(g);
      g.connect(panner);
      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.7);
      overtone.stop(t + 0.7);
    });
  }

  public playPhoneCallReunion(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    // Two gentle telephone ring bursts
    for (let r = 0; r < 2; r++) {
      const start = now + r * 0.9;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(440, start);
      osc2.frequency.setValueAtTime(480, start);
      g.gain.setValueAtTime(0.1, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc1.connect(g);
      osc2.connect(g);
      g.connect(this.masterGain);
      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + 0.48);
      osc2.stop(start + 0.48);
    }
    this.playMusicBoxLullaby([-4.2, 4.2, 8.3]);
  }

  public playPositionalEvent(
    kind:
      | 'knock'
      | 'laugh'
      | 'whisper'
      | 'creak'
      | 'flicker'
      | 'throw'
      | 'banette_cry'
      | 'hunt_start'
      | 'music_box'
      | 'angry_roar',
    pos: [number, number, number]
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (kind === 'music_box') {
      this.playMusicBoxLullaby(pos);
      return;
    }

    const panner = this.createPanner(pos, 28);
    if (!panner) return;
    const now = this.ctx.currentTime;

    if (kind === 'knock') {
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.22;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(125, t);
        osc.frequency.exponentialRampToValueAtTime(42, t + 0.09);
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(g).connect(panner);
        osc.start(t);
        osc.stop(t + 0.14);
      }
    } else if (kind === 'laugh') {
      const notes = [520, 480, 560, 440];
      notes.forEach((f, idx) => {
        if (!this.ctx) return;
        const t = now + idx * 0.14;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.78, t + 0.11);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        osc.connect(g).connect(panner);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    } else if (kind === 'whisper' || kind === 'creak') {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      filter.type = 'bandpass';
      filter.frequency.value = kind === 'whisper' ? 1450 : 320;
      filter.Q.value = 6;
      osc.frequency.setValueAtTime(kind === 'whisper' ? 380 : 120, now);
      osc.frequency.linearRampToValueAtTime(kind === 'whisper' ? 290 : 88, now + 0.75);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.12, now + 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc.connect(filter).connect(g).connect(panner);
      osc.start(now);
      osc.stop(now + 0.85);
    } else if (kind === 'banette_cry' || kind === 'hunt_start' || kind === 'angry_roar') {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc1.type = 'sawtooth';
      osc2.type = 'square';
      const base = kind === 'angry_roar' ? 260 : kind === 'hunt_start' ? 220 : 340;
      osc1.frequency.setValueAtTime(base, now);
      osc1.frequency.exponentialRampToValueAtTime(base * 2.2, now + 0.28);
      osc1.frequency.exponentialRampToValueAtTime(95, now + 0.95);
      osc2.frequency.setValueAtTime(base * 1.04, now);
      osc2.frequency.exponentialRampToValueAtTime(88, now + 0.95);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(kind === 'hunt_start' || kind === 'angry_roar' ? 0.3 : 0.2, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
      osc1.connect(g);
      osc2.connect(g);
      g.connect(panner);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 1.05);
      osc2.stop(now + 1.05);
    } else {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.14);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g).connect(panner);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  }

  public playEmfBeep(level: number): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || level <= 1) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680 + level * 220, now);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playCameraShutter(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.06);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playSpiritBoxSweep(hasReply: boolean): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = hasReply ? 'sine' : 'sawtooth';
    osc.frequency.setValueAtTime(hasReply ? 310 : 920, now);
    osc.frequency.linearRampToValueAtTime(hasReply ? 190 : 410, now + 0.25);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playPickupChime(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      g.gain.setValueAtTime(0.11, now + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.22);
      osc.connect(g).connect(this.masterGain);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.25);
    });
  }

  public updateFearHeartbeat(dt: number, fear: number): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (fear < 48) {
      this.heartTimer = 0;
      return;
    }
    const interval = Math.max(0.38, 1.05 - ((fear - 48) / 52) * 0.65);
    this.heartTimer += dt;
    if (this.heartTimer >= interval) {
      this.heartTimer = 0;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(58, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.14);
      const amp = ((fear - 48) / 52) * 0.24;
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}
