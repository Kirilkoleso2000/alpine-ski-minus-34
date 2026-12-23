import {
  GameMode,
  GameSettings,
  GameState,
  GraphicsQuality,
  RunTelemetry,
  TrackId,
  WeatherPresetId,
} from '../core/types';
import { WEATHER_PRESETS } from '../world/atmosphere';
import { TRACK_CONFIGS, TRACK_ORDER } from '../world/tracks';

export interface HudCallbacks {
  onStartRun: (trackId: TrackId) => void;
  onSelectTrack: (trackId: TrackId) => void;
  onResume: () => void;
  onRestart: () => void;
  onTogglePause: () => void;
  onCycleWeather: () => void;
  onSelectWeather: (id: WeatherPresetId) => void;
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
            : `<span class="track-pb muted" data-pb="${id}">НЕТ РЕКОРДА</span>`
          : `<span class="track-pb muted" data-pb="${id}">СМЕНА БИОМОВ</span>`;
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
      night_piste: 'Ночь · Фонари',
      north_timber: 'Лес −34°',
      backcountry_endless: 'Фрирайд ∞',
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
              <span id="hud-dist">0 / 2500 м</span>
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
              <span id="hud-weather-label">${WEATHER_PRESETS[settings.weather].label}</span>
              <span class="hud-chip-key">L</span>
            </button>
            <button class="hud-chip-btn hud-desktop-only" id="btn-hud-pause-desktop" type="button">
              ПАУЗА<span class="hud-chip-key">ESC</span>
            </button>
            <button class="hud-pause-icon hud-mobile-only" id="btn-hud-pause-mobile" type="button" aria-label="Пауза">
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
          <div class="gesture-hint-row"><span>← · →</span> Води пальцем: карвинг</div>
          <div class="gesture-hint-row"><span>↑ Удерж.</span> Группировка · <span>↓</span> Хоккей-стоп</div>
          <div class="gesture-hint-row"><span>↑ Флик</span> или 2-й палец: прыжок</div>
        </div>

        <div class="hud-bottom">
          <div class="hud-speed-block">
            <div class="hud-speed-row">
              <div class="hud-speed-val tabular" id="hud-speed">0</div>
              <div class="hud-speed-unit">КМ/Ч</div>
            </div>
            <div class="hud-surface-tag" id="hud-surface">ВЕЛЬВЕТ</div>
          </div>

          <div class="hud-hints hud-desktop-only">
            <span>A/D Карвинг</span>
            <span>W Разгон</span>
            <span>S Стоп</span>
            <span>Space Прыжок</span>
            <span>R Рестарт</span>
          </div>
        </div>
      </div>

      <!-- START MENU OVERLAY (4 TRACKS) -->
      <div class="overlay-backdrop" id="overlay-menu">
        <div class="panel panel-menu ui-interactive">
          <div class="title-block">
            <h1>ALPINE SKI // −34°</h1>
            <p class="title-sub">
              Скоростной спуск от первого лица в оптике GoPro. Выберите трассу и выходите на старт.
            </p>
          </div>

          <div class="seg-group">
            <div class="seg-label">Выбор трассы</div>
            <div class="track-list" id="menu-track-list">
              ${this.buildTrackCardsHtml(initialTrack, trackBestTimes)}
            </div>
          </div>

          <div class="seg-group">
            <div class="seg-label">Освещение и погода [L]</div>
            <div class="seg-row" data-group="weather">
              <button type="button" class="seg-btn ${settings.weather === 'alpenglow' ? 'active' : ''}" data-weather="alpenglow">Закат</button>
              <button type="button" class="seg-btn ${settings.weather === 'frost34' ? 'active' : ''}" data-weather="frost34">Мороз −34°</button>
              <button type="button" class="seg-btn ${settings.weather === 'night' ? 'active' : ''}" data-weather="night">Ночь</button>
              <button type="button" class="seg-btn ${settings.weather === 'snowfall' ? 'active' : ''}" data-weather="snowfall">Снег</button>
              <button type="button" class="seg-btn ${settings.weather === 'heavy_snow' ? 'active' : ''}" data-weather="heavy_snow">Сильный</button>
              <button type="button" class="seg-btn ${settings.weather === 'blizzard' ? 'active' : ''}" data-weather="blizzard">Метель</button>
            </div>
          </div>

          <button type="button" class="btn-primary" id="btn-start">Старт спуска</button>

          <div class="controls-summary">
            ${
              this.isTouch
                ? 'Управление жестами одним пальцем: ←→ карвинг · ↑ удержание — группировка · ↓ тормоз · резкий флик ↑ или тап 2-м пальцем — прыжок'
                : 'ПК: A/D карвинг · W разгон · S хоккей-стоп · Space прыжок · R рестарт · L погода<br/>Смартфон: жесты одним пальцем по всему экрану без кнопок'
            }
          </div>
        </div>
      </div>

      <!-- PAUSE, OPTICS & PERFORMANCE OVERLAY -->
      <div class="overlay-backdrop hidden" id="overlay-pause">
        <div class="panel panel-pause ui-interactive">
          <div class="title-block">
            <h1 style="font-size:22px">Пауза и оптика</h1>
          </div>

          <div class="seg-group">
            <div class="seg-label">Трасса</div>
            <div class="seg-grid-2" data-group="pause-track">
              ${this.buildPauseTrackButtonsHtml(initialTrack)}
            </div>
          </div>

          <div class="seg-group">
            <div class="seg-label">Качество графики</div>
            <div class="seg-row" data-group="quality">
              <button type="button" class="seg-btn ${settings.quality === 'ultra' ? 'active' : ''}" data-quality="ultra">Ultra</button>
              <button type="button" class="seg-btn ${settings.quality === 'high' ? 'active' : ''}" data-quality="high">High</button>
              <button type="button" class="seg-btn ${settings.quality === 'performance' ? 'active' : ''}" data-quality="performance">Perf</button>
            </div>
          </div>

          <div class="optics-grid">
            <div class="setting-row">
              <div class="setting-head">
                <span>Фокусное</span>
                <span class="setting-val" id="val-focal">${settings.focalMm.toFixed(1)} мм</span>
              </div>
              <input type="range" id="slider-focal" min="15" max="20" step="0.5" value="${settings.focalMm}" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Дисторсия</span>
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
                <span>Зерно плёнки</span>
                <span class="setting-val" id="val-grain">${Math.round(settings.filmGrain * 100)}%</span>
              </div>
              <input type="range" id="slider-grain" min="0" max="100" step="1" value="${Math.round(settings.filmGrain * 100)}" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Снег на визоре</span>
                <span class="setting-val" id="val-visor-snow">${Math.round(settings.visorSnow * 100)}%</span>
              </div>
              <input type="range" id="slider-visor-snow" min="0" max="200" step="1" value="${Math.round(settings.visorSnow * 100)}" aria-label="Снег на визоре" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Звук</span>
                <span class="setting-val" id="val-vol">${Math.round(settings.volume * 100)}%</span>
              </div>
              <input type="range" id="slider-vol" min="0" max="100" step="1" value="${Math.round(settings.volume * 100)}" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Чувств. жестов</span>
                <span class="setting-val" id="val-sens">${Math.round(settings.touchSensitivity * 100)}%</span>
              </div>
              <input type="range" id="slider-sens" min="60" max="160" step="5" value="${Math.round(settings.touchSensitivity * 100)}" />
            </div>
          </div>

          <div class="toggles-stack">
            <div class="toggle-row" id="row-goggles">
              <span>Маска и снег на визоре</span>
              <div class="toggle-switch ${settings.gogglesEnabled ? 'on' : ''}" id="toggle-goggles"></div>
            </div>
            <div class="toggle-row" id="row-drs">
              <span>Динамическое разрешение (DRS)</span>
              <div class="toggle-switch ${settings.drsEnabled ? 'on' : ''}" id="toggle-drs"></div>
            </div>
            <div class="toggle-row" id="row-perf">
              <span>Счётчик FPS / Draw Calls</span>
              <div class="toggle-switch ${settings.showPerfStats ? 'on' : ''}" id="toggle-perf"></div>
            </div>
          </div>

          <div class="seg-group">
            <div class="seg-label">Погода [L]</div>
            <div class="seg-row" data-group="weather">
              <button type="button" class="seg-btn ${settings.weather === 'alpenglow' ? 'active' : ''}" data-weather="alpenglow">Закат</button>
              <button type="button" class="seg-btn ${settings.weather === 'frost34' ? 'active' : ''}" data-weather="frost34">Мороз −34°</button>
              <button type="button" class="seg-btn ${settings.weather === 'night' ? 'active' : ''}" data-weather="night">Ночь</button>
              <button type="button" class="seg-btn ${settings.weather === 'snowfall' ? 'active' : ''}" data-weather="snowfall">Снег</button>
              <button type="button" class="seg-btn ${settings.weather === 'heavy_snow' ? 'active' : ''}" data-weather="heavy_snow">Сильный</button>
              <button type="button" class="seg-btn ${settings.weather === 'blizzard' ? 'active' : ''}" data-weather="blizzard">Метель</button>
            </div>
          </div>

          <div class="action-row">
            <button type="button" class="btn-primary" id="btn-resume">Продолжить</button>
            <button type="button" class="btn-secondary" id="btn-pause-restart">Рестарт [R]</button>
          </div>
        </div>
      </div>

      <!-- FINISH / CRASH RESULT OVERLAY -->
      <div class="overlay-backdrop hidden" id="overlay-result">
        <div class="panel panel-pause ui-interactive">
          <div class="title-block">
            <h1 id="result-heading" style="font-size:28px">Финиш</h1>
            <p class="title-sub" id="result-sub"></p>
          </div>

          <div class="stats-grid" id="result-stats"></div>

          <div class="action-row">
            <button type="button" class="btn-primary" id="btn-result-restart">Новый заезд [R]</button>
            <button type="button" class="btn-secondary" id="btn-result-menu">Трассы и оптика</button>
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
      this.callbacks.onTogglePause();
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
      this.focalValEl.textContent = `${mm.toFixed(1)} мм`;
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
        el.textContent = 'НЕТ РЕКОРДА';
        el.classList.add('muted');
      }
    }
  }

  public syncWeatherUI(weather: WeatherPresetId): void {
    this.weatherChipLabelEl.textContent = WEATHER_PRESETS[weather].label;
    this.root.querySelectorAll<HTMLButtonElement>('[data-weather]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.weather === weather);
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
        this.resultHeadingEl.textContent = 'Столкновение';
        this.resultSubEl.textContent =
          resultData.mode === 'sprint'
            ? `${cfg.name} · сход на ${Math.round(t.distanceM)} м. Нажмите R для мгновенного рестарта.`
            : `${cfg.name} · дистанция ${Math.round(t.distanceM)} м. Нажмите R для нового спуска.`;
      } else {
        this.resultHeadingEl.textContent = resultData.newRecord
          ? `Рекорд · ${cfg.name}`
          : `Финиш · ${cfg.name}`;
        this.resultSubEl.textContent = resultData.newRecord
          ? 'Ghost-призрак этой трассы сохранён в localStorage.'
          : bestSprintSec !== null
            ? `Лучшее время трассы: ${formatTime(bestSprintSec)}`
            : 'Спринт завершён.';
      }

      this.resultStatsEl.innerHTML = `
        <div class="stat-item">
          <span class="stat-label">Время</span>
          <span class="stat-value">${formatTime(t.elapsedSec)}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Дистанция</span>
          <span class="stat-value">${Math.round(t.distanceM)} м</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Макс. скорость</span>
          <span class="stat-value">${Math.round(t.maxSpeedKmh)} км/ч</span>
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
      mode === 'sprint' ? `${distRounded} / ${t.targetDistanceM} м` : `${distRounded} м`;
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
      ? 'ПОЛЁТ'
      : t.brakeIntensity > 0.32
        ? 'ХОККЕЙ-СТОП'
        : t.iceFactor > 0.35
          ? 'ЛЁД'
          : t.groomFactor > 0.55
            ? 'ВЕЛЬВЕТ'
            : 'ПУХЛЯК';
    if (surfaceStr !== this.lastSurfaceText) {
      this.surfaceEl.textContent = surfaceStr;
      this.surfaceEl.classList.toggle('ice', surfaceStr === 'ЛЁД');
      this.lastSurfaceText = surfaceStr;
    }
  }
}
