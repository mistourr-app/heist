/**
 * Engine constants. No DOM, no storage, no clock.
 *
 * The field width is fixed per build (BRIEF open question). The engine accepts
 * 10-12 columns so the value can be changed with one constant without touching
 * generation or rules.
 */

export const DEFAULT_COLUMNS = 10;
export const COLUMNS_MIN = 10;
export const COLUMNS_MAX = 12;

export const DEFAULT_ROWS = 16;
export const ROWS_MIN = 4;
export const ROWS_MAX = 64;

/** Rows fitted to a measured grid box. */
export const MIN_FIT_ROWS = 8;
export const MAX_FIT_ROWS = 28;

export const FLOOR_COUNT = 3;
export const ARTIFACT_TARGET = 9;
export const ARTIFACTS_PER_FLOOR = 3;
export const LOCKED_ARTIFACTS_PER_FLOOR = 1;

export const ALARM_MAX = 100;
export const GUARD_ALARM = 30;
export const CAMERA_ALARM = 10;

/**
 * All three floors are fixed set-pieces, identical on every device. F3 is
 * always 10x14 (140 cells) so 390 and 360 phones get the same floor area.
 */
export const FIXED_FLOOR_DIMENSIONS = Object.freeze([
  Object.freeze({ cols: 6, rows: 6 }),
  Object.freeze({ cols: 8, rows: 12 }),
  Object.freeze({ cols: 10, rows: 14 }),
]);

/** Fixed threat counts for F1/F2. F3 derives its counts from its area. */
export const FLOOR_THREATS = Object.freeze([
  Object.freeze({ guards: 2, cameras: 2 }),
  Object.freeze({ guards: 5, cameras: 5 }),
]);

export const CELL = Object.freeze({
  EMPTY: 'empty',
  ENTRY: 'entry',
  EXIT: 'exit',
  KEY: 'key',
  PLAN: 'plan',
  SAFE: 'safe',
  ARTIFACT: 'artifact',
  GUARD: 'guard',
  CAMERA: 'camera',
  BREAKER: 'breaker',
  SIREN: 'siren',
  BREATHER: 'breather',
});

/**
 * Threats counted in the corner numbers: guard, camera and the hidden siren.
 * The siren keeps its own cell unnumbered until it is revealed; its type only
 * contributes to the neighbours' numbers.
 */
export const THREAT_TYPES = Object.freeze(
  new Set([CELL.GUARD, CELL.CAMERA, CELL.SIREN]),
);

export const PLAN_TYPE = Object.freeze({
  FLOOR: 'floor',
  GUARD: 'guard',
});

/** What an Object plan does on the next floor; picked per plan cell. */
export const OBJECT_PLAN_OUTCOMES = Object.freeze(['key', 'exit', 'siren']);

/** Floors that carry one breaker cell (F2 = 1, F3 = 2). */
export const BREAKER_FLOORS = Object.freeze([1, 2]);

/** Floors that carry one hidden siren cell (F2 = 1, F3 = 2). */
export const SIREN_FLOORS = Object.freeze([1, 2]);

/** New guards spawned when a siren opens, per floor index (F2 = 2, F3 = 3). */
export const SIREN_ADDED_GUARDS = Object.freeze([0, 2, 3]);

/** Floors that carry one hidden breather cell (F2 = 1, F3 = 2). */
export const BREATHER_FLOORS = Object.freeze([1, 2]);

/** Alarm lowered by a breather, never below zero. */
export const BREATHER_ALARM = 30;

export const PLAN_SLOT = Object.freeze({
  OBJECT: 'object',
  ENEMY: 'enemy',
});

export const PHASE = Object.freeze({
  PLAYING: 'playing',
  WON: 'won',
  LOST: 'lost',
});

export const EVENT = Object.freeze({
  MARK: 'mark',
  CLEAR: 'clear',
  OPEN_EMPTY: 'empty',
  GUARD: 'guard',
  CAMERA: 'camera',
  SIREN: 'siren',
  LOST: 'lost',
  KEY_FOUND: 'key-found',
  PLAN_FOUND: 'plan-found',
  SAFE_LOCKED: 'safe-locked',
  ARTIFACT: 'artifact',
  EXIT_FOUND: 'exit-found',
  EXIT_LOCKED: 'exit-locked',
  BREAKER: 'breaker',
  BREATHER: 'breather',
  FLOOR_ADVANCE: 'floor-advance',
  WON: 'won',
  ALREADY_OPEN: 'already-open',
});

export function threatCountsFor(total, floorIndex) {
  if (floorIndex < FLOOR_THREATS.length) return { ...FLOOR_THREATS[floorIndex] };
  // F3: guards ~20% of cells, cameras ~5% (10x14 = 140 -> 28 + 7).
  return {
    guards: Math.round(total * 0.2),
    cameras: Math.round(total * 0.05),
  };
}
