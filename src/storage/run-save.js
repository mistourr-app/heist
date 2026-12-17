/**
 * Persisted run state for Continue. Pure storage logic, safe when storage is
 * unavailable or the save is corrupt.
 *
 * The exact run is stored, not a replay seed: cells carry revealed/marked/
 * taken/triggered state, and floors carry their plan and artifact indices.
 */

import {
  ALARM_MAX,
  ARTIFACT_TARGET,
  ARTIFACTS_PER_FLOOR,
  CELL,
  COLUMNS_MAX,
  FLOOR_COUNT,
  LOCKED_ARTIFACTS_PER_FLOOR,
  PHASE,
  PLAN_TYPE,
  ROWS_MAX,
} from '../engine/constants.js';

export const RUN_KEY = 'casing.run.v1';
export const RUN_VERSION = 1;

const CELL_TYPES = new Set(Object.values(CELL));
const PLAN_TYPES = new Set([null, PLAN_TYPE.FLOOR, PLAN_TYPE.GUARD]);
const PLAN_OUTCOMES = new Set([null, 'key', 'exit', 'siren']);
const PHASES = new Set(Object.values(PHASE));
const LOSS_CAUSES = new Set([null, 'guard', 'camera']);
const SAFE_LANDINGS = new Set([null, '3x3', 'entry', 'cell']);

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

function isInt(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function isIndex(value, length) {
  return isInt(value, 0, length - 1);
}

function normalizeCell(value) {
  if (!isObject(value)) return null;
  // Legacy saves may still carry a Silence plan cell: drop the cell back to
  // an empty cell of the same visibility instead of rejecting the whole run.
  const legacySilence = value.type === CELL.PLAN && value.planType === 'silence';
  const type = legacySilence ? CELL.EMPTY : value.type;
  if (!CELL_TYPES.has(type)) return null;
  if (typeof value.revealed !== 'boolean') return null;
  if (typeof value.marked !== 'boolean') return null;
  if (!isInt(value.adjacent, 0, 8)) return null;
  const planType = legacySilence ? null : (value.planType ?? null);
  if (!PLAN_TYPES.has(planType)) return null;
  if (typeof value.taken !== 'boolean') return null;
  if (typeof value.triggered !== 'boolean') return null;
  if (typeof value.revealedByPlan !== 'boolean') return null;
  let zone = value.zone ?? null;
  if (zone !== null && zone !== 'live' && zone !== 'spent') return null;
  if (zone !== null && (type !== CELL.CAMERA || !value.revealed)) {
    return null;
  }
  const disabled = value.disabled ?? false;
  if (typeof disabled !== 'boolean') return null;
  if (disabled && type !== CELL.SIREN) return null;
  const planOutcome = value.planOutcome ?? null;
  if (!PLAN_OUTCOMES.has(planOutcome)) return null;
  if (
    planOutcome !== null &&
    (type !== CELL.PLAN || planType !== PLAN_TYPE.FLOOR)
  ) {
    return null;
  }
  // Legacy saves predate camera zones: any camera already open there counts
  // as spent so it never creates a zone; hidden cameras open live.
  if (zone === null && type === CELL.CAMERA && value.revealed) {
    zone = 'spent';
  }
  return {
    type,
    revealed: value.revealed,
    marked: value.marked,
    adjacent: value.adjacent,
    planType,
    planOutcome,
    taken: legacySilence ? false : value.taken,
    triggered: legacySilence ? false : value.triggered,
    revealedByPlan: legacySilence ? false : value.revealedByPlan,
    disabled,
    ...(zone !== null ? { zone } : {}),
  };
}

function normalizeFloor(value, expectedIndex) {
  if (!isObject(value)) return null;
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
  // Legacy floors may still carry silencePlanIndex; it is ignored.
  const sirenIndex = value.sirenIndex ?? null;
  if (sirenIndex !== null && !isIndex(sirenIndex, total)) {
    return null;
  }
  const addedGuards = value.addedGuards ?? [];
  if (
    !Array.isArray(addedGuards) ||
    !addedGuards.every((index) => isIndex(index, total))
  ) {
    return null;
  }
  if (!isInt(value.guards, 0, total)) return null;
  if (!isInt(value.cameras, 0, total)) return null;
  if (!isInt(value.artifactsTaken, 0, ARTIFACTS_PER_FLOOR)) return null;
  if (!SAFE_LANDINGS.has(value.safeLanding ?? null)) return null;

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
  if (sirenIndex !== null && cells[sirenIndex].type !== CELL.SIREN) {
    return null;
  }
  const hasSiren = cells.some((cell) => cell.type === CELL.SIREN);
  if (sirenIndex === null && hasSiren) return null;
  for (const index of addedGuards) {
    if (cells[index].type !== CELL.GUARD) return null;
  }

  const neutralized = value.neutralized ?? false;
  if (typeof neutralized !== 'boolean') return null;
  const breakerIndex = value.breakerIndex ?? null;
  if (breakerIndex !== null) {
    if (!isIndex(breakerIndex, total)) return null;
    if (cells[breakerIndex].type !== CELL.BREAKER) return null;
  }
  const hasBreaker = cells.some((cell) => cell.type === CELL.BREAKER);
  if (breakerIndex === null && hasBreaker) return null;
  const breatherIndex = value.breatherIndex ?? null;
  if (breatherIndex !== null) {
    if (!isIndex(breatherIndex, total)) return null;
    if (cells[breatherIndex].type !== CELL.BREATHER) return null;
  }
  const hasBreather = cells.some((cell) => cell.type === CELL.BREATHER);
  if (breatherIndex === null && hasBreather) return null;

  return {
    index: expectedIndex,
    cols: value.cols,
    rows: value.rows,
    cells,
    safeLanding: value.safeLanding ?? null,
    entryIndex: value.entryIndex,
    exitIndex: value.exitIndex,
    keyIndex: value.keyIndex,
    safeIndex: value.safeIndex,
    artifactIndexes: value.artifactIndexes.slice(),
    objectPlanIndex: value.objectPlanIndex ?? null,
    enemyPlanIndex: value.enemyPlanIndex ?? null,
    sirenIndex,
    addedGuards: addedGuards.slice(),
    guards: value.guards,
    cameras: value.cameras,
    artifactsTaken: value.artifactsTaken,
    breakerIndex,
    breatherIndex,
    neutralized,
  };
}

/**
 * Validate and clone a run. Returns null for anything that is not a complete
 * Casing v1 run; never throws.
 */
export function validateRun(value) {
  if (!isObject(value)) return null;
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
  if (
    typeof value.inventory.key !== 'boolean' ||
    typeof value.inventory.objectPlan !== 'boolean' ||
    typeof value.inventory.enemyPlan !== 'boolean'
  ) {
    return null;
  }
  // Legacy saves may still carry inventory.silencePlan; it is ignored and
  // never written back.
  if (!PHASES.has(value.phase)) return null;
  if (!LOSS_CAUSES.has(value.lossCause ?? null)) return null;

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
    lossCause: value.lossCause ?? null,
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
