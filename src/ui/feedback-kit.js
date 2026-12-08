/**
 * Casing cue kit for Quiet Grid feedback core 0.4.0.
 *
 * Recipes are a mechanical port of the approved `audio.js` switch: the same
 * per-cue level (legacy CUE_LEVEL * SFX_LOUDNESS), voice gains, envelopes,
 * filter sweeps and composite delays. Quiet Grid owns scheduling, buses and
 * lifecycle; this file owns Casing content only.
 */

import {
  CUE,
  CUE_COUNT,
  CUE_IDS,
  openCueFor,
  planCueFor,
  soundCuesFor,
} from './sound-cues.js';

export const CUE_KIT_ID = 'casing';
export const CUE_KIT_VERSION = 1;
export const CUE_KIT_TRIM = 3;

/** Legacy Casing haptics had no interval; keep the original cadence. */
export const CUE_KIT_HAPTICS = Object.freeze({
  minIntervalMs: 0,
});

/** Legacy SFX body and limiter, now first-class kit mix fields in 0.4.1. */
export const CUE_KIT_MIX = Object.freeze({
  body: Object.freeze({
    type: 'peaking',
    frequency: 450,
    q: 0.8,
    gainDb: 4,
  }),
  limiter: Object.freeze({
    enabled: true,
    threshold: -1,
    knee: 0,
    ratio: 20,
    attack: 0.001,
    release: 0.05,
  }),
});

export const CUE_KIT_LAYERS = Object.freeze({
  tension: CUE.tension,
  highAlarm: CUE.highAlarm,
});

/** Legacy SFX_LOUDNESS from audio.js. */
export const SFX_LOUDNESS = 1.8;

/** Legacy per-cue fader. `recipe.level = CUE_LEVELS[id] * SFX_LOUDNESS`. */
export const CUE_LEVELS = Object.freeze({
  [CUE.ui]: 30,
  [CUE.start]: 10,
  [CUE.settingsOpen]: 25,
  [CUE.settingsClose]: 25,
  [CUE.toggleOn]: 22,
  [CUE.toggleOff]: 24,
  [CUE.restartOpen]: 10,
  [CUE.restartConfirm]: 6.5,
  [CUE.exitHome]: 3,
  [CUE.resultOpen]: 12,
  [CUE.backToResult]: 33,
  [CUE.mark]: 30,
  [CUE.unmark]: 24,
  [CUE.openZero]: 40,
  [CUE.openLow]: 17,
  [CUE.openHigh]: 17,
  [CUE.guard]: 4.5,
  [CUE.camera]: 36,
  [CUE.key]: 28,
  [CUE.objectPlan]: 16,
  [CUE.enemyPlan]: 12,
  [CUE.artifact]: 7.5,
  [CUE.lockedSafe]: 7.7,
  [CUE.safeUnlock]: 2.8,
  [CUE.exitLockedFound]: 2.1,
  [CUE.exitLockedTap]: 32,
  [CUE.exitActive]: 2.5,
  [CUE.entry]: 3.5,
  [CUE.floor]: 3,
  [CUE.keyFlight]: 5,
  [CUE.planFlight]: 58,
  [CUE.planApply]: 4.2,
  [CUE.invalid]: 25,
  [CUE.alarm30]: 3.1,
  [CUE.alarm60]: 3.2,
  [CUE.alarm90]: 2.3,
  [CUE.lose]: 1.9,
  [CUE.win]: 1.65,
});

/** Legacy cooldowns, converted from seconds to milliseconds. */
export const CUE_COOLDOWNS_MS = Object.freeze({
  [CUE.ui]: 40,
  [CUE.mark]: 60,
  [CUE.openZero]: 80,
  [CUE.openLow]: 80,
  [CUE.openHigh]: 80,
  [CUE.lockedSafe]: 800,
  [CUE.exitLockedTap]: 700,
  [CUE.invalid]: 500,
  [CUE.alarm30]: 500,
  [CUE.alarm60]: 500,
  [CUE.alarm90]: 500,
});

/**
 * Legacy haptic values from haptics.js. Every scalar matches a core token
 * exactly; win/lose already have the core array shape.
 */
export const LEGACY_HAPTIC_PATTERNS = Object.freeze({
  [CUE.start]: 10,
  [CUE.toggleOn]: 6,
  [CUE.toggleOff]: 6,
  [CUE.restartOpen]: 8,
  [CUE.restartConfirm]: 20,
  [CUE.exitHome]: 10,
  [CUE.mark]: 8,
  [CUE.unmark]: 6,
  [CUE.guard]: 40,
  [CUE.camera]: 20,
  [CUE.key]: 10,
  [CUE.objectPlan]: 8,
  [CUE.enemyPlan]: 8,
  [CUE.artifact]: 12,
  [CUE.lockedSafe]: 15,
  [CUE.safeUnlock]: 25,
  [CUE.exitLockedFound]: 12,
  [CUE.exitLockedTap]: 8,
  [CUE.exitActive]: 15,
  [CUE.entry]: 6,
  [CUE.floor]: 20,
  [CUE.keyFlight]: 8,
  [CUE.planFlight]: 6,
  [CUE.planApply]: 10,
  [CUE.alarm30]: 10,
  [CUE.alarm60]: 15,
  [CUE.alarm90]: 20,
  [CUE.win]: Object.freeze([12, 60, 12, 60, 12]),
  [CUE.lose]: Object.freeze([35, 90, 35]),
});

const TOKEN_BY_MS = Object.freeze({
  6: 'tick',
  8: 'tap',
  10: 'press',
  12: 'nudge',
  15: 'thud',
  20: 'knock',
  25: 'firm',
  40: 'alert',
});

function hapticTokenFor(name) {
  const pattern = LEGACY_HAPTIC_PATTERNS[name];
  if (pattern === undefined) return 'none';
  if (Array.isArray(pattern)) return name === CUE.win ? 'win' : 'lose';
  return TOKEN_BY_MS[pattern] ?? 'none';
}

/** One primary token per cue; `none` for cues that never vibrated. */
export const HAPTIC_TOKEN_BY_CUE = Object.freeze(
  Object.fromEntries(
    Object.values(CUE).map((name) => [name, hapticTokenFor(name)]),
  ),
);

function clampAttack(attack, duration) {
  return Math.max(0.002, Math.min(attack, duration * 0.5));
}

function sweep(duration, to, from) {
  return to !== null && to !== undefined && to !== from
    ? { freqEnd: to, glide: duration }
    : {};
}

function tone({
  at = 0,
  type = 'sine',
  freq,
  to = null,
  duration,
  gain,
  attack = 0.006,
  filter = null,
}) {
  return {
    kind: 'osc',
    wave: type,
    at,
    freq,
    ...sweep(duration, to, freq),
    gain,
    attack: clampAttack(attack, duration),
    duration,
    attackCurve: 'exponential',
    decayCurve: 'exponential',
    ...(filter ? { filter } : {}),
  };
}

function noise({
  at = 0,
  duration,
  gain,
  type = 'bandpass',
  freq,
  to = null,
  q = 0.8,
  attack = 0.002,
}) {
  return {
    kind: 'noise',
    noise: 'air',
    at,
    gain,
    attack: clampAttack(attack, duration),
    duration,
    attackCurve: 'exponential',
    decayCurve: 'exponential',
    filter: {
      type,
      freq,
      ...sweep(duration, to, freq),
      q,
    },
  };
}

function recipe(level, voices) {
  const duration = voices.reduce(
    (end, voice) => Math.max(end, (voice.at ?? 0) + voice.duration),
    0,
  );
  return {
    duration: Math.round(duration * 1000) / 1000,
    level: Math.round(level * 1000) / 1000,
    voices,
  };
}

function oneShot(name, family, priority, voices, extra = {}) {
  return {
    kind: 'oneShot',
    family,
    priority,
    duck: 0,
    haptic: hapticTokenFor(name),
    aliases: [CUE_IDS[name]],
    recipe: recipe(CUE_LEVELS[name] * SFX_LOUDNESS, voices),
    ...(CUE_COOLDOWNS_MS[name] ? { cooldownMs: CUE_COOLDOWNS_MS[name] } : {}),
    ...extra,
  };
}

function layer(name, {
  family = 'alarm',
  duration,
  level = 1,
  fade = 0.5,
  bus = 'music',
  pulse = null,
  voices,
}) {
  return {
    kind: 'layer',
    family,
    priority: 3,
    duck: 0,
    haptic: 'none',
    loop: true,
    fade,
    bus,
    aliases: [CUE_IDS[name]],
    recipe: {
      duration,
      level,
      ...(pulse ? { pulse } : {}),
      voices,
    },
  };
}

export const CUES = Object.freeze({
  [CUE.ui]: oneShot(CUE.ui, 'ui', 1, [
    noise({ duration: 0.035, gain: 0.018, freq: 1700, q: 0.9 }),
    tone({ freq: 190, to: 170, duration: 0.025, gain: 0.01 }),
  ]),
  [CUE.start]: oneShot(CUE.start, 'ui', 1, [
    noise({
      duration: 0.22,
      gain: 0.035,
      freq: 900,
      to: 1800,
      q: 0.7,
      attack: 0.03,
    }),
    tone({
      type: 'triangle',
      freq: 110,
      to: 98,
      duration: 0.26,
      gain: 0.03,
      attack: 0.02,
    }),
  ]),
  [CUE.settingsOpen]: oneShot(CUE.settingsOpen, 'ui', 1, [
    noise({
      duration: 0.14,
      gain: 0.02,
      freq: 1200,
      to: 1900,
      q: 0.8,
      attack: 0.015,
    }),
    tone({ freq: 220, duration: 0.07, gain: 0.008 }),
  ]),
  [CUE.settingsClose]: oneShot(CUE.settingsClose, 'ui', 1, [
    noise({
      duration: 0.12,
      gain: 0.02,
      freq: 1900,
      to: 1100,
      q: 0.8,
      attack: 0.01,
    }),
    tone({ freq: 180, to: 160, duration: 0.08, gain: 0.008 }),
  ]),
  [CUE.toggleOn]: oneShot(CUE.toggleOn, 'ui', 1, [
    noise({ duration: 0.02, gain: 0.025, freq: 1500, q: 1.2 }),
    tone({
      freq: 220,
      to: 262,
      duration: 0.06,
      gain: 0.015,
      attack: 0.004,
    }),
  ]),
  [CUE.toggleOff]: oneShot(CUE.toggleOff, 'ui', 1, [
    noise({ duration: 0.02, gain: 0.022, freq: 1300, q: 1.2 }),
    tone({
      freq: 262,
      to: 196,
      duration: 0.06,
      gain: 0.014,
      attack: 0.004,
    }),
  ]),
  [CUE.restartOpen]: oneShot(CUE.restartOpen, 'ui', 2, [
    noise({
      duration: 0.18,
      gain: 0.03,
      freq: 1100,
      to: 1600,
      q: 0.8,
      attack: 0.025,
    }),
    tone({ freq: 120, duration: 0.16, gain: 0.02, attack: 0.01 }),
  ]),
  [CUE.restartConfirm]: oneShot(CUE.restartConfirm, 'ui', 2, [
    tone({ freq: 96, to: 78, duration: 0.24, gain: 0.12 }),
    noise({ duration: 0.04, gain: 0.03, type: 'lowpass', freq: 600 }),
    tone({ type: 'triangle', freq: 150, duration: 0.02, gain: 0.02 }),
  ]),
  [CUE.exitHome]: oneShot(CUE.exitHome, 'ui', 2, [
    tone({ freq: 82, to: 62, duration: 0.35, gain: 0.09, attack: 0.02 }),
    noise({
      duration: 0.3,
      gain: 0.03,
      type: 'lowpass',
      freq: 700,
      to: 350,
      attack: 0.01,
    }),
  ]),
  [CUE.resultOpen]: oneShot(CUE.resultOpen, 'ui', 1, [
    noise({
      duration: 0.2,
      gain: 0.025,
      freq: 1000,
      to: 1800,
      q: 0.7,
      attack: 0.02,
    }),
    tone({ freq: 140, duration: 0.18, gain: 0.012 }),
  ]),
  [CUE.backToResult]: oneShot(CUE.backToResult, 'ui', 1, [
    noise({
      duration: 0.16,
      gain: 0.02,
      freq: 1800,
      to: 1000,
      q: 0.7,
      attack: 0.015,
    }),
  ]),
  [CUE.mark]: oneShot(CUE.mark, 'place', 1, [
    noise({ duration: 0.035, gain: 0.03, freq: 1900, q: 1.4 }),
    tone({ freq: 330, duration: 0.025, gain: 0.012 }),
  ]),
  [CUE.unmark]: oneShot(CUE.unmark, 'place', 1, [
    noise({ duration: 0.04, gain: 0.022, freq: 1300, q: 1, attack: 0.004 }),
    tone({ freq: 240, to: 200, duration: 0.03, gain: 0.01 }),
  ]),
  [CUE.openZero]: oneShot(CUE.openZero, 'place', 1, [
    noise({
      duration: 0.09,
      gain: 0.02,
      type: 'lowpass',
      freq: 1100,
      to: 700,
      attack: 0.015,
    }),
  ]),
  [CUE.openLow]: oneShot(CUE.openLow, 'place', 1, [
    noise({
      duration: 0.11,
      gain: 0.025,
      freq: 1300,
      to: 1000,
      q: 0.8,
      attack: 0.008,
    }),
    tone({ freq: 150, duration: 0.08, gain: 0.015 }),
  ]),
  [CUE.openHigh]: oneShot(CUE.openHigh, 'place', 1, [
    noise({
      duration: 0.13,
      gain: 0.028,
      freq: 1100,
      to: 850,
      q: 0.8,
      attack: 0.01,
    }),
    tone({ type: 'triangle', freq: 110, duration: 0.12, gain: 0.018 }),
  ]),
  [CUE.guard]: oneShot(CUE.guard, 'alarm', 3, [
    tone({ freq: 78, to: 62, duration: 0.32, gain: 0.13, attack: 0.008 }),
    tone({
      at: 0.01,
      type: 'triangle',
      freq: 130,
      to: 108,
      duration: 0.24,
      gain: 0.045,
    }),
    noise({ duration: 0.08, gain: 0.04, type: 'lowpass', freq: 300 }),
  ]),
  [CUE.camera]: oneShot(CUE.camera, 'alarm', 3, [
    noise({ duration: 0.03, gain: 0.05, freq: 2200, q: 1.8, attack: 0.001 }),
    noise({
      at: 0.055,
      duration: 0.025,
      gain: 0.035,
      freq: 2600,
      q: 1.8,
      attack: 0.001,
    }),
    tone({ freq: 900, to: 700, duration: 0.04, gain: 0.02 }),
  ]),
  [CUE.key]: oneShot(CUE.key, 'discovery', 2, [
    noise({ duration: 0.03, gain: 0.02, freq: 2000, q: 3 }),
    tone({ freq: 660, to: 620, duration: 0.05, gain: 0.02 }),
    tone({ type: 'triangle', freq: 330, duration: 0.04, gain: 0.012 }),
  ]),
  [CUE.objectPlan]: oneShot(CUE.objectPlan, 'plan', 2, [
    noise({ duration: 0.2, gain: 0.025, freq: 1500, q: 0.8, attack: 0.02 }),
    tone({ freq: 140, duration: 0.18, gain: 0.012 }),
  ]),
  [CUE.enemyPlan]: oneShot(CUE.enemyPlan, 'plan', 2, [
    noise({ duration: 0.18, gain: 0.025, freq: 1100, q: 0.8, attack: 0.02 }),
    tone({ freq: 110, duration: 0.16, gain: 0.018 }),
    tone({ type: 'triangle', freq: 165, duration: 0.12, gain: 0.015 }),
  ]),
  [CUE.artifact]: oneShot(CUE.artifact, 'discovery', 2, [
    tone({ freq: 392, duration: 0.25, gain: 0.028, attack: 0.02 }),
    tone({ freq: 587, duration: 0.25, gain: 0.02, attack: 0.02 }),
    noise({ duration: 0.12, gain: 0.01, freq: 1600, q: 0.8, attack: 0.01 }),
  ]),
  [CUE.lockedSafe]: oneShot(CUE.lockedSafe, 'feedback', 2, [
    tone({ freq: 95, to: 85, duration: 0.14, gain: 0.08 }),
    noise({ duration: 0.06, gain: 0.02, freq: 500, q: 1.2 }),
  ]),
  [CUE.safeUnlock]: oneShot(CUE.safeUnlock, 'discovery', 2, [
    noise({ duration: 0.02, gain: 0.02, freq: 2000, q: 3 }),
    tone({
      at: 0.06,
      freq: 110,
      to: 90,
      duration: 0.06,
      gain: 0.08,
    }),
    noise({
      at: 0.06,
      duration: 0.18,
      gain: 0.03,
      freq: 800,
      to: 1200,
      q: 0.8,
    }),
  ]),
  [CUE.exitLockedFound]: oneShot(CUE.exitLockedFound, 'discovery', 2, [
    tone({ freq: 98, duration: 0.26, gain: 0.06, attack: 0.03 }),
    tone({ freq: 147, duration: 0.26, gain: 0.04, attack: 0.03 }),
    noise({ duration: 0.2, gain: 0.025, freq: 700, q: 0.7, attack: 0.02 }),
  ]),
  [CUE.exitLockedTap]: oneShot(CUE.exitLockedTap, 'feedback', 2, [
    noise({ duration: 0.09, gain: 0.02, type: 'lowpass', freq: 700 }),
    tone({ freq: 120, to: 105, duration: 0.08, gain: 0.012 }),
  ]),
  [CUE.exitActive]: oneShot(CUE.exitActive, 'discovery', 2, [
    tone({ freq: 73, duration: 0.42, gain: 0.1, attack: 0.03 }),
    tone({ freq: 110, duration: 0.42, gain: 0.05, attack: 0.03 }),
    noise({
      duration: 0.3,
      gain: 0.03,
      freq: 600,
      to: 900,
      q: 0.6,
      attack: 0.02,
    }),
  ]),
  [CUE.entry]: oneShot(CUE.entry, 'place', 1, [
    tone({ freq: 90, duration: 0.18, gain: 0.04, attack: 0.02 }),
    noise({
      duration: 0.15,
      gain: 0.015,
      type: 'lowpass',
      freq: 500,
      attack: 0.015,
    }),
  ]),
  [CUE.floor]: oneShot(CUE.floor, 'discovery', 2, [
    noise({
      duration: 0.6,
      gain: 0.04,
      freq: 300,
      to: 900,
      q: 0.6,
      attack: 0.06,
    }),
    tone({ freq: 70, to: 55, duration: 0.7, gain: 0.08, attack: 0.04 }),
    tone({ at: 0.5, freq: 130, duration: 0.2, gain: 0.02 }),
  ]),
  [CUE.keyFlight]: oneShot(CUE.keyFlight, 'plan', 2, [
    noise({
      duration: 0.28,
      gain: 0.02,
      freq: 600,
      to: 1400,
      q: 0.8,
      attack: 0.03,
    }),
    tone({ at: 0.28, freq: 880, duration: 0.025, gain: 0.012 }),
  ]),
  [CUE.planFlight]: oneShot(CUE.planFlight, 'plan', 2, [
    noise({
      duration: 0.13,
      gain: 0.02,
      freq: 1000,
      to: 1600,
      q: 0.9,
      attack: 0.01,
    }),
  ]),
  [CUE.planApply]: oneShot(CUE.planApply, 'plan', 2, [
    tone({ freq: 100, to: 85, duration: 0.24, gain: 0.07 }),
    noise({ duration: 0.2, gain: 0.02, freq: 700, q: 0.8, attack: 0.02 }),
  ]),
  [CUE.invalid]: oneShot(CUE.invalid, 'feedback', 2, [
    noise({ duration: 0.06, gain: 0.012, type: 'lowpass', freq: 500 }),
  ]),
  [CUE.alarm30]: oneShot(CUE.alarm30, 'alarm', 3, [
    tone({ freq: 110, duration: 0.2, gain: 0.06, attack: 0.008 }),
    tone({ freq: 165, duration: 0.2, gain: 0.04, attack: 0.008 }),
    noise({ duration: 0.04, gain: 0.015, type: 'lowpass', freq: 500 }),
  ]),
  [CUE.alarm60]: oneShot(CUE.alarm60, 'alarm', 3, [
    tone({ freq: 92, duration: 0.24, gain: 0.07, attack: 0.008 }),
    tone({ freq: 138, duration: 0.24, gain: 0.04, attack: 0.008 }),
    tone({ at: 0.08, freq: 92, duration: 0.16, gain: 0.03 }),
    noise({ duration: 0.04, gain: 0.015, type: 'lowpass', freq: 500 }),
  ]),
  [CUE.alarm90]: oneShot(CUE.alarm90, 'alarm', 3, [
    tone({ freq: 70, duration: 0.4, gain: 0.09, attack: 0.012 }),
    tone({ freq: 105, duration: 0.4, gain: 0.05, attack: 0.012 }),
    tone({ at: 0.18, freq: 70, duration: 0.24, gain: 0.03 }),
    noise({ duration: 0.2, gain: 0.02, type: 'lowpass', freq: 250 }),
  ]),
  [CUE.lose]: oneShot(CUE.lose, 'outcome', 3, [
    tone({ freq: 65, to: 48, duration: 1.2, gain: 0.13, attack: 0.015 }),
    tone({ type: 'triangle', freq: 98, to: 82, duration: 0.8, gain: 0.04, attack: 0.01 }),
    noise({
      duration: 0.9,
      gain: 0.035,
      type: 'lowpass',
      freq: 400,
      to: 200,
      attack: 0.02,
    }),
  ]),
  [CUE.win]: oneShot(CUE.win, 'outcome', 3, [
    tone({ freq: 73.4, duration: 1.6, gain: 0.06, attack: 0.08 }),
    tone({ freq: 110, duration: 1.6, gain: 0.04, attack: 0.08 }),
    tone({ freq: 146.8, duration: 1.6, gain: 0.03, attack: 0.08 }),
    noise({
      duration: 1.2,
      gain: 0.02,
      freq: 500,
      to: 350,
      q: 0.6,
      attack: 0.06,
    }),
  ]),
  [CUE.highAlarm]: layer(CUE.highAlarm, {
    duration: 2.2,
    fade: 0.35,
    pulse: { frequency: 0.45, depth: 0.03 },
    voices: [
      tone({
        freq: 55,
        duration: 2.2,
        gain: 0.04,
        attack: 0.8,
        filter: { type: 'lowpass', freq: 180, q: 0.7 },
      }),
      tone({
        freq: 58,
        duration: 2.2,
        gain: 0.03,
        attack: 0.8,
        filter: { type: 'lowpass', freq: 180, q: 0.7 },
      }),
      noise({
        duration: 2.2,
        gain: 0.01,
        type: 'lowpass',
        freq: 180,
        attack: 0.5,
      }),
    ],
  }),
  [CUE.tension]: layer(CUE.tension, {
    duration: 10,
    fade: 0.5,
    voices: [
      tone({
        freq: 58,
        duration: 10,
        gain: 0.03,
        attack: 0.5,
        filter: { type: 'lowpass', freq: 300, q: 0.7 },
      }),
      tone({
        freq: 87,
        duration: 10,
        gain: 0.02,
        attack: 0.5,
        filter: { type: 'lowpass', freq: 300, q: 0.7 },
      }),
      noise({
        duration: 10,
        gain: 0.01,
        type: 'lowpass',
        freq: 240,
        attack: 0.5,
      }),
    ],
  }),
});

/** Pure game-event resolver. Returns Casing `{ cue, delay }` entries. */
export function events(event) {
  return soundCuesFor(event).map(({ name, delay = 0 }) => ({
    cue: name,
    delay,
  }));
}

export const casingCueKit = Object.freeze({
  id: CUE_KIT_ID,
  version: CUE_KIT_VERSION,
  trim: CUE_KIT_TRIM,
  haptics: CUE_KIT_HAPTICS,
  mix: CUE_KIT_MIX,
  cues: CUES,
  layers: CUE_KIT_LAYERS,
  events,
});

export {
  CUE,
  CUE_COUNT,
  CUE_IDS,
  openCueFor,
  planCueFor,
  soundCuesFor,
};
