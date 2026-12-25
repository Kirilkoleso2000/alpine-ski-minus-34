import {
  GameMode,
  GameSettings,
  GameState,
  GraphicsQuality,
  RunTelemetry,
  TrackId,
  WeatherPresetId,
  TimeOfDay,
} from '../core/types';
import { WEATHER_PRESETS } from '../world/atmosphere';
import { TRACK_CONFIGS, TRACK_ORDER } from '../world/tracks';

export interface HudCallbacks {
  onStartRun: (trackId: TrackId) => void;
  onSelectTrack: (trackId: TrackId) => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnToMenu: () => void;
  onTogglePause: () => void;
  onCycleWeather: () => void;
  onSelectWeather: (id: WeatherPresetId) => void;
  onSelectTime: (id: TimeOfDay) => void;
  onSettingsChange: (patch: Partial<GameSettings>) => void;
}

export interface PerfStatsSnapshot {
  fps: number;
  drawCalls: number;
  resScalePct: number;
}

function formatTime(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  const whole = Math.floor(rem);
  const hundredths = Math.floor((rem - whole) * 100);
  const mStr = mins < 10 ? `0${mins}` : `${mins}`;
  const sStr = whole < 10 ? `0${whole}` : `${whole}`;
  const hStr = hundredths < 10 ? `0${hundredths}` : `${hundredths}`;
  return `${mStr}:${sStr}.${hStr}`;
}

/**
 * Minimalist alpine race telemetry HUD + 4-track Start menu + Pause/Optics/Quality overlay
 * + buttonless mobile HUD (corner pause icon only + 3s first-run gesture hint) + FPS/DrawCall monitor.
 */
export class AlpineHud {
  private readonly root: HTMLElement;
  private readonly callbacks: HudCallbacks;
  private readonly isTouch: boolean;

  // Cached HUD DOM references
  private hudLayer!: HTMLElement;
  private trackTagEl!: HTMLElement;
  private timerEl!: HTMLElement;
  private splitEl!: HTMLElement;
  private distEl!: HTMLElement;
  private progressFillEl!: HTMLElement;
  private progressTrackEl!: HTMLElement;
  private speedEl!: HTMLElement;
  private surfaceEl!: HTMLElement;
  private weatherChipLabelEl!: HTMLElement;
  private perfEl!: HTMLElement;
  private alertEl!: HTMLElement;
  private alertTitleEl!: HTMLElement;
  private alertComboEl!: HTMLElement;
  private gestureHintEl!: HTMLElement;

  // Overlays
  private menuOverlay!: HTMLElement;
  private pauseOverlay!: HTMLElement;
  private resultOverlay!: HTMLElement;
  private resultHeadingEl!: HTMLElement;
  private resultSubEl!: HTMLElement;
  private resultStatsEl!: HTMLElement;

  // Live settings readouts
  private focalValEl!: HTMLElement;
  private distValEl!: HTMLElement;
  private bloomValEl!: HTMLElement;
  private grainValEl!: HTMLElement;
  private visorSnowValEl!: HTMLElement;
  private volValEl!: HTMLElement;
  private sensValEl!: HTMLElement;
  private gogglesToggleEl!: HTMLElement;
  private drsToggleEl!: HTMLElement;
  private perfToggleEl!: HTMLElement;

  private alertHideTimeout: number | null = null;
  private gestureHintTimeout: number | null = null;
  private gestureHintShownOnce = false;
  private selectedTrackId: TrackId;
  private lastSpeedText = '';
  private lastDistText = '';
  private lastSurfaceText = '';

  constructor(
    root: HTMLElement,
    settings: GameSettings,
    initialTrack: TrackId,
    isTouch: boolean,
    trackBestTimes: Record<TrackId, number | null>,
    callbacks: HudCallbacks
  ) {
    this.root = root;
    this.isTouch = isTouch;
    this.selectedTrackId = initialTrack;
    this.callbacks = callbacks;
    if (isTouch) {
      this.root.classList.add('touch-mode');
    }
    this.buildDom(settings, initialTrack, trackBestTimes);
  }

  private buildTrackCardsHtml(
    selectedTrack: TrackId,
    trackBestTimes: Record<TrackId, number | null>
  ): string {
    return TRACK_ORDER.map((id) => {
      const cfg = TRACK_CONFIGS[id];
      const pb = trackBestTimes[id];
      const pbHtml =
        cfg.mode === 'sprint'
          ? pb !== null
            ? `<span class="track-pb tabular" data-pb="${id}">PB ${formatTime(pb)} · GHOST</span>`
            : `<span class="track-pb muted" data-pb="${id}">NO RECORD</span>`
          : `<span class="track-pb muted" data-pb="${id}">BIOME SHIFT</span>`;
      return `
        <button type="button" class="track-card ${id === selectedTrack ? 'active' : ''}" data-track="${id}">
          <div class="track-card-top">
            <span class="track-name">${cfg.name}</span>
            <span class="track-badge tabular">${cfg.badge} · ${cfg.difficulty}/5</span>
          </div>
          <div class="track-sub">${cfg.subtitle}</div>
          <div class="track-card-foot">${pbHtml}</div>
        </button>
      `;
    }).join('');
  }

  private buildPauseTrackButtonsHtml(selectedTrack: TrackId): string {
    const shortLabels: Record<TrackId, string> = {
      alpenglow_ridge: 'Alpenglow',
      night_piste: 'Night · Floodlights',
      north_timber: 'Forest −34°',
      backcountry_endless: 'Freeride ∞',
    };
    return TRACK_ORDER.map(
      (id) =>
        `<button type="button" class="seg-btn ${id === selectedTrack ? 'active' : ''}" data-pause-track="${id}">${shortLabels[id]}</button>`
    ).join('');
  }

  private buildDom(
    settings: GameSettings,
    initialTrack: TrackId,
    trackBestTimes: Record<TrackId, number | null>
  ): void {
    const trackCfg = TRACK_CONFIGS[initialTrack];
    this.root.innerHTML = `
      <div class="hud-layer hidden" id="hud-layer">
        <div class="hud-top">
          <div class="hud-timing">
            <div class="hud-track-tag" id="hud-track-tag">${trackCfg.name}</div>
            <div class="hud-timer-row">
              <div class="hud-timer tabular" id="hud-timer">00:00.00</div>
              <div class="hud-split tabular" id="hud-split" style="display:none"></div>
            </div>
            <div class="hud-dist-row tabular">
              <span id="hud-dist">0 / 2500 m</span>
            </div>
            <div class="hud-progress-track" id="hud-progress-track">
              <div class="hud-progress-fill" id="hud-progress-fill"></div>
            </div>
          </div>

          <div class="hud-perf tabular ${settings.showPerfStats ? '' : 'hidden'}" id="hud-perf">
            60 FPS · 0 DC · 100%
          </div>

          <div class="hud-controls-top ui-interactive">
            <button class="hud-chip-btn hud-desktop-only" id="btn-hud-weather" type="button">
              <span id="hud-weather-label">${settings.weather === 'clear' ? 'CLEAR' : WEATHER_PRESETS[settings.weather]?.label ?? settings.weather.toUpperCase()}</span>
              <span class="hud-chip-key">L</span>
            </button>
            <button class="hud-chip-btn hud-desktop-only" id="btn-hud-pause-desktop" type="button">
              PAUSE<span class="hud-chip-key">ESC</span>
            </button>
            <button class="hud-pause-icon hud-mobile-only" id="btn-hud-pause-mobile" type="button" aria-label="Pause">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <rect x="3" y="2.5" width="3.4" height="11" rx="0.8"/>
                <rect x="9.6" y="2.5" width="3.4" height="11" rx="0.8"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="hud-alert" id="hud-alert">
          <span class="hud-alert-title" id="hud-alert-title">NEAR MISS</span>
          <span class="hud-alert-combo tabular" id="hud-alert-combo">×2</span>
        </div>

        <!-- 3-SECOND FIRST-RUN BUTTONLESS MOBILE GESTURE HINT -->
        <div class="gesture-hint hidden" id="touch-gesture-hint">
          <div class="gesture-hint-row"><span>← · →</span> Swipe: carving</div>
          <div class="gesture-hint-row"><span>↑ Hold</span> Tuck · <span>↓</span> Hockey stop</div>
          <div class="gesture-hint-row"><span>↑ Flick</span> or 2nd finger: jump</div>
        </div>

        <div class="hud-bottom">
          <div class="hud-speed-block">
            <div class="hud-speed-row">
              <div class="hud-speed-val tabular" id="hud-speed">0</div>
              <div class="hud-speed-unit">KM/H</div>
            </div>
            <div class="hud-surface-tag" id="hud-surface">VELVET</div>
          </div>

          <div class="hud-hints hud-desktop-only">
            <span>A/D Carve</span>
            <span>W Tuck</span>
            <span>S Stop</span>
            <span>Space Jump</span>
            <span>R Restart</span>
          </div>
        </div>
      </div>

      <!-- START MENU OVERLAY (4 TRACKS) -->
      <div class="overlay-backdrop" id="overlay-menu">
        <div class="panel panel-menu ui-interactive">
          <div class="title-block">
            <h1>ALPINE SKI // −34°</h1>
            <p class="title-sub">
              First-person downhill speed run through GoPro optics. Pick a track and drop in.
            </p>
          </div>

          <div class="seg-group">
            <div class="seg-label">Track</div>
            <div class="track-list" id="menu-track-list">
              ${this.buildTrackCardsHtml(initialTrack, trackBestTimes)}
            </div>
          </div>

          <div class="seg-group">
            <div class="seg-label">Time of day</div>
            <div class="seg-row" data-group="time">
              <button type="button" class="seg-btn ${settings.timeOfDay === 'alpenglow' ? 'active' : ''}" data-time="alpenglow">Sunset</button>
              <button type="button" class="seg-btn ${settings.timeOfDay === 'frost34' ? 'active' : ''}" data-time="frost34">Frost −34°</button>
              <button type="button" class="seg-btn ${settings.timeOfDay === 'night' ? 'active' : ''}" data-time="night">Night</button>
            </div>
            <div class="seg-label">Snowfall</div>
            <div class="seg-row" data-group="weather">
              <button type="button" class="seg-btn ${settings.weather === 'clear' ? 'active' : ''}" data-weather="clear">Clear</button>
              <button type="button" class="seg-btn ${settings.weather === 'snowfall' ? 'active' : ''}" data-weather="snowfall">Snow</button>
              <button type="button" class="seg-btn ${settings.weather === 'heavy_snow' ? 'active' : ''}" data-weather="heavy_snow">Heavy</button>
              <button type="button" class="seg-btn ${settings.weather === 'blizzard' ? 'active' : ''}" data-weather="blizzard">Blizzard</button>
            </div>
          </div>

          <button type="button" class="btn-primary" id="btn-start">Start run</button>

          <div class="controls-summary">
            ${
              this.isTouch
                ? 'One-finger gestures: ←→ carve · ↑ hold tuck · ↓ brake · quick ↑ flick or 2nd-finger tap jumps'
                : 'Desktop: A/D carve · W tuck · S hockey stop · Space jump · R restart · L weather<br/>Phone: one-finger gestures anywhere on screen, no buttons'
            }
          </div>
        </div>
      </div>

      <!-- PAUSE, OPTICS & PERFORMANCE OVERLAY -->
      <div class="overlay-backdrop hidden" id="overlay-pause">
        <div class="panel panel-pause ui-interactive">
          <div class="title-block">
            <h1 style="font-size:22px">Pause and optics</h1>
          </div>

          <div class="seg-group">
            <div class="seg-label">Track</div>
            <div class="seg-grid-2" data-group="pause-track">
              ${this.buildPauseTrackButtonsHtml(initialTrack)}
            </div>
          </div>

          <div class="seg-group">
            <div class="seg-label">Graphics quality</div>
            <div class="seg-row" data-group="quality">
              <button type="button" class="seg-btn ${settings.quality === 'ultra' ? 'active' : ''}" data-quality="ultra">Ultra</button>
              <button type="button" class="seg-btn ${settings.quality === 'high' ? 'active' : ''}" data-quality="high">High</button>
              <button type="button" class="seg-btn ${settings.quality === 'performance' ? 'active' : ''}" data-quality="performance">Perf</button>
            </div>
          </div>

          <div class="optics-grid">
            <div class="setting-row">
              <div class="setting-head">
                <span>Focal length</span>
                <span class="setting-val" id="val-focal">${settings.focalMm.toFixed(1)} mm</span>
              </div>
              <input type="range" id="slider-focal" min="15" max="20" step="0.5" value="${settings.focalMm}" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Distortion</span>
                <span class="setting-val" id="val-dist">${Math.round(settings.distortion * 100)}%</span>
              </div>
              <input type="range" id="slider-dist" min="0" max="100" step="1" value="${Math.round(settings.distortion * 100)}" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Bloom</span>
                <span class="setting-val" id="val-bloom">${Math.round(settings.bloom * 100)}%</span>
              </div>
              <input type="range" id="slider-bloom" min="0" max="100" step="1" value="${Math.round(settings.bloom * 100)}" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Film grain</span>
                <span class="setting-val" id="val-grain">${Math.round(settings.filmGrain * 100)}%</span>
              </div>
              <input type="range" id="slider-grain" min="0" max="100" step="1" value="${Math.round(settings.filmGrain * 100)}" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Visor snow</span>
                <span class="setting-val" id="val-visor-snow">${Math.round(settings.visorSnow * 100)}%</span>
              </div>
              <input type="range" id="slider-visor-snow" min="0" max="200" step="1" value="${Math.round(settings.visorSnow * 100)}" aria-label="Visor snow" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Volume</span>
                <span class="setting-val" id="val-vol">${Math.round(settings.volume * 100)}%</span>
              </div>
              <input type="range" id="slider-vol" min="0" max="100" step="1" value="${Math.round(settings.volume * 100)}" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Gesture sensitivity</span>
                <span class="setting-val" id="val-sens">${Math.round(settings.touchSensitivity * 100)}%</span>
              </div>
              <input type="range" id="slider-sens" min="60" max="160" step="5" value="${Math.round(settings.touchSensitivity * 100)}" />
            </div>
          </div>

          <div class="toggles-stack">
            <div class="toggle-row" id="row-goggles">
              <span>Goggles and visor snow</span>
              <div class="toggle-switch ${settings.gogglesEnabled ? 'on' : ''}" id="toggle-goggles"></div>
            </div>
            <div class="toggle-row" id="row-drs">
              <span>Dynamic resolution (DRS)</span>
              <div class="toggle-switch ${settings.drsEnabled ? 'on' : ''}" id="toggle-drs"></div>
            </div>
            <div class="toggle-row" id="row-perf">
              <span>FPS / Draw Calls counter</span>
              <div class="toggle-switch ${settings.showPerfStats ? 'on' : ''}" id="toggle-perf"></div>
            </div>
          </div>

          <div class="seg-group">
            <div class="seg-label">Time of day</div>
            <div class="seg-row" data-group="time">
              <button type="button" class="seg-btn ${settings.timeOfDay === 'alpenglow' ? 'active' : ''}" data-time="alpenglow">Sunset</button>
              <button type="button" class="seg-btn ${settings.timeOfDay === 'frost34' ? 'active' : ''}" data-time="frost34">Frost −34°</button>
              <button type="button" class="seg-btn ${settings.timeOfDay === 'night' ? 'active' : ''}" data-time="night">Night</button>
            </div>
            <div class="seg-label">Snowfall [L]</div>
            <div class="seg-row" data-group="weather">
              <button type="button" class="seg-btn ${settings.weather === 'clear' ? 'active' : ''}" data-weather="clear">Clear</button>
              <button type="button" class="seg-btn ${settings.weather === 'snowfall' ? 'active' : ''}" data-weather="snowfall">Snow</button>
              <button type="button" class="seg-btn ${settings.weather === 'heavy_snow' ? 'active' : ''}" data-weather="heavy_snow">Heavy</button>
              <button type="button" class="seg-btn ${settings.weather === 'blizzard' ? 'active' : ''}" data-weather="blizzard">Blizzard</button>
            </div>
          </div>

          <div class="action-row">
            <button type="button" class="btn-primary" id="btn-resume">Resume</button>
            <button type="button" class="btn-secondary" id="btn-pause-restart">Restart [R]</button>
          </div>
        </div>
      </div>

      <!-- FINISH / CRASH RESULT OVERLAY -->
      <div class="overlay-backdrop hidden" id="overlay-result">
        <div class="panel panel-pause ui-interactive">
          <div class="title-block">
            <h1 id="result-heading" style="font-size:28px">Finish</h1>
            <p class="title-sub" id="result-sub"></p>
          </div>

          <div class="stats-grid" id="result-stats"></div>

          <div class="action-row">
            <button type="button" class="btn-primary" id="btn-result-restart">New run [R]</button>
            <button type="button" class="btn-secondary" id="btn-result-menu">Tracks and optics</button>
          </div>
        </div>
      </div>
    `;

    // Bind cached DOM nodes
    this.hudLayer = this.root.querySelector('#hud-layer')!;
    this.trackTagEl = this.root.querySelector('#hud-track-tag')!;
    this.timerEl = this.root.querySelector('#hud-timer')!;
    this.splitEl = this.root.querySelector('#hud-split')!;
    this.distEl = this.root.querySelector('#hud-dist')!;
    this.progressFillEl = this.root.querySelector('#hud-progress-fill')!;
    this.progressTrackEl = this.root.querySelector('#hud-progress-track')!;
    this.speedEl = this.root.querySelector('#hud-speed')!;
    this.surfaceEl = this.root.querySelector('#hud-surface')!;
    this.weatherChipLabelEl = this.root.querySelector('#hud-weather-label')!;
    this.perfEl = this.root.querySelector('#hud-perf')!;
    this.alertEl = this.root.querySelector('#hud-alert')!;
    this.alertTitleEl = this.root.querySelector('#hud-alert-title')!;
    this.alertComboEl = this.root.querySelector('#hud-alert-combo')!;
    this.gestureHintEl = this.root.querySelector('#touch-gesture-hint')!;

    this.menuOverlay = this.root.querySelector('#overlay-menu')!;
    this.pauseOverlay = this.root.querySelector('#overlay-pause')!;
    this.resultOverlay = this.root.querySelector('#overlay-result')!;
    this.resultHeadingEl = this.root.querySelector('#result-heading')!;
    this.resultSubEl = this.root.querySelector('#result-sub')!;
    this.resultStatsEl = this.root.querySelector('#result-stats')!;

    this.focalValEl = this.root.querySelector('#val-focal')!;
    this.distValEl = this.root.querySelector('#val-dist')!;
    this.bloomValEl = this.root.querySelector('#val-bloom')!;
    this.grainValEl = this.root.querySelector('#val-grain')!;
    this.visorSnowValEl = this.root.querySelector('#val-visor-snow')!;
    this.volValEl = this.root.querySelector('#val-vol')!;
    this.sensValEl = this.root.querySelector('#val-sens')!;
    this.gogglesToggleEl = this.root.querySelector('#toggle-goggles')!;
    this.drsToggleEl = this.root.querySelector('#toggle-drs')!;
    this.perfToggleEl = this.root.querySelector('#toggle-perf')!;

    // Event wiring
    this.root.querySelector('#btn-hud-weather')!.addEventListener('click', () => {
      this.callbacks.onCycleWeather();
    });
    this.root.querySelector('#btn-hud-pause-desktop')!.addEventListener('click', () => {
      this.callbacks.onTogglePause();
    });
    this.root.querySelector('#btn-hud-pause-mobile')!.addEventListener('click', () => {
      this.callbacks.onTogglePause();
    });

    this.root.querySelector('#btn-start')!.addEventListener('click', () => {
      this.callbacks.onStartRun(this.selectedTrackId);
    });
    this.root.querySelector('#btn-resume')!.addEventListener('click', () => {
      this.callbacks.onResume();
    });
    this.root.querySelector('#btn-pause-restart')!.addEventListener('click', () => {
      this.callbacks.onRestart();
    });
    this.root.querySelector('#btn-result-restart')!.addEventListener('click', () => {
      this.callbacks.onRestart();
    });
    this.root.querySelector('#btn-result-menu')!.addEventListener('click', () => {
      this.callbacks.onReturnToMenu();
    });

    // Track selection cards in Start menu
    this.root.querySelectorAll<HTMLButtonElement>('[data-track]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trackId = btn.dataset.track as TrackId;
        this.syncTrackUI(trackId);
        this.callbacks.onSelectTrack(trackId);
      });
    });

    // Track switcher buttons in Pause menu
    this.root.querySelectorAll<HTMLButtonElement>('[data-pause-track]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trackId = btn.dataset.pauseTrack as TrackId;
        this.syncTrackUI(trackId);
        this.callbacks.onStartRun(trackId);
      });
    });

    // Weather segmented buttons
    this.root.querySelectorAll<HTMLButtonElement>('[data-weather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.weather as WeatherPresetId;
        this.syncWeatherUI(w);
        this.callbacks.onSelectWeather(w);
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-time]').forEach((btn) => {
      btn.addEventListener('click', () => this.callbacks.onSelectTime(btn.dataset.time as TimeOfDay));
    });

    // Quality segmented buttons (Ultra / High / Performance)
    this.root.querySelectorAll<HTMLButtonElement>('[data-quality]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.dataset.quality as GraphicsQuality;
        this.syncQualityUI(q);
        this.callbacks.onSettingsChange({ quality: q });
      });
    });

    // Live Optics, Audio & Touch Sliders
    const focalSlider = this.root.querySelector('#slider-focal') as HTMLInputElement;
    focalSlider.addEventListener('input', () => {
      const mm = Number(focalSlider.value);
      this.focalValEl.textContent = `${mm.toFixed(1)} mm`;
      this.callbacks.onSettingsChange({ focalMm: mm });
    });

    const distSlider = this.root.querySelector('#slider-dist') as HTMLInputElement;
    distSlider.addEventListener('input', () => {
      const pct = Number(distSlider.value);
      this.distValEl.textContent = `${pct}%`;
      this.callbacks.onSettingsChange({ distortion: pct / 100 });
    });

    const bloomSlider = this.root.querySelector('#slider-bloom') as HTMLInputElement;
    bloomSlider.addEventListener('input', () => {
      const pct = Number(bloomSlider.value);
      this.bloomValEl.textContent = `${pct}%`;
      this.callbacks.onSettingsChange({ bloom: pct / 100 });
    });

    const grainSlider = this.root.querySelector('#slider-grain') as HTMLInputElement;
    grainSlider.addEventListener('input', () => {
      const pct = Number(grainSlider.value);
      this.grainValEl.textContent = `${pct}%`;
      this.callbacks.onSettingsChange({ filmGrain: pct / 100 });
    });

    const visorSnowSlider = this.root.querySelector('#slider-visor-snow') as HTMLInputElement;
    visorSnowSlider.addEventListener('input', () => {
      const pct = Number(visorSnowSlider.value);
      this.visorSnowValEl.textContent = `${pct}%`;
      this.callbacks.onSettingsChange({ visorSnow: pct / 100 });
    });

    const volSlider = this.root.querySelector('#slider-vol') as HTMLInputElement;
    volSlider.addEventListener('input', () => {
      const pct = Number(volSlider.value);
      this.volValEl.textContent = `${pct}%`;
      this.callbacks.onSettingsChange({ volume: pct / 100 });
    });

    const sensSlider = this.root.querySelector('#slider-sens') as HTMLInputElement;
    sensSlider.addEventListener('input', () => {
      const pct = Number(sensSlider.value);
      this.sensValEl.textContent = `${pct}%`;
      this.callbacks.onSettingsChange({ touchSensitivity: pct / 100 });
    });

    // Toggles
    let gogglesOn = settings.gogglesEnabled;
    this.root.querySelector('#row-goggles')!.addEventListener('click', () => {
      gogglesOn = !gogglesOn;
      this.gogglesToggleEl.classList.toggle('on', gogglesOn);
      this.callbacks.onSettingsChange({ gogglesEnabled: gogglesOn });
    });

    let drsOn = settings.drsEnabled;
    this.root.querySelector('#row-drs')!.addEventListener('click', () => {
      drsOn = !drsOn;
      this.drsToggleEl.classList.toggle('on', drsOn);
      this.callbacks.onSettingsChange({ drsEnabled: drsOn });
    });

    let perfOn = settings.showPerfStats;
    this.root.querySelector('#row-perf')!.addEventListener('click', () => {
      perfOn = !perfOn;
      this.perfToggleEl.classList.toggle('on', perfOn);
      this.perfEl.classList.toggle('hidden', !perfOn);
      this.callbacks.onSettingsChange({ showPerfStats: perfOn });
    });
  }

  public syncTrackUI(trackId: TrackId): void {
    this.selectedTrackId = trackId;
    const cfg = TRACK_CONFIGS[trackId];
    this.trackTagEl.textContent = cfg.name;
    this.progressTrackEl.style.display = cfg.mode === 'sprint' ? 'block' : 'none';

    this.root.querySelectorAll<HTMLButtonElement>('[data-track]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.track === trackId);
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-pause-track]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.pauseTrack === trackId);
    });
  }

  public syncTrackBestTimes(trackBestTimes: Record<TrackId, number | null>): void {
    for (const id of TRACK_ORDER) {
      const el = this.root.querySelector<HTMLElement>(`[data-pb="${id}"]`);
      if (!el) continue;
      const cfg = TRACK_CONFIGS[id];
      if (cfg.mode !== 'sprint') continue;
      const pb = trackBestTimes[id];
      if (pb !== null) {
        el.textContent = `PB ${formatTime(pb)} · GHOST`;
        el.classList.remove('muted');
      } else {
        el.textContent = 'NO RECORD';
        el.classList.add('muted');
      }
    }
  }

  public syncWeatherUI(weather: WeatherPresetId): void {
    const labels: Record<string, string> = {
      clear: 'CLEAR', snowfall: 'SNOW', heavy_snow: 'HEAVY SNOW', blizzard: 'BLIZZARD',
    };
    this.weatherChipLabelEl.textContent = labels[weather];
    this.root.querySelectorAll<HTMLButtonElement>('[data-weather]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.weather === weather);
    });
  }

  public syncTimeUI(time: TimeOfDay): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-time]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.time === time);
    });
  }

  public syncQualityUI(quality: GraphicsQuality): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-quality]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.quality === quality);
    });
  }

  public showFirstRunGestureHint(): void {
    if (!this.isTouch || this.gestureHintShownOnce) return;
    this.gestureHintShownOnce = true;
    this.gestureHintEl.classList.remove('hidden');
    if (this.gestureHintTimeout !== null) {
      window.clearTimeout(this.gestureHintTimeout);
    }
    this.gestureHintTimeout = window.setTimeout(() => {
      this.dismissGestureHint();
    }, 3200);
  }

  public dismissGestureHint(): void {
    this.gestureHintEl.classList.add('hidden');
    if (this.gestureHintTimeout !== null) {
      window.clearTimeout(this.gestureHintTimeout);
      this.gestureHintTimeout = null;
    }
  }

  public updatePerfStats(snap: PerfStatsSnapshot, visible: boolean): void {
    this.perfEl.classList.toggle('hidden', !visible);
    if (!visible) return;
    this.perfEl.textContent = `${snap.fps} FPS · ${snap.drawCalls} DC · ${snap.resScalePct}%`;
  }

  public setState(
    state: GameState,
    trackId: TrackId,
    bestSprintSec: number | null,
    resultData?: {
      crashed: boolean;
      newRecord: boolean;
      mode: GameMode;
      telemetry: RunTelemetry;
    }
  ): void {
    this.hudLayer.classList.toggle('hidden', state !== 'playing');
    this.menuOverlay.classList.toggle('hidden', state !== 'menu');
    this.pauseOverlay.classList.toggle('hidden', state !== 'paused');
    this.resultOverlay.classList.toggle('hidden', state !== 'finished' && state !== 'crashed');

    const cfg = TRACK_CONFIGS[trackId];

    if (resultData && (state === 'finished' || state === 'crashed')) {
      const t = resultData.telemetry;
      if (resultData.crashed) {
      this.resultHeadingEl.textContent = 'Crash';
        this.resultSubEl.textContent =
          resultData.mode === 'sprint'
            ? `${cfg.name} · crashed at ${Math.round(t.distanceM)} m.`
            : `${cfg.name} · distance ${Math.round(t.distanceM)} m.`;
      } else {
        this.resultHeadingEl.textContent = resultData.newRecord
          ? `Record · ${cfg.name}`
          : `Finish · ${cfg.name}`;
        this.resultSubEl.textContent = resultData.newRecord
          ? 'This track’s ghost run is saved to localStorage.'
          : bestSprintSec !== null
            ? `Track best time: ${formatTime(bestSprintSec)}`
            : 'Sprint complete.';
      }

      this.resultStatsEl.innerHTML = `
        <div class="stat-item">
          <span class="stat-label">Time</span>
          <span class="stat-value">${formatTime(t.elapsedSec)}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Distance</span>
          <span class="stat-value">${Math.round(t.distanceM)} m</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Top speed</span>
          <span class="stat-value">${Math.round(t.maxSpeedKmh)} km/h</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Near-Miss</span>
          <span class="stat-value">${t.nearMissTotal}</span>
        </div>
      `;
    }
  }

  public showNearMiss(combo: number): void {
    this.alertTitleEl.textContent = 'NEAR MISS · +BOOST';
    this.alertComboEl.textContent = `×${combo}`;
    this.alertEl.classList.add('visible');

    if (this.alertHideTimeout !== null) {
      window.clearTimeout(this.alertHideTimeout);
    }
    this.alertHideTimeout = window.setTimeout(() => {
      this.alertEl.classList.remove('visible');
    }, 1150);
  }

  public updateTelemetry(t: RunTelemetry, mode: GameMode): void {
    this.timerEl.textContent = formatTime(t.elapsedSec);

    if (mode === 'sprint' && t.ghostDeltaSec !== null) {
      this.splitEl.style.display = 'inline-block';
      const ahead = t.ghostDeltaSec <= 0;
      const sign = ahead ? '−' : '+';
      this.splitEl.textContent = `${sign}${Math.abs(t.ghostDeltaSec).toFixed(2)}s`;
      this.splitEl.className = `hud-split tabular ${ahead ? 'ahead' : 'behind'}`;
    } else {
      this.splitEl.style.display = 'none';
    }

    const distRounded = Math.round(t.distanceM);
    const distText =
      mode === 'sprint' ? `${distRounded} / ${t.targetDistanceM} m` : `${distRounded} m`;
    if (distText !== this.lastDistText) {
      this.distEl.textContent = distText;
      this.lastDistText = distText;
    }

    if (mode === 'sprint') {
      const pct = Math.min(100, (t.distanceM / Math.max(1, t.targetDistanceM)) * 100);
      this.progressFillEl.style.width = `${pct.toFixed(1)}%`;
    }

    const spdStr = `${Math.round(t.speedKmh)}`;
    if (spdStr !== this.lastSpeedText) {
      this.speedEl.textContent = spdStr;
      this.speedEl.classList.toggle('fast', t.speedKmh >= 105);
      this.lastSpeedText = spdStr;
    }

    const surfaceStr = t.isAirborne
      ? 'AIRBORNE'
      : t.brakeIntensity > 0.32
        ? 'HOCKEY STOP'
        : t.iceFactor > 0.35
          ? 'ICE'
          : t.groomFactor > 0.55
            ? 'VELVET'
            : 'POWDER';
    if (surfaceStr !== this.lastSurfaceText) {
      this.surfaceEl.textContent = surfaceStr;
      this.surfaceEl.classList.toggle('ice', surfaceStr === 'ICE');
      this.lastSurfaceText = surfaceStr;
    }
  }
}
