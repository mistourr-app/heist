/**
 * Player-facing copy facade. The strings themselves live in src/i18n/en.js and
 * src/i18n/ru.js; this module keeps the historical COPY API for the UI and the
 * tests, resolving every value through the active locale.
 */

import {
  ARTIFACTS_PER_FLOOR,
  CAMERA_ALARM,
  CELL,
  GUARD_ALARM,
  PLAN_TYPE,
} from '../engine/constants.js';
import { plural, t, tList } from '../i18n/index.js';

export const VERSION = '0.1.0';

const HOW_ENTITIES = Object.freeze([
  'guard',
  'camera',
  'zone',
  'siren',
  'breaker',
  'breather',
  'entry',
  'key',
  'safe',
  'artifact',
  'exit',
  'mark',
  'objectPlan',
  'enemyPlan',
]);

function threatWord(count) {
  return plural(
    count,
    t('status.threatOne'),
    t('status.threatFew'),
    t('status.threatMany'),
  );
}

function nearby(count) {
  if (count === 0) return t('status.nearbyZero');
  return t('status.nearby', { count, threat: threatWord(count) });
}

function threatsNearby(count) {
  return t('aria.threatsNearby', {
    count,
    threat: threatWord(count),
  });
}

export function planName(type) {
  return type === PLAN_TYPE.GUARD
    ? t('hud.enemyPlan').toLowerCase()
    : t('hud.objectPlan').toLowerCase();
}

export function slotLabel(slot) {
  if (slot === 'key') return t('hud.key');
  if (slot === 'objectPlan') return t('hud.objectPlan');
  return t('hud.enemyPlan');
}

export const COPY = Object.freeze({
  get boardLabel() {
    return t('board.label');
  },
  get start() {
    return t('home.start');
  },
  get continue() {
    return t('home.continue');
  },
  continueMeta: (run) =>
    t('home.continueMeta', {
      floor: run.floorIndex + 1,
      total: run.floors.length,
      alarm: run.alarm,
      max: run.alarmMax,
    }),
  continueAria: (run) =>
    t('home.continueAria', {
      floor: run.floorIndex + 1,
      total: run.floors.length,
      alarm: run.alarm,
      max: run.alarmMax,
    }),
  get resumeRun() {
    return t('home.resumeRun');
  },
  get settings() {
    return t('home.settings');
  },
  get howToPlay() {
    return t('home.howToPlay');
  },

  get floorLabel() {
    return t('hud.floor');
  },
  floorValue: (floor, total) => `${floor}/${total}`,
  get alarmLabel() {
    return t('hud.alarm');
  },
  alarmValue: (alarm, max) => `${alarm}/${max}`,
  get artifactLabel() {
    return t('hud.artifacts');
  },
  artifactAria: (count) =>
    t('hud.artifactAria', { count, target: ARTIFACTS_PER_FLOOR }),
  get inventoryLabel() {
    return t('hud.inventory');
  },
  get settingsLabel() {
    return t('settings.title');
  },

  get slotLabels() {
    return {
      key: t('hud.key'),
      objectPlan: t('hud.objectPlan'),
      enemyPlan: t('hud.enemyPlan'),
    };
  },

  /** Filled/empty state word for the slot aria-label. */
  slotState: (filled) => (filled ? t('hud.filled') : t('hud.empty')),

  get intro() {
    return t('status.intro');
  },
  get mark() {
    return t('status.mark');
  },
  get clear() {
    return t('status.clear');
  },
  get alreadyOpen() {
    return t('status.alreadyOpen');
  },
  empty: (count) => nearby(count),
  openedCount: (count) => t('status.openedCount', { count }),
  cascadeEmpty: (count) => t('status.cascadeEmpty', { count }),
  chordNeed: (count, marked) => t('status.chordNeed', { count, marked }),
  get chordNothing() {
    return t('status.chordNothing');
  },
  markRisk: (max) => t('status.markRisk', { max }),

  guard: (alarm, max) =>
    t('status.guard', { delta: GUARD_ALARM, alarm, max }),
  camera: (alarm, max) =>
    t('status.camera', { delta: CAMERA_ALARM, alarm, max }),
  siren: (count, alarm, max) =>
    t('status.siren', {
      count,
      guards: plural(
        count,
        t('status.guardOne'),
        t('status.guardFew'),
        t('status.guardMany'),
      ),
      alarm,
      max,
    }),
  sirenNoGuards: (alarm, max) => t('status.sirenNoGuards', { alarm, max }),
  cameraLive: (alarm, max) =>
    t('status.cameraLive', { alarm, max }),
  cameraLiveZone: (alarm, max, delta) =>
    t('status.cameraLiveZone', { delta, alarm, max }),
  cameraSpent: (alarm, max) =>
    t('status.cameraSpent', { alarm, max }),
  cameraZone: (alarm, max, delta) =>
    t('status.cameraZone', { delta, alarm, max }),
  guardZone: (alarm, max, delta) =>
    t('status.guardZone', { delta, alarm, max }),
  breaker: (alarm, max) => t('status.breaker', { alarm, max }),
  breather: (drop, alarm, max) =>
    t('status.breather', { delta: drop, alarm, max }),
  breatherZero: (alarm, max) => t('status.breatherZero', { alarm, max }),
  breatherZone: (drop, zoneDelta, alarm, max) =>
    t('status.breatherZone', { delta: drop, zoneDelta, alarm, max }),
  breatherZeroZone: (zoneDelta, alarm, max) =>
    t('status.breatherZeroZone', { zoneDelta, alarm, max }),
  zoneSuffix: (alarm, max, delta) =>
    t('status.zoneSuffix', { delta, alarm, max }),
  lost: (max) => t('status.lost', { max }),
  get keyFound() {
    return t('status.keyFound');
  },
  planFound: (type) =>
    type === PLAN_TYPE.GUARD
      ? t('status.planEnemy')
      : t('status.planObject'),
  get safeLocked() {
    return t('status.safeLocked');
  },
  artifact: (event) => {
    const params = {
      floorCount: event.floorArtifacts,
      floorTarget: event.floorArtifactTarget,
      total: event.artifacts,
      target: event.artifactTarget,
    };
    const base = event.keyUsed
      ? t('status.artifactKeyUsed', params)
      : t('status.artifact', params);
    return event.floorComplete
      ? `${base}${t('status.exitReadySuffix')}`
      : base;
  },
  exitLocked: (floorArtifacts, target) =>
    t('status.exitLocked', { count: floorArtifacts, target }),
  exitFound: (floorArtifacts, target) =>
    floorArtifacts >= target
      ? t('status.exitFound')
      : t('status.exitFoundLocked', { target }),
  floorAdvance: (floor, total, plans) => {
    const parts = [t('status.floorAdvance', { floor, total })];
    const object = plans?.object;
    const enemy = plans?.enemy;
    const sirenDisabled = plans?.sirenDisabled === true;
    if (object && enemy) {
      parts.push(t('status.plansApplied'));
    } else if (object && !sirenDisabled) {
      parts.push(t('status.plansObject'));
    } else if (enemy) {
      parts.push(t('status.plansEnemy'));
    }
    if (sirenDisabled) parts.push(t('status.objectPlanSiren'));
    return parts.join(' ');
  },
  get won() {
    return t('status.won');
  },

  resultWon: (run) => ({
    kicker: t('result.wonKicker'),
    title: t('result.wonTitle'),
    text: t('result.wonText', {
      artifacts: run.artifacts,
      target: run.artifactTarget,
      alarm: run.alarm,
      max: run.alarmMax,
    }),
  }),
  resultLost: (run) => ({
    kicker: t('result.lostKicker'),
    title: t('result.lostTitle'),
    text: t('result.lostText', {
      floor: run.floorIndex + 1,
      artifacts: run.artifacts,
      target: run.artifactTarget,
      alarm: run.alarm,
      max: run.alarmMax,
    }),
    reason: t(
      run.lossCause === 'camera'
        ? 'result.lostReasonCamera'
        : 'result.lostReasonGuard',
      { floor: run.floorIndex + 1 },
    ),
  }),
  get resultStats() {
    return {
      artifacts: t('result.artifacts'),
      alarm: t('result.alarm'),
      floor: t('result.floor'),
    };
  },
  get newHeist() {
    return t('result.newHeist');
  },
  get newHeistLabel() {
    return t('result.newHeistLabel');
  },
  get viewBoard() {
    return t('result.viewBoard');
  },
  get backToResult() {
    return t('result.backToResult');
  },
  get bootError() {
    return t('errors.boot');
  },

  slotDescription: (slot, run) => {
    if (slot === 'key') {
      return run.inventory.key
        ? t('descriptions.slot.keyFull')
        : t('descriptions.slot.keyEmpty');
    }
    if (slot === 'objectPlan') {
      return run.inventory.objectPlan
        ? t('descriptions.slot.objectFull')
        : t('descriptions.slot.objectEmpty');
    }
    return run.inventory.enemyPlan
      ? t('descriptions.slot.enemyFull')
      : t('descriptions.slot.enemyEmpty');
  },

  cellDescription: (cell, run) => {
    const floor = run.floors[run.floorIndex];
    if (cell.type === CELL.EMPTY) return nearby(cell.adjacent);

    if (cell.type === CELL.GUARD) {
      return cell.triggered
        ? t('descriptions.cell.guardTriggered')
        : t('descriptions.cell.guardActive');
    }
    if (cell.type === CELL.CAMERA) {
      if (cell.zone === 'live') return t('descriptions.cell.cameraLive');
      if (cell.zone === 'spent') return t('descriptions.cell.cameraSpent');
      return t('descriptions.cell.cameraTriggered');
    }
    if (cell.type === CELL.SIREN) {
      return cell.disabled
        ? t('descriptions.cell.sirenOff')
        : t('descriptions.cell.sirenTriggered');
    }
    if (cell.type === CELL.KEY) {
      return cell.taken
        ? t('descriptions.cell.keyCollected')
        : t('descriptions.cell.key');
    }
    if (cell.type === CELL.BREAKER) {
      return t('descriptions.cell.breaker');
    }
    if (cell.type === CELL.BREATHER) {
      return cell.taken
        ? t('descriptions.cell.breatherUsed')
        : t('descriptions.cell.breather');
    }
    if (cell.type === CELL.PLAN) {
      return cell.planType === PLAN_TYPE.GUARD
        ? t('descriptions.cell.planEnemy')
        : t('descriptions.cell.planObject');
    }
    if (cell.type === CELL.ARTIFACT) {
      return t('descriptions.cell.artifact', {
        count: floor.artifactsTaken,
        target: ARTIFACTS_PER_FLOOR,
      });
    }
    if (cell.type === CELL.SAFE) {
      if (cell.taken) return t('descriptions.cell.safeEmpty');
      return run.inventory.key
        ? t('descriptions.cell.safeReady')
        : t('descriptions.cell.safeLocked');
    }
    if (cell.type === CELL.ENTRY) return t('descriptions.cell.entry');
    if (cell.type === CELL.EXIT) {
      return floor.artifactsTaken >= ARTIFACTS_PER_FLOOR
        ? t('descriptions.cell.exitReady')
        : t('descriptions.cell.exitLocked', {
            count: floor.artifactsTaken,
            target: ARTIFACTS_PER_FLOOR,
          });
    }
    return '';
  },

  cellLabel: ({
    row,
    col,
    cell,
    actionable,
    inCameraZone = false,
    risky = false,
    chordReady = false,
  }) => {
    const base = t('aria.row', { row: row + 1, col: col + 1 });
    if (!cell.revealed) {
      return `${base}, ${t('aria.hidden')}${
        cell.marked ? `, ${t('aria.marked')}` : ''
      }${inCameraZone ? `, ${t('aria.inCameraZone')}` : ''}${
        risky ? `, ${t('aria.riskyStep')}` : ''
      }`;
    }
    if (cell.type === CELL.EMPTY) {
      return `${base}, ${t('aria.open')}, ${threatsNearby(cell.adjacent)}${
        chordReady ? `, ${t('aria.chordReady')}` : ''
      }`;
    }
    if (cell.type === CELL.GUARD) {
      const planned = cell.revealedByPlan
        ? `, ${threatsNearby(cell.adjacent)}`
        : '';
      const state = cell.triggered
        ? t('aria.alreadyTriggeredGuard')
        : t('aria.activeGuard');
      return `${base}, ${t('aria.guard')}, ${state}${planned}`;
    }
    if (cell.type === CELL.CAMERA) {
      const planned = cell.revealedByPlan
        ? `, ${threatsNearby(cell.adjacent)}`
        : '';
      const state = cell.triggered
        ? t('aria.alreadyTriggeredCamera')
        : t('aria.activeCamera');
      const zone =
        cell.zone === 'live'
          ? `, ${t('aria.cameraZoneLive')}`
          : cell.zone === 'spent'
            ? `, ${t('aria.cameraZoneSpent')}`
            : '';
      return `${base}, ${t('aria.camera')}, ${state}${zone}${planned}`;
    }
    if (cell.type === CELL.SIREN) {
      if (cell.disabled) {
        return `${base}, ${t('aria.siren')}, ${t('aria.sirenOff')}, ${threatsNearby(
          cell.adjacent,
        )}`;
      }
      const state = cell.triggered
        ? t('aria.sirenTriggered')
        : t('aria.activeSiren');
      return `${base}, ${t('aria.siren')}, ${state}`;
    }
    if (cell.type === CELL.KEY) {
      return `${base}, ${t('aria.key')}, ${threatsNearby(cell.adjacent)}`;
    }
    if (cell.type === CELL.BREAKER) {
      return `${base}, ${t('aria.breaker')}, ${t('aria.breakerOff')}, ${threatsNearby(
        cell.adjacent,
      )}`;
    }
    if (cell.type === CELL.BREATHER) {
      const state = cell.taken ? `, ${t('aria.breatherUsed')}` : '';
      return `${base}, ${t('aria.breather')}${state}, ${threatsNearby(
        cell.adjacent,
      )}`;
    }
    if (cell.type === CELL.PLAN) {
      const name =
        cell.planType === PLAN_TYPE.GUARD
          ? t('aria.planEnemy')
          : t('aria.planObject');
      return `${base}, ${name}, ${threatsNearby(cell.adjacent)}`;
    }
    if (cell.type === CELL.ARTIFACT) {
      return `${base}, ${t('aria.artifactCollected')}, ${threatsNearby(
        cell.adjacent,
      )}`;
    }
    if (cell.type === CELL.SAFE) {
      if (cell.taken) {
        return `${base}, ${t('aria.safe')}, ${t('aria.empty')}, ${threatsNearby(
          cell.adjacent,
        )}`;
      }
      return actionable
        ? `${base}, ${t('aria.safe')}, ${t('aria.readyToOpen')}, ${threatsNearby(
            cell.adjacent,
          )}`
        : `${base}, ${t('aria.lockedSafe')}, ${t('aria.keyRequired')}, ${threatsNearby(
            cell.adjacent,
          )}`;
    }
    if (cell.type === CELL.ENTRY) return `${base}, ${t('aria.entry')}`;
    if (cell.type === CELL.EXIT) {
      return `${base}, ${t('aria.exit')}, ${
        actionable ? t('aria.readyToLeave') : t('aria.locked')
      }`;
    }
    return base;
  },

  get settingsTitle() {
    return t('settings.title');
  },
  get close() {
    return t('settings.close');
  },
  get sound() {
    return t('settings.sound');
  },
  get ambient() {
    return t('settings.ambient');
  },
  get haptics() {
    return t('settings.haptics');
  },
  get volume() {
    return t('settings.volume');
  },
  get theme() {
    return t('settings.theme');
  },
  get themeSystem() {
    return t('settings.themeSystem');
  },
  get themeLight() {
    return t('settings.themeLight');
  },
  get themeDark() {
    return t('settings.themeDark');
  },
  get reduceMotion() {
    return t('settings.reduceMotion');
  },
  get motionSystem() {
    return t('settings.motionSystem');
  },
  get motionOn() {
    return t('settings.motionOn');
  },
  get motionOff() {
    return t('settings.motionOff');
  },
  get themeHelper() {
    return t('settings.themeHelper');
  },
  get motionHelper() {
    return t('settings.motionHelper');
  },
  get musicCredit() {
    return t('settings.musicCredit');
  },
  get musicStatus() {
    return {
      off: t('settings.musicOff'),
      loading: t('settings.musicLoading'),
      ready: t('settings.musicReady'),
      unavailable: t('settings.musicUnavailable'),
    };
  },
  get hapticsUnavailable() {
    return {
      short: t('settings.hapticsUnavailableShort'),
      ios: t('settings.hapticsIos'),
      androidFirefox: t('settings.hapticsAndroidFirefox'),
      generic: t('settings.hapticsGeneric'),
    };
  },
  get pause() {
    return t('hud.pause');
  },
  get paused() {
    return t('pause.title');
  },
  get pauseBody() {
    return t('pause.body');
  },
  pauseMeta: (run) =>
    t('pause.meta', {
      floor: run.floorIndex + 1,
      total: run.floors.length,
    }),
  get resume() {
    return t('pause.resume');
  },
  get home() {
    return t('pause.home');
  },
  get restart() {
    return t('pause.restart');
  },
  get howToPlayTitle() {
    return t('how.title');
  },
  get howToPlayContent() {
    const entities = {};
    for (const key of HOW_ENTITIES) {
      entities[key] = {
        name: t(`how.entities.${key}.name`),
        text: t(`how.entities.${key}.text`),
      };
    }
    return {
      title: t('how.title'),
      goal: {
        title: t('how.goal.title'),
        text: t('how.goal.text'),
      },
      moves: {
        title: t('how.moves.title'),
        items: tList('how.moves.items'),
      },
      alarm: {
        title: t('how.alarm.title'),
        items: tList('how.alarm.items'),
      },
      icons: {
        title: t('how.icons.title'),
        groupThreats: t('how.icons.groupThreats'),
        groupItems: t('how.icons.groupItems'),
        groupPlans: t('how.icons.groupPlans'),
        plansNote: t('how.icons.plansNote'),
      },
      entities,
      saving: {
        title: t('how.saving.title'),
        text: t('how.saving.text'),
      },
    };
  },
  get confirmRestart() {
    return {
      title: t('confirm.restartTitle'),
      text: t('confirm.restartText'),
      ok: t('confirm.restartOk'),
    };
  },
  get confirmNewRun() {
    return {
      title: t('confirm.newTitle'),
      text: t('confirm.newText'),
      ok: t('confirm.newOk'),
    };
  },
  get confirmExit() {
    return {
      title: t('confirm.exitTitle'),
      text: t('confirm.exitText'),
      ok: t('confirm.exitOk'),
    };
  },
  get cancel() {
    return t('confirm.cancel');
  },
  get footerNoAccount() {
    return t('footer.noAccount');
  },
  get footerOffline() {
    return t('footer.offline');
  },
  footerVersion: (build) =>
    t('footer.version', { version: VERSION, build }),
  homeVersion: (build) =>
    t('footer.homeVersion', { version: VERSION, build }),
  get footerSaved() {
    return t('footer.saved');
  },
});
