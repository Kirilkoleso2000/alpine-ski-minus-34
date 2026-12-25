export const TIMES = ['frost34', 'alpenglow', 'evening', 'night'] as const;
export const WEATHER = ['clear', 'snowfall', 'heavy_snow', 'blizzard'] as const;
export type TimeOfDay = typeof TIMES[number];
export type WeatherPresetId = typeof WEATHER[number];
export type Language = 'en' | 'ru';

export type TrackId =
  | 'alpenglow_ridge'
  | 'night_piste'
  | 'north_timber'
  | 'backcountry_endless';

export type GameMode = 'sprint' | 'endless';

export type GameState = 'menu' | 'playing' | 'paused' | 'finished' | 'crashed';

export type GraphicsQuality = 'ultra' | 'high' | 'performance';

export interface GameSettings {
  focalMm: number; // 15 .. 20 mm (default 18mm -> widens dynamically to 14.5mm in tuck/speed)
  distortion: number; // 0 .. 1 (GoPro Brown-Conrady barrel distortion strength)
  bloom: number; // 0 .. 1 (selective HDR bloom multiplier)
  filmGrain: number; // 0 .. 1 (dynamic cinema film grain strength)
  volume: number; // 0 .. 1 master Web Audio gain
  gogglesEnabled: boolean;
  visorSnow: number; // 0 .. 2; zero keeps the goggle frame without snow or frost
  quality: GraphicsQuality; // Ultra / High / Performance
  drsEnabled: boolean; // Adaptive effects and resolution targeting 60 FPS
  showPerfStats: boolean; // In-run FPS counter
  headlamp: number; // 0 .. 2, brightness relative to the evening / night preset
  language: Language;
  touchSensitivity: number; // 0.6 .. 1.6 mobile one-finger carving sensitivity
  timeOfDay: TimeOfDay;
  weather: WeatherPresetId;
}

export interface RunTelemetry {
  speedKmh: number;
  maxSpeedKmh: number;
  elapsedSec: number;
  distanceM: number;
  targetDistanceM: number;
  comboCount: number;
  comboTimer: number;
  nearMissTotal: number;
  airtimeSec: number;
  isAirborne: boolean;
  groomFactor: number; // 1 = corduroy, 0 = deep powder
  iceFactor: number; // 0..1 glazed alpine ice sheet
  carveIntensity: number; // 0..1
  brakeIntensity: number; // 0..1
  ghostDeltaSec: number | null; // negative = ahead of ghost
  bestSprintSec: number | null;
}

export interface ObstacleCollider {
  id: number;
  kind: 'tree' | 'rock' | 'lamp' | 'chalet' | 'cannon';
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  nearMissed: boolean;
}

export interface KickerFeature {
  id: number;
  x: number;
  z: number; // center Z of kicker
  length: number;
  width: number;
  height: number;
  yaw: number;
}

export interface StreetLampPosition {
  x: number;
  y: number; // bulb world Y (~9.8m above snow)
  z: number;
  intensity: number;
}

export const SPRINT_DISTANCE_M = 2500;
export const SPRINT_SEED = 34025;
export const NEAR_MISS_SPEED_KMH = 55;
export const NEAR_MISS_DISTANCE_M = 1.6;
export const MAX_ACTIVE_LAMPS = 12;
