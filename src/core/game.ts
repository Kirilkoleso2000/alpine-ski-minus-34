import * as THREE from 'three';
import { AlpineSoundEngine } from '../audio/soundEngine';
import { HelmetCamera } from '../camera/helmetCamera';
import { FirstPersonSkiRig } from '../camera/skiRig';
import { SkiPhysics } from '../physics/skiPhysics';
import { AlpinePostProcessor, PostProcessState } from '../shaders/postprocess';
import { createAlpineSnowMaterial } from '../shaders/snow';
import { SprintGhostManager } from '../ui/ghost';
import { AlpineHud } from '../ui/hud';
import { AlpineAtmosphere } from '../world/atmosphere';
import { AlpineEnvironment } from '../world/environment';
import { AlpineParticles } from '../world/particles';
import { AlpineTrack, TrackTerrainMesh } from '../world/track';
import { InputController } from './input';
import { clamp } from './rng';
import {
  GameMode,
  GameSettings,
  GameState,
  RunTelemetry,
  SPRINT_DISTANCE_M,
  SPRINT_SEED,
  WeatherPresetId,
} from './types';

const FIXED_DT = 1 / 120;

/**
 * Main game coordinator tying together WebGL2 HDR post-processing, custom snow/foliage shaders,
 * deterministic alpine slope, fixed-timestep carving physics, helmet camera + 3D skis,
 * procedural Web Audio, Sprint Ghost replay, and minimalist sports HUD.
 * Strictly zero per-frame object allocations inside the main render loop.
 */
export class AlpineSkiGame {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;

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
  private mode: GameMode = 'sprint';
  private settings: GameSettings = {
    focalMm: 18,
    distortion: 0.55,
    bloom: 0.78,
    filmGrain: 0.32,
    volume: 0.72,
    gogglesEnabled: true,
    quality: 'high',
    weather: 'alpenglow',
  };

  // Pre-allocated per-frame state bags (zero GC churn)
  private readonly postState: PostProcessState = {
    time: 0,
    speedKmh: 0,
    nearMissFlash: 0,
    distortion: 0.55,
    bloomScale: 0.78,
    filmGrain: 0.32,
    gogglesEnabled: true,
    goggleFrost: 0,
    bloomStrength: 0.48,
    bloomThreshold: 1.16,
    exposure: 1.02,
    gradeTint: new THREE.Color(1, 1, 1),
  };

  private readonly telemetry: RunTelemetry = {
    speedKmh: 0,
    maxSpeedKmh: 0,
    elapsedSec: 0,
    distanceM: 0,
    targetDistanceM: SPRINT_DISTANCE_M,
    comboCount: 0,
    comboTimer: 0,
    nearMissTotal: 0,
    airtimeSec: 0,
    isAirborne: false,
    groomFactor: 1,
    carveIntensity: 0,
    brakeIntensity: 0,
    ghostDeltaSec: null,
    bestSprintSec: null,
  };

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
  private endlessRunSeed = 88412;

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
    const maxDpr = /swiftshader|llvmpipe|software/i.test(gpuStr) ? 1.0 : 1.5;

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.toneMapping = THREE.NoToneMapping; // ACES Filmic applied once in final optical composite

    this.scene = new THREE.Scene();

    // Core world & rendering subsystems
    this.track = new AlpineTrack(SPRINT_SEED);
    this.atmosphere = new AlpineAtmosphere();
    this.atmosphere.addToScene(this.scene);

    this.physics = new SkiPhysics();
    this.helmetCam = new HelmetCamera(window.innerWidth / Math.max(1, window.innerHeight));
    this.helmetCam.addToScene(this.scene);
    this.scene.add(this.helmetCam.camera);

    this.skiRig = new FirstPersonSkiRig();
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

    this.particles = new AlpineParticles(this.atmosphere.uniforms);
    this.scene.add(this.particles.group);

    this.ghost = new SprintGhostManager();
    this.scene.add(this.ghost.meshGroup);

    const drawBufW = Math.floor(window.innerWidth * this.renderer.getPixelRatio());
    const drawBufH = Math.floor(window.innerHeight * this.renderer.getPixelRatio());
    this.postProcessor = new AlpinePostProcessor(this.renderer, drawBufW, drawBufH);

    this.sound = new AlpineSoundEngine();
    this.sound.setVolume(this.settings.volume);

    this.input = new InputController(canvas, {
      onRestart: () => {
        if (this.state !== 'menu') {
          this.startRun(this.mode);
        }
      },
      onTogglePause: () => this.togglePause(),
      onCycleWeather: () => this.cycleWeather(),
      onAnyInteraction: () => this.sound.unlock(),
    });

    this.hud = new AlpineHud(uiRoot, this.settings, this.mode, {
      onStartRun: (mode) => this.startRun(mode),
      onResume: () => this.resumeRun(),
      onRestart: () => this.startRun(this.mode),
      onTogglePause: () => this.togglePause(),
      onCycleWeather: () => this.cycleWeather(),
      onSelectWeather: (w) => this.setWeather(w),
      onSelectMode: (m) => {
        this.mode = m;
        this.hud.syncModeButtons(m);
        if (this.state === 'paused') {
          this.startRun(m);
        }
      },
      onSettingsChange: (patch) => this.updateSettings(patch),
    });

    // Initialize world for live scenic title flyover
    this.atmosphere.setPreset(this.settings.weather, true);
    this.physics.reset(this.track);
    this.terrain.forceRebuild(this.track, 0);
    this.environment.reset(this.track, this.mode, 0);
    this.particles.reset(0, 2, 0);
    this.hud.setState('menu', this.ghost.bestTimeSec);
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

  private startRun(mode: GameMode): void {
    this.sound.unlock();
    this.mode = mode;
    this.hud.syncModeButtons(mode);

    // Deterministic seed for Sprint 2.5km (fair Ghost competition); fresh alpine seed for Endless
    if (mode === 'sprint') {
      this.track.reseed(SPRINT_SEED);
    } else {
      this.endlessRunSeed = (this.endlessRunSeed + 7919) >>> 0;
      this.track.reseed(this.endlessRunSeed);
    }

    this.physics.reset(this.track);
    this.helmetCam.reset(this.physics);
    this.terrain.forceRebuild(this.track, this.physics.z);
    this.environment.reset(this.track, this.mode, this.physics.z);
    this.particles.reset(this.physics.x, this.physics.y + 1.6, this.physics.z);
    this.ghost.startRun(mode === 'sprint');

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
    this.hud.setState('playing', this.ghost.bestTimeSec);
  }

  private togglePause(): void {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.input.resetAll();
      this.sound.setMuted(true);
      this.hud.setState('paused', this.ghost.bestTimeSec);
    } else if (this.state === 'paused') {
      this.resumeRun();
    } else if (this.state === 'finished' || this.state === 'crashed') {
      this.state = 'paused';
      this.hud.setState('paused', this.ghost.bestTimeSec);
    }
  }

  private resumeRun(): void {
    if (this.state !== 'paused') return;
    this.sound.unlock();
    this.state = 'playing';
    this.sound.setMuted(false);
    this.lastNow = performance.now();
    this.hud.setState('playing', this.ghost.bestTimeSec);
  }

  private cycleWeather(): void {
    const next = this.atmosphere.cyclePreset();
    this.settings.weather = next;
    this.hud.syncWeatherUI(next);
  }

  private setWeather(weather: WeatherPresetId): void {
    this.settings.weather = weather;
    this.atmosphere.setPreset(weather, false);
    this.hud.syncWeatherUI(weather);
  }

  private updateSettings(patch: Partial<GameSettings>): void {
    Object.assign(this.settings, patch);
    if (patch.volume !== undefined) {
      this.sound.setVolume(patch.volume);
    }
    if (patch.weather !== undefined) {
      this.atmosphere.setPreset(patch.weather, false);
      this.hud.syncWeatherUI(patch.weather);
    }
    if (patch.quality !== undefined) {
      this.applyQuality(patch.quality);
    }
  }

  private applyQuality(quality: 'high' | 'medium'): void {
    this.postProcessor.setQuality(quality);
    this.environment.setQuality(quality, this.track, this.helmetCam.camera.position.z);
    this.particles.setQuality(quality);
    this.handleResize();
  }

  private handleResize(): void {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const qualityCap = this.settings.quality === 'high' ? 1.5 : 1.0;
    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const gpuStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    const swCap = /swiftshader|llvmpipe|software/i.test(gpuStr) ? 1.0 : qualityCap;
    const dpr = Math.min(window.devicePixelRatio || 1, swCap);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.helmetCam.resize(w / h);
    this.postProcessor.resize(Math.floor(w * dpr), Math.floor(h * dpr));
  }

  private frame(now: number): void {
    this.rafId = requestAnimationFrame((t) => this.frame(t));

    const dt = clamp((now - this.lastNow) / 1000, 0.001, 0.05);
    this.lastNow = now;
    this.elapsedTotal += dt;

    if (this.state === 'menu') {
      this.updateMenuFlyover(dt);
    } else if (this.state === 'playing') {
      this.updatePlaying(dt);
    } else if (this.state === 'paused') {
      // Keep live optics & atmosphere transitions responsive right behind the pause panel!
      this.helmetCam.update(
        dt,
        this.elapsedTotal,
        this.physics,
        this.settings,
        this.atmosphere.currentNightFactor
      );
      this.atmosphere.update(dt, this.elapsedTotal, this.helmetCam);
      this.sound.updateContinuous(this.physics, false);
    } else {
      // Finished or Crashed: gentle camera settle + ambient snow drift
      this.physics.step(dt, this.input, this.track, this.environment.activeObstacles);
      this.helmetCam.update(
        dt,
        this.elapsedTotal,
        this.physics,
        this.settings,
        this.atmosphere.currentNightFactor
      );
      this.atmosphere.update(dt, this.elapsedTotal, this.helmetCam);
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
    this.postState.goggleFrost = this.goggleFrost;
    this.postState.bloomStrength = this.atmosphere.currentBloomStrength;
    this.postState.bloomThreshold = this.atmosphere.currentBloomThreshold;
    this.postState.exposure = this.atmosphere.currentExposure;
    this.postState.gradeTint.copy(this.atmosphere.currentGradeTint);

    this.postProcessor.render(this.scene, this.helmetCam.camera, this.postState);
  }

  private updateMenuFlyover(dt: number): void {
    this.menuFlyZ -= 16.0 * dt;
    if (this.menuFlyZ < -1400) {
      this.menuFlyZ = 0;
    }

    const cx = this.track.getCenterX(this.menuFlyZ);
    const sway = Math.sin(this.elapsedTotal * 0.45) * 4.5;
    const camX = cx + sway;
    const camY = this.track.getBaseHeight(camX, this.menuFlyZ) + 4.2;

    const lookZ = this.menuFlyZ - 38;
    const lookX = this.track.getCenterX(lookZ);
    const lookY = this.track.getBaseHeight(lookX, lookZ) + 1.8;

    this.terrain.update(this.track, this.menuFlyZ);
    this.environment.update(this.track, camX, camY, this.menuFlyZ);

    this.helmetCam.camera.position.set(camX, camY, this.menuFlyZ);
    this.helmetCam.camera.lookAt(lookX, lookY, lookZ);

    // Keep headlamp aligned for dramatic Night menu preview!
    this.helmetCam.headlampPos.set(camX, camY + 0.2, this.menuFlyZ);
    this.helmetCam.headlampDir
      .set(lookX - camX, lookY - camY - 1.2, lookZ - this.menuFlyZ)
      .normalize();
    this.helmetCam.headlampIntensity = this.atmosphere.currentNightFactor;
    this.helmetCam.headlamp.intensity = this.atmosphere.currentNightFactor * 420;
    this.helmetCam.headlamp.position.copy(this.helmetCam.headlampPos);
    this.helmetCam.headlampTarget.position
      .copy(this.helmetCam.headlampPos)
      .addScaledVector(this.helmetCam.headlampDir, 25);
    this.helmetCam.headlampTarget.updateMatrixWorld();
    this.helmetCam.lightConeGroup.visible = false;

    this.atmosphere.update(dt, this.elapsedTotal, this.helmetCam);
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
        this.hud.showNearMiss(this.comboCount);
      }

      if (this.physics.events.crashed) {
        this.helmetCam.applyCrash();
        this.sound.playCrash();
        this.finishRun(true);
        return;
      }
    }

    // Propagate aggregated jump/landing events to camera & sound
    if (jumpedAny) {
      this.sound.playJump();
    }
    if (landedImpactMax > 0) {
      this.physics.events.landedImpact = landedImpactMax;
      this.sound.playLanding(landedImpactMax);
    }

    // Decay transient optical effects & manage dynamic goggle frost
    this.nearMissFlash = Math.max(0, this.nearMissFlash - dt * 3.1);
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.comboCount = 0;
    }

    // Snow powder & frost builds up on ski goggles during hockey-stop / deep powder spray,
    // plus subtle persistent frost rim in -34° weather!
    const frostAmbientFloor = this.settings.weather === 'frost34' ? 0.24 : 0.04;
    if (this.physics.goggleSplashRate > 0.15) {
      this.goggleFrost = clamp(
        this.goggleFrost + this.physics.goggleSplashRate * dt * 0.65,
        frostAmbientFloor,
        1.0
      );
    } else {
      this.goggleFrost = Math.max(frostAmbientFloor, this.goggleFrost - dt * 0.24);
    }

    // Update sliding terrain, instanced forest, helmet camera, 3D skis, atmosphere, particles, audio
    this.terrain.update(this.track, this.physics.z);
    this.helmetCam.update(
      dt,
      this.elapsedTotal,
      this.physics,
      this.settings,
      this.atmosphere.currentNightFactor
    );
    this.skiRig.update(dt, this.physics);
    this.environment.update(
      this.track,
      this.helmetCam.camera.position.x,
      this.helmetCam.camera.position.y,
      this.helmetCam.camera.position.z
    );
    this.atmosphere.update(dt, this.elapsedTotal, this.helmetCam);
    this.particles.update(
      dt,
      this.elapsedTotal,
      this.physics,
      this.helmetCam.camera.position.x,
      this.helmetCam.camera.position.y,
      this.helmetCam.camera.position.z
    );
    this.sound.updateContinuous(this.physics, true);

    // Sprint 2.5km Ghost recording & playback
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
    const distanceM = Math.max(0, -this.physics.z);
    this.telemetry.speedKmh = this.physics.speedKmh;
    this.telemetry.maxSpeedKmh = this.physics.maxSpeedKmh;
    this.telemetry.elapsedSec = this.runElapsed;
    this.telemetry.distanceM = distanceM;
    this.telemetry.targetDistanceM = SPRINT_DISTANCE_M;
    this.telemetry.comboCount = this.comboCount;
    this.telemetry.comboTimer = this.comboTimer;
    this.telemetry.nearMissTotal = this.nearMissTotal;
    this.telemetry.airtimeSec = this.physics.totalAirtime;
    this.telemetry.isAirborne = this.physics.isAirborne;
    this.telemetry.groomFactor = this.physics.groomFactor;
    this.telemetry.carveIntensity = this.physics.carveIntensity;
    this.telemetry.brakeIntensity = this.physics.brake;
    this.telemetry.ghostDeltaSec = ghostDelta;
    this.telemetry.bestSprintSec = this.ghost.bestTimeSec;

    this.hud.updateTelemetry(this.telemetry, this.mode);

    // Check Sprint 2500m finish gate crossing!
    if (this.mode === 'sprint' && distanceM >= SPRINT_DISTANCE_M) {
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
    }

    this.telemetry.distanceM = Math.max(0, -this.physics.z);
    this.telemetry.elapsedSec = this.runElapsed;
    this.telemetry.maxSpeedKmh = this.physics.maxSpeedKmh;
    this.telemetry.nearMissTotal = this.nearMissTotal;
    this.telemetry.bestSprintSec = this.ghost.bestTimeSec;

    this.hud.setState(this.state, this.ghost.bestTimeSec, {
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
    this.postProcessor.dispose();
    this.renderer.dispose();
  }
}
