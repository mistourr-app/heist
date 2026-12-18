/**
 * Persisted run state for Continue. Pure storage logic, safe when storage is
 * unavailable or the save is corrupt.
 *
 * The exact run is stored, not a replay seed: cells carry revealed/marked/
 * taken/triggered state, and floors carry their plan, artifact, breaker,
 * siren and bribe indices. Validation is strict for the current schema: a
 * record from an older version or with any missing/invalid field is deleted
 * and ignored instead of being migrated.
 */

import {
  ALARM_MAX,
  ARTIFACT_TARGET,
  ARTIFACTS_PER_FLOOR,
  CELL,
  COLUMNS_MAX,
  FLOOR_COUNT,
  LOCKED_ARTIFACTS_PER_FLOOR,
  OBJECT_PLAN_OUTCOMES,
  PHASE,
  PLAN_TYPE,
  ROWS_MAX,
} from '../engine/constants.js';

export const RUN_KEY = 'casing.run.v1';
export const RUN_VERSION = 2;

const CELL_TYPES = new Set(Object.values(CELL));
const PLAN_TYPES = new Set([null, PLAN_TYPE.FLOOR, PLAN_TYPE.GUARD]);
const PLAN_OUTCOMES = new Set([null, ...OBJECT_PLAN_OUTCOMES]);
const PHASES = new Set(Object.values(PHASE));
const LOSS_CAUSES = new Set([null, 'guard', 'camera']);
const SAFE_LANDINGS = new Set([null, '3x3', 'entry', 'cell']);
const INVENTORY_KEYS = Object.freeze(['key', 'objectPlan', 'enemyPlan']);
const CELL_KEYS = Object.freeze([
  'type',
  'revealed',
  'marked',
  'adjacent',
  'planType',
  'planOutcome',
  'taken',
  'triggered',
  'revealedByPlan',
  'disabled',
]);
const FLOOR_KEYS = Object.freeze([
  'index',
  'cols',
  'rows',
  'cells',
  'safeLanding',
  'entryIndex',
  'exitIndex',
  'keyIndex',
  'safeIndex',
  'artifactIndexes',
  'objectPlanIndex',
  'enemyPlanIndex',
  'guards',
  'cameras',
  'artifactsTaken',
  'breakerIndex',
  'neutralized',
  'sirenIndex',
  'addedGuards',
  'bribeIndex',
]);
const RUN_KEYS = Object.freeze([
  'seed',
  'floors',
  'floorIndex',
  'alarm',
  'alarmMax',
  'artifacts',
  'artifactTarget',
  'inventory',
  'phase',
  'lossCause',
]);

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function hasOwn(value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function hasExactKeys(value, keys) {
  const actual = Object.keys(value);
  if (actual.length !== keys.length) return false;
  return keys.every((key) => hasOwn(value, key));
}

function isInt(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function isIndex(value, length) {
  return isInt(value, 0, length - 1);
}

function normalizeCell(value) {
  if (!isObject(value)) return null;
  const hasZone = hasOwn(value, 'zone');
  if (!hasExactKeys(value, hasZone ? [...CELL_KEYS, 'zone'] : CELL_KEYS)) {
    return null;
  }
  const type = value.type;
  if (!CELL_TYPES.has(type)) return null;
  if (typeof value.revealed !== 'boolean') return null;
  if (typeof value.marked !== 'boolean') return null;
  if (!isInt(value.adjacent, 0, 8)) return null;
  const planType = value.planType;
  if (!PLAN_TYPES.has(planType)) return null;
  if (type === CELL.PLAN) {
    if (planType === null) return null;
  } else if (planType !== null) {
    return null;
  }
  const planOutcome = value.planOutcome;
  if (!PLAN_OUTCOMES.has(planOutcome)) return null;
  if (type === CELL.PLAN && planType === PLAN_TYPE.FLOOR) {
    if (planOutcome === null) return null;
  } else if (planOutcome !== null) {
    return null;
  }
  if (typeof value.taken !== 'boolean') return null;
  if (typeof value.triggered !== 'boolean') return null;
  if (typeof value.revealedByPlan !== 'boolean') return null;
  if (typeof value.disabled !== 'boolean') return null;
  if (value.disabled && type !== CELL.SIREN) return null;
  if (type === CELL.CAMERA && value.revealed) {
    if (!hasZone) return null;
    if (value.zone !== 'live' && value.zone !== 'spent') return null;
  } else if (hasZone) {
    return null;
  }
  return hasZone
    ? {
        type,
        revealed: value.revealed,
        marked: value.marked,
        adjacent: value.adjacent,
        planType,
        planOutcome,
        taken: value.taken,
        triggered: value.triggered,
        revealedByPlan: value.revealedByPlan,
        disabled: value.disabled,
        zone: value.zone,
      }
    : {
        type,
        revealed: value.revealed,
        marked: value.marked,
        adjacent: value.adjacent,
        planType,
        planOutcome,
        taken: value.taken,
        triggered: value.triggered,
        revealedByPlan: value.revealedByPlan,
        disabled: value.disabled,
      };
}

function normalizeFloor(value, expectedIndex) {
  if (!isObject(value)) return null;
  if (!hasExactKeys(value, FLOOR_KEYS)) return null;
  if (value.index !== expectedIndex) return null;
  if (!isInt(value.cols, 2, COLUMNS_MAX)) return null;
  if (!isInt(value.rows, 2, ROWS_MAX)) return null;
  const total = value.cols * value.rows;
  if (!Array.isArray(value.cells) || value.cells.length !== total) return null;
  if (!isIndex(value.entryIndex, total)) return null;
  if (!isIndex(value.exitIndex, total)) return null;
  if (!isIndex(value.keyIndex, total)) return null;
  if (!isIndex(value.safeIndex, total)) return null;
  if (
    !Array.isArray(value.artifactIndexes) ||
    value.artifactIndexes.length !==
      ARTIFACTS_PER_FLOOR - LOCKED_ARTIFACTS_PER_FLOOR ||
    !value.artifactIndexes.every((index) => isIndex(index, total))
  ) {
    return null;
  }
  if (
    value.objectPlanIndex !== null &&
    !isIndex(value.objectPlanIndex, total)
  ) {
    return null;
  }
  if (
    value.enemyPlanIndex !== null &&
    !isIndex(value.enemyPlanIndex, total)
  ) {
    return null;
  }
  if (value.sirenIndex !== null && !isIndex(value.sirenIndex, total)) {
    return null;
  }
  if (
    !Array.isArray(value.addedGuards) ||
    !value.addedGuards.every((index) => isIndex(index, total))
  ) {
    return null;
  }
  if (!isInt(value.guards, 0, total)) return null;
  if (!isInt(value.cameras, 0, total)) return null;
  if (!isInt(value.artifactsTaken, 0, ARTIFACTS_PER_FLOOR)) return null;
  if (!SAFE_LANDINGS.has(value.safeLanding)) return null;
  if (typeof value.neutralized !== 'boolean') return null;
  if (value.breakerIndex !== null && !isIndex(value.breakerIndex, total)) {
    return null;
  }
  if (value.bribeIndex !== null && !isIndex(value.bribeIndex, total)) {
    return null;
  }

  const cells = [];
  for (const cell of value.cells) {
    const normalized = normalizeCell(cell);
    if (!normalized) return null;
    cells.push(normalized);
  }

  if (cells[value.entryIndex].type !== CELL.ENTRY) return null;
  if (cells[value.exitIndex].type !== CELL.EXIT) return null;
  if (cells[value.keyIndex].type !== CELL.KEY) return null;
  if (cells[value.safeIndex].type !== CELL.SAFE) return null;
  if (
    !value.artifactIndexes.every(
      (index) => cells[index].type === CELL.ARTIFACT,
    )
  ) {
    return null;
  }
  if (
    value.objectPlanIndex !== null &&
    (cells[value.objectPlanIndex].type !== CELL.PLAN ||
      cells[value.objectPlanIndex].planType !== PLAN_TYPE.FLOOR)
  ) {
    return null;
  }
  if (
    value.enemyPlanIndex !== null &&
    (cells[value.enemyPlanIndex].type !== CELL.PLAN ||
      cells[value.enemyPlanIndex].planType !== PLAN_TYPE.GUARD)
  ) {
    return null;
  }
  if (
    value.sirenIndex !== null &&
    cells[value.sirenIndex].type !== CELL.SIREN
  ) {
    return null;
  }
  const hasSiren = cells.some((cell) => cell.type === CELL.SIREN);
  if ((value.sirenIndex === null) === hasSiren) return null;
  for (const index of value.addedGuards) {
    if (cells[index].type !== CELL.GUARD) return null;
  }
  if (value.breakerIndex !== null) {
    if (cells[value.breakerIndex].type !== CELL.BREAKER) return null;
  }
  const hasBreaker = cells.some((cell) => cell.type === CELL.BREAKER);
  if ((value.breakerIndex === null) === hasBreaker) return null;
  if (value.bribeIndex !== null) {
    if (cells[value.bribeIndex].type !== CELL.BRIBE) return null;
  }
  const hasBribe = cells.some((cell) => cell.type === CELL.BRIBE);
  if ((value.bribeIndex === null) === hasBribe) return null;

  return {
    index: expectedIndex,
    cols: value.cols,
    rows: value.rows,
    cells,
    safeLanding: value.safeLanding,
    entryIndex: value.entryIndex,
    exitIndex: value.exitIndex,
    keyIndex: value.keyIndex,
    safeIndex: value.safeIndex,
    artifactIndexes: value.artifactIndexes.slice(),
    objectPlanIndex: value.objectPlanIndex,
    enemyPlanIndex: value.enemyPlanIndex,
    sirenIndex: value.sirenIndex,
    addedGuards: value.addedGuards.slice(),
    guards: value.guards,
    cameras: value.cameras,
    artifactsTaken: value.artifactsTaken,
    breakerIndex: value.breakerIndex,
    bribeIndex: value.bribeIndex,
    neutralized: value.neutralized,
  };
}

/**
 * Validate and clone a run. Returns null for anything that is not a complete
 * current-schema run; never throws.
 */
export function validateRun(value) {
  if (!isObject(value)) return null;
  if (!hasExactKeys(value, RUN_KEYS)) return null;
  if (!isInt(value.seed, 0, 0xffffffff)) return null;
  if (!Array.isArray(value.floors) || value.floors.length !== FLOOR_COUNT) {
    return null;
  }
  if (!isInt(value.floorIndex, 0, FLOOR_COUNT - 1)) return null;
  if (!isInt(value.alarm, 0, ALARM_MAX)) return null;
  if (value.alarmMax !== ALARM_MAX) return null;
  if (!isInt(value.artifacts, 0, ARTIFACT_TARGET)) return null;
  if (value.artifactTarget !== ARTIFACT_TARGET) return null;
  if (!isObject(value.inventory)) return null;
  if (!hasExactKeys(value.inventory, INVENTORY_KEYS)) return null;
  if (
    typeof value.inventory.key !== 'boolean' ||
    typeof value.inventory.objectPlan !== 'boolean' ||
    typeof value.inventory.enemyPlan !== 'boolean'
  ) {
    return null;
  }
  if (!PHASES.has(value.phase)) return null;
  if (!LOSS_CAUSES.has(value.lossCause)) return null;

  const floors = [];
  for (let index = 0; index < value.floors.length; index += 1) {
    const floor = normalizeFloor(value.floors[index], index);
    if (!floor) return null;
    floors.push(floor);
  }

  return {
    seed: value.seed,
    floors,
    floorIndex: value.floorIndex,
    alarm: value.alarm,
    alarmMax: value.alarmMax,
    artifacts: value.artifacts,
    artifactTarget: value.artifactTarget,
    inventory: {
      key: value.inventory.key,
      objectPlan: value.inventory.objectPlan,
      enemyPlan: value.inventory.enemyPlan,
    },
    phase: value.phase,
    lossCause: value.lossCause,
  };
}

export function clearRun(storage = defaultStorage()) {
  if (!storage) return;
  try {
    storage.removeItem(RUN_KEY);
  } catch {
    // Storage can be unavailable; nothing else to do.
  }
}

/**
 * Save a playing run. Finished runs never persist; an existing save is removed
 * instead. Returns the normalized run when it was written.
 */
export function saveRun(run, storage = defaultStorage(), now = Date.now()) {
  const normalized = validateRun(run);
  if (!normalized || normalized.phase !== PHASE.PLAYING) {
    clearRun(storage);
    return null;
  }
  if (!storage) return null;
  const record = {
    version: RUN_VERSION,
    savedAt: now,
    run: normalized,
  };
  try {
    storage.setItem(RUN_KEY, JSON.stringify(record));
  } catch {
    // A failed write must not leave an older save that no longer matches the
    // live run.
    clearRun(storage);
    return null;
  }
  return normalized;
}

/**
 * Load a playing run. Corrupt, old-version, finished or incomplete saves are
 * deleted and ignored.
 */
export function loadRun(storage = defaultStorage()) {
  if (!storage) return null;
  let record;
  try {
    const raw = storage.getItem(RUN_KEY);
    if (!raw) return null;
    record = JSON.parse(raw);
  } catch {
    clearRun(storage);
    return null;
  }
  if (
    !isObject(record) ||
    record.version !== RUN_VERSION ||
    !Number.isFinite(record.savedAt) ||
    record.savedAt <= 0
  ) {
    clearRun(storage);
    return null;
  }
  const run = validateRun(record.run);
  if (!run || run.phase !== PHASE.PLAYING) {
    clearRun(storage);
    return null;
  }
  return run;
}
