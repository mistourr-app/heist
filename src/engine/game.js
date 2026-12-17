/**
 * Pure run state and actions. No DOM, storage, timers or Math.random.
 *
 * A run is three floors. Each floor owns its board; alarm, artifacts and the
 * three-slot inventory live on the run. Actions return a new state plus an
 * event that the UI turns into copy and rendering.
 */

import {
  ALARM_MAX,
  ARTIFACT_TARGET,
  ARTIFACTS_PER_FLOOR,
  BREATHER_ALARM,
  CAMERA_ALARM,
  CELL,
  COLUMNS_MAX,
  COLUMNS_MIN,
  DEFAULT_COLUMNS,
  DEFAULT_ROWS,
  EVENT,
  FIXED_FLOOR_DIMENSIONS,
  FLOOR_COUNT,
  OBJECT_PLAN_OUTCOMES,
  PHASE,
  PLAN_SLOT,
  PLAN_TYPE,
  ROWS_MAX,
  ROWS_MIN,
  SIREN_ADDED_GUARDS,
  THREAT_TYPES,
} from './constants.js';
import {
  countDanger,
  generateFloor,
  objectPlanOutcomeFor,
  showsAdjacentNumber,
  threatAlarm,
} from './floor.js';
import { neighbors } from './geometry.js';
import { hashSeed, mulberry32, nextInt, shuffle } from './rng.js';
import { inCameraZone } from './selectors.js';

/**
 * @typedef {Object} Inventory
 * @property {boolean} key
 * @property {boolean} objectPlan
 * @property {boolean} enemyPlan
 */

/**
 * @typedef {Object} Run
 * @property {number} seed
 * @property {number} cols
 * @property {number} rows
 * @property {Object[]} floors
 * @property {number} floorIndex
 * @property {number} alarm
 * @property {number} alarmMax
 * @property {number} artifacts
 * @property {number} artifactTarget
 * @property {Inventory} inventory
 * @property {'playing'|'won'|'lost'} phase
 * @property {'guard'|'camera'|null} lossCause
 */

function assertInteger(value, name, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be an integer from ${min} to ${max}.`);
  }
}

function floorOf(run) {
  return run.floors[run.floorIndex];
}

function isInBounds(run, index) {
  return Number.isInteger(index) && index >= 0 && index < floorOf(run).cells.length;
}

function noop(run, reason, event = null) {
  return { run, changed: false, reason, event };
}

function replaceFloor(run, floor) {
  const floors = run.floors.slice();
  floors[run.floorIndex] = floor;
  return { ...run, floors };
}

function updateCell(run, index, patch) {
  const floor = floorOf(run);
  const cells = floor.cells.slice();
  cells[index] = { ...cells[index], ...patch };
  return replaceFloor(run, { ...floor, cells });
}

function revealedPatch() {
  return { revealed: true, marked: false };
}

/**
 * Cascade and chording rules (P0). A cascade starts from any non-threat cell
 * with a shown own number equal to zero. Threats (guard/camera/siren) and the
 * entry never start one.
 */
function isCascadeTriggerType(cell) {
  if (!cell) return false;
  if (cell.type === CELL.SIREN) return cell.disabled === true;
  return (
    cell.type === CELL.EMPTY ||
    cell.type === CELL.KEY ||
    cell.type === CELL.ARTIFACT ||
    cell.type === CELL.SAFE ||
    cell.type === CELL.PLAN ||
    cell.type === CELL.BREAKER ||
    cell.type === CELL.BREATHER ||
    cell.type === CELL.EXIT
  );
}

function isZeroTriggerCell(cell) {
  return Boolean(
    cell && cell.revealed && cell.adjacent === 0 && isCascadeTriggerType(cell),
  );
}

function exitLocked(run) {
  const floor = floorOf(run);
  return {
    run,
    changed: false,
    reason: 'exit-locked',
    event: {
      type: EVENT.EXIT_LOCKED,
      index: floor.exitIndex,
      artifacts: run.artifacts,
      artifactTarget: run.artifactTarget,
      floorArtifacts: floor.artifactsTaken,
      floorArtifactTarget: ARTIFACTS_PER_FLOOR,
      floor: run.floorIndex + 1,
    },
  };
}

function takeArtifact(run, index, { keyUsed = false } = {}) {
  const floor = floorOf(run);
  const cells = floor.cells.slice();
  cells[index] = {
    ...cells[index],
    ...revealedPatch(),
    taken: true,
  };
  const floorArtifacts = Math.min(ARTIFACTS_PER_FLOOR, floor.artifactsTaken + 1);
  const floors = run.floors.slice();
  floors[run.floorIndex] = { ...floor, cells, artifactsTaken: floorArtifacts };
  const artifacts = Math.min(run.artifactTarget, run.artifacts + 1);
  const inventory = keyUsed
    ? { ...run.inventory, key: false }
    : run.inventory;
  const next = {
    ...run,
    floors,
    artifacts,
    inventory,
  };

  return {
    run: next,
    changed: true,
    reason: null,
    event: {
      type: EVENT.ARTIFACT,
      index,
      artifacts,
      artifactTarget: run.artifactTarget,
      floorArtifacts,
      floorArtifactTarget: ARTIFACTS_PER_FLOOR,
      keyUsed,
      floorComplete: floorArtifacts >= ARTIFACTS_PER_FLOOR,
      allArtifacts: artifacts >= run.artifactTarget,
      floor: run.floorIndex + 1,
    },
  };
}

function revealAllCurrent(run) {
  const floor = floorOf(run);
  const cells = floor.cells.map((cell) => ({
    ...cell,
    revealed: true,
    marked: false,
  }));
  return replaceFloor(run, { ...floor, cells });
}

function applyThreat(run, index, type) {
  const zoneCamera = type === CELL.CAMERA;
  const current = floorOf(run).cells[index];
  const patch = { ...revealedPatch(), triggered: true };
  if (zoneCamera) {
    // A plan-revealed camera already carries its zone state; a hidden one
    // opens live. A spent zone, or a neutralized floor, stays spent.
    patch.zone =
      current.zone === 'spent' || floorOf(run).neutralized === true
        ? 'spent'
        : 'live';
  }
  let next = updateCell(run, index, patch);
  const ownAlarm = zoneCamera ? 0 : threatAlarm(type);
  const alarm = Math.min(run.alarmMax, run.alarm + ownAlarm);
  if (alarm >= run.alarmMax) {
    next = revealAllCurrent(next);
    return {
      run: {
        ...next,
        alarm,
        phase: PHASE.LOST,
        lossCause: type === CELL.CAMERA ? 'camera' : 'guard',
      },
      changed: true,
      reason: null,
      event: {
        type: EVENT.LOST,
        index,
        source: type,
        alarm,
        floor: run.floorIndex + 1,
      },
    };
  }

  const event = {
    type: type === CELL.CAMERA ? EVENT.CAMERA : EVENT.GUARD,
    index,
    alarm,
    floor: run.floorIndex + 1,
  };
  if (zoneCamera) {
    event.delta = 0;
    event.cameraZone = patch.zone;
  }
  return {
    run: { ...next, alarm },
    changed: true,
    reason: null,
    event,
  };
}

/**
 * V1 camera-zone rule: the first hidden cell opened in a live zone adds +10
 * per live zone and spends those zones. Runs after the opened cell's own
 * effect.
 */
function applyCameraZoneAfterOpen(before, index, outcome, hidden) {
  if (
    !outcome.changed ||
    !hidden ||
    outcome.event?.type === EVENT.LOST
  ) {
    return outcome;
  }
  const floor = floorOf(outcome.run);
  if (floor.neutralized === true) return outcome;
  const zoneCameras = neighbors(index, floor.cols, floor.rows).filter(
    (neighbour) => {
      const cell = floor.cells[neighbour];
      return (
        cell.type === CELL.CAMERA &&
        cell.revealed &&
        cell.zone === 'live'
      );
    },
  );
  if (zoneCameras.length === 0) return outcome;

  const zoneDelta = zoneCameras.length * CAMERA_ALARM;
  const alarm = Math.min(outcome.run.alarmMax, outcome.run.alarm + zoneDelta);
  const cells = floor.cells.slice();
  for (const cameraIndex of zoneCameras) {
    cells[cameraIndex] = { ...cells[cameraIndex], zone: 'spent' };
  }
  let next = replaceFloor(outcome.run, { ...floor, cells });

  if (alarm >= next.alarmMax) {
    next = revealAllCurrent({
      ...next,
      alarm,
      phase: PHASE.LOST,
      lossCause: 'camera',
    });
    return {
      run: next,
      changed: true,
      reason: null,
      event: {
        type: EVENT.LOST,
        index,
        source: 'camera',
        alarm,
        floor: outcome.run.floorIndex + 1,
        zoneDelta,
        zoneCount: zoneCameras.length,
        zones: zoneCameras,
        ...(outcome.event?.drop !== undefined
          ? { drop: outcome.event.drop }
          : {}),
      },
    };
  }

  const ownDelta = outcome.run.alarm - before.alarm;
  const event = {
    ...outcome.event,
    alarm,
    delta: ownDelta + zoneDelta,
    zoneDelta,
    zoneCount: zoneCameras.length,
    zones: zoneCameras,
  };
  return {
    ...outcome,
    run: { ...next, alarm },
    event,
  };
}

function revealPlannedCell(cells, index, patch = {}) {
  cells[index] = {
    ...cells[index],
    revealed: true,
    marked: false,
    ...patch,
  };
}

/**
 * Siren effect: place up to `n` new hidden guards on still-hidden EMPTY cells
 * and recompute every corner number once. Runs before the zone check. The
 * chosen cells come from a seeded shuffle over the candidates at open time, so
 * the same state always produces the same guards; player marks survive.
 */
function applySirenEffect(run, index) {
  const floor = floorOf(run);
  const wanted = SIREN_ADDED_GUARDS[floor.index] ?? 0;
  const candidates = [];
  for (let i = 0; i < floor.cells.length; i += 1) {
    const cell = floor.cells[i];
    if (cell.type === CELL.EMPTY && !cell.revealed) candidates.push(i);
  }
  const rng = mulberry32(
    hashSeed(`casing:siren-guards:${run.seed >>> 0}:f${floor.index}`),
  );
  const chosen = shuffle(rng, candidates).slice(0, wanted);

  const cells = floor.cells.slice();
  const changedNumbers = [];
  for (const i of chosen) {
    const before = cells[i];
    cells[i] = {
      ...before,
      type: CELL.GUARD,
      adjacent: 0,
      triggered: false,
      taken: false,
      revealedByPlan: false,
      disabled: false,
    };
  }
  for (let i = 0; i < cells.length; i += 1) {
    const before = floor.cells[i];
    const cell = cells[i];
    if (!showsAdjacentNumber(cell)) continue;
    const nextAdjacent = countDanger(cells, i, floor.cols, floor.rows);
    cells[i] = { ...cell, adjacent: nextAdjacent };
    if (before.revealed && nextAdjacent > before.adjacent) {
      changedNumbers.push(i);
    }
  }

  const nextFloor = {
    ...floor,
    cells,
    addedGuards: [...(floor.addedGuards ?? []), ...chosen],
  };
  return {
    run: replaceFloor(run, nextFloor),
    guardsAdded: chosen.length,
    guardIndexes: chosen,
    changedNumbers,
  };
}

function objectPlanOutcome(sourceFloor, seed) {
  if (!sourceFloor) return OBJECT_PLAN_OUTCOMES[0];
  const index = sourceFloor.objectPlanIndex;
  const cell =
    Number.isInteger(index) && sourceFloor.cells
      ? sourceFloor.cells[index]
      : null;
  if (cell && OBJECT_PLAN_OUTCOMES.includes(cell.planOutcome)) {
    return cell.planOutcome;
  }
  // Legacy saves predate planOutcome: derive it with the same floor RNG.
  return objectPlanOutcomeFor({
    cols: sourceFloor.cols,
    rows: sourceFloor.rows,
    seed,
    floorIndex: sourceFloor.index,
  });
}

function applyPlansToFloor(floor, inventory, seed, sourceFloor) {
  const cells = floor.cells.map((cell) => ({ ...cell }));
  let key = false;
  let outcome = null;
  let sirenDisabled = false;

  if (inventory.objectPlan) {
    outcome = objectPlanOutcome(sourceFloor, seed);
    if (outcome === 'key') {
      key = true;
      revealPlannedCell(cells, floor.keyIndex, {
        revealedByPlan: true,
        taken: true,
      });
    } else if (outcome === 'exit') {
      revealPlannedCell(cells, floor.exitIndex, { revealedByPlan: true });
    } else if (outcome === 'siren') {
      // Never create a siren: only a siren already present on this floor.
      const sirenIndex = floor.sirenIndex;
      if (
        sirenIndex !== null &&
        sirenIndex !== undefined &&
        cells[sirenIndex] &&
        cells[sirenIndex].type === CELL.SIREN
      ) {
        revealPlannedCell(cells, sirenIndex, {
          revealedByPlan: true,
          disabled: true,
        });
        sirenDisabled = true;
      }
    }
  }

  if (inventory.enemyPlan) {
    const rng = mulberry32(
      hashSeed(`casing:enemy-plan:${seed >>> 0}:${sourceFloor?.index}:${floor.index}`),
    );
    // The Security plan only picks from the original guard/camera set: guards
    // that a siren added on a previous floor never exist here, and an already
    // revealed threat is never double-revealed.
    const added = new Set(floor.addedGuards ?? []);
    const threats = [];
    for (let index = 0; index < cells.length; index += 1) {
      const type = cells[index].type;
      if (type === CELL.GUARD || type === CELL.CAMERA) {
        if (!added.has(index) && !cells[index].revealed) threats.push(index);
      }
    }
    if (threats.length > 0) {
      const target = threats[nextInt(rng, threats.length)];
      revealPlannedCell(cells, target, {
        revealedByPlan: true,
        adjacent: countDanger(cells, target, floor.cols, floor.rows),
        ...(cells[target].type === CELL.CAMERA
          ? { zone: floor.neutralized === true ? 'spent' : 'live' }
          : {}),
      });
    }
  }

  return {
    floor: { ...floor, cells },
    key,
    objectOutcome: outcome,
    sirenDisabled,
  };
}

/** Build a new three-floor run. */
export function createRun({
  cols = DEFAULT_COLUMNS,
  rows = DEFAULT_ROWS,
  seed = 1,
} = {}) {
  assertInteger(cols, 'cols', COLUMNS_MIN, COLUMNS_MAX);
  assertInteger(rows, 'rows', ROWS_MIN, ROWS_MAX);
  if (!Number.isFinite(seed) || !Number.isInteger(seed)) {
    throw new TypeError('seed must be an integer.');
  }

  const dimensions = [
    ...FIXED_FLOOR_DIMENSIONS,
    { cols, rows },
  ];
  const floors = Array.from({ length: FLOOR_COUNT }, (_, floorIndex) =>
    generateFloor({
      cols: dimensions[floorIndex].cols,
      rows: dimensions[floorIndex].rows,
      seed,
      floorIndex,
    }),
  );

  return {
    seed: seed >>> 0,
    floors,
    floorIndex: 0,
    alarm: 0,
    alarmMax: ALARM_MAX,
    artifacts: 0,
    artifactTarget: ARTIFACT_TARGET,
    inventory: {
      key: false,
      objectPlan: false,
      enemyPlan: false,
    },
    phase: PHASE.PLAYING,
    lossCause: null,
  };
}

/** First tap: mark a hidden cell. Marks cost nothing. */
export function markCell(run, index) {
  if (run.phase !== PHASE.PLAYING) return noop(run, 'phase');
  if (!isInBounds(run, index)) return noop(run, 'bounds');

  const cell = floorOf(run).cells[index];
  if (cell.revealed) return noop(run, 'revealed');
  if (cell.marked) return noop(run, 'marked');

  const next = updateCell(run, index, { marked: true });
  return {
    run: next,
    changed: true,
    reason: null,
    event: { type: EVENT.MARK, index },
  };
}

/** Long-press or right-click: remove a mark. Also costs nothing. */
export function clearMark(run, index) {
  if (run.phase !== PHASE.PLAYING) return noop(run, 'phase');
  if (!isInBounds(run, index)) return noop(run, 'bounds');

  const cell = floorOf(run).cells[index];
  if (!cell.marked) return noop(run, 'marked');

  const next = updateCell(run, index, { marked: false });
  return {
    run: next,
    changed: true,
    reason: null,
    event: { type: EVENT.CLEAR, index },
  };
}

/** Advance to the next floor. Requires the current floor artifact. */
export function nextFloor(run) {
  if (run.phase !== PHASE.PLAYING) return noop(run, 'phase');
  const current = floorOf(run);
  if (current.artifactsTaken < ARTIFACTS_PER_FLOOR) return exitLocked(run);
  if (run.floorIndex >= run.floors.length - 1) return noop(run, 'last-floor');

  const objectPlan = run.inventory.objectPlan;
  const enemyPlan = run.inventory.enemyPlan;
  const nextIndex = run.floorIndex + 1;
  const floors = run.floors.slice();
  const planned = applyPlansToFloor(
    floors[nextIndex],
    run.inventory,
    run.seed,
    run.floors[run.floorIndex],
  );
  floors[nextIndex] = planned.floor;

  return {
    run: {
      ...run,
      floors,
      floorIndex: nextIndex,
      inventory: {
        key: planned.key,
        objectPlan: false,
        enemyPlan: false,
      },
    },
    changed: true,
    reason: null,
    event: {
      type: EVENT.FLOOR_ADVANCE,
      floor: nextIndex + 1,
      floorCount: run.floors.length,
      plansApplied: {
        object: objectPlan,
        enemy: enemyPlan,
        objectOutcome: planned.objectOutcome,
        sirenDisabled: planned.sirenDisabled,
      },
    },
  };
}

/** Tap the known EXIT: transition on F1/F2, win on F3. */
export function tryExit(run) {
  if (run.phase !== PHASE.PLAYING) return noop(run, 'phase');
  const floor = floorOf(run);
  if (floor.artifactsTaken < ARTIFACTS_PER_FLOOR) return exitLocked(run);

  if (run.floorIndex < run.floors.length - 1) return nextFloor(run);
  if (run.artifacts < run.artifactTarget) return exitLocked(run);

  return {
    run: { ...run, phase: PHASE.WON },
    changed: true,
    reason: null,
    event: {
      type: EVENT.WON,
      floor: run.floorIndex + 1,
      artifacts: run.artifacts,
      alarm: run.alarm,
    },
  };
}

/** Open one hidden cell, or resolve a tap on an already-open cell. */
function openCellOnce(run, index) {
  if (run.phase !== PHASE.PLAYING) return noop(run, 'phase');
  if (!isInBounds(run, index)) return noop(run, 'bounds');

  const floor = floorOf(run);
  const cell = floor.cells[index];

  if (cell.type === CELL.ENTRY) {
    return {
      run,
      changed: false,
      reason: 'entry',
      event: { type: EVENT.ALREADY_OPEN, index },
    };
  }

  if (cell.type === CELL.EXIT) {
    if (!cell.revealed) {
      const revealed = updateCell(run, index, revealedPatch());
      return applyCameraZoneAfterOpen(
        run,
        index,
        {
          run: revealed,
          changed: true,
          reason: null,
          event: {
            type: EVENT.EXIT_FOUND,
            index,
            floor: run.floorIndex + 1,
            floorArtifacts: floor.artifactsTaken,
            floorArtifactTarget: ARTIFACTS_PER_FLOOR,
            ready: floor.artifactsTaken >= ARTIFACTS_PER_FLOOR,
          },
        },
        true,
      );
    }
    return tryExit(run);
  }

  if (cell.type === CELL.SAFE) {
    if (cell.taken) {
      return {
        run,
        changed: false,
        reason: 'taken',
        event: { type: EVENT.ALREADY_OPEN, index },
      };
    }
    if (cell.revealed) {
      if (run.inventory.key) return takeArtifact(run, index, { keyUsed: true });
      return {
        run,
        changed: false,
        reason: 'safe-locked',
        event: {
          type: EVENT.SAFE_LOCKED,
          index,
          artifacts: run.artifacts,
          artifactTarget: run.artifactTarget,
          floorArtifacts: floor.artifactsTaken,
          floorArtifactTarget: ARTIFACTS_PER_FLOOR,
        },
      };
    }

    const revealed = updateCell(run, index, revealedPatch());
    if (run.inventory.key) {
      return applyCameraZoneAfterOpen(
        run,
        index,
        takeArtifact(revealed, index, { keyUsed: true }),
        true,
      );
    }
    return applyCameraZoneAfterOpen(
      run,
      index,
      {
        run: revealed,
        changed: true,
        reason: null,
        event: {
          type: EVENT.SAFE_LOCKED,
          index,
          artifacts: run.artifacts,
          artifactTarget: run.artifactTarget,
          floorArtifacts: floor.artifactsTaken,
          floorArtifactTarget: ARTIFACTS_PER_FLOOR,
        },
      },
      true,
    );
  }

  if (cell.type === CELL.ARTIFACT) {
    if (cell.taken || cell.revealed) {
      return {
        run,
        changed: false,
        reason: 'taken',
        event: { type: EVENT.ALREADY_OPEN, index },
      };
    }
    return applyCameraZoneAfterOpen(
      run,
      index,
      takeArtifact(run, index, { keyUsed: false }),
      true,
    );
  }

  if (cell.type === CELL.KEY) {
    if (cell.taken) {
      return {
        run,
        changed: false,
        reason: 'taken',
        event: { type: EVENT.ALREADY_OPEN, index },
      };
    }
    const next = updateCell(run, index, { ...revealedPatch(), taken: true });
    return applyCameraZoneAfterOpen(
      run,
      index,
      {
        run: {
          ...next,
          inventory: { ...next.inventory, key: true },
        },
        changed: true,
        reason: null,
        event: { type: EVENT.KEY_FOUND, index, floor: run.floorIndex + 1 },
      },
      !cell.revealed,
    );
  }

  if (cell.type === CELL.GUARD || cell.type === CELL.CAMERA) {
    // Guards never fire again once revealed (including a guard revealed by
    // the Security plan): tapping them is always just an already-open no-op.
    if (
      (cell.type === CELL.GUARD && cell.revealed) ||
      (cell.revealed && cell.triggered)
    ) {
      return {
        run,
        changed: false,
        reason: 'revealed',
        event: { type: EVENT.ALREADY_OPEN, index },
      };
    }
    return applyCameraZoneAfterOpen(
      run,
      index,
      applyThreat(run, index, cell.type),
      !cell.revealed,
    );
  }

  if (cell.revealed) {
    return {
      run,
      changed: false,
      reason:
        cell.type === CELL.SIREN && cell.disabled ? 'disabled' : 'revealed',
      event: { type: EVENT.ALREADY_OPEN, index },
    };
  }

  if (cell.type === CELL.BREAKER) {
    // Breaker resolves before the zone check: it turns every live camera on
    // the floor spent, so this open never charges a zone and costs 0 alarm.
    const cells = floor.cells.slice();
    for (let i = 0; i < cells.length; i += 1) {
      const around = cells[i];
      if (around.type === CELL.CAMERA && around.zone === 'live') {
        cells[i] = { ...around, zone: 'spent' };
      }
    }
    cells[index] = { ...cells[index], ...revealedPatch(), taken: true };
    const next = replaceFloor(run, {
      ...floor,
      cells,
      neutralized: true,
    });
    return {
      run: next,
      changed: true,
      reason: null,
      event: {
        type: EVENT.BREAKER,
        index,
        alarm: run.alarm,
        floor: run.floorIndex + 1,
      },
    };
  }

  if (cell.type === CELL.BREATHER) {
    // Opens for 0. The alarm drops first (never below 0), then the ordinary
    // live-zone check still runs for this cell.
    const newAlarm = Math.max(0, run.alarm - BREATHER_ALARM);
    const drop = run.alarm - newAlarm;
    const next = updateCell(run, index, {
      ...revealedPatch(),
      taken: true,
    });
    return applyCameraZoneAfterOpen(
      run,
      index,
      {
        run: { ...next, alarm: newAlarm },
        changed: true,
        reason: null,
        event: {
          type: EVENT.BREATHER,
          index,
          drop,
          alarm: newAlarm,
          floor: run.floorIndex + 1,
        },
      },
      true,
    );
  }

  if (cell.type === CELL.SIREN) {
    if (cell.disabled) {
      // Deactivated by an Object plan: open from the floor start, inert.
      return {
        run,
        changed: false,
        reason: 'disabled',
        event: { type: EVENT.ALREADY_OPEN, index },
      };
    }
    if (cell.revealed && cell.triggered) {
      return {
        run,
        changed: false,
        reason: 'revealed',
        event: { type: EVENT.ALREADY_OPEN, index },
      };
    }
    if (!cell.revealed) {
      // Reveal for 0, then the guard effect, then the ordinary zone check.
      const revealed = updateCell(run, index, {
        ...revealedPatch(),
        triggered: true,
      });
      const effect = applySirenEffect(revealed, index);
      const event = {
        type: EVENT.SIREN,
        index,
        alarm: effect.run.alarm,
        floor: run.floorIndex + 1,
        guardsAdded: effect.guardsAdded,
        guardIndexes: effect.guardIndexes,
        changedNumbers: effect.changedNumbers,
      };
      return applyCameraZoneAfterOpen(
        run,
        index,
        {
          run: effect.run,
          changed: true,
          reason: null,
          event,
        },
        true,
      );
    }
    return {
      run,
      changed: false,
      reason: 'revealed',
      event: { type: EVENT.ALREADY_OPEN, index },
    };
  }

  if (cell.type === CELL.PLAN) {
    const next = updateCell(run, index, revealedPatch());
    const slot =
      cell.planType === PLAN_TYPE.FLOOR
        ? PLAN_SLOT.OBJECT
        : PLAN_SLOT.ENEMY;
    const inventoryKey = cell.planType === PLAN_TYPE.FLOOR ? 'objectPlan' : 'enemyPlan';
    return applyCameraZoneAfterOpen(
      run,
      index,
      {
        run: {
          ...next,
          inventory: {
            ...next.inventory,
            [inventoryKey]: true,
          },
        },
        changed: true,
        reason: null,
        event: {
          type: EVENT.PLAN_FOUND,
          index,
          planType: cell.planType,
          slot,
          floor: run.floorIndex + 1,
        },
      },
      true,
    );
  }

  const next = updateCell(run, index, revealedPatch());
  return applyCameraZoneAfterOpen(
    run,
    index,
    {
      run: next,
      changed: true,
      reason: null,
      event: {
        type: EVENT.OPEN_EMPTY,
        index,
        adjacent: cell.adjacent,
        floor: run.floorIndex + 1,
      },
    },
    true,
  );
}

/**
 * BFS zero cascade: every hidden non-threat neighbour of a zero opens through
 * the ordinary open path, in `neighbors()` row-major order. Hidden cells in a
 * live camera zone are skipped and stay hidden (marks intact). Stops at LOST.
 */
function cascadeFrom(run, startIndex, startEvent, startOpened) {
  let next = run;
  const events = startEvent ? [startEvent] : [];
  const opened = [...startOpened];
  const queue = [startIndex];

  while (queue.length > 0 && next.phase === PHASE.PLAYING) {
    const index = queue.shift();
    const floor = floorOf(next);
    for (const neighbour of neighbors(index, floor.cols, floor.rows)) {
      if (next.phase !== PHASE.PLAYING) break;
      const currentFloor = floorOf(next);
      const cell = currentFloor.cells[neighbour];
      if (!cell || cell.revealed) continue;
      if (inCameraZone(next, neighbour)) continue;
      const single = openCellOnce(next, neighbour);
      if (!single.changed) continue;
      next = single.run;
      if (single.event) events.push(single.event);
      opened.push(neighbour);
      if (next.phase !== PHASE.PLAYING) break;
      if (single.event?.type === EVENT.LOST) break;
      const openedCell = floorOf(next).cells[neighbour];
      if (isZeroTriggerCell(openedCell)) queue.push(neighbour);
    }
  }

  return {
    run: next,
    changed: true,
    reason: null,
    event: events[events.length - 1] ?? null,
    events,
    opened,
  };
}

/**
 * Open a hidden cell (possibly cascading) or resolve a tap on an already-open
 * cell. `event` stays the last event for compatibility; `events` is the full
 * chronological list and `opened` lists every newly opened cell index.
 */
export function openCell(run, index) {
  if (run.phase !== PHASE.PLAYING) return noop(run, 'phase');
  if (!isInBounds(run, index)) return noop(run, 'bounds');

  const cell = floorOf(run).cells[index];
  const wasHidden = !cell.revealed;
  const single = openCellOnce(run, index);
  if (!single.event) return single;
  const opened = wasHidden && single.changed ? [index] : [];
  if (
    single.changed &&
    wasHidden &&
    single.run.phase === PHASE.PLAYING &&
    isZeroTriggerCell(floorOf(single.run).cells[index])
  ) {
    return cascadeFrom(single.run, index, single.event, opened);
  }
  return { ...single, events: [single.event], opened };
}

/**
 * Chord on an open EMPTY cell with adjacent > 0: when exactly `adjacent`
 * hidden neighbours are marked, open every hidden unmarked neighbour in
 * row-major order through the normal open path (zones charge, threats fire),
 * resolving any zero cascade immediately. Marked cells are not opened here.
 */
export function chordCell(run, index) {
  if (run.phase !== PHASE.PLAYING) return noop(run, 'phase');
  if (!isInBounds(run, index)) return noop(run, 'bounds');
  const floor = floorOf(run);
  const cell = floor.cells[index];
  if (!cell || !cell.revealed || cell.type !== CELL.EMPTY) {
    return { run, changed: false, reason: 'revealed', event: null, events: [], opened: [] };
  }
  if (cell.adjacent === 0) {
    return { run, changed: false, reason: 'zero', event: null, events: [], opened: [] };
  }
  const hidden = neighbors(index, floor.cols, floor.rows).filter(
    (neighbour) => !floor.cells[neighbour].revealed,
  );
  if (hidden.length === 0) {
    return { run, changed: false, reason: 'revealed', event: null, events: [], opened: [] };
  }
  const marked = hidden.filter((neighbour) => floor.cells[neighbour].marked);
  const unmarked = hidden.filter((neighbour) => !floor.cells[neighbour].marked);
  if (marked.length !== cell.adjacent) {
    return {
      run,
      changed: false,
      reason: 'chord-need',
      event: null,
      events: [],
      opened: [],
      marked: marked.length,
      count: cell.adjacent,
    };
  }
  if (unmarked.length === 0) {
    return {
      run,
      changed: false,
      reason: 'chord-nothing',
      event: null,
      events: [],
      opened: [],
      marked: marked.length,
      count: cell.adjacent,
    };
  }

  let next = run;
  const events = [];
  const opened = [];
  for (const target of unmarked) {
    if (next.phase !== PHASE.PLAYING) break;
    const targetCell = floorOf(next).cells[target];
    if (!targetCell || targetCell.revealed) continue;
    const single = openCellOnce(next, target);
    if (!single.changed) continue;
    next = single.run;
    if (single.event) events.push(single.event);
    opened.push(target);
    if (next.phase !== PHASE.PLAYING) break;
    if (isZeroTriggerCell(floorOf(next).cells[target])) {
      const cascade = cascadeFrom(next, target, null, []);
      next = cascade.run;
      events.push(...cascade.events);
      opened.push(...cascade.opened);
      if (next.phase !== PHASE.PLAYING) break;
    }
  }
  if (events.length === 0) {
    return { run: next, changed: false, reason: 'revealed', event: null, events: [], opened: [] };
  }
  return {
    run: next,
    changed: true,
    reason: null,
    event: events[events.length - 1],
    events,
    opened,
  };
}

/**
 * Two-tap contract: hidden+unmarked -> mark; hidden+marked or open -> open.
 * An already-open EMPTY cell resolves a chord instead.
 */
export function tapCell(run, index) {
  if (run.phase !== PHASE.PLAYING) return noop(run, 'phase');
  if (!isInBounds(run, index)) return noop(run, 'bounds');

  const cell = floorOf(run).cells[index];
  if (cell.revealed && cell.type === CELL.EMPTY) return chordCell(run, index);
  if (cell.revealed || cell.marked) return openCell(run, index);
  return markCell(run, index);
}
