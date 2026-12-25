import * as THREE from 'three';
import { AlpineSoundEngine } from '../audio/soundEngine';
import { HelmetCamera } from '../camera/helmetCamera';
import { FirstPersonSkiRig } from '../camera/skiRig';
import { SkiPhysics } from '../physics/skiPhysics';
import {
  AlpinePostProcessor,
  PostProcessState,
  VISOR_FLAKE_COUNT,
} from '../shaders/postprocess';
import { createAlpineSnowMaterial } from '../shaders/snow';
import { SprintGhostManager } from '../ui/ghost';
import { AlpineHud, PerfStatsSnapshot } from '../ui/hud';
import { AlpineAtmosphere } from '../world/atmosphere';
import { AlpineEnvironment } from '../world/environment';
import { AlpineParticles } from '../world/particles';
import { AlpinePbrAssets } from '../world/textures';
import { AlpineTrack, TrackTerrainMesh } from '../world/track';
import { TRACK_CONFIGS, TRACK_ORDER } from '../world/tracks';
import { InputController } from './input';
import { clamp } from './rng';
import {
  GameMode,
  GameSettings,
  GameState,
  GraphicsQuality,
  RunTelemetry,
  TrackId,
  WeatherPresetId,
  TimeOfDay,
} from './types';

const FIXED_DT = 1 / 120;

/**
 * Main game coordinator tying together:
 * - Procedural PBR assets + PMREM Alpine Environment Map
 * - 4 selectable tracks (including Floodlit Night Piste with hybrid 12-lamp GLSL + 3-PointLight pool)
 * - WebGL2 HalfFloatType HDR post-processing + delicate wind-blown snow on visor
 * - Fixed-timestep carving/ice/powder physics, landing & hockey-stop body animations, 3D snow chunks
 * - 100% buttonless mobile gesture controls + desktop controls
 * - Auto mobile GPU detection, 3-tier Quality presets, Dynamic Resolution Scaling (DRS), and FPS/DC monitor
 * Strictly zero per-frame object allocations inside the main render loop.
 */
export class AlpineSkiGame {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly isSoftwareGpu: boolean;
  private readonly isMobileDevice: boolean;

  private readonly pbr: AlpinePbrAssets;
  private readonly track: AlpineTrack;
  private readonly atmosphere: AlpineAtmosphere;
  private readonly physics: SkiPhysics;
  private readonly helmetCam: HelmetCamera;
  private readonly skiRig: FirstPersonSkiRig;
  private readonly terrain: TrackTerrainMesh;
  private readonly environment: AlpineEnvironment;
  private readonly particles: AlpineParticles;
  private readonly postProcessor: AlpinePostProcessor;
  private readonly sound: AlpineSoundEngine;
  private readonly ghost: SprintGhostManager;
  private readonly input: InputController;
  private readonly hud: AlpineHud;

  private state: GameState = 'menu';
  private selectedTrackId: TrackId = 'alpenglow_ridge';
  private mode: GameMode = 'sprint';
  private settings: GameSettings;

  // Delicate snow-on-visor particle pool (10 pre-allocated Vector4s, zero per-frame allocs!)
  private readonly visorFlakes: THREE.Vector4[] = [];
  private readonly flakeAge = new Float32Array(VISOR_FLAKE_COUNT);
  private readonly flakeLife = new Float32Array(VISOR_FLAKE_COUNT);
  private readonly flakeRadius = new Float32Array(VISOR_FLAKE_COUNT);
  private readonly flakeDirX = new Float32Array(VISOR_FLAKE_COUNT);
  private readonly flakeDirY = new Float32Array(VISOR_FLAKE_COUNT);
  private flakeCursor = 0;
  private flakeSpawnAccum = 0;

  // Pre-allocated per-frame state bags (zero GC churn)
  private readonly postState: PostProcessState;
  private readonly telemetry: RunTelemetry = {
    speedKmh: 0,
    maxSpeedKmh: 0,
    elapsedSec: 0,
    distanceM: 0,
    targetDistanceM: 2500,
    comboCount: 0,
    comboTimer: 0,
    nearMissTotal: 0,
    airtimeSec: 0,
    isAirborne: false,
    groomFactor: 1,
    iceFactor: 0,
    carveIntensity: 0,
    brakeIntensity: 0,
    ghostDeltaSec: null,
    bestSprintSec: null,
  };
  private readonly perfSnap: PerfStatsSnapshot = { fps: 60, drawCalls: 0, resScalePct: 100 };

  // Dynamic Resolution Scaling (DRS) & FPS telemetry counters
  private drsScale = 1.0;
  private fpsFrameCount = 0;
  private fpsAccumSec = 0;
  private drsAccumFrames = 0;
  private drsAccumSec = 0;
  private lowFpsStreak = 0;
  private highFpsStreak = 0;
  private adaptiveQuality: GraphicsQuality = 'high';

  // Loop & run timers
  private rafId = 0;
  private lastNow = 0;
  private elapsedTotal = 0;
  private runElapsed = 0;
  private physicsAccum = 0;
  private menuFlyZ = 0;

  // Dynamic visual feedback state
  private nearMissFlash = 0;
  private goggleFrost = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private nearMissTotal = 0;
  private endlessRunSeed = 91504;

  private readonly boundResize: () => void;
  private readonly boundVisibility: () => void;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.canvas = canvas;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false, // MSAA handled inside HalfFloatType scene RenderTarget
      powerPreference: 'high-performance',
      stencil: false,
    });

    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const gpuStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    this.isSoftwareGpu = /swiftshader|llvmpipe|software/i.test(gpuStr);
    this.isMobileDevice =
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ||
      (typeof navigator !== 'undefined' &&
        navigator.maxTouchPoints > 0 &&
        Math.min(window.innerWidth, window.innerHeight) < 920);

    // Auto-select mobile-safe Performance preset on phones/tablets, High on desktop
    const defaultQuality: GraphicsQuality = this.isMobileDevice ? 'performance' : 'high';
    this.settings = {
      focalMm: 18,
      distortion: 0.55,
      bloom: 0.78,
      filmGrain: 0.30,
      volume: 0.72,
      gogglesEnabled: true,
      visorSnow: 1.5,
      quality: defaultQuality,
      drsEnabled: true,
      showPerfStats: false,
      touchSensitivity: 1.0,
      timeOfDay: TRACK_CONFIGS[this.selectedTrackId].defaultTime,
      weather: 'clear',
    };

    for (let i = 0; i < VISOR_FLAKE_COUNT; i++) {
      this.visorFlakes.push(new THREE.Vector4(0, 0, 0.01, 0));
      this.flakeAge[i] = 99;
      this.flakeLife[i] = 1;
    }

    this.postState = {
      time: 0,
      speedKmh: 0,
      nearMissFlash: 0,
      distortion: this.settings.distortion,
      bloomScale: this.settings.bloom,
      filmGrain: this.settings.filmGrain,
      gogglesEnabled: this.settings.gogglesEnabled,
      visorSnow: this.settings.visorSnow,
      goggleFrost: 0,
      visorFlakes: this.visorFlakes,
      bloomStrength: 0.48,
      bloomThreshold: 1.16,
      exposure: 1.02,
      gradeTint: new THREE.Color(1, 1, 1),
    };

    this.renderer.toneMapping = THREE.NoToneMapping; // ACES Filmic applied once in final optical composite
    this.scene = new THREE.Scene();

    // Procedural PBR textures & PMREM Alpine IBL reflections
    this.pbr = new AlpinePbrAssets(this.renderer);
    this.scene.environment = this.pbr.envMap;

    // Core world & rendering subsystems
    this.track = new AlpineTrack(this.selectedTrackId);
    this.atmosphere = new AlpineAtmosphere();
    this.atmosphere.addToScene(this.scene);

    this.physics = new SkiPhysics();
    this.helmetCam = new HelmetCamera(window.innerWidth / Math.max(1, window.innerHeight));
    this.helmetCam.addToScene(this.scene);
    this.scene.add(this.helmetCam.camera);

    this.skiRig = new FirstPersonSkiRig(this.pbr);
    this.skiRig.attachToCamera(this.helmetCam.camera);

    const snowMat = createAlpineSnowMaterial(
      this.atmosphere.uniforms,
      this.physics.trailA,
      this.physics.trailB,
      this.physics.trailBounds
    );
    this.terrain = new TrackTerrainMesh(snowMat);
    this.scene.add(this.terrain.mesh);

    this.environment = new AlpineEnvironment(this.atmosphere.uniforms);
    this.scene.add(this.environment.group);
    const shadows = this.environment.treeShadows;
    snowMat.uniforms.uTreeShadowMap = { value: shadows.texture };
    snowMat.uniforms.uTreeShadowBounds = { value: shadows.bounds };
    snowMat.uniforms.uTreeShadows = shadows.enabled;

    this.particles = new AlpineParticles(this.atmosphere.uniforms);
    this.scene.add(this.particles.group);

    this.ghost = new SprintGhostManager();
    this.scene.add(this.ghost.meshGroup);

    const initDpr = this.computeEffectiveDpr();
    this.renderer.setPixelRatio(initDpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.postProcessor = new AlpinePostProcessor(
      this.renderer,
      Math.floor(window.innerWidth * initDpr),
      Math.floor(window.innerHeight * initDpr)
    );

    this.sound = new AlpineSoundEngine();
    this.sound.setVolume(this.settings.volume);

    this.input = new InputController(canvas, {
      onRestart: () => {
        if (this.state !== 'menu') {
          this.startRun(this.selectedTrackId);
        }
      },
      onTogglePause: () => this.togglePause(),
      onCycleWeather: () => this.cycleWeather(),
      onAnyInteraction: () => this.sound.unlock(),
      onFirstTouch: () => this.hud.dismissGestureHint(),
    });
    this.input.touchSensitivity = this.settings.touchSensitivity;

    this.hud = new AlpineHud(
      uiRoot,
      this.settings,
      this.selectedTrackId,
      this.input.isTouchDevice || this.isMobileDevice,
      this.collectTrackBestTimes(),
      {
        onStartRun: (trackId) => this.startRun(trackId),
        onSelectTrack: (trackId) => this.previewTrackInMenu(trackId),
        onResume: () => this.resumeRun(),
        onRestart: () => this.startRun(this.selectedTrackId),
        onReturnToMenu: () => this.returnToMenu(),
        onTogglePause: () => this.togglePause(),
        onCycleWeather: () => this.cycleWeather(),
        onSelectWeather: (w) => this.setWeather(w),
        onSelectTime: (time) => this.setTimeOfDay(time),
        onSettingsChange: (patch) => this.updateSettings(patch),
      }
    );

    // Apply initial quality tier & initialize live scenic menu flyover
    this.applyQuality(this.settings.quality);
    this.atmosphere.setPreset(this.settings.timeOfDay, true);
    this.particles.setWeather(this.settings.weather);
    this.physics.reset(this.track);
    this.terrain.forceRebuild(this.track, 0);
    this.environment.reset(this.track, 0);
    this.particles.reset(0, 2, 0);
    this.hud.setState('menu', this.selectedTrackId, this.ghost.bestTimeSec);
    this.skiRig.group.visible = false;

    this.boundResize = () => this.handleResize();
    this.boundVisibility = () => {
      if (document.hidden && this.state === 'playing') {
        this.togglePause();
      }
    };
    window.addEventListener('resize', this.boundResize);
    document.addEventListener('visibilitychange', this.boundVisibility);

    this.lastNow = performance.now();
    this.rafId = requestAnimationFrame((now) => this.frame(now));
  }

  private collectTrackBestTimes(): Record<TrackId, number | null> {
    const map = {} as Record<TrackId, number | null>;
    for (const id of TRACK_ORDER) {
      map[id] = this.ghost.getBestTimeForTrack(id);
    }
    return map;
  }

  private computeEffectiveDpr(): number {
    if (this.isSoftwareGpu) return 1.0;
    const rawDpr = window.devicePixelRatio || 1;
    let cap = 1.5;
    if (this.isMobileDevice) {
      cap =
        this.settings.quality === 'ultra'
          ? 1.5
          : this.settings.quality === 'high'
            ? 1.4
            : 1.25;
    } else {
      cap =
        this.settings.quality === 'ultra'
          ? 2.0
          : this.settings.quality === 'high'
            ? 1.5
            : 1.1;
    }
    return Math.min(rawDpr, cap);
  }

  private previewTrackInMenu(trackId: TrackId): void {
    this.selectedTrackId = trackId;
    const cfg = TRACK_CONFIGS[trackId];
    this.mode = cfg.mode;
    this.hud.syncTrackUI(trackId);

    this.track.configure(trackId, cfg.seed);
    this.ghost.selectTrack(trackId);
    this.menuFlyZ = 0;
    this.terrain.forceRebuild(this.track, 0);
    this.environment.reset(this.track, 0);
  }

  private startRun(trackId: TrackId): void {
    this.sound.unlock();
    this.selectedTrackId = trackId;
    const cfg = TRACK_CONFIGS[trackId];
    this.mode = cfg.mode;

    this.hud.syncTrackUI(trackId);

    // Deterministic seed for Sprint 2.5km tracks (fair Ghost competition); fresh seed for Endless
    if (cfg.mode === 'sprint') {
      this.track.configure(trackId, cfg.seed);
    } else {
      this.endlessRunSeed = (this.endlessRunSeed + 7919) >>> 0;
      this.track.configure(trackId, this.endlessRunSeed);
    }

    this.physics.reset(this.track);
    this.helmetCam.reset(this.physics);
    this.skiRig.reset();
    this.terrain.forceRebuild(this.track, this.physics.z);
    this.environment.reset(this.track, this.physics.z);
    this.particles.reset(this.physics.x, this.physics.y + 1.6, this.physics.z);
    this.ghost.startRun(trackId, cfg.mode === 'sprint');
    this.clearVisorFlakes();

    this.runElapsed = 0;
    this.physicsAccum = 0;
    this.nearMissFlash = 0;
    this.goggleFrost = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.nearMissTotal = 0;
    this.input.resetAll();

    this.skiRig.group.visible = true;
    this.state = 'playing';
    this.sound.setMuted(false);
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.hud.setState('playing', this.selectedTrackId, this.ghost.bestTimeSec);
    this.hud.showFirstRunGestureHint();
  }

  private togglePause(): void {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.input.resetAll();
      this.sound.setMuted(true);
      this.hud.setState('paused', this.selectedTrackId, this.ghost.bestTimeSec);
    } else if (this.state === 'paused') {
      this.resumeRun();
    }
  }

  private returnToMenu(): void {
    this.input.resetAll();
    this.sound.setMuted(false);
    this.state = 'menu';
    this.skiRig.group.visible = false;
    this.hud.setState('menu', this.selectedTrackId, this.ghost.bestTimeSec);
  }

  private resumeRun(): void {
    if (this.state !== 'paused') return;
    this.sound.unlock();
    this.state = 'playing';
    this.sound.setMuted(false);
    this.lastNow = performance.now();
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.hud.setState('playing', this.selectedTrackId, this.ghost.bestTimeSec);
  }

  private cycleWeather(): void {
    const order: WeatherPresetId[] = ['clear', 'snowfall', 'heavy_snow', 'blizzard'];
    const next = order[(order.indexOf(this.settings.weather) + 1) % order.length];
    this.settings.weather = next;
    this.particles.setWeather(next);
    this.hud.syncWeatherUI(next);
  }

  private setWeather(weather: WeatherPresetId): void {
    this.settings.weather = weather;
    this.particles.setWeather(weather);
    this.hud.syncWeatherUI(weather);
  }

  private setTimeOfDay(time: TimeOfDay): void {
    this.settings.timeOfDay = time;
    this.atmosphere.setPreset(time, false);
    this.hud.syncTimeUI(time);
  }

  private updateSettings(patch: Partial<GameSettings>): void {
    Object.assign(this.settings, patch);
    if (patch.visorSnow !== undefined && patch.visorSnow <= 0) {
      this.goggleFrost = 0;
      this.clearVisorFlakes();
    }
    if (patch.volume !== undefined) {
      this.sound.setVolume(patch.volume);
    }
    if (patch.touchSensitivity !== undefined) {
      this.input.touchSensitivity = patch.touchSensitivity;
    }
    if (patch.weather !== undefined) {
      this.particles.setWeather(patch.weather);
      this.hud.syncWeatherUI(patch.weather);
    }
    if (patch.timeOfDay !== undefined) {
      this.atmosphere.setPreset(patch.timeOfDay, false);
      this.hud.syncTimeUI(patch.timeOfDay);
    }
    if (patch.quality !== undefined) {
      this.applyQuality(patch.quality);
    }
    if (patch.drsEnabled === false && this.drsScale !== 1.0) {
      this.drsScale = 1.0;
      this.adaptiveQuality = this.settings.quality;
      this.applyAdaptiveQuality(this.adaptiveQuality);
      this.handleResize();
    } else if (patch.drsEnabled === false && this.adaptiveQuality !== this.settings.quality) {
      this.adaptiveQuality = this.settings.quality;
      this.applyAdaptiveQuality(this.adaptiveQuality);
    }
    if (patch.drsEnabled === true) {
      this.lowFpsStreak = 0;
      this.highFpsStreak = 0;
    }
    if (patch.showPerfStats !== undefined) {
      this.hud.updatePerfStats(this.perfSnap, patch.showPerfStats);
    }
  }

  private applyQuality(quality: GraphicsQuality): void {
    this.adaptiveQuality = quality;
    this.applyAdaptiveQuality(quality);
    this.drsScale = 1.0;
    this.lowFpsStreak = 0;
    this.highFpsStreak = 0;
    this.handleResize();
  }

  private applyAdaptiveQuality(quality: GraphicsQuality): void {
    this.postProcessor.setQuality(quality);
    this.environment.setQuality(quality, this.track, this.helmetCam.camera.position.z);
    this.particles.setQuality(quality);
  }

  private handleResize(): void {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const dpr = this.computeEffectiveDpr();

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.helmetCam.resize(w / h);
    this.postProcessor.resize(
      Math.max(2, Math.floor(w * dpr * this.drsScale)),
      Math.max(2, Math.floor(h * dpr * this.drsScale))
    );
  }

  private clearVisorFlakes(): void {
    for (let i = 0; i < VISOR_FLAKE_COUNT; i++) {
      this.flakeAge[i] = 99;
      this.flakeLife[i] = 1;
      this.visorFlakes[i].set(0, 0, 0.01, 0);
    }
    this.flakeSpawnAccum = 0;
  }

  /**
   * Spawns translucent snow specks along the goggle periphery; the configured amount
   * also controls how far into the lens the flakes can collect.
   */
  private spawnVisorFlakes(count: number, allowMidRing: boolean): void {
    for (let n = 0; n < count; n++) {
      const idx = this.flakeCursor;
      this.flakeCursor = (this.flakeCursor + 1) % VISOR_FLAKE_COUNT;

      // Distribute around peripheral edges (keep central 0.42 radius completely clear!)
      const angle = Math.random() * Math.PI * 2;
      const snowAmount = this.settings.visorSnow;
      const spread = snowAmount > 1.35 ? (snowAmount - 1.35) / 0.65 : 0;
      const midChance = clamp(0.18 + spread * 0.52, 0, 0.70);
      const isMid = allowMidRing && Math.random() < midChance;
      const radial = isMid
        ? 0.43 - spread * 0.12 + Math.random() * (0.16 - spread * 0.04)
        : 0.62 + Math.random() * 0.30;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const uvX = clamp(0.5 + dx * radial * 0.52, 0.04, 0.96);
      const uvY = clamp(0.5 + dy * radial * 0.50, 0.05, 0.95);

      this.flakeAge[idx] = 0;
      this.flakeLife[idx] = (2.4 + Math.random() * 1.8) * (0.72 + snowAmount * 0.32);
      this.flakeRadius[idx] = isMid
        ? (0.0075 + Math.random() * 0.005) * (0.82 + snowAmount * 0.28)
        : (0.009 + Math.random() * 0.0075) * (0.82 + snowAmount * 0.28);
      this.flakeDirX[idx] = dx;
      this.flakeDirY[idx] = dy;
      this.visorFlakes[idx].set(uvX, uvY, this.flakeRadius[idx], 0.01);
    }
  }

  private updateVisorFlakes(dt: number, speedKmh: number): void {
    if (!this.settings.gogglesEnabled || this.settings.visorSnow <= 0 || this.state !== 'playing') {
      for (let i = 0; i < VISOR_FLAKE_COUNT; i++) {
        this.visorFlakes[i].w = 0;
      }
      return;
    }

    // Subtle spawn pressure from hockey-stop, deep powder carving, or −34° snowfall
    const snowAmount = this.settings.visorSnow;
    const weatherDrip = this.settings.weather === 'clear'
      ? 0.12
      : this.settings.weather === 'snowfall'
        ? 0.48
        : this.settings.weather === 'heavy_snow'
          ? 0.72
          : this.settings.weather === 'blizzard'
            ? 0.92
            : 0.12;
    const splashDrive = snowAmount * (
      this.physics.hockeyStopWall * 2.1 +
      (1.0 - this.physics.groomFactor) * this.physics.carveIntensity * 1.15 +
      weatherDrip
    );
    this.flakeSpawnAccum += splashDrive * dt;
    const spawnThreshold = 1.55 - snowAmount * 0.40;
    if (this.flakeSpawnAccum >= spawnThreshold) {
      this.flakeSpawnAccum -= spawnThreshold;
      this.spawnVisorFlakes(1, this.physics.hockeyStopWall > 0.35);
    }

    // Airflow blows specks outward & melts them faster at high speed!
    const windSpeedNorm = clamp((speedKmh - 38) / 92, 0, 1.25);
    const lifeRate = 1.0 + windSpeedNorm * 0.95;
    const driftSpeed = 0.014 + windSpeedNorm * 0.055;

    for (let i = 0; i < VISOR_FLAKE_COUNT; i++) {
      const age = this.flakeAge[i] + dt * lifeRate;
      this.flakeAge[i] = age;
      const life = this.flakeLife[i];
      const f = this.visorFlakes[i];

      if (age >= life) {
        f.w = 0;
        continue;
      }

      const t = age / life;
      // Gentle outward aerodynamic slide + tiny downward melt creep
      f.x += this.flakeDirX[i] * driftSpeed * dt;
      f.y += (this.flakeDirY[i] * driftSpeed - 0.006) * dt;

      // Fast stick-in, gentle melt fade-out
      const fadeIn = Math.min(1, t * 8.0);
      const fadeOut = Math.pow(1.0 - t, 1.35);
      f.z = this.flakeRadius[i] * (0.92 + 0.15 * (1.0 - t));
      f.w = fadeIn * fadeOut * 0.76;
    }
  }

  private updatePerfAndDrs(dt: number, drawCalls: number): void {
    // 1. Live FPS / Draw Calls monitor (updated 4x per second)
    this.fpsFrameCount++;
    this.fpsAccumSec += dt;
    if (this.fpsAccumSec >= 0.25) {
      const fps = Math.round(this.fpsFrameCount / this.fpsAccumSec);
      this.perfSnap.fps = fps;
      this.perfSnap.drawCalls = drawCalls;
      this.perfSnap.resScalePct = Math.round(this.drsScale * 100);
      if (this.settings.showPerfStats) {
        this.hud.updatePerfStats(this.perfSnap, true);
      }
      this.fpsFrameCount = 0;
      this.fpsAccumSec = 0;
    }

    // 2. Adapt effects within the manually selected quality ceiling, then resolution.
    if (!this.settings.drsEnabled || this.isSoftwareGpu || this.state !== 'playing') {
      this.drsAccumFrames = 0;
      this.drsAccumSec = 0;
      return;
    }

    this.drsAccumFrames++;
    this.drsAccumSec += dt;
    if (this.drsAccumSec >= 1.0) {
      const avgFps = this.drsAccumFrames / this.drsAccumSec;
      this.drsAccumFrames = 0;
      this.drsAccumSec = 0;

      if (avgFps < 56) {
        this.lowFpsStreak++;
        this.highFpsStreak = 0;
        if (this.lowFpsStreak >= 2) {
          if (this.adaptiveQuality === 'ultra' && this.settings.quality === 'ultra') {
            this.adaptiveQuality = 'high';
            this.applyAdaptiveQuality(this.adaptiveQuality);
          } else if (this.adaptiveQuality === 'high' && this.settings.quality !== 'performance') {
            this.adaptiveQuality = 'performance';
            this.applyAdaptiveQuality(this.adaptiveQuality);
          } else if (this.drsScale > 0.72) {
            this.drsScale = this.drsScale > 0.9 ? 0.85 : 0.72;
            this.handleResize();
          }
          this.lowFpsStreak = 0;
        }
      } else if (avgFps > 60) {
        this.highFpsStreak++;
        this.lowFpsStreak = 0;
        if (this.highFpsStreak >= 3) {
          if (this.drsScale < 1.0) {
            this.drsScale = this.drsScale < 0.8 ? 0.85 : 1.0;
            this.handleResize();
          } else if (this.adaptiveQuality === 'performance' && this.settings.quality !== 'performance') {
            this.adaptiveQuality = 'high';
            this.applyAdaptiveQuality(this.adaptiveQuality);
          } else if (this.adaptiveQuality === 'high' && this.settings.quality === 'ultra') {
            this.adaptiveQuality = 'ultra';
            this.applyAdaptiveQuality(this.adaptiveQuality);
          }
          this.highFpsStreak = 0;
        }
      } else {
        this.lowFpsStreak = 0;
        this.highFpsStreak = 0;
      }
    }
  }

  private frame(now: number): void {
    this.rafId = requestAnimationFrame((t) => this.frame(t));

    const frameDt = Math.max(0.001, (now - this.lastNow) / 1000);
    const dt = clamp(frameDt, 0.001, 0.05);
    this.lastNow = now;
    this.elapsedTotal += dt;

    if (this.state === 'menu') {
      this.updateMenuFlyover(dt);
    } else if (this.state === 'playing') {
      this.updatePlaying(dt);
    } else if (this.state === 'paused') {
      this.helmetCam.update(
        dt,
        this.elapsedTotal,
        this.physics,
        this.settings,
        this.atmosphere.currentNightFactor
      );
      this.atmosphere.update(dt, this.elapsedTotal, this.helmetCam, this.track);
      this.sound.updateContinuous(this.physics, false);
    } else {
      this.physics.step(dt, this.input, this.track, this.environment.activeObstacles);
      this.helmetCam.update(
        dt,
        this.elapsedTotal,
        this.physics,
        this.settings,
        this.atmosphere.currentNightFactor
      );
      this.atmosphere.update(dt, this.elapsedTotal, this.helmetCam, this.track);
      this.particles.update(
        dt,
        this.elapsedTotal,
        this.physics,
        this.helmetCam.camera.position.x,
        this.helmetCam.camera.position.y,
        this.helmetCam.camera.position.z
      );
      this.sound.updateContinuous(this.physics, false);
    }

    // Populate pre-allocated post-processing state & execute HDR optical pipeline
    this.postState.time = this.elapsedTotal;
    this.postState.speedKmh = this.state === 'playing' ? this.physics.speedKmh : 20;
    this.postState.nearMissFlash = this.nearMissFlash;
    this.postState.distortion = this.settings.distortion;
    this.postState.bloomScale = this.settings.bloom;
    this.postState.filmGrain = this.settings.filmGrain;
    this.postState.gogglesEnabled = this.settings.gogglesEnabled && this.state !== 'menu';
    this.postState.visorSnow = this.settings.visorSnow;
    this.postState.goggleFrost = this.goggleFrost;
    this.postState.bloomStrength = this.atmosphere.currentBloomStrength;
    this.postState.bloomThreshold = this.atmosphere.currentBloomThreshold;
    this.postState.exposure = this.atmosphere.currentExposure;
    this.postState.gradeTint.copy(this.atmosphere.currentGradeTint);

    this.environment.treeShadows.update();
    this.postProcessor.render(this.scene, this.helmetCam.camera, this.postState);
    this.updatePerfAndDrs(frameDt, this.postProcessor.lastDrawCalls);
  }

  private updateMenuFlyover(dt: number): void {
    this.menuFlyZ -= 16.0 * dt;
    if (this.menuFlyZ < -1400) {
      this.menuFlyZ = 0;
    }

    const cx = this.track.getCenterX(this.menuFlyZ);
    const sway = Math.sin(this.elapsedTotal * 0.45) * 4.5;
    const camX = cx + sway;
    const camY = this.track.getBaseHeight(camX, this.menuFlyZ) + 4.4;

    const lookZ = this.menuFlyZ - 38;
    const lookX = this.track.getCenterX(lookZ);
    const lookY = this.track.getBaseHeight(lookX, lookZ) + 1.8;

    this.terrain.update(this.track, this.menuFlyZ);
    this.environment.update(this.track, camX, camY, this.menuFlyZ);

    this.helmetCam.camera.position.set(camX, camY, this.menuFlyZ);
    this.helmetCam.camera.lookAt(lookX, lookY, lookZ);

    const nightAmt = this.atmosphere.currentNightFactor;
    const headlampScale = this.track.config.hasStreetLamps ? 0.55 : 1.0;
    this.helmetCam.headlampPos.set(camX, camY + 0.2, this.menuFlyZ);
    this.helmetCam.headlampDir
      .set(lookX - camX, lookY - camY - 1.2, lookZ - this.menuFlyZ)
      .normalize();
    this.helmetCam.headlampIntensity = nightAmt * headlampScale;
    this.helmetCam.headlamp.intensity = nightAmt * 3.0 * headlampScale;
    this.helmetCam.headlamp.position.copy(this.helmetCam.headlampPos);
    this.helmetCam.headlampTarget.position
      .copy(this.helmetCam.headlampPos)
      .addScaledVector(this.helmetCam.headlampDir, 25);
    this.helmetCam.headlampTarget.updateMatrixWorld();
    this.helmetCam.lightConeGroup.visible = false;

    this.atmosphere.update(dt, this.elapsedTotal, this.helmetCam, this.track);
    this.particles.update(dt, this.elapsedTotal, this.physics, camX, camY, this.menuFlyZ);
    this.sound.updateContinuous(this.physics, false);
  }

  private updatePlaying(dt: number): void {
    this.input.update(dt);
    this.runElapsed += dt;

    // Fixed-timestep physics substeps for rock-solid carving & jump precision
    this.physicsAccum = Math.min(this.physicsAccum + dt, 0.05);
    let landedImpactMax = 0;
    let jumpedAny = false;

    while (this.physicsAccum >= FIXED_DT) {
      this.physics.clearEvents();
      this.physics.step(FIXED_DT, this.input, this.track, this.environment.activeObstacles);
      this.physicsAccum -= FIXED_DT;

      if (this.physics.events.jumped) jumpedAny = true;
      if (this.physics.events.landedImpact > landedImpactMax) {
        landedImpactMax = this.physics.events.landedImpact;
      }

      if (this.physics.events.nearMiss) {
        const nm = this.physics.events.nearMiss;
        this.comboCount = this.comboTimer > 0 ? this.comboCount + 1 : 1;
        this.comboTimer = 4.2;
        this.nearMissTotal++;
        this.nearMissFlash = 1.0;
        this.helmetCam.applyNearMiss(nm.side, nm.closeness);
        this.sound.playNearMiss(nm.side, nm.closeness);
        this.input.haptic([12, 24, 18]);
        this.hud.showNearMiss(this.comboCount);
      }

      if (this.physics.events.crashed) {
        this.helmetCam.applyCrash();
        this.sound.playCrash();
        this.input.haptic([45, 30, 70]);
        this.finishRun(true);
        return;
      }
    }

    // Synchronized jump / landing animations, 3D snow bursts, visor specks, sound & haptics
    if (jumpedAny) {
      this.sound.playJump();
      this.input.haptic(12);
    }
    if (landedImpactMax > 0) {
      this.physics.events.landedImpact = landedImpactMax;
      this.skiRig.triggerLanding(landedImpactMax);
      this.particles.emitLandingBurst(
        this.physics.x,
        this.physics.y,
        this.physics.z,
        this.physics.vx,
        this.physics.vz,
        this.physics.yaw,
        landedImpactMax,
        this.physics.groomFactor
      );
      if (this.settings.visorSnow > 0) {
        this.spawnVisorFlakes(landedImpactMax > 0.55 ? 2 : 1, true);
      }
      this.sound.playLanding(landedImpactMax);
      this.input.haptic(Math.round(16 + landedImpactMax * 26));
    }

    // Decay transient optical effects & manage subtle corner frost + wind-blown visor snow specks
    this.nearMissFlash = Math.max(0, this.nearMissFlash - dt * 3.1);
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.comboCount = 0;
    }

    const frostFactor = this.settings.timeOfDay === 'frost34'
      ? 0.14
      : this.settings.weather === 'snowfall'
        ? 0.08
        : this.settings.weather === 'heavy_snow'
          ? 0.13
          : this.settings.weather === 'blizzard'
            ? 0.18
            : 0.02;
    const frostFloor = this.settings.visorSnow > 0 ? this.settings.visorSnow * frostFactor : 0;
    if (this.settings.visorSnow <= 0) {
      this.goggleFrost = 0;
    } else if (this.physics.goggleSplashRate > 0.16) {
      this.goggleFrost = clamp(
        this.goggleFrost + this.physics.goggleSplashRate * dt * 0.45,
        frostFloor,
        0.78
      );
    } else {
      const meltRate = 0.22 + clamp((this.physics.speedKmh - 45) / 100, 0, 0.35);
      this.goggleFrost = Math.max(frostFloor, this.goggleFrost - dt * meltRate);
    }
    this.updateVisorFlakes(dt, this.physics.speedKmh);

    // On Floodlit Night Piste, keep skier headlamp softer so warm floodlight pools lead visually
    const effectiveNightHeadlamp =
      this.atmosphere.currentNightFactor * (this.track.config.hasStreetLamps ? 0.58 : 1.0);

    // Update sliding terrain, instanced LOD forest/props, helmet camera, hero skis/gloves, atmosphere, particles, audio
    this.terrain.update(this.track, this.physics.z);
    this.helmetCam.update(
      dt,
      this.elapsedTotal,
      this.physics,
      this.settings,
      effectiveNightHeadlamp
    );
    this.skiRig.update(dt, this.physics);
    this.environment.update(
      this.track,
      this.helmetCam.camera.position.x,
      this.helmetCam.camera.position.y,
      this.helmetCam.camera.position.z
    );
    this.atmosphere.update(dt, this.elapsedTotal, this.helmetCam, this.track);
    this.particles.update(
      dt,
      this.elapsedTotal,
      this.physics,
      this.helmetCam.camera.position.x,
      this.helmetCam.camera.position.y,
      this.helmetCam.camera.position.z
    );
    this.sound.updateContinuous(this.physics, true);

    // Per-track Sprint 2.5km Ghost recording & playback
    let ghostDelta: number | null = null;
    if (this.mode === 'sprint') {
      this.ghost.recordStep(
        dt,
        this.runElapsed,
        this.physics.x,
        this.physics.y,
        this.physics.z,
        this.physics.yaw
      );
      ghostDelta = this.ghost.updatePlayback(
        this.runElapsed,
        this.physics.x,
        this.physics.z,
        true
      );
    } else {
      this.ghost.meshGroup.visible = false;
    }

    // Update telemetry & HUD
    const targetDist = this.track.config.targetDistanceM;
    const distanceM = Math.max(0, -this.physics.z);
    this.telemetry.speedKmh = this.physics.speedKmh;
    this.telemetry.maxSpeedKmh = this.physics.maxSpeedKmh;
    this.telemetry.elapsedSec = this.runElapsed;
    this.telemetry.distanceM = distanceM;
    this.telemetry.targetDistanceM = targetDist;
    this.telemetry.comboCount = this.comboCount;
    this.telemetry.comboTimer = this.comboTimer;
    this.telemetry.nearMissTotal = this.nearMissTotal;
    this.telemetry.airtimeSec = this.physics.totalAirtime;
    this.telemetry.isAirborne = this.physics.isAirborne;
    this.telemetry.groomFactor = this.physics.groomFactor;
    this.telemetry.iceFactor = this.physics.iceFactor;
    this.telemetry.carveIntensity = this.physics.carveIntensity;
    this.telemetry.brakeIntensity = this.physics.brake;
    this.telemetry.ghostDeltaSec = ghostDelta;
    this.telemetry.bestSprintSec = this.ghost.bestTimeSec;

    this.hud.updateTelemetry(this.telemetry, this.mode);

    // Check Sprint 2500m finish gate crossing!
    if (this.mode === 'sprint' && targetDist > 0 && distanceM >= targetDist) {
      this.sound.playFinishChime();
      this.finishRun(false);
    }
  }

  private finishRun(crashed: boolean): void {
    this.state = crashed ? 'crashed' : 'finished';
    this.input.resetAll();

    let newRecord = false;
    if (!crashed && this.mode === 'sprint') {
      newRecord = this.ghost.commitSprintFinish(this.runElapsed);
      if (newRecord) {
        this.hud.syncTrackBestTimes(this.collectTrackBestTimes());
      }
    }

    this.telemetry.distanceM = Math.max(0, -this.physics.z);
    this.telemetry.elapsedSec = this.runElapsed;
    this.telemetry.maxSpeedKmh = this.physics.maxSpeedKmh;
    this.telemetry.nearMissTotal = this.nearMissTotal;
    this.telemetry.bestSprintSec = this.ghost.bestTimeSec;

    this.hud.setState(this.state, this.selectedTrackId, this.ghost.bestTimeSec, {
      crashed,
      newRecord,
      mode: this.mode,
      telemetry: this.telemetry,
    });
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.boundResize);
    document.removeEventListener('visibilitychange', this.boundVisibility);
    this.input.dispose(this.canvas);
    this.terrain.dispose();
    this.environment.dispose();
    this.particles.dispose();
    this.atmosphere.dispose();
    this.helmetCam.dispose();
    this.skiRig.dispose();
    this.ghost.dispose();
    this.pbr.dispose();
    this.postProcessor.dispose();
    this.renderer.dispose();
  }
}
