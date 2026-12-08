import { BRAND } from '../engine/brand.js';
import { CELL, DEFAULT_COLUMNS, EVENT, PHASE } from '../engine/constants.js';
import {
  clearMark,
  createRun,
  markCell,
  openCell,
  tapCell,
} from '../engine/game.js';
import { rowsForBox } from '../engine/geometry.js';
import {
  actionableFor,
  currentFloor,
  pendingSafeUnlock,
} from '../engine/selectors.js';
import { createFeedback } from '../styles/vendor/quiet-grid/quiet-grid-feedback.js';
import {
  createAnaLoader,
  TRACK_CACHE,
  TRACK_FADE_IN,
  TRACK_FADE_OUT,
  TRACK_FALLBACK_MS,
} from './ana-track.js';
import { createBoardView } from './board.js';
import { COPY } from './copy.js';
import {
  canFlash,
  feedbackFor,
  recentFlashes,
} from './alarm-feedback.js';
import { casingCueKit, CUE } from './feedback-kit.js';
import { createHud } from './hud.js';
import {
  addFlightCover,
  createFlightLayer,
  flyIcon,
  prefersReducedMotion,
  removeFlightLayer,
} from './motion.js';
import { createResultView } from './result.js';
import { createSettingsStorage, loadSettings } from './settings.js';

function randomSeed() {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const values = new Uint32Array(1);
    cryptoApi.getRandomValues(values);
    return values[0] >>> 0;
  }
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

function setText(root, selector, text) {
  const element = root.querySelector(selector);
  if (element) element.textContent = text;
}

export function createApp(root) {
  const homeScreen = root.querySelector('#home-screen');
  const gameScreen = root.querySelector('#game-screen');
  const gridMount = root.querySelector('#grid');
  const gameSettings = root.querySelector('#game-settings');
  const homeSettings = root.querySelector('#home-settings');
  const confirmDialog = root.querySelector('#confirm');
  const confirmTitle = root.querySelector('#confirm-title');
  const confirmText = root.querySelector('#confirm-text');
  const confirmOk = root.querySelector('#confirm-ok');
  const confirmCancel = root.querySelector('#confirm-cancel');

  let run = null;
  let pendingConfirm = null;
  let confirmReturn = null;
  let animating = false;
  let pendingAutoUnlock = false;
  /** Invalidates in-flight animations when the run or floor changes. */
  let runEpoch = 0;
  const activeFlightLayers = new Set();
  let flashTimes = [];
  let fieldFlashTimer = null;
  const alarmTicks = new Set();
  let settings = loadSettings();
  const settingButtons = [...root.querySelectorAll('button[data-setting]')];
  const volumeInputs = [...root.querySelectorAll('input[data-setting="volume"]')];
  let hapticsSupport = { supported: true, reason: 'api' };

  const anaLoader = createAnaLoader();
  const feedback = createFeedback({
    cueKit: casingCueKit,
    storage: createSettingsStorage(),
    sound: settings.sound,
    music: settings.music,
    haptics: settings.haptics,
    volume: settings.volume,
    track: {
      enabled: true,
      fallbackAfterMs: TRACK_FALLBACK_MS,
      url: new URL('./assets/audio/moby/ana.mp3', document.baseURI).href,
      cacheName: TRACK_CACHE,
      loop: true,
      gain: 1,
      fadeIn: TRACK_FADE_IN,
      fadeOut: TRACK_FADE_OUT,
      loader: anaLoader,
    },
    onStatus: (state) => {
      settings = state.settings;
      hapticsSupport = state.haptics;
      syncMusicStatus(state);
      syncHapticsSupport();
    },
    onChange: (next) => {
      settings = next;
      syncSettingsUI();
    },
  });
  settings = feedback.getSettings();
  hapticsSupport = feedback.getState().haptics;

  root.addEventListener('pointerdown', () => feedback.unlock(), { passive: true });
  root.addEventListener('keydown', () => feedback.unlock());

  const resultView = createResultView(root, {
    onNew: () => {
      uiClick();
      newRun({ focusBoard: true });
    },
    onView: () => {
      playCue(CUE.resultOpen);
      if (run) board.focusIndex(currentFloor(run).entryIndex);
      updateAmbient();
    },
  });
  const hud = createHud(root, {
    onSettings: () => {
      if (!animating) {
        feedback.unlock();
        playCue(CUE.settingsOpen);
        openDialog(gameSettings);
      }
    },
    onSlot: (slot) => {
      if (!run || animating) return;
      feedback.unlock();
      playCue(CUE.ui);
      hud.say(COPY.slotDescription(slot, run));
    },
  });
  const board = createBoardView({
    mount: gridMount,
    boardLabel: COPY.boardLabel,
    onTap: handleTap,
    onMark: handleMark,
    onClear: handleClear,
  });

  document.title = BRAND;

  setText(root, '#home-brand', BRAND);
  setText(root, '#home-start-label', COPY.start);
  setText(root, '#home-settings-open-label', COPY.settings);
  setText(root, '#game-settings-title', COPY.settingsTitle);
  setText(root, '#home-settings-title', COPY.settingsTitle);
  setText(root, '#game-settings-done', COPY.close);
  setText(root, '#home-settings-done', COPY.close);
  for (const selector of ['#game-settings-close', '#home-settings-close', '#confirm-close']) {
    root.querySelector(selector)?.setAttribute('aria-label', COPY.close);
  }
  setText(root, '#game-sound', COPY.sound);
  setText(root, '#game-music', COPY.music);
  setText(root, '#game-haptics', COPY.haptics);
  setText(root, '#home-sound', COPY.sound);
  setText(root, '#home-music', COPY.music);
  setText(root, '#home-haptics', COPY.haptics);
  setText(root, '#game-volume-label', COPY.volume);
  setText(root, '#home-volume-label', COPY.volume);
  setText(root, '#game-music-credit', COPY.musicCredit);
  setText(root, '#home-music-credit', COPY.musicCredit);
  setText(root, '#game-restart', COPY.restart);
  setText(root, '#game-exit', COPY.exit);
  setText(root, '#confirm-cancel', COPY.cancel);
  setText(root, '#footer-no-account', COPY.footerNoAccount);
  setText(root, '#footer-offline', COPY.footerOffline);
  setText(root, '#footer-saved', COPY.footerSaved);

  for (const button of settingButtons) {
    button.addEventListener('click', () => {
      togglePlayerSetting(button.dataset.setting);
    });
  }
  for (const input of volumeInputs) {
    input.addEventListener('input', () => {
      feedback.unlock();
      feedback.setVolume(input.value);
    });
    input.addEventListener('change', () => {
      playCue(CUE.ui);
    });
  }
  syncSettingsUI();

  const buildMeta = root
    .querySelector('meta[name="app-build"]')
    ?.getAttribute('content');
  const build = buildMeta && !buildMeta.startsWith('__') ? buildMeta : 'dev';
  setText(root, '#footer-version', COPY.footerVersion(build));
  setText(root, '#game-footer-version', COPY.footerVersion(build));
  setText(root, '#home-version', COPY.homeVersion(build));

  root.querySelector('#home-start').addEventListener('click', () => {
    feedback.unlock().then(() => {
      playCue(CUE.start);
      feedback.vibrate(CUE.start);
      startGame();
    });
  });
  root.querySelector('#home-settings-open').addEventListener('click', () => {
    feedback.unlock();
    playCue(CUE.settingsOpen);
    openDialog(homeSettings);
  });
  for (const [selector, dialog] of [
    ['#home-settings-close', homeSettings],
    ['#home-settings-done', homeSettings],
    ['#game-settings-close', gameSettings],
    ['#game-settings-done', gameSettings],
  ]) {
    root.querySelector(selector).addEventListener('click', () => {
      playCue(CUE.settingsClose);
      closeDialog(dialog);
    });
  }
  root.querySelector('#confirm-close').addEventListener('click', () => {
    playCue(CUE.settingsClose);
    closeDialog(confirmDialog);
  });
  root.querySelector('#game-restart').addEventListener('click', (event) => {
    playCue(CUE.restartOpen);
    feedback.vibrate(CUE.restartOpen);
    askConfirm('restart', event.currentTarget);
  });
  root.querySelector('#game-exit').addEventListener('click', (event) => {
    playCue(CUE.ui);
    askConfirm('exit', event.currentTarget);
  });

  confirmCancel.addEventListener('click', () => {
    playCue(CUE.settingsClose);
    closeDialog(confirmDialog);
  });
  confirmOk.addEventListener('click', () => {
    executeConfirm();
  });
  confirmDialog.addEventListener('close', () => {
    const returnTo = confirmReturn;
    pendingConfirm = null;
    confirmReturn = null;
    if (returnTo?.dialog) {
      openDialog(returnTo.dialog);
      const focus = returnTo.focus;
      if (focus?.isConnected) {
        requestAnimationFrame(() => focus.focus({ preventScroll: true }));
      }
    }
    updateAmbient();
  });
  for (const dialog of [gameSettings, homeSettings]) {
    dialog.addEventListener('close', updateAmbient);
  }
  root.querySelector('#result').addEventListener('close', updateAmbient);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateAmbient();
  });

  function openDialog(dialog) {
    if (!dialog.open) dialog.showModal();
    updateAmbient();
  }

  function closeDialog(dialog) {
    if (dialog.open) dialog.close();
    updateAmbient();
  }

  function createTrackedFlightLayer() {
    const layer = createFlightLayer();
    activeFlightLayers.add(layer);
    return layer;
  }

  function discardFlightLayer(layer) {
    activeFlightLayers.delete(layer);
    removeFlightLayer(layer);
  }

  /** Drop every flight visual when its run/floor no longer exists. */
  function cancelFlights() {
    for (const layer of activeFlightLayers) {
      const animations = layer.getAnimations?.({ subtree: true }) ?? [];
      for (const animation of animations) animation.cancel();
      removeFlightLayer(layer);
    }
    activeFlightLayers.clear();
  }

  function askConfirm(kind, trigger = null) {
    const copy = kind === 'restart' ? COPY.confirmRestart : COPY.confirmExit;
    const returnDialog = gameSettings.open
      ? gameSettings
      : homeSettings.open
        ? homeSettings
        : null;
    pendingConfirm = kind;
    confirmReturn = returnDialog ? { dialog: returnDialog, focus: trigger } : null;
    confirmTitle.textContent = copy.title;
    confirmText.textContent = copy.text;
    confirmOk.textContent = copy.ok;
    if (returnDialog) closeDialog(returnDialog);
    openDialog(confirmDialog);
  }

  function executeConfirm() {
    const action = pendingConfirm;
    pendingConfirm = null;
    confirmReturn = null;
    if (action === 'restart') {
      playCue(CUE.restartConfirm);
      feedback.vibrate(CUE.restartConfirm);
      closeDialog(confirmDialog);
      closeDialog(gameSettings);
      if (gameScreen.hidden) startGame();
      else newRun({ focusBoard: true });
    } else if (action === 'exit') {
      playCue(CUE.exitHome);
      feedback.vibrate(CUE.exitHome);
      closeDialog(confirmDialog);
      closeDialog(gameSettings);
      exitToHome();
    } else {
      closeDialog(confirmDialog);
    }
  }

  function showHome() {
    closeDialog(gameSettings);
    closeDialog(homeSettings);
    closeDialog(confirmDialog);
    resultView.close();
    runEpoch += 1;
    cancelFlights();
    animating = false;
    pendingAutoUnlock = false;
    run = null;
    gameScreen.hidden = true;
    homeScreen.hidden = false;
    root.querySelector('#app').dataset.screen = 'home';
    updateAmbient();
    // Land focus on the screen, not on Start: the start screen must not paint
    // a row focus ring on load or on return. Tab still enters at Start.
    homeScreen.focus({ preventScroll: true });
  }

  function exitToHome() {
    showHome();
  }

  function startGame() {
    homeScreen.hidden = true;
    gameScreen.hidden = false;
    root.querySelector('#app').dataset.screen = 'game';
    newRun({ focusBoard: true });
  }

  function measureRows() {
    const field = gridMount.parentElement ?? gridMount;
    const rect = field.getBoundingClientRect();
    const width = rect.width > 0 ? rect.width : Math.min(430, window.innerWidth) - 20;
    const height =
      rect.height > 0 ? rect.height : Math.max(320, window.innerHeight - 160);
    return rowsForBox({ cols: DEFAULT_COLUMNS, width, height });
  }

  function newRun({ focusBoard = false } = {}) {
    resultView.close();
    runEpoch += 1;
    cancelFlights();
    animating = false;
    pendingAutoUnlock = false;
    run = createRun({
      cols: DEFAULT_COLUMNS,
      rows: measureRows(),
      seed: randomSeed(),
    });

    alarmTicks.clear();
    feedback.setAlarm(0);
    board.update(run);
    hud.update(run);
    hud.say(COPY.intro);
    updateAmbient();
    if (focusBoard) board.focusIndex(currentFloor(run).entryIndex);
  }

  function messageFor(event) {
    switch (event.type) {
      case EVENT.MARK:
        return COPY.mark;
      case EVENT.CLEAR:
        return COPY.clear;
      case EVENT.OPEN_EMPTY:
        return COPY.empty(event.adjacent);
      case EVENT.GUARD:
        return COPY.guard(event.alarm, run.alarmMax);
      case EVENT.CAMERA:
        return COPY.camera(event.alarm, run.alarmMax);
      case EVENT.LOST:
        return COPY.lost(run.alarmMax);
      case EVENT.KEY_FOUND:
        return COPY.keyFound;
      case EVENT.PLAN_FOUND:
        return COPY.planFound(event.planType);
      case EVENT.SAFE_LOCKED:
        return COPY.safeLocked;
      case EVENT.ARTIFACT:
        return COPY.artifact(event);
      case EVENT.EXIT_FOUND:
        return COPY.exitFound(event.floorArtifacts, event.floorArtifactTarget);
      case EVENT.EXIT_LOCKED:
        return COPY.exitLocked(event.floorArtifacts, event.floorArtifactTarget);
      case EVENT.FLOOR_ADVANCE:
        return COPY.floorAdvance(event.floor, event.floorCount, event.plansApplied);
      case EVENT.WON:
        return COPY.won;
      case EVENT.ALREADY_OPEN:
        return COPY.alreadyOpen;
      default:
        return null;
    }
  }

  function syncMusicStatus(state = feedback.getState()) {
    let text;
    if (!settings.music || !settings.sound) {
      text = COPY.musicStatus.off;
    } else {
      switch (state.track.status) {
        case 'ready':
          text = COPY.musicStatus.ready;
          break;
        case 'idle':
        case 'loading':
          text = COPY.musicStatus.loading;
          break;
        case 'off':
          text = COPY.musicStatus.off;
          break;
        default:
          text = COPY.musicStatus.unavailable;
      }
    }
    setText(root, '#game-music-status', text);
    setText(root, '#home-music-status', text);
  }

  function hapticsHintText() {
    if (hapticsSupport.reason === 'ios') {
      return COPY.hapticsUnavailable.ios;
    }
    if (hapticsSupport.reason === 'android-firefox') {
      return COPY.hapticsUnavailable.androidFirefox;
    }
    return COPY.hapticsUnavailable.generic;
  }

  function syncHapticsSupport() {
    const supported = hapticsSupport.supported;
    const helper = supported ? '' : hapticsHintText();
    for (const dialogId of ['game', 'home']) {
      const hint = root.querySelector(`#${dialogId}-haptics-hint`);
      if (hint) {
        hint.hidden = supported;
        hint.textContent = helper;
      }
    }
    for (const button of settingButtons) {
      if (button.dataset.setting !== 'haptics') continue;
      const hint = button.closest('dialog')?.querySelector('.setting-hint');
      if (!hint) continue;
      if (supported) button.removeAttribute('aria-describedby');
      else button.setAttribute('aria-describedby', hint.id);
    }
  }

  function syncSettingsUI() {
    for (const button of settingButtons) {
      const key = button.dataset.setting;
      if (!key) continue;
      const unavailable = key === 'haptics' && !hapticsSupport.supported;
      const on = !unavailable && Boolean(settings[key]);
      button.disabled = unavailable;
      if (unavailable) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
      button.setAttribute('aria-checked', String(on));
      const stateText = unavailable
        ? COPY.hapticsUnavailable.short
        : on
          ? 'on'
          : 'off';
      button.setAttribute('aria-label', `${COPY[key]}, ${stateText}`);
    }
    for (const input of volumeInputs) {
      input.value = String(settings.volume);
      input.style.setProperty('--_fill', `${settings.volume}%`);
      input.setAttribute('aria-label', COPY.volume);
      const output = root.querySelector(`#${input.id}-value`);
      if (output) output.textContent = String(settings.volume);
    }
    syncMusicStatus();
    syncHapticsSupport();
  }

  function togglePlayerSetting(key) {
    if (!key) return;
    if (key === 'haptics' && !hapticsSupport.supported) return;
    feedback.unlock();
    const next = !settings[key];
    const turningOffSound = key === 'sound' && !next;
    if (turningOffSound) playCue(CUE.toggleOff);
    settings = feedback.setEnabled(key, next);
    syncSettingsUI();
    if (!turningOffSound && settings.sound) {
      playCue(next ? CUE.toggleOn : CUE.toggleOff);
    }
    if (settings.haptics) {
      feedback.vibrate(next ? CUE.toggleOn : CUE.toggleOff);
    }
  }

  function uiClick() {
    feedback.unlock();
    playCue(CUE.ui);
  }

  /** Retry once after the first gesture unlocks a not-yet-running context. */
  function playCue(name, delay = 0) {
    if (feedback.play(name, delay)) return true;
    if (!feedback.getState().unlocked) {
      feedback.unlock().then((ok) => {
        if (ok) feedback.play(name, delay);
      });
    }
    return false;
  }

  function playEvent(event) {
    if (feedback.playEvent(event)) return true;
    if (!feedback.getState().unlocked) {
      feedback.unlock().then((ok) => {
        if (ok) feedback.playEvent(event);
      });
    }
    return false;
  }

  function updateAmbient() {
    const playing = Boolean(
      run &&
        run.phase === PHASE.PLAYING &&
        !gameScreen.hidden &&
        !gameSettings.open &&
        !homeSettings.open &&
        !confirmDialog.open &&
        !resultView.isOpen(),
    );
    feedback.setAmbient(playing);
    feedback.setAlarm(run?.alarm ?? 0);
  }

  function checkAlarmThresholds(event) {
    if (!event || (event.type !== EVENT.GUARD && event.type !== EVENT.CAMERA)) {
      return;
    }
    for (const [level, cue] of [
      [90, CUE.alarm90],
      [60, CUE.alarm60],
      [30, CUE.alarm30],
    ]) {
      if (run.alarm < level || alarmTicks.has(level)) continue;
      alarmTicks.add(level);
      playCue(cue, 0.22);
      feedback.vibrate(cue);
    }
  }

  function eventFeedback(event) {
    if (!event) return;
    playEvent(event);
    feedback.vibrateForEvent(event);
    if (event.type === EVENT.FLOOR_ADVANCE) {
      feedback.setAlarm(run.alarm);
    }
  }

  function alarmFeedback(source) {
    const now = performance.now();
    flashTimes = recentFlashes(flashTimes, now);
    if (!canFlash(flashTimes, now)) return;
    flashTimes.push(now);

    const profile = feedbackFor(source);
    const field = gridMount.parentElement;
    if (field) {
      if (fieldFlashTimer !== null) clearTimeout(fieldFlashTimer);
      field.classList.remove('is-alarm-flash', 'is-alarm-strong', 'is-alarm-soft');
      void field.offsetWidth;
      field.classList.add('is-alarm-flash', profile.className);
      fieldFlashTimer = window.setTimeout(() => {
        field.classList.remove('is-alarm-flash', 'is-alarm-strong', 'is-alarm-soft');
        fieldFlashTimer = null;
      }, profile.duration + 20);
    }
    hud.pulseAlarm(source);
  }

  function apply(outcome) {
    const wasPlaying = run.phase === PHASE.PLAYING;
    run = outcome.run;
    board.update(run);
    hud.update(run);
    feedback.setAlarm(run.alarm);

    if (outcome.event) {
      const message = messageFor(outcome.event);
      if (message) hud.say(message);
      if (outcome.event.type === EVENT.GUARD) alarmFeedback('guard');
      else if (outcome.event.type === EVENT.CAMERA) alarmFeedback('camera');
      else if (outcome.event.type === EVENT.LOST) {
        alarmFeedback(outcome.event.source === 'camera' ? 'camera' : 'guard');
      }
      eventFeedback(outcome.event);
      checkAlarmThresholds(outcome.event);
    }

    if (outcome.event?.type === EVENT.FLOOR_ADVANCE) {
      runEpoch += 1;
      pendingAutoUnlock = false;
      cancelFlights();
      board.focusIndex(currentFloor(run).entryIndex);
    }

    if (wasPlaying && run.phase !== PHASE.PLAYING) {
      resultView.show(run);
      playCue(CUE.resultOpen, run.phase === PHASE.WON ? 0.4 : 0.25);
      updateAmbient();
    } else {
      updateAmbient();
    }

    autoUnlockIfNeeded();
  }

  function isKeyUse(cell) {
    return (
      cell.type === CELL.SAFE &&
      !cell.taken &&
      Boolean(run.inventory.key) &&
      (cell.revealed || cell.marked)
    );
  }

  /**
   * Apply the held key to a safe that is already visible. Runs after actions
   * and after flights; waits for any running animation instead of stacking a
   * second flight on top of it.
   */
  function autoUnlockIfNeeded() {
    if (!run) return;
    const index = pendingSafeUnlock(run);
    if (index === null) {
      pendingAutoUnlock = false;
      return;
    }
    if (gameScreen.hidden || resultView.isOpen()) return;
    if (animating) {
      pendingAutoUnlock = true;
      return;
    }
    pendingAutoUnlock = false;
    animateKeyUse(index);
  }

  function animateKeyUse(index) {
    const before = run;
    const epoch = runEpoch;
    if (prefersReducedMotion()) {
      apply(openCell(before, index));
      return;
    }

    const slot = root.querySelector('#slot-key');
    const target = gridMount.querySelector(`.ds-cell[data-index="${index}"]`);
    const from = slot?.getBoundingClientRect();
    const to = target?.getBoundingClientRect();
    if (!from || !to || from.width === 0 || to.width === 0) {
      apply(openCell(before, index));
      return;
    }

    playCue(CUE.keyFlight);
    feedback.vibrate(CUE.keyFlight);
    animating = true;
    const layer = createTrackedFlightLayer();
    flyIcon(layer, 'key', from, to).then(() => {
      discardFlightLayer(layer);
      if (epoch !== runEpoch) return;
      animating = false;
      if (run === before && !gameScreen.hidden) {
        apply(openCell(before, index));
      }
      if (pendingAutoUnlock) autoUnlockIfNeeded();
    });
  }

  function planTargets(before, after) {
    const nextIndex = after.floorIndex;
    const beforeFloor = before.floors[nextIndex];
    const afterFloor = after.floors[nextIndex];
    if (!beforeFloor || !afterFloor) return [];

    const targets = [];
    for (let index = 0; index < afterFloor.cells.length; index += 1) {
      const beforeCell = beforeFloor.cells[index];
      const afterCell = afterFloor.cells[index];
      if (beforeCell.revealed || !afterCell.revealed) continue;
      if (afterCell.type === CELL.KEY || afterCell.type === CELL.EXIT) {
        targets.push({ index, kind: 'object' });
      } else if (afterCell.type === CELL.GUARD || afterCell.type === CELL.CAMERA) {
        targets.push({ index, kind: 'enemy' });
      }
    }
    return targets;
  }

  function handleExit(index) {
    const before = run;
    const outcome = openCell(before, index);
    if (outcome.event?.type !== EVENT.FLOOR_ADVANCE || prefersReducedMotion()) {
      apply(outcome);
      return;
    }

    const plans = before.inventory;
    const targets = planTargets(before, outcome.run);
    const objectTarget = targets.find((target) => target.kind === 'object');
    const enemyTarget = targets.find((target) => target.kind === 'enemy');
    const startObject = plans.objectPlan
      ? root.querySelector('#slot-object')?.getBoundingClientRect()
      : null;
    const startEnemy = plans.enemyPlan
      ? root.querySelector('#slot-enemy')?.getBoundingClientRect()
      : null;
    const objectFlight = Boolean(objectTarget && startObject);
    const enemyFlight = Boolean(enemyTarget && startEnemy);

    if (!objectFlight && !enemyFlight) {
      apply(outcome);
      return;
    }

    animating = true;
    apply(outcome);
    const flightEpoch = runEpoch;
    if (objectFlight) hud.holdSlot('objectPlan', true);
    if (enemyFlight) hud.holdSlot('enemyPlan', true);

    const layer = createTrackedFlightLayer();
    const flights = [];

    const schedule = (target, start, name, slot, delay) => {
      if (!target || !start) {
        hud.holdSlot(slot, false);
        return;
      }
      const cell = gridMount.querySelector(`.ds-cell[data-index="${target.index}"]`);
      const targetRect = cell?.getBoundingClientRect();
      if (!targetRect || targetRect.width === 0) {
        hud.holdSlot(slot, false);
        return;
      }
      const cover = addFlightCover(layer, targetRect);
      playCue(CUE.planFlight, delay / 1000);
      feedback.vibrate(CUE.planFlight);
      flights.push(
        flyIcon(layer, name, start, targetRect, { delay }).then(() => {
          cover.remove();
          hud.holdSlot(slot, false);
          if (flightEpoch !== runEpoch) return;
          playCue(CUE.planApply);
          feedback.vibrate(CUE.planApply);
        }),
      );
    };

    schedule(objectTarget, startObject, 'objectPlan', 'objectPlan', 0);
    schedule(
      enemyTarget,
      startEnemy,
      'enemyPlan',
      'enemyPlan',
      objectFlight && enemyFlight ? 150 : 0,
    );

    Promise.all(flights).then(() => {
      if (objectFlight) hud.holdSlot('objectPlan', false);
      if (enemyFlight) hud.holdSlot('enemyPlan', false);
      discardFlightLayer(layer);
      if (flightEpoch !== runEpoch) return;
      animating = false;
      if (pendingAutoUnlock) autoUnlockIfNeeded();
    });
  }

  function handleTap(index) {
    if (!run || animating) return;
    feedback.unlock();
    const cell = currentFloor(run).cells[index];
    if (!cell) return;

    if (!cell.revealed) {
      if (isKeyUse(cell)) {
        animateKeyUse(index);
        return;
      }
      apply(tapCell(run, index));
      return;
    }

    if (
      (cell.type === CELL.GUARD || cell.type === CELL.CAMERA) &&
      !cell.triggered
    ) {
      apply(openCell(run, index));
      return;
    }

    if (cell.type === CELL.ENTRY) {
      playCue(CUE.entry);
      feedback.vibrate(CUE.entry);
      hud.say(COPY.cellDescription(cell, run));
      return;
    }

    if (actionableFor(run, index)) {
      if (cell.type === CELL.SAFE) {
        animateKeyUse(index);
        return;
      }
      if (cell.type === CELL.EXIT) {
        handleExit(index);
        return;
      }
      apply(openCell(run, index));
      return;
    }

    hud.say(COPY.cellDescription(cell, run));
  }

  function handleMark(index) {
    if (!run || animating) return;
    feedback.unlock();
    apply(markCell(run, index));
  }

  function handleClear(index) {
    if (!run || animating) return;
    feedback.unlock();
    apply(clearMark(run, index));
  }

  showHome();

  return {
    newRun,
    getRun: () => run,
    getSettings: () => ({ ...settings }),
    getFeedbackState: () => feedback.getState(),
    getAudioState: () => feedback.getState(),
    getAnaState: () => anaLoader.getState(),
  };
}
