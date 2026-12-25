import { GameMode, SPRINT_DISTANCE_M, TimeOfDay, TrackId } from '../core/types';

export interface TrackConfig {
  id: TrackId;
  name: string;
  subtitle: string;
  mode: GameMode;
  targetDistanceM: number;
  seed: number;
  difficulty: number; // 1..5 route rating, reflected by turn rhythm and terrain features
  turnAmplitude: number; // Additional short-radius S-turn component in meters
  turnFrequency: number; // Short-turn frequency in radians per meter
  defaultTime: TimeOfDay;
  badge: string;
  groomBaseWidth: number; // Half-width in metres, also used for roadside objects
  curveAmp: number;
  slopeSteepness: number; // Base vertical drop per meter
  kickerChance: number; // 0..1 per 110m chunk
  gladeTreeCount: number; // Near-piste slalom/Near-Miss trees per 48m chunk
  rockDensity: number; // Multiplier for alpine boulders
  iceAmount: number; // 0..1 wind-scoured glazed ice patches
  hasStreetLamps: boolean; // Tall illuminated floodlight masts lining piste
  hasChalets: boolean;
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
    subtitle: 'High sunset ridge, fast carving arcs, a run of wooden kickers and a wide finish.',
    badge: '2.5 KM · SUNSET',
    mode: 'sprint',
    targetDistanceM: SPRINT_DISTANCE_M,
    seed: 34025,
    difficulty: 2,
    turnAmplitude: 5.4,
    turnFrequency: 0.023,
    defaultTime: 'alpenglow',
    groomBaseWidth: 21.2,
    curveAmp: 1.0,
    slopeSteepness: 0.32,
    kickerChance: 0.82,
    gladeTreeCount: 4,
    rockDensity: 0.85,
    iceAmount: 0.14,
    hasStreetLamps: false,
    hasChalets: true,
    hasSnowCannons: true,
    dynamicBiomes: false,
  },
  night_piste: {
    id: 'night_piste',
    name: 'NIGHT PISTE // FLOODLIGHTS',
    subtitle: 'Floodlit night run with light masts, warm chalet glow and cones cutting through the haze.',
    badge: '2.5 KM · FLOODLIGHTS',
    mode: 'sprint',
    targetDistanceM: SPRINT_DISTANCE_M,
    seed: 88210,
    difficulty: 3,
    turnAmplitude: 6.8,
    turnFrequency: 0.026,
    defaultTime: 'night',
    groomBaseWidth: 20.5,
    curveAmp: 0.92,
    slopeSteepness: 0.31,
    kickerChance: 0.68,
    gladeTreeCount: 5,
    rockDensity: 0.75,
    iceAmount: 0.28,
    hasStreetLamps: true,
    hasChalets: true,
    hasSnowCannons: true,
    dynamicBiomes: false,
  },
  north_timber: {
    id: 'north_timber',
    name: 'NORTH −34° TIMBER',
    subtitle: 'Dense northern forest, narrow glades for Near-Miss combos, wind-scoured ice and diamond dust.',
    badge: '2.5 KM · −34°',
    mode: 'sprint',
    targetDistanceM: SPRINT_DISTANCE_M,
    seed: 64193,
    difficulty: 5,
    turnAmplitude: 9.2,
    turnFrequency: 0.029,
    defaultTime: 'frost34',
    groomBaseWidth: 18.2,
    curveAmp: 1.15,
    slopeSteepness: 0.335,
    kickerChance: 0.56,
    gladeTreeCount: 11,
    rockDensity: 1.15,
    iceAmount: 0.66,
    hasStreetLamps: false,
    hasChalets: true,
    hasSnowCannons: false,
    dynamicBiomes: false,
  },
  backcountry_endless: {
    id: 'backcountry_endless',
    name: 'BACKCOUNTRY ENDLESS',
    subtitle: 'Endless freeride with shifting biomes (forest, couloirs, powder, kickers) and changing light [L].',
    badge: '∞ · FREERIDE',
    mode: 'endless',
    targetDistanceM: 0,
    seed: 91504,
    difficulty: 4,
    turnAmplitude: 8.0,
    turnFrequency: 0.025,
    defaultTime: 'alpenglow',
    groomBaseWidth: 20.0,
    curveAmp: 1.08,
    slopeSteepness: 0.325,
    kickerChance: 0.72,
    gladeTreeCount: 7,
    rockDensity: 1.1,
    iceAmount: 0.32,
    hasStreetLamps: false,
    hasChalets: true,
    hasSnowCannons: true,
    dynamicBiomes: true,
  },
};
