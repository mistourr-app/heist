/**
 * Casing i18n core.
 *
 * The API deliberately matches the shared puzzle shell: initI18n, getLocale,
 * t, hasTranslation, plural and formatDate. English is the product default;
 * Russian is the second locale.
 */

import en, { BRAND } from './en.js';
import ru from './ru.js';

const DICTIONARIES = Object.freeze({ en, ru });
export const SUPPORTED_LOCALES = Object.freeze(['en', 'ru']);
export const DEFAULT_LOCALE = 'en';

let activeLocale = DEFAULT_LOCALE;
let dictionary = en;

/**
 * Normalise a locale tag. Unknown or empty values are not a locale.
 * @param {unknown} value
 * @returns {'en' | 'ru' | null}
 */
export function normalizeLocale(value) {
  const tag = String(value ?? '').trim().toLowerCase();
  if (!tag) return null;
  const base = tag.split(/[-_]/)[0];
  if (SUPPORTED_LOCALES.includes(base)) return base;
  return null;
}

/**
 * Read a locale from a query string, for example `?lang=ru`.
 * @param {string} [search]
 * @returns {'en' | 'ru' | null}
 */
export function localeFromSearch(search = '') {
  try {
    const params = new URLSearchParams(String(search ?? ''));
    return normalizeLocale(params.get('lang'));
  } catch {
    return null;
  }
}

/**
 * Initialise the UI dictionary. Unknown locales fall back to English.
 * @param {string} [locale]
 * @returns {'en' | 'ru'}
 */
export function initI18n(locale = DEFAULT_LOCALE) {
  activeLocale = normalizeLocale(locale) ?? DEFAULT_LOCALE;
  dictionary = DICTIONARIES[activeLocale];
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = activeLocale;
    document.documentElement.dir = 'ltr';
  }
  return activeLocale;
}

export function getLocale() {
  return activeLocale;
}

export { BRAND };

function resolve(object, path) {
  if (!object || !path) return undefined;
  const parts = String(path).split('.');
  let cursor = object;
  for (const part of parts) {
    if (cursor == null) return undefined;
    if (typeof cursor !== 'object' && typeof cursor !== 'string') {
      return undefined;
    }
    cursor = cursor[part];
  }
  return cursor;
}

function interpolate(template, params) {
  if (!params) return template;
  return String(template).replace(
    /\{\{?\s*([a-zA-Z0-9_.-]+)\s*\}?\}/g,
    (match, key) => {
      const value = params[key];
      return value === undefined || value === null ? match : String(value);
    },
  );
}

/**
 * Translate a dotted key. Missing keys return the key itself so QA sees the
 * gap instead of an empty label.
 * @param {string} key
 * @param {Record<string, unknown>} [params]
 */
export function t(key, params = {}) {
  const value = resolve(dictionary, key);
  if (typeof value === 'string') return interpolate(value, params);
  return String(key);
}

/**
 * Resolve a list (how-to steps and similar) from the active dictionary.
 * @param {string} key
 * @returns {string[]}
 */
export function tList(key) {
  const value = resolve(dictionary, key);
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item));
}

export function hasTranslation(key) {
  return typeof resolve(dictionary, key) === 'string';
}

/**
 * Plural form for the active locale. Russian uses one/few/many; English uses
 * one for 1 and many for everything else.
 * @param {number} count
 * @param {string} one
 * @param {string} few
 * @param {string} many
 */
export function plural(count, one, few, many) {
  const value = Math.abs(Math.trunc(Number(count) || 0));
  if (activeLocale === 'ru') {
    const mod10 = value % 10;
    const mod100 = value % 100;
    if (mod10 === 1 && mod100 !== 11) return String(one);
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
      return String(few);
    }
    return String(many);
  }
  return value === 1 ? String(one) : String(many);
}

/**
 * Localised short date. Missing values render as an em dash.
 * @param {number} epochMs
 * @param {string} [locale]
 */
export function formatDate(epochMs, locale = activeLocale) {
  if (!epochMs) return '—';
  const tag = normalizeLocale(locale) ?? DEFAULT_LOCALE;
  try {
    return new Intl.DateTimeFormat(tag === 'ru' ? 'ru-RU' : 'en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(epochMs));
  } catch {
    return new Date(epochMs).toISOString().slice(0, 10);
  }
}
