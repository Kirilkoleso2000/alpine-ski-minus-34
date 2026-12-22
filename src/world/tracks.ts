import { GameMode, SPRINT_DISTANCE_M, TrackId, WeatherPresetId } from '../core/types';

export interface TrackConfig {
  id: TrackId;
  name: string;
  subtitle: string;
  badge: string;
  mode: GameMode;
  targetDistanceM: number;
  seed: number;
  difficulty: number; // 1..5 route rating, reflected by turn rhythm and terrain features
  turnAmplitude: number; // Additional short-radius S-turn component in meters
  turnFrequency: number; // Short-turn frequency in radians per meter
  defaultWeather: WeatherPresetId;
  groomBaseWidth: number;
  curveAmp: number;
  slopeSteepness: number; // Base vertical drop per meter
  kickerChance: number; // 0..1 per 110m chunk
  gladeTreeCount: number; // Near-piste slalom/Near-Miss trees per 48m chunk
  rockDensity: number; // Multiplier for alpine boulders
  iceAmount: number; // 0..1 wind-scoured glazed ice patches
  hasStreetLamps: boolean; // Tall illuminated floodlight masts lining piste
  hasChalets: boolean;
  hasSafetyNets: boolean;
  hasSnowCannons: boolean;
  dynamicBiomes: boolean; // Endless backcountry biome transitions
}

export const TRACK_ORDER: TrackId[] = [
  'alpenglow_ridge',
  'night_piste',
  'north_timber',
  'backcountry_endless',
];

export const TRACK_CONFIGS: Record<TrackId, TrackConfig> = {
  alpenglow_ridge: {
    id: 'alpenglow_ridge',
    name: 'ALPENGLOW RIDGE',
    subtitle: 'Высокий закатный хребет, скоростные дуги, серия деревянных трамплинов и широкий финиш.',
    badge: '2.5 КМ · ЗАКАТ',
    mode: 'sprint',
    targetDistanceM: SPRINT_DISTANCE_M,
    seed: 34025,
    difficulty: 2,
    turnAmplitude: 4.2,
    turnFrequency: 0.018,
    defaultWeather: 'alpenglow',
    groomBaseWidth: 13.8,
    curveAmp: 1.0,
    slopeSteepness: 0.32,
    kickerChance: 0.78,
    gladeTreeCount: 4,
    rockDensity: 0.85,
    iceAmount: 0.14,
    hasStreetLamps: false,
    hasChalets: true,
    hasSafetyNets: true,
    hasSnowCannons: true,
    dynamicBiomes: false,
  },
  night_piste: {
    id: 'night_piste',
    name: 'NIGHT PISTE // ФОНАРИ',
    subtitle: 'Освещённая ночная трасса с мачтами прожекторов, тёплым светом шале и конусами в дымке.',
    badge: '2.5 КМ · ФОНАРИ',
    mode: 'sprint',
    targetDistanceM: SPRINT_DISTANCE_M,
    seed: 88210,
    difficulty: 3,
    turnAmplitude: 5.4,
    turnFrequency: 0.021,
    defaultWeather: 'night',
    groomBaseWidth: 13.2,
    curveAmp: 0.92,
    slopeSteepness: 0.31,
    kickerChance: 0.60,
    gladeTreeCount: 5,
    rockDensity: 0.75,
    iceAmount: 0.28,
    hasStreetLamps: true,
    hasChalets: true,
    hasSafetyNets: true,
    hasSnowCannons: true,
    dynamicBiomes: false,
  },
  north_timber: {
    id: 'north_timber',
    name: 'NORTH −34° TIMBER',
    subtitle: 'Густой северный лес, узкие просеки для комбо Near-Miss, ледяной наст и алмазная пыль.',
    badge: '2.5 КМ · −34°',
    mode: 'sprint',
    targetDistanceM: SPRINT_DISTANCE_M,
    seed: 64193,
    difficulty: 5,
    turnAmplitude: 8.2,
    turnFrequency: 0.024,
    defaultWeather: 'frost34',
    groomBaseWidth: 10.6,
    curveAmp: 1.15,
    slopeSteepness: 0.335,
    kickerChance: 0.48,
    gladeTreeCount: 11,
    rockDensity: 1.15,
    iceAmount: 0.66,
    hasStreetLamps: false,
    hasChalets: true,
    hasSafetyNets: false,
    hasSnowCannons: false,
    dynamicBiomes: false,
  },
  backcountry_endless: {
    id: 'backcountry_endless',
    name: 'BACKCOUNTRY ENDLESS',
    subtitle: 'Бесконечный фрирайд со сменой биомов (лес, кулуары, пухляк, трамплины) и сменой света [L].',
    badge: '∞ · ФРИРАЙД',
    mode: 'endless',
    targetDistanceM: 0,
    seed: 91504,
    difficulty: 4,
    turnAmplitude: 6.8,
    turnFrequency: 0.020,
    defaultWeather: 'alpenglow',
    groomBaseWidth: 12.6,
    curveAmp: 1.08,
    slopeSteepness: 0.325,
    kickerChance: 0.66,
    gladeTreeCount: 7,
    rockDensity: 1.1,
    iceAmount: 0.32,
    hasStreetLamps: false,
    hasChalets: true,
    hasSafetyNets: true,
    hasSnowCannons: true,
    dynamicBiomes: true,
  },
};
