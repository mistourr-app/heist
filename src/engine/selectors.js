/**
 * Read-only selectors for the UI and tests. No mutations, no DOM.
 */

import { ARTIFACTS_PER_FLOOR, CAMERA_ALARM, CELL, GUARD_ALARM, PHASE } from './constants.js';
import { colOf, neighbors, rowOf } from './geometry.js';

export function currentFloor(run) {
  return run.floors[run.floorIndex];
}

export function status(run) {
  const floor = currentFloor(run);
  const floorArtifacts = floor.artifactsTaken;
  let marked = 0;
  let opened = 0;
  for (const cell of floor.cells) {
    if (cell.marked) marked += 1;
    if (cell.revealed) opened += 1;
  }
  return {
    phase: run.phase,
    over: run.phase !== PHASE.PLAYING,
    floor: run.floorIndex + 1,
    floorCount: run.floors.length,
    alarm: run.alarm,
    alarmMax: run.alarmMax,
    artifacts: run.artifacts,
    artifactTarget: run.artifactTarget,
    floorArtifacts,
    floorArtifactTarget: ARTIFACTS_PER_FLOOR,
    inventory: { ...run.inventory },
    exitReady: floorArtifacts >= ARTIFACTS_PER_FLOOR,
    exitFound: floor.cells[floor.exitIndex].revealed,
    keyFound: run.inventory.key,
    objectPlanFound: run.inventory.objectPlan,
    enemyPlanFound: run.inventory.enemyPlan,
    lossCause: run.lossCause,
    camerasOff: floor.neutralized === true,
    marked,
    opened,
  };
}

/**
 * Number of live camera zones around a cell (0, 1, 2, ...). Spent zones and a
 * neutralized floor count as 0, matching `inCameraZone`.
 */
export function liveZoneCount(run, index) {
  if (!run) return 0;
  if (!Number.isInteger(index) || index < 0) return 0;
  const floor = currentFloor(run);
  if (floor.neutralized === true) return 0;
  const cell = floor.cells[index];
  if (!cell) return 0;
  let count = 0;
  for (const neighbour of neighbors(index, floor.cols, floor.rows)) {
    const around = floor.cells[neighbour];
    if (
      around.type === CELL.CAMERA &&
      around.revealed &&
      around.zone === 'live'
    ) {
      count += 1;
    }
  }
  return count;
}

/**
 * True when a hidden cell sits in the live 8-neighbour zone of a revealed
 * camera.
 */
export function inCameraZone(run, index) {
  if (!run) return false;
  if (!Number.isInteger(index) || index < 0) return false;
  const floor = currentFloor(run);
  const cell = floor.cells[index];
  if (!cell || cell.revealed) return false;
  return liveZoneCount(run, index) > 0;
}

/**
 * Worst-case immediate alarm rise of opening a hidden cell: a hidden guard
 * (+30) plus every live zone it stands in (+10 each). The step is dangerous
 * when that worst case reaches the alarm maximum.
 */
export function dangerousStep(run, index) {
  if (!run || run.phase !== PHASE.PLAYING) return false;
  const floor = currentFloor(run);
  if (!Number.isInteger(index) || index < 0) return false;
  const cell = floor.cells[index];
  if (!cell || cell.revealed) return false;
  const zones = liveZoneCount(run, index);
  const worstDelta = GUARD_ALARM + CAMERA_ALARM * zones;
  return run.alarm + worstDelta >= run.alarmMax;
}

/** True when at least one marked hidden cell is a dangerous step. */
export function anyDangerousMark(run) {
  if (!run || run.phase !== PHASE.PLAYING) return false;
  const floor = currentFloor(run);
  for (let index = 0; index < floor.cells.length; index += 1) {
    const cell = floor.cells[index];
    if (!cell.marked || cell.revealed) continue;
    if (dangerousStep(run, index)) return true;
  }
  return false;
}

/**
 * Chording facts for an open EMPTY cell with adjacent > 0. `ready` means a
 * tap opens the hidden unmarked neighbours (exactly `adjacent` hidden
 * neighbours are marked and at least one unmarked remains).
 */
export function chordInfo(run, index) {
  if (!run || run.phase !== PHASE.PLAYING) return null;
  if (!Number.isInteger(index) || index < 0) return null;
  const floor = currentFloor(run);
  const cell = floor.cells[index];
  if (!cell || !cell.revealed || cell.type !== CELL.EMPTY) return null;
  if (cell.adjacent <= 0) return null;
  const hidden = neighbors(index, floor.cols, floor.rows).filter(
    (neighbour) => !floor.cells[neighbour].revealed,
  );
  const marked = hidden.filter((neighbour) => floor.cells[neighbour].marked);
  const unmarked = hidden.filter((neighbour) => !floor.cells[neighbour].marked);
  return {
    adjacent: cell.adjacent,
    hidden: hidden.length,
    marked: marked.length,
    unmarked: unmarked.length,
    need: marked.length !== cell.adjacent,
    nothing:
      hidden.length > 0 &&
      marked.length === cell.adjacent &&
      unmarked.length === 0,
    ready:
      hidden.length > 0 &&
      marked.length === cell.adjacent &&
      unmarked.length > 0,
  };
}

export function chordReady(run, index) {
  return chordInfo(run, index)?.ready === true;
}

/**
 * Index of the current-floor safe that the held key must open without a tap.
 * Only an already-revealed, untapped safe qualifies: a marked-but-hidden safe
 * still waits for the player's tap.
 */
export function pendingSafeUnlock(run) {
  if (!run || run.phase !== PHASE.PLAYING) return null;
  if (!run.inventory.key) return null;
  const floor = currentFloor(run);
  const index = floor.safeIndex;
  const cell = floor.cells[index];
  if (!cell || cell.type !== CELL.SAFE) return null;
  if (!cell.revealed || cell.taken) return null;
  return index;
}

/** True only when an already-open cell would perform an action on tap. */
export function actionableFor(run, index) {
  if (run.phase !== PHASE.PLAYING) return false;
  const floor = currentFloor(run);
  const cell = floor.cells[index];
  if (!cell || !cell.revealed) return false;
  if (cell.type === CELL.SAFE) return !cell.taken && run.inventory.key;
  if (cell.type === CELL.EXIT) return floor.artifactsTaken >= ARTIFACTS_PER_FLOOR;
  return false;
}

export function countType(floor, type) {
  return floor.cells.reduce((count, cell) => count + (cell.type === type ? 1 : 0), 0);
}

export function cellView(run, index) {
  const floor = currentFloor(run);
  const cell = floor.cells[index];
  if (!cell) return null;
  return {
    index,
    row: rowOf(index, floor.cols),
    col: colOf(index, floor.cols),
    type: cell.type,
    revealed: cell.revealed,
    marked: cell.marked,
    planType: cell.planType,
    planOutcome: cell.planOutcome ?? null,
    taken: cell.taken,
    triggered: cell.triggered,
    revealedByPlan: cell.revealedByPlan,
    disabled: cell.disabled === true,
    zone: cell.zone ?? null,
    inCameraZone: inCameraZone(run, index),
    adjacent: cell.adjacent,
    actionable: actionableFor(run, index),
    risky: cell.marked && dangerousStep(run, index),
    chordReady: chordReady(run, index),
    number:
      cell.revealed &&
      (cell.type === CELL.EMPTY ||
        cell.type === CELL.ENTRY ||
        cell.type === CELL.EXIT ||
        cell.type === CELL.KEY ||
        cell.type === CELL.ARTIFACT ||
        cell.type === CELL.SAFE ||
        cell.type === CELL.PLAN ||
        cell.type === CELL.BREAKER ||
        cell.type === CELL.BREATHER ||
        (cell.type === CELL.SIREN && cell.disabled === true))
        ? cell.adjacent
        : null,
  };
}

export function exitNumber(run) {
  const floor = currentFloor(run);
  return floor.cells[floor.exitIndex].adjacent;
}
