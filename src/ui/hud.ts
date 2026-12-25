import {
  GameMode, GameSettings, GameState, GraphicsQuality, Language, RunTelemetry, TIMES, TimeOfDay,
  TrackId, WEATHER, WeatherPresetId,
} from '../core/types';
import { TRACK_CONFIGS, TRACK_ORDER } from '../world/tracks';
import { QUALITY_LABELS, TEXT, TIME_LABELS, TRACKS, TextKey, WEATHER_LABELS } from './strings';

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

interface ResultData {
  crashed: boolean;
  newRecord: boolean;
  mode: GameMode;
  telemetry: RunTelemetry;
}

const QUALITY = ['performance', 'high', 'ultra'] as const;
const SLIDERS = [
  { key: 'headlamp', id: 'headlamp', label: 'lamp', min: 0, max: 200, step: 5 },
  { key: 'visorSnow', id: 'visor-snow', label: 'visor', min: 0, max: 200, step: 1 },
  { key: 'volume', id: 'vol', label: 'volume', min: 0, max: 100, step: 1 },
  { key: 'focalMm', id: 'focal', label: 'focal', min: 15, max: 20, step: 0.5 },
  { key: 'distortion', id: 'dist', label: 'distortion', min: 0, max: 100, step: 1 },
  { key: 'bloom', id: 'bloom', label: 'bloom', min: 0, max: 100, step: 1 },
  { key: 'filmGrain', id: 'grain', label: 'grain', min: 0, max: 100, step: 1 },
  { key: 'touchSensitivity', id: 'sens', label: 'sensitivity', min: 60, max: 160, step: 5 },
] as const;
const TOGGLES = [
  { key: 'gogglesEnabled', id: 'goggles', label: 'goggles' },
  { key: 'drsEnabled', id: 'drs', label: 'drs' },
  { key: 'showPerfStats', id: 'perf', label: 'fps' },
] as const;

function formatTime(sec: number): string {
  const hundredths = Math.floor(Math.max(0, sec) * 100);
  const mm = String(Math.floor(hundredths / 6000)).padStart(2, '0');
  const ss = String(Math.floor(hundredths / 100) % 60).padStart(2, '0');
  return `${mm}:${ss}.${String(hundredths % 100).padStart(2, '0')}`;
}

function pressed(active: boolean): string {
  return `aria-pressed="${active}"`;
}

function setShown(el: HTMLElement, shown: boolean): void {
  el.classList.toggle('hidden', !shown);
  el.hidden = !shown;
}

export class AlpineHud {
  private state: GameState = 'menu';
  private bestTime: number | null = null;
  private result?: ResultData;
  private fps = 60;
  private alertTimeout = 0;
  private gestureTimeout = 0;
  private gestureHintShownOnce = false;

  private layer!: HTMLElement;
  private menuOverlay!: HTMLElement;
  private pauseOverlay!: HTMLElement;
  private resultOverlay!: HTMLElement;
  private trackTag!: HTMLElement;
  private trackDescription!: HTMLElement;
  private trackBest!: HTMLElement;
  private timer!: HTMLElement;
  private split!: HTMLElement;
  private distance!: HTMLElement;
  private progressTrack!: HTMLElement;
  private progressFill!: HTMLElement;
  private speed!: HTMLElement;
  private surface!: HTMLElement;
  private fpsEl!: HTMLElement;
  private weatherChip!: HTMLElement;
  private alert!: HTMLElement;
  private alertCombo!: HTMLElement;
  private gestureHint!: HTMLElement;
  private lastTimer = '';
  private lastSpeed = -1;
  private lastDistance = -1;
  private lastSurface: TextKey | '' = '';

  constructor(
    private readonly root: HTMLElement,
    private readonly settings: GameSettings,
    private selectedTrack: TrackId,
    private readonly isTouch: boolean,
    private trackBestTimes: Record<TrackId, number | null>,
    private readonly callbacks: HudCallbacks,
  ) {
    this.root.classList.toggle('touch-mode', isTouch);
    this.render();
    this.root.addEventListener('click', this.onClick);
    this.root.addEventListener('input', this.onInput);
  }

  private get lang(): Language { return this.settings.language; }
  private get t(): typeof TEXT.en { return TEXT[this.lang]; }

  private el<E extends HTMLElement = HTMLElement>(id: string): E {
    return this.root.querySelector<E>(`#${id}`)!;
  }

  private languageButtons(scope: string): string {
    return `<div class="language-switch" role="group" aria-label="${this.t.language}">
      <button type="button" id="${scope}-lang-en" data-language="en" lang="en" aria-label="English" ${pressed(this.lang === 'en')}>EN</button>
      <button type="button" id="${scope}-lang-ru" data-language="ru" lang="ru" aria-label="Русский" ${pressed(this.lang === 'ru')}>RU</button>
    </div>`;
  }

  private segments<T extends string>(name: string, legend: string, keys: readonly T[], labels: Record<T, string>, selected: T): string {
    return `<div class="seg-group">
      <div class="seg-label" aria-hidden="true">${legend}</div>
      <div class="seg-row" data-group="${name}" role="group" aria-label="${legend}">
        ${keys.map((key) => `<button type="button" class="seg-btn" data-${name}="${key}" ${pressed(key === selected)}>${labels[key]}</button>`).join('')}
      </div>
    </div>`;
  }

  private conditions(): string {
    return `<div class="conditions">
      ${this.segments('time', this.t.light, TIMES, TIME_LABELS[this.lang], this.settings.timeOfDay)}
      ${this.segments('weather', this.t.weather, WEATHER, WEATHER_LABELS[this.lang], this.settings.weather)}
    </div>`;
  }

  private trackCards(): string {
    return `<div class="track-list" role="group" aria-label="${this.t.tracks}">${TRACK_ORDER.map((id, i) => {
      const track = TRACKS[this.lang][id];
      return `<button type="button" class="track-card" data-track="${id}" ${pressed(id === this.selectedTrack)}>
        <span class="track-index tabular" aria-hidden="true">0${i + 1}</span>
        <span class="track-name">${track.name}</span>
        <span class="track-badge">${track.badge} · ${TRACK_CONFIGS[id].difficulty}/5</span>
      </button>`;
    }).join('')}</div>`;
  }

  private settingsPanel(scope: 'menu' | 'pause'): string {
    const sliders = SLIDERS.filter(({ key }) => this.isTouch || key !== 'touchSensitivity').map((slider) => {
      const id = `${scope === 'menu' ? 'menu-' : ''}slider-${slider.id}`;
      const value = slider.key === 'focalMm' ? this.settings[slider.key] : Math.round(this.settings[slider.key] * 100);
      return `<div class="setting-row ${slider.key === 'headlamp' ? 'setting-headlamp' : ''}">
        <div class="setting-head">
          <label for="${id}">${this.t[slider.label]}</label>
          <output class="setting-val tabular" data-value="${slider.key}">${this.sliderText(slider.key, value)}</output>
        </div>
        <input id="${id}" type="range" min="${slider.min}" max="${slider.max}" step="${slider.step}" value="${value}" data-slider="${slider.key}"${slider.key === 'headlamp' ? ` aria-describedby="${scope}-lamp-hint"` : ''}>
        ${slider.key === 'headlamp' ? `<small class="setting-hint" id="${scope}-lamp-hint">${this.t.lampHint}</small>` : ''}
      </div>`;
    });
    return `<div class="settings-content">
      ${this.segments('quality', this.t.quality, QUALITY, QUALITY_LABELS[this.lang], this.settings.quality)}
      <div class="optics-grid">${sliders.join('')}</div>
      <div class="toggles-stack">${TOGGLES.map(({ id, key, label }) => `<button type="button" class="toggle-row" id="${scope === 'menu' ? 'menu-' : ''}row-${id}" role="switch" aria-checked="${this.settings[key]}" data-toggle="${key}">
        <span>${this.t[label]}</span><span class="toggle-switch" aria-hidden="true"></span>
      </button>`).join('')}</div>
    </div>`;
  }

  private sliderText(key: typeof SLIDERS[number]['key'], value: number): string {
    if (key !== 'focalMm') return `${value}%`;
    const decimal = value.toFixed(1);
    return `${this.lang === 'ru' ? decimal.replace('.', ',') : decimal} ${this.t.mm}`;
  }

  private controls(): string {
    const t = this.t;
    return this.isTouch
      ? `<span><kbd>↔</kbd> ${t.swipe}</span><span><kbd>↑</kbd> ${t.hold}</span><span><kbd>↓</kbd> ${t.stop}</span>`
      : `<span><kbd>A</kbd><kbd>D</kbd> ${t.carve}</span><span><kbd>W</kbd> ${t.tuck}</span><span><kbd>S</kbd> ${t.stop}</span><span><kbd>Space</kbd> ${t.jump}</span><span><kbd>R</kbd> ${t.restart}</span>`;
  }

  private render(): void {
    const t = this.t;
    const shortNames = Object.fromEntries(TRACK_ORDER.map((id) => [id, TRACKS[this.lang][id].short])) as Record<TrackId, string>;
    document.documentElement.lang = this.lang;
    this.root.innerHTML = `
      <div class="hud-layer" id="hud-layer">
        <div class="hud-top">
          <div class="hud-timing">
            <div class="hud-track-tag" id="hud-track-tag"></div>
            <div class="hud-timer-row">
              <div class="hud-timer tabular" id="hud-timer">00:00.00</div>
              <div class="hud-split tabular" id="hud-split" hidden></div>
            </div>
            <div class="hud-dist-row tabular" id="hud-dist"></div>
            <div class="hud-progress-track" id="hud-progress-track"><div class="hud-progress-fill" id="hud-progress-fill"></div></div>
          </div>
          <div class="hud-perf tabular" id="hud-perf"></div>
          <div class="hud-controls-top ui-interactive">
            <button class="hud-chip-btn hud-desktop-only" id="btn-hud-weather" type="button" data-action="weather">
              <span id="hud-weather-label"></span><span class="hud-chip-key">L</span>
            </button>
            <button class="hud-chip-btn hud-desktop-only" id="btn-hud-pause-desktop" type="button" data-action="pause">
              ${t.pauseButton}<span class="hud-chip-key">Esc</span>
            </button>
            <button class="hud-pause-icon hud-mobile-only" id="btn-hud-pause-mobile" type="button" data-action="pause" aria-label="${t.pauseButton}">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="3.5" height="10" rx="1"/><rect x="9.5" y="3" width="3.5" height="10" rx="1"/></svg>
            </button>
          </div>
        </div>
        <div class="hud-alert" id="hud-alert">
          <span class="hud-alert-title">${t.boost}</span><span class="hud-alert-combo tabular" id="hud-alert-combo"></span>
        </div>
        <div class="gesture-hint hidden" id="touch-gesture-hint">
          <div class="gesture-hint-row"><span>↔</span> ${t.swipe}</div>
          <div class="gesture-hint-row"><span>↑</span> ${t.hold} · <span>↓</span> ${t.stop}</div>
          <div class="gesture-hint-row">${t.flick}</div>
        </div>
        <div class="hud-bottom">
          <div class="hud-speed-block">
            <div class="hud-speed-row"><div class="hud-speed-val tabular" id="hud-speed">0</div><div class="hud-speed-unit">${t.kmh}</div></div>
            <div class="hud-surface-tag" id="hud-surface">${t.velvet}</div>
          </div>
          <div class="hud-hints hud-desktop-only">${this.controls()}</div>
        </div>
      </div>

      <div class="overlay-backdrop" id="overlay-menu">
        <section class="panel panel-menu ui-interactive" aria-labelledby="menu-heading">
          <header class="panel-header">
            <svg class="piste-mark" width="34" height="25" viewBox="0 0 34 25" fill="none" aria-hidden="true">
              <path d="M1 22 12 3l8 14 4-7 8 12H1Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
              <path d="m8.5 9 3.5 2.5L15.5 9" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
            </svg>
            ${this.languageButtons('menu')}
            <h1 id="menu-heading">Alpine Ski <span>−34°</span></h1>
          </header>
          <div class="panel-scroll">
            <div class="seg-label" aria-hidden="true">${t.tracks}</div>
            ${this.trackCards()}
            <div class="track-preview"><p id="track-description"></p><span class="track-pb tabular" id="track-pb"></span></div>
            ${this.conditions()}
            <details class="settings-disclosure" id="menu-settings">
              <summary id="menu-settings-toggle">${t.settings}</summary>
              ${this.settingsPanel('menu')}
            </details>
          </div>
          <footer class="panel-footer">
            <button type="button" class="btn-primary start-btn" id="btn-start" data-action="start"><span>${t.start}</span><span aria-hidden="true">↘</span></button>
            <div class="controls-summary">${this.controls()}</div>
          </footer>
        </section>
      </div>

      <div class="overlay-backdrop" id="overlay-pause">
        <section class="panel panel-pause ui-interactive" aria-labelledby="pause-heading">
          <header class="panel-header">
            <h2 id="pause-heading">${t.pause}</h2>${this.languageButtons('pause')}
          </header>
          <div class="panel-scroll">
            ${this.conditions()}
            ${this.settingsPanel('pause')}
            ${this.segments('pause-track', t.changeTrack, TRACK_ORDER, shortNames, this.selectedTrack)}
          </div>
          <footer class="panel-footer action-row">
            <button type="button" class="btn-primary" id="btn-resume" data-action="resume">${t.resume}</button>
            <button type="button" class="btn-secondary" id="btn-pause-restart" data-action="restart">${t.restart}</button>
            <button type="button" class="btn-secondary" id="btn-pause-menu" data-action="menu">${t.menu}</button>
          </footer>
        </section>
      </div>

      <div class="overlay-backdrop" id="overlay-result">
        <section class="panel panel-result ui-interactive" aria-labelledby="result-heading">
          <header class="panel-header">
            <h2 id="result-heading">${t.finish}</h2>${this.languageButtons('result')}
          </header>
          <div class="panel-scroll">
            <p class="result-track" id="result-track"></p>
            <div class="stats-grid" id="result-stats"></div>
            <p class="result-note" id="result-sub"></p>
          </div>
          <footer class="panel-footer action-row">
            <button type="button" class="btn-primary" id="btn-result-restart" data-action="restart">${t.newRun}</button>
            <button type="button" class="btn-secondary" id="btn-result-menu" data-action="menu">${t.menu}</button>
          </footer>
        </section>
      </div>`;

    this.layer = this.el('hud-layer');
    this.menuOverlay = this.el('overlay-menu');
    this.pauseOverlay = this.el('overlay-pause');
    this.resultOverlay = this.el('overlay-result');
    this.trackTag = this.el('hud-track-tag');
    this.trackDescription = this.el('track-description');
    this.trackBest = this.el('track-pb');
    this.timer = this.el('hud-timer');
    this.split = this.el('hud-split');
    this.distance = this.el('hud-dist');
    this.progressTrack = this.el('hud-progress-track');
    this.progressFill = this.el('hud-progress-fill');
    this.speed = this.el('hud-speed');
    this.surface = this.el('hud-surface');
    this.fpsEl = this.el('hud-perf');
    this.weatherChip = this.el('hud-weather-label');
    this.alert = this.el('hud-alert');
    this.alertCombo = this.el('hud-alert-combo');
    this.gestureHint = this.el('touch-gesture-hint');
    this.lastTimer = '';
    this.lastSpeed = this.lastDistance = -1;
    this.lastSurface = '';
    this.syncTrackUI(this.selectedTrack);
    this.syncWeatherUI(this.settings.weather);
    this.updatePerfStats(this.fps, this.settings.showPerfStats);
    this.showState();
  }

  private readonly onClick = (event: MouseEvent): void => {
    const button = (event.target as Element | null)?.closest('button');
    if (!button) return;
    const data = button.dataset;
    if (data.language) {
      if (data.language !== this.lang) this.callbacks.onSettingsChange({ language: data.language as Language });
    } else if (data.track) {
      this.callbacks.onSelectTrack(data.track as TrackId);
    } else if (data.pauseTrack) {
      this.callbacks.onStartRun(data.pauseTrack as TrackId);
    } else if (data.time) {
      this.callbacks.onSelectTime(data.time as TimeOfDay);
    } else if (data.weather) {
      this.callbacks.onSelectWeather(data.weather as WeatherPresetId);
    } else if (data.quality) {
      this.callbacks.onSettingsChange({ quality: data.quality as GraphicsQuality });
    } else if (data.toggle) {
      const key = TOGGLES.find((toggle) => toggle.key === data.toggle)?.key;
      if (key) this.callbacks.onSettingsChange({ [key]: !this.settings[key] });
    } else {
      switch (data.action) {
        case 'start': this.callbacks.onStartRun(this.selectedTrack); break;
        case 'resume': this.callbacks.onResume(); break;
        case 'restart': this.callbacks.onRestart(); break;
        case 'menu': this.callbacks.onReturnToMenu(); break;
        case 'pause': this.callbacks.onTogglePause(); break;
        case 'weather': this.callbacks.onCycleWeather(); break;
      }
    }
  };

  private readonly onInput = (event: Event): void => {
    if (!(event.target instanceof HTMLInputElement)) return;
    const key = SLIDERS.find((range) => range.key === (event.target as HTMLInputElement).dataset.slider)?.key;
    if (!key) return;
    const value = event.target.valueAsNumber;
    this.callbacks.onSettingsChange({ [key]: key === 'focalMm' ? value : value / 100 });
  };

  private syncPressed(attribute: string, value: string): void {
    this.root.querySelectorAll<HTMLButtonElement>(`[data-${attribute}]`).forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.getAttribute(`data-${attribute}`) === value));
    });
  }

  public syncSettings(patch: Partial<GameSettings>): void {
    if (patch.quality !== undefined) this.syncPressed('quality', patch.quality);
    for (const { key } of TOGGLES) {
      if (patch[key] === undefined) continue;
      this.root.querySelectorAll<HTMLButtonElement>(`[data-toggle="${key}"]`).forEach((btn) => {
        btn.setAttribute('aria-checked', String(this.settings[key]));
      });
    }
    for (const { key } of SLIDERS) {
      if (patch[key] === undefined) continue;
      const value = key === 'focalMm' ? this.settings[key] : Math.round(this.settings[key] * 100);
      this.root.querySelectorAll<HTMLInputElement>(`[data-slider="${key}"]`).forEach((input) => {
        if (input.valueAsNumber !== value) input.value = String(value);
      });
      this.root.querySelectorAll<HTMLOutputElement>(`[data-value="${key}"]`).forEach((output) => {
        output.value = this.sliderText(key, value);
      });
    }
  }

  public syncLanguage(): void {
    const activeId = (document.activeElement as HTMLElement | null)?.id;
    const menuSettingsOpen = this.el<HTMLDetailsElement>('menu-settings').open;
    const scrollPositions = [...this.root.querySelectorAll<HTMLElement>('.panel-scroll')].map((el) => el.scrollTop);
    this.render();
    this.el<HTMLDetailsElement>('menu-settings').open = menuSettingsOpen;
    this.root.querySelectorAll<HTMLElement>('.panel-scroll').forEach((el, i) => { el.scrollTop = scrollPositions[i]; });
    if (activeId) document.getElementById(activeId)?.focus({ preventScroll: true });
  }

  public syncTrackUI(trackId: TrackId): void {
    this.selectedTrack = trackId;
    const track = TRACKS[this.lang][trackId];
    this.trackTag.textContent = track.name;
    this.trackDescription.textContent = track.description;
    this.progressTrack.hidden = TRACK_CONFIGS[trackId].mode !== 'sprint';
    this.lastDistance = -1;
    this.syncPressed('track', trackId);
    this.syncPressed('pause-track', trackId);
    this.updateTrackBest();
  }

  private updateTrackBest(): void {
    const best = this.trackBestTimes[this.selectedTrack];
    this.trackBest.hidden = TRACK_CONFIGS[this.selectedTrack].mode !== 'sprint';
    this.trackBest.classList.toggle('muted', best === null);
    this.trackBest.textContent = best === null ? this.t.noRecord : `${formatTime(best)} · ${this.t.ghost}`;
  }

  public syncTrackBestTimes(trackBestTimes: Record<TrackId, number | null>): void {
    this.trackBestTimes = trackBestTimes;
    this.updateTrackBest();
  }

  public syncWeatherUI(weather: WeatherPresetId): void {
    this.weatherChip.textContent = WEATHER_LABELS[this.lang][weather];
    this.syncPressed('weather', weather);
  }

  public syncTimeUI(time: TimeOfDay): void {
    this.syncPressed('time', time);
  }

  public showFirstRunGestureHint(): void {
    if (!this.isTouch || this.gestureHintShownOnce) return;
    this.gestureHintShownOnce = true;
    this.gestureHint.classList.remove('hidden');
    this.gestureTimeout = window.setTimeout(() => this.dismissGestureHint(), 3200);
  }

  public dismissGestureHint(): void {
    this.gestureHint.classList.add('hidden');
    window.clearTimeout(this.gestureTimeout);
  }

  public updatePerfStats(fps: number, visible: boolean): void {
    this.fps = fps;
    this.fpsEl.hidden = !visible;
    if (visible) {
      const value = `${fps} FPS`;
      if (this.fpsEl.textContent !== value) this.fpsEl.textContent = value;
    }
  }

  public setState(state: GameState, trackId: TrackId, bestTime: number | null, result?: ResultData): void {
    this.state = state;
    this.bestTime = bestTime;
    this.result = result;
    if (trackId !== this.selectedTrack) this.syncTrackUI(trackId);
    this.alert.classList.remove('visible');
    this.showState();
    if (state === 'paused') this.el('btn-resume').focus({ preventScroll: true });
    if (state === 'crashed' || state === 'finished') this.el('btn-result-restart').focus({ preventScroll: true });
  }

  private showState(): void {
    setShown(this.layer, this.state === 'playing');
    setShown(this.menuOverlay, this.state === 'menu');
    setShown(this.pauseOverlay, this.state === 'paused');
    const showResult = this.state === 'finished' || this.state === 'crashed';
    setShown(this.resultOverlay, showResult);
    if (showResult && this.result) this.renderResult(this.result);
  }

  private renderResult(result: ResultData): void {
    const t = this.t;
    const values = result.telemetry;
    this.el('result-heading').textContent = result.crashed ? t.crash : result.newRecord ? t.record : t.finish;
    this.el('result-track').textContent = TRACKS[this.lang][this.selectedTrack].name;
    this.el('result-sub').textContent = result.newRecord ? t.ghostSaved
      : result.mode === 'sprint' && this.bestTime !== null ? `${t.bestTime}: ${formatTime(this.bestTime)}`
        : result.crashed ? '' : t.sprintComplete;
    const stats = [
      [t.time, formatTime(values.elapsedSec)], [t.distance, `${Math.round(values.distanceM)} ${t.metres}`],
      [t.topSpeed, `${Math.round(values.maxSpeedKmh)} ${t.kmh}`], [t.nearMiss, values.nearMissTotal],
    ];
    this.el('result-stats').innerHTML = stats.map(([label, value]) =>
      `<div class="stat-item"><span class="stat-label">${label}</span><span class="stat-value tabular">${value}</span></div>`).join('');
  }

  public showNearMiss(combo: number): void {
    this.alertCombo.textContent = `×${combo}`;
    this.alert.classList.add('visible');
    window.clearTimeout(this.alertTimeout);
    this.alertTimeout = window.setTimeout(() => this.alert.classList.remove('visible'), 1150);
  }

  public updateTelemetry(run: RunTelemetry, mode: GameMode): void {
    const t = this.t;
    const timer = formatTime(run.elapsedSec);
    if (timer !== this.lastTimer) this.timer.textContent = this.lastTimer = timer;

    const delta = mode === 'sprint' ? run.ghostDeltaSec : null;
    this.split.hidden = delta === null;
    if (delta !== null) {
      const ahead = delta <= 0;
      this.split.textContent = `${ahead ? '−' : '+'}${Math.abs(delta).toFixed(2)} ${t.seconds}`;
      this.split.classList.toggle('ahead', ahead);
      this.split.classList.toggle('behind', !ahead);
    }

    const metres = Math.round(run.distanceM);
    if (metres !== this.lastDistance) {
      this.distance.textContent = mode === 'sprint' ? `${metres} / ${run.targetDistanceM} ${t.metres}` : `${metres} ${t.metres}`;
      if (mode === 'sprint') this.progressFill.style.transform = `scaleX(${Math.min(1, metres / run.targetDistanceM)})`;
      this.lastDistance = metres;
    }

    const speed = Math.round(run.speedKmh);
    if (speed !== this.lastSpeed) {
      this.speed.textContent = String(speed);
      this.speed.classList.toggle('fast', run.speedKmh >= 105);
      this.lastSpeed = speed;
    }
    const surface = run.isAirborne ? 'airborne' : run.brakeIntensity > 0.32 ? 'braking'
      : run.iceFactor > 0.35 ? 'ice' : run.groomFactor > 0.55 ? 'velvet' : 'powder';
    if (surface !== this.lastSurface) {
      this.surface.textContent = t[surface];
      this.surface.classList.toggle('ice', surface === 'ice');
      this.lastSurface = surface;
    }
  }

  public dispose(): void {
    this.root.removeEventListener('click', this.onClick);
    this.root.removeEventListener('input', this.onInput);
    window.clearTimeout(this.alertTimeout);
    window.clearTimeout(this.gestureTimeout);
  }
}
