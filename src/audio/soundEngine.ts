import { clamp } from '../core/rng';
import { SkiPhysics } from '../physics/skiPhysics';

/**
 * 100% procedural Web Audio API soundscape (zero external MP3/WAV assets):
 * - Speed-reactive alpine wind rush (dual filtered noise)
 * - Icy steel-edge scrape on groomed corduroy vs warm muffled rustle in deep powder
 * - Stereo-panned Doppler wind-whip transient on Near-Miss
 * - Muffled deep snow thump on jump landing, ski pop on takeoff, crash crunch, and finish chime
 */
export class AlpineSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pinkBuffer: AudioBuffer | null = null;

  // Continuous loop nodes
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private whistleFilter: BiquadFilterNode | null = null;
  private whistleGain: GainNode | null = null;

  private carveFilter: BiquadFilterNode | null = null;
  private carveGain: GainNode | null = null;

  private powderFilter: BiquadFilterNode | null = null;
  private powderGain: GainNode | null = null;

  private volume = 0.7;
  private muted = false;
  private initialized = false;

  public unlock(): void {
    if (!this.initialized) {
      this.initGraph();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setVolume(vol: number): void {
    this.volume = clamp(vol, 0, 1);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.03
      );
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  private initGraph(): void {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.initialized = true;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);

    // Pre-generate 3-second seamless white & pink noise buffers
    const sr = this.ctx.sampleRate;
    const len = sr * 3;
    this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
    this.pinkBuffer = this.ctx.createBuffer(1, len, sr);
    const white = this.noiseBuffer.getChannelData(0);
    const pink = this.pinkBuffer.getChannelData(0);

    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      white[i] = w;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      pink[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }

    // 1. Wind rush bed (low-mid rushing air)
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.pinkBuffer;
    windSrc.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 260;
    this.windFilter.Q.value = 1.15;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSrc.start();

    // 2. High-speed helmet wind whistle
    const whistleSrc = this.ctx.createBufferSource();
    whistleSrc.buffer = this.noiseBuffer;
    whistleSrc.loop = true;
    this.whistleFilter = this.ctx.createBiquadFilter();
    this.whistleFilter.type = 'bandpass';
    this.whistleFilter.frequency.value = 1600;
    this.whistleFilter.Q.value = 3.2;
    this.whistleGain = this.ctx.createGain();
    this.whistleGain.gain.value = 0;
    whistleSrc.connect(this.whistleFilter);
    this.whistleFilter.connect(this.whistleGain);
    this.whistleGain.connect(this.masterGain);
    whistleSrc.start();

    // 3. Hardpack / corduroy icy ski-edge carving scrape
    const carveSrc = this.ctx.createBufferSource();
    carveSrc.buffer = this.noiseBuffer;
    carveSrc.loop = true;
    const carveHp = this.ctx.createBiquadFilter();
    carveHp.type = 'highpass';
    carveHp.frequency.value = 950;
    this.carveFilter = this.ctx.createBiquadFilter();
    this.carveFilter.type = 'bandpass';
    this.carveFilter.frequency.value = 2600;
    this.carveFilter.Q.value = 1.9;
    this.carveGain = this.ctx.createGain();
    this.carveGain.gain.value = 0;
    carveSrc.connect(carveHp);
    carveHp.connect(this.carveFilter);
    this.carveFilter.connect(this.carveGain);
    this.carveGain.connect(this.masterGain);
    carveSrc.start();

    // 4. Deep powder soft snow whoosh/rustle
    const powderSrc = this.ctx.createBufferSource();
    powderSrc.buffer = this.pinkBuffer;
    powderSrc.loop = true;
    this.powderFilter = this.ctx.createBiquadFilter();
    this.powderFilter.type = 'lowpass';
    this.powderFilter.frequency.value = 620;
    this.powderGain = this.ctx.createGain();
    this.powderGain.gain.value = 0;
    powderSrc.connect(this.powderFilter);
    this.powderFilter.connect(this.powderGain);
    this.powderGain.connect(this.masterGain);
    powderSrc.start();
  }

  public updateContinuous(physics: SkiPhysics, active: boolean): void {
    if (!this.ctx || !this.windGain || !this.windFilter || !this.whistleGain || !this.whistleFilter) {
      return;
    }
    const now = this.ctx.currentTime;

    if (!active) {
      this.windGain.gain.setTargetAtTime(0.02, now, 0.15);
      this.whistleGain.gain.setTargetAtTime(0, now, 0.12);
      this.carveGain?.gain.setTargetAtTime(0, now, 0.08);
      this.powderGain?.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    const speedNorm = clamp(physics.speedKmh / 125, 0, 1.2);
    const airBoost = physics.isAirborne ? 1.25 : 1.0;

    // Wind rush rises quadratically with velocity
    this.windFilter.frequency.setTargetAtTime(210 + speedNorm * 680, now, 0.05);
    this.windGain.gain.setTargetAtTime(
      clamp(0.04 + speedNorm * speedNorm * 0.42 * airBoost, 0, 0.65),
      now,
      0.06
    );

    // High helmet whistle appears above ~65 km/h
    const highSpeed = clamp((physics.speedKmh - 55) / 75, 0, 1);
    this.whistleFilter.frequency.setTargetAtTime(1350 + highSpeed * 1300, now, 0.06);
    this.whistleGain.gain.setTargetAtTime(highSpeed * highSpeed * 0.12 * airBoost, now, 0.06);

    // Snow surface interaction (silent while airborne!)
    if (physics.isAirborne || physics.speed < 2.5) {
      this.carveGain?.gain.setTargetAtTime(0, now, 0.04);
      this.powderGain?.gain.setTargetAtTime(0, now, 0.04);
    } else {
      const groom = physics.groomFactor;
      const powder = 1.0 - groom;
      const ice = physics.iceFactor;
      const edgeWork = clamp(
        0.16 + physics.carveIntensity * 0.72 + physics.brake * 1.15,
        0,
        1.65
      );

      // Crisp icy edge rasp on groomed corduroy + sharp glassy bite on glazed alpine ice
      this.carveFilter?.frequency.setTargetAtTime(
        1850 + physics.carveIntensity * 1850 + physics.brake * 1050 + ice * 980,
        now,
        0.04
      );
      if (this.carveFilter) {
        this.carveFilter.Q.setTargetAtTime(1.85 + ice * 1.65, now, 0.06);
      }
      this.carveGain?.gain.setTargetAtTime(
        clamp((groom + ice * 0.55) * edgeWork * speedNorm * 0.26, 0, 0.42),
        now,
        0.04
      );

      // Warm lush snow rustle in deep powder + juicy thick scraping snow-wall roar on hockey-stop!
      this.powderFilter?.frequency.setTargetAtTime(
        390 + physics.sprayIntensity * 520 + physics.hockeyStopWall * 380,
        now,
        0.05
      );
      this.powderGain?.gain.setTargetAtTime(
        clamp(
          (powder * 0.85 + physics.brake * 0.92 + physics.hockeyStopWall * 0.45) *
            (0.28 + edgeWork * 0.72) *
            speedNorm *
            0.48,
          0,
          0.66
        ),
        now,
        0.05
      );
    }
  }

  /**
   * Stereo-panned Doppler wind-whip transient when grazing past a tree/rock/lamp.
   */
  public playNearMiss(side: number, closeness: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.6;
    filter.frequency.setValueAtTime(2100 + closeness * 700, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 0.23);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.45 + closeness * 0.28, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(clamp(side * 0.75, -1, 1), now);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(panner);
      panner.connect(this.masterGain);
    } else {
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
    }

    src.start(now, Math.random() * 1.5, 0.27);
  }

  /**
   * Deep muffled snow landing compression thud + fan-burst snow slap crunch.
   */
  public playLanding(impact: number): void {
    if (!this.ctx || !this.masterGain || !this.pinkBuffer) return;
    const now = this.ctx.currentTime;
    const amp = clamp(impact, 0.22, 1.0);

    // Dense sub-bass ski-slap & snow compression thud
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(104 + amp * 28, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.19);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.50 * amp, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);

    // Muffled snow spray burst slap
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480 + amp * 520, now);
    lp.frequency.exponentialRampToValueAtTime(210, now + 0.22);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.46 * amp, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    src.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(now, Math.random(), 0.24);
  }

  public playJump(): void {
    if (!this.ctx || !this.masterGain || !this.pinkBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.8;
    bp.frequency.setValueAtTime(380, now);
    bp.frequency.exponentialRampToValueAtTime(1250, now + 0.11);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now, Math.random(), 0.14);
  }

  public playCrash(): void {
    if (!this.ctx || !this.masterGain || !this.pinkBuffer) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.32);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.45, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.36);

    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(780, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.4);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.55, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.masterGain);
    src.start(now, Math.random(), 0.45);
  }

  public playFinishChime(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const freqs = [880, 1318.5];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.11);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.11);
      g.gain.linearRampToValueAtTime(0.22, now + idx * 0.11 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.45);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.48);
    });
  }
}
