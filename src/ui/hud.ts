import {
  GameMode,
  GameSettings,
  GameState,
  RunTelemetry,
  WeatherPresetId,
} from '../core/types';
import { WEATHER_PRESETS } from '../world/atmosphere';

export interface HudCallbacks {
  onStartRun: (mode: GameMode) => void;
  onResume: () => void;
  onRestart: () => void;
  onTogglePause: () => void;
  onCycleWeather: () => void;
  onSelectWeather: (id: WeatherPresetId) => void;
  onSelectMode: (mode: GameMode) => void;
  onSettingsChange: (patch: Partial<GameSettings>) => void;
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
 * Minimalist alpine race telemetry HUD + live-adjusting Pause/Optics overlay + Start & Finish screens.
 * Updates DOM nodes directly by cached reference for zero layout thrashing at 60 FPS.
 */
export class AlpineHud {
  private readonly root: HTMLElement;
  private readonly callbacks: HudCallbacks;

  // Cached HUD DOM references
  private hudLayer!: HTMLElement;
  private timerEl!: HTMLElement;
  private splitEl!: HTMLElement;
  private distEl!: HTMLElement;
  private progressFillEl!: HTMLElement;
  private progressTrackEl!: HTMLElement;
  private speedEl!: HTMLElement;
  private surfaceEl!: HTMLElement;
  private weatherChipLabelEl!: HTMLElement;
  private alertEl!: HTMLElement;
  private alertTitleEl!: HTMLElement;
  private alertComboEl!: HTMLElement;

  // Overlays
  private menuOverlay!: HTMLElement;
  private menuPbEl!: HTMLElement;
  private pauseOverlay!: HTMLElement;
  private resultOverlay!: HTMLElement;
  private resultHeadingEl!: HTMLElement;
  private resultSubEl!: HTMLElement;
  private resultStatsEl!: HTMLElement;

  // Live settings controls
  private focalValEl!: HTMLElement;
  private distValEl!: HTMLElement;
  private bloomValEl!: HTMLElement;
  private grainValEl!: HTMLElement;
  private volValEl!: HTMLElement;
  private gogglesToggleEl!: HTMLElement;

  private alertHideTimeout: number | null = null;
  private lastSpeedText = '';
  private lastDistText = '';
  private lastSurfaceText = '';

  constructor(root: HTMLElement, settings: GameSettings, mode: GameMode, callbacks: HudCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.buildDom(settings, mode);
  }

  private buildDom(settings: GameSettings, mode: GameMode): void {
    this.root.innerHTML = `
      <div class="hud-layer hidden" id="hud-layer">
        <div class="hud-top">
          <div class="hud-timing">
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

          <div class="hud-controls-top ui-interactive">
            <button class="hud-chip-btn" id="btn-hud-weather" type="button">
              <span id="hud-weather-label">${WEATHER_PRESETS[settings.weather].label}</span>
              <span class="hud-chip-key">L</span>
            </button>
            <button class="hud-chip-btn" id="btn-hud-pause" type="button">
              ПАУЗА<span class="hud-chip-key">ESC</span>
            </button>
          </div>
        </div>

        <div class="hud-alert" id="hud-alert">
          <span class="hud-alert-title" id="hud-alert-title">NEAR MISS</span>
          <span class="hud-alert-combo tabular" id="hud-alert-combo">×2</span>
        </div>

        <div class="hud-bottom">
          <div class="hud-speed-block">
            <div class="hud-speed-row">
              <div class="hud-speed-val tabular" id="hud-speed">0</div>
              <div class="hud-speed-unit">КМ/Ч</div>
            </div>
            <div class="hud-surface-tag" id="hud-surface">ВЕЛЬВЕТ</div>
          </div>

          <div class="hud-hints">
            <span>A/D Карвинг</span>
            <span>W Разгон</span>
            <span>S Стоп</span>
            <span>Space Прыжок</span>
            <span>R Рестарт</span>
          </div>
        </div>
      </div>

      <!-- START MENU OVERLAY -->
      <div class="overlay-backdrop" id="overlay-menu">
        <div class="panel ui-interactive">
          <div class="title-block">
            <h1>ALPINE SKI // −34°</h1>
            <p class="title-sub">
              Скоростной спуск от первого лица. Карвинг по жёсткому вельвету, глубокий пухляк и трамплины в морозной оптике экшн-камеры.
            </p>
          </div>

          <div class="pb-line" id="menu-pb" style="display:none"></div>

          <div class="seg-group">
            <div class="seg-label">Режим заезда</div>
            <div class="seg-row" data-group="mode">
              <button type="button" class="seg-btn ${mode === 'sprint' ? 'active' : ''}" data-mode="sprint">Спринт 2.5 км</button>
              <button type="button" class="seg-btn ${mode === 'endless' ? 'active' : ''}" data-mode="endless">Бесконечный спуск</button>
            </div>
          </div>

          <div class="seg-group">
            <div class="seg-label">Погода и свет</div>
            <div class="seg-row" data-group="weather">
              <button type="button" class="seg-btn ${settings.weather === 'alpenglow' ? 'active' : ''}" data-weather="alpenglow">Alpenglow</button>
              <button type="button" class="seg-btn ${settings.weather === 'frost34' ? 'active' : ''}" data-weather="frost34">Мороз −34°</button>
              <button type="button" class="seg-btn ${settings.weather === 'night' ? 'active' : ''}" data-weather="night">Ночь</button>
            </div>
          </div>

          <button type="button" class="btn-primary" id="btn-start">Старт спуска</button>

          <div class="controls-summary">
            ПК: A/D карвинг · W разгон · S хоккей-стоп · Space прыжок · R рестарт · L погода<br/>
            Тач: удержание слева/справа · свайп вверх — прыжок · свайп вниз — торможение
          </div>
        </div>
      </div>

      <!-- PAUSE & OPTICS SETTINGS OVERLAY -->
      <div class="overlay-backdrop hidden" id="overlay-pause">
        <div class="panel panel-pause ui-interactive">
          <div class="title-block">
            <h1 style="font-size:24px">Пауза и оптика</h1>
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
          </div>

          <div class="setting-row">
            <div class="setting-head">
              <span>Громкость звука</span>
              <span class="setting-val" id="val-vol">${Math.round(settings.volume * 100)}%</span>
            </div>
            <input type="range" id="slider-vol" min="0" max="100" step="1" value="${Math.round(settings.volume * 100)}" />
          </div>

          <div class="toggle-row" id="row-goggles">
            <span>Горнолыжная маска и иней</span>
            <div class="toggle-switch ${settings.gogglesEnabled ? 'on' : ''}" id="toggle-goggles"></div>
          </div>

          <div class="seg-group">
            <div class="seg-label">Качество графики</div>
            <div class="seg-row" data-group="quality">
              <button type="button" class="seg-btn ${settings.quality === 'high' ? 'active' : ''}" data-quality="high">High</button>
              <button type="button" class="seg-btn ${settings.quality === 'medium' ? 'active' : ''}" data-quality="medium">Medium</button>
            </div>
          </div>

          <div class="seg-group">
            <div class="seg-label">Погода [L]</div>
            <div class="seg-row" data-group="weather">
              <button type="button" class="seg-btn ${settings.weather === 'alpenglow' ? 'active' : ''}" data-weather="alpenglow">Alpenglow</button>
              <button type="button" class="seg-btn ${settings.weather === 'frost34' ? 'active' : ''}" data-weather="frost34">Мороз −34°</button>
              <button type="button" class="seg-btn ${settings.weather === 'night' ? 'active' : ''}" data-weather="night">Ночь</button>
            </div>
          </div>

          <div class="seg-group">
            <div class="seg-label">Режим</div>
            <div class="seg-row" data-group="mode">
              <button type="button" class="seg-btn ${mode === 'sprint' ? 'active' : ''}" data-mode="sprint">Спринт 2.5 км</button>
              <button type="button" class="seg-btn ${mode === 'endless' ? 'active' : ''}" data-mode="endless">Бесконечный</button>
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
            <h1 id="result-heading" style="font-size:30px">Финиш</h1>
            <p class="title-sub" id="result-sub"></p>
          </div>

          <div class="stats-grid" id="result-stats"></div>

          <div class="action-row">
            <button type="button" class="btn-primary" id="btn-result-restart">Новый заезд [R]</button>
            <button type="button" class="btn-secondary" id="btn-result-menu">Настройки</button>
          </div>
        </div>
      </div>
    `;

    // Bind cached DOM nodes
    this.hudLayer = this.root.querySelector('#hud-layer')!;
    this.timerEl = this.root.querySelector('#hud-timer')!;
    this.splitEl = this.root.querySelector('#hud-split')!;
    this.distEl = this.root.querySelector('#hud-dist')!;
    this.progressFillEl = this.root.querySelector('#hud-progress-fill')!;
    this.progressTrackEl = this.root.querySelector('#hud-progress-track')!;
    this.speedEl = this.root.querySelector('#hud-speed')!;
    this.surfaceEl = this.root.querySelector('#hud-surface')!;
    this.weatherChipLabelEl = this.root.querySelector('#hud-weather-label')!;
    this.alertEl = this.root.querySelector('#hud-alert')!;
    this.alertTitleEl = this.root.querySelector('#hud-alert-title')!;
    this.alertComboEl = this.root.querySelector('#hud-alert-combo')!;

    this.menuOverlay = this.root.querySelector('#overlay-menu')!;
    this.menuPbEl = this.root.querySelector('#menu-pb')!;
    this.pauseOverlay = this.root.querySelector('#overlay-pause')!;
    this.resultOverlay = this.root.querySelector('#overlay-result')!;
    this.resultHeadingEl = this.root.querySelector('#result-heading')!;
    this.resultSubEl = this.root.querySelector('#result-sub')!;
    this.resultStatsEl = this.root.querySelector('#result-stats')!;

    this.focalValEl = this.root.querySelector('#val-focal')!;
    this.distValEl = this.root.querySelector('#val-dist')!;
    this.bloomValEl = this.root.querySelector('#val-bloom')!;
    this.grainValEl = this.root.querySelector('#val-grain')!;
    this.volValEl = this.root.querySelector('#val-vol')!;
    this.gogglesToggleEl = this.root.querySelector('#toggle-goggles')!;

    // Event wiring
    this.root.querySelector('#btn-hud-weather')!.addEventListener('click', () => {
      this.callbacks.onCycleWeather();
    });
    this.root.querySelector('#btn-hud-pause')!.addEventListener('click', () => {
      this.callbacks.onTogglePause();
    });

    let selectedMode: GameMode = mode;
    this.root.querySelector('#btn-start')!.addEventListener('click', () => {
      this.callbacks.onStartRun(selectedMode);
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

    // Mode segmented buttons
    this.root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.mode as GameMode;
        selectedMode = nextMode;
        this.syncModeButtons(nextMode);
        this.callbacks.onSelectMode(nextMode);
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

    // Quality segmented buttons (High / Medium)
    this.root.querySelectorAll<HTMLButtonElement>('[data-quality]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.dataset.quality as 'high' | 'medium';
        this.root.querySelectorAll<HTMLButtonElement>('[data-quality]').forEach((b) => {
          b.classList.toggle('active', b.dataset.quality === q);
        });
        this.callbacks.onSettingsChange({ quality: q });
      });
    });

    // Live Optics & Audio Sliders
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

    const volSlider = this.root.querySelector('#slider-vol') as HTMLInputElement;
    volSlider.addEventListener('input', () => {
      const pct = Number(volSlider.value);
      this.volValEl.textContent = `${pct}%`;
      this.callbacks.onSettingsChange({ volume: pct / 100 });
    });

    let gogglesOn = settings.gogglesEnabled;
    this.root.querySelector('#row-goggles')!.addEventListener('click', () => {
      gogglesOn = !gogglesOn;
      this.gogglesToggleEl.classList.toggle('on', gogglesOn);
      this.callbacks.onSettingsChange({ gogglesEnabled: gogglesOn });
    });
  }

  public syncModeButtons(mode: GameMode): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    this.progressTrackEl.style.display = mode === 'sprint' ? 'block' : 'none';
  }

  public syncWeatherUI(weather: WeatherPresetId): void {
    this.weatherChipLabelEl.textContent = WEATHER_PRESETS[weather].label;
    this.root.querySelectorAll<HTMLButtonElement>('[data-weather]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.weather === weather);
    });
  }

  public setState(
    state: GameState,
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

    if (bestSprintSec !== null) {
      this.menuPbEl.style.display = 'block';
      this.menuPbEl.textContent = `Лучший спринт 2.5 км: ${formatTime(bestSprintSec)} (Ghost активен)`;
    } else {
      this.menuPbEl.style.display = 'none';
    }

    if (resultData && (state === 'finished' || state === 'crashed')) {
      const t = resultData.telemetry;
      if (resultData.crashed) {
        this.resultHeadingEl.textContent = 'Столкновение';
        this.resultSubEl.textContent =
          resultData.mode === 'sprint'
            ? `Сход на отметке ${Math.round(t.distanceM)} м. Нажмите R для мгновенного рестарта.`
            : `Дистанция ${Math.round(t.distanceM)} м. Нажмите R для нового спуска.`;
      } else {
        this.resultHeadingEl.textContent = resultData.newRecord
          ? 'Новый рекорд трассы'
          : 'Финиш — 2.5 км';
        this.resultSubEl.textContent = resultData.newRecord
          ? 'Запись вашего Ghost-призрака обновлена в localStorage.'
          : bestSprintSec !== null
            ? `Лучшее время: ${formatTime(bestSprintSec)}`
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

    // Live Ghost split delta in Sprint mode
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
      const pct = Math.min(100, (t.distanceM / t.targetDistanceM) * 100);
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
      : t.brakeIntensity > 0.35
        ? 'ХОККЕЙ-СТОП'
        : t.groomFactor > 0.55
          ? 'ВЕЛЬВЕТ'
          : 'ПУХЛЯК';
    if (surfaceStr !== this.lastSurfaceText) {
      this.surfaceEl.textContent = surfaceStr;
      this.lastSurfaceText = surfaceStr;
    }
  }
}
