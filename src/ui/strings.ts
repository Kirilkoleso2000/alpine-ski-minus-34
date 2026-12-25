import { GraphicsQuality, Language, TimeOfDay, TrackId, WeatherPresetId } from '../core/types';

const en = {
  start: 'Start run', pause: 'Paused', pauseButton: 'Pause', resume: 'Resume',
  restart: 'Restart', newRun: 'New run', menu: 'Main menu',
  tracks: 'Track', changeTrack: 'Change track · starts a new run', settings: 'Settings',
  light: 'Time of day', weather: 'Snowfall', language: 'Interface language',
  quality: 'Graphics quality', lamp: 'Headlamp brightness', lampHint: 'Active at evening and night. 0% turns it off.',
  focal: 'Focal length', distortion: 'Distortion', bloom: 'Bloom', grain: 'Film grain',
  visor: 'Visor snow', volume: 'Volume', sensitivity: 'Gesture sensitivity',
  goggles: 'Goggles and visor snow', drs: 'Adaptive quality (DRS)', fps: 'Show FPS',
  record: 'Record', finish: 'Finish', crash: 'Crash', time: 'Time', distance: 'Distance',
  topSpeed: 'Top speed', nearMiss: 'Near misses', noRecord: 'No record', ghost: 'Ghost',
  ghostSaved: 'Your ghost is saved on this device.', bestTime: 'Track best', sprintComplete: 'Sprint complete.',
  airborne: 'AIRBORNE', braking: 'HOCKEY STOP', ice: 'ICE', velvet: 'GROOMED', powder: 'POWDER',
  boost: 'NEAR MISS · BOOST', kmh: 'km/h', mm: 'mm', metres: 'm', seconds: 's',
  carve: 'Carve', tuck: 'Tuck', stop: 'Brake', jump: 'Jump',
  swipe: 'Swipe to carve', hold: 'Hold to tuck', flick: 'Flick up or tap with a second finger to jump',
};

const ru: typeof en = {
  start: 'Начать спуск', pause: 'Пауза', pauseButton: 'Пауза', resume: 'Продолжить',
  restart: 'Заново', newRun: 'Новый спуск', menu: 'Главное меню',
  tracks: 'Трасса', changeTrack: 'Смена трассы · начнётся новый спуск', settings: 'Настройки',
  light: 'Время суток', weather: 'Осадки', language: 'Язык интерфейса',
  quality: 'Качество графики', lamp: 'Яркость фонаря', lampHint: 'Работает вечером и ночью. 0% выключает фонарь.',
  focal: 'Фокусное расстояние', distortion: 'Дисторсия', bloom: 'Свечение', grain: 'Зерно',
  visor: 'Снег на визоре', volume: 'Громкость', sensitivity: 'Чувствительность жестов',
  goggles: 'Маска и снег на визоре', drs: 'Адаптивное качество (DRS)', fps: 'Показывать FPS',
  record: 'Рекорд', finish: 'Финиш', crash: 'Столкновение', time: 'Время', distance: 'Дистанция',
  topSpeed: 'Макс. скорость', nearMiss: 'Опасные сближения', noRecord: 'Нет рекорда', ghost: 'Призрак',
  ghostSaved: 'Призрак заезда сохранён на этом устройстве.', bestTime: 'Лучшее время', sprintComplete: 'Спуск завершён.',
  airborne: 'В ВОЗДУХЕ', braking: 'ТОРМОЖЕНИЕ', ice: 'ЛЁД', velvet: 'ВЕЛЬВЕТ', powder: 'ПУХЛЯК',
  boost: 'ОПАСНОЕ СБЛИЖЕНИЕ · РАЗГОН', kmh: 'км/ч', mm: 'мм', metres: 'м', seconds: 'с',
  carve: 'Поворот', tuck: 'Стойка', stop: 'Тормоз', jump: 'Прыжок',
  swipe: 'Свайп для поворота', hold: 'Удерживай для стойки', flick: 'Свайп вверх или касание вторым пальцем для прыжка',
};

export type TextKey = keyof typeof en;
export const TEXT = { en, ru };
export const TIME_LABELS: Record<Language, Record<TimeOfDay, string>> = {
  en: { frost34: 'Frost −34°', alpenglow: 'Sunset', evening: 'Blue hour', night: 'Night' },
  ru: { frost34: 'Мороз −34°', alpenglow: 'Закат', evening: 'Вечер', night: 'Ночь' },
};
export const WEATHER_LABELS: Record<Language, Record<WeatherPresetId, string>> = {
  en: { clear: 'Clear', snowfall: 'Snow', heavy_snow: 'Heavy snow', blizzard: 'Blizzard' },
  ru: { clear: 'Ясно', snowfall: 'Снег', heavy_snow: 'Сильный снег', blizzard: 'Метель' },
};
export const QUALITY_LABELS: Record<Language, Record<GraphicsQuality, string>> = {
  en: { performance: 'Performance', high: 'High', ultra: 'Ultra' },
  ru: { performance: 'Быстро', high: 'Высокое', ultra: 'Ультра' },
};

interface TrackText {
  name: string;
  short: string;
  description: string;
  badge: string;
}

export const TRACKS: Record<Language, Record<TrackId, TrackText>> = {
  en: {
    alpenglow_ridge: { name: 'Alpenglow Ridge', short: 'Alpenglow', badge: '2.5 km · Ridge', description: 'Fast turns, wooden jumps and a wide finish.' },
    night_piste: { name: 'Night Piste', short: 'Night Piste', badge: '2.5 km · Floodlit', description: 'Floodlights and warm chalet windows along the piste.' },
    north_timber: { name: 'North Timber −34°', short: 'Forest −34°', badge: '2.5 km · Forest', description: 'Tight glades, wind-polished ice and diamond dust.' },
    backcountry_endless: { name: 'Backcountry', short: 'Backcountry ∞', badge: '∞ · Freeride', description: 'An endless run through forests, couloirs and powder bowls.' },
  },
  ru: {
    alpenglow_ridge: { name: 'Закатный хребет', short: 'Хребет', badge: '2,5 км · Хребет', description: 'Скоростные повороты, деревянные трамплины и широкий финиш.' },
    night_piste: { name: 'Ночная трасса', short: 'Ночная трасса', badge: '2,5 км · Фонари', description: 'Трасса с прожекторами и тёплым светом шале.' },
    north_timber: { name: 'Северный лес −34°', short: 'Лес −34°', badge: '2,5 км · Лес', description: 'Узкие просеки, выдутый ветром лёд и алмазная пыль.' },
    backcountry_endless: { name: 'Бэккантри', short: 'Бэккантри ∞', badge: '∞ · Фрирайд', description: 'Бесконечный спуск через лес, кулуары и снежные чаши.' },
  },
};
