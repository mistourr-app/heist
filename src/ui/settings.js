/** Persisted player preferences. Pure storage logic, safe when storage is unavailable. */

export const SETTINGS_KEY = 'casing.settings.v2';
export const LEGACY_SETTINGS_KEY = 'casing.settings.v1';

export const DEFAULT_SETTINGS = Object.freeze({
  theme: 'system',
  reduceMotion: 'system',
  sound: true,
  ambient: true,
  haptics: true,
  volume: 100,
});

export const SETTING_KEYS = Object.freeze(['sound', 'ambient', 'haptics']);

export const LANGUAGES = Object.freeze(['en', 'ru']);

const THEMES = new Set(['system', 'light', 'dark']);
const MOTION = new Set(['system', 'on', 'off']);
const LANGUAGE = new Set(LANGUAGES);

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function normalizeVolume(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return DEFAULT_SETTINGS.volume;
  return Math.max(0, Math.min(100, Math.round(parsed)));
}

function normalizeTheme(value) {
  return THEMES.has(value) ? value : DEFAULT_SETTINGS.theme;
}

function normalizeMotion(value) {
  // `reduced` is the old Sudoku spelling; both mean "force reduced motion".
  if (value === 'reduced') return 'on';
  return MOTION.has(value) ? value : DEFAULT_SETTINGS.reduceMotion;
}

function normalizeLanguage(value) {
  const tag = String(value ?? '').trim().toLowerCase().split(/[-_]/)[0];
  return LANGUAGE.has(tag) ? tag : LANGUAGES[0];
}

export function normalizeSettings(value) {
  const source = value && typeof value === 'object' ? value : {};
  const ambient =
    typeof source.ambient === 'boolean'
      ? source.ambient
      : typeof source.music === 'boolean'
        ? source.music
        : DEFAULT_SETTINGS.ambient;
  const normalized = {
    theme: normalizeTheme(source.theme),
    reduceMotion: normalizeMotion(source.reduceMotion),
    sound:
      typeof source.sound === 'boolean' ? source.sound : DEFAULT_SETTINGS.sound,
    ambient,
    haptics:
      typeof source.haptics === 'boolean'
        ? source.haptics
        : DEFAULT_SETTINGS.haptics,
    volume: normalizeVolume(source.volume ?? DEFAULT_SETTINGS.volume),
  };
  // Language is optional in storage: a missing value means the English
  // default, and older settings records stay byte-identical on rewrite.
  if (source.language !== undefined) {
    normalized.language = normalizeLanguage(source.language);
  }
  return normalized;
}

/**
 * Quiet Grid feedback storage adapter. The core never sees the Casing key or
 * schema; it only calls load()/save(settings).
 *
 * The feedback core speaks `music`, while Casing's schema calls the row
 * `ambient`; this adapter translates the key and merges partial writes so the
 * feedback core cannot drop theme or motion preferences.
 */
export function createSettingsStorage(storage = defaultStorage()) {
  return {
    load() {
      return loadSettings(storage);
    },
    save(settings) {
      const patch = settings && typeof settings === 'object' ? settings : {};
      const next = loadSettings(storage);
      if (typeof patch.sound === 'boolean') next.sound = patch.sound;
      if (typeof patch.ambient === 'boolean') next.ambient = patch.ambient;
      else if (typeof patch.music === 'boolean') next.ambient = patch.music;
      if (typeof patch.haptics === 'boolean') next.haptics = patch.haptics;
      if (patch.volume !== undefined) next.volume = patch.volume;
      if (patch.theme !== undefined) next.theme = patch.theme;
      if (patch.reduceMotion !== undefined) next.reduceMotion = patch.reduceMotion;
      if (patch.language !== undefined) next.language = patch.language;
      saveSettings(next, storage);
    },
  };
}

export function loadSettings(storage = defaultStorage()) {
  if (!storage) return { ...DEFAULT_SETTINGS };
  for (const key of [SETTINGS_KEY, LEGACY_SETTINGS_KEY]) {
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      return normalizeSettings(JSON.parse(raw));
    } catch {
      // Try the next schema; corrupt data falls back to defaults below.
    }
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(settings, storage = defaultStorage()) {
  const normalized = normalizeSettings(settings);
  if (!storage) return normalized;
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(normalized));
  } catch {
    // Storage can be unavailable or full; preferences stay in memory.
  }
  return normalized;
}

export function toggleSetting(settings, key) {
  const normalized = normalizeSettings(settings);
  if (!SETTING_KEYS.includes(key)) return normalized;
  return { ...normalized, [key]: !normalized[key] };
}

export function setVolume(settings, value) {
  return normalizeSettings({ ...settings, volume: value });
}
