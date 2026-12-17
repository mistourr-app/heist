import {
  HOME_KICKER,
  HOME_WORDMARK,
} from '../engine/brand.js';
import {
  CELL,
  DEFAULT_COLUMNS,
  EVENT,
  PHASE,
  PLAN_SLOT,
  PLAN_TYPE,
} from '../engine/constants.js';
import {
  chordCell,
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
  dangerousStep,
  pendingSafeUnlock,
} from '../engine/selectors.js';
import { createFeedback } from '../styles/vendor/quiet-grid/quiet-grid-feedback.js';
import { clearRun, loadRun, saveRun } from '../storage/run-save.js';
import {
  createAnaLoader,
  TRACK_CACHE,
  TRACK_FADE_IN,
  TRACK_FADE_OUT,
  TRACK_FALLBACK_MS,
} from './ana-track.js';
import { artifactSlotIndex } from './artifact-flight.js';
import { createBoardView, revealedCameraIndexes } from './board.js';
import { COPY } from './copy.js';
import {
  canFlash,
  feedbackFor,
  recentFlashes,
} from './alarm-feedback.js';
import { casingCueKit, CUE } from './feedback-kit.js';
import { createHud } from './hud.js';
import { renderHowToPlay } from './howToPlay.js';
import { homeRunModel } from './home-model.js';
import { getLocale, initI18n, localeFromSearch, t } from '../i18n/index.js';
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

function mergeFeedbackSettings(base, next) {
  return {
    ...base,
    sound: next.sound,
    ambient: next.music,
    haptics: next.haptics,
    volume: next.volume,
    language: base.language,
  };
}

function prefersDark() {
  return Boolean(globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches);
}

function prefersReducedMotionMedia() {
  return Boolean(
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
}

export function createApp(root) {
  const homeScreen = root.querySelector('#home-screen');
  const gameScreen = root.querySelector('#game-screen');
  const gridMount = root.querySelector('#grid');
  const homeStart = root.querySelector('#home-start');
  const homeContinue = root.querySelector('#home-continue');
  const homeContinueLabel = root.querySelector('#home-continue-label');
  const homeContinueMeta = root.querySelector('#home-continue-meta');
  const settingsDialog = root.querySelector('#settings');
  const howDialog = root.querySelector('#how-to-play');
  const howBody = root.querySelector('#how-body');
  const pauseDialog = root.querySelector('#pause');
  const pauseMeta = root.querySelector('#pause-meta');
  const pauseResume = root.querySelector('#pause-resume');
  const pauseHome = root.querySelector('#pause-home');
  const pauseRestart = root.querySelector('#pause-restart');
  const confirmDialog = root.querySelector('#confirm');
  const confirmTitle = root.querySelector('#confirm-title');
  const confirmText = root.querySelector('#confirm-text');
  const confirmOk = root.querySelector('#confirm-ok');
  const confirmCancel = root.querySelector('#confirm-cancel');
  const resultReturn = root.querySelector('#result-return');

  let run = null;
  let savedRun = loadRun();
  let pendingConfirm = null;
  let confirmReturn = null;
  let animating = false;
  let pendingAutoUnlock = false;
  let paused = false;
  let pauseReturnFocus = null;
  let sheetReturnToPause = false;
  /** Invalidates in-flight animations when the run or floor changes. */
  let runEpoch = 0;
  const activeFlightLayers = new Set();
  let artifactFlightSerial = 0;
  let flashTimes = [];
  let fieldFlashTimer = null;
  const alarmTicks = new Set();
  let settings = loadSettings();
  const settingsStorage = createSettingsStorage();
  // Stored preference first, then the ?lang=ru QA override. English is the
  // product default when neither is present.
  initI18n(
    localeFromSearch(globalThis.location?.search ?? '') ||
      settings.language ||
      'en',
  );
  const settingButtons = [
    ...root.querySelectorAll('button[data-setting][role="switch"]'),
  ];
  const segmentedButtons = [
    ...root.querySelectorAll('button.ds-segmented__button[data-setting]'),
  ];
  const volumeInputs = [...root.querySelectorAll('input[data-setting="volume"]')];
  let hapticsSupport = { supported: true, reason: 'api' };

  const anaLoader = createAnaLoader();
  const feedback = createFeedback({
    cueKit: casingCueKit,
    storage: settingsStorage,
    sound: settings.sound,
    music: settings.ambient,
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
      settings = mergeFeedbackSettings(settings, state.settings);
      hapticsSupport = state.haptics;
      syncMusicStatus(state);
      syncHapticsSupport();
    },
    onChange: (next) => {
      settings = mergeFeedbackSettings(settings, next);
      syncSettingsUI();
    },
  });
  settings = mergeFeedbackSettings(settings, feedback.getSettings());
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
      updateAmbient();
      requestAnimationFrame(() => {
        if (!resultReturn.hidden) resultReturn.focus({ preventScroll: true });
        else if (run) board.focusIndex(currentFloor(run).entryIndex);
      });
    },
  });
  resultReturn.addEventListener('click', showResultSheet);
  const hud = createHud(root, {
    onPause: () => {
      if (animating) return;
      feedback.unlock();
      playCue(CUE.ui);
      openPause({ focus: true });
    },
    onSlot: (slot) => {
      if (!run || animating || paused) return;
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

  /**
   * Resolve every shell string through the active locale. Safe to call again
   * after a language switch: it never touches run state or the board layout.
   */
  function renderCopy() {
    document.documentElement.lang = getLocale();
    document.title = t('meta.title');
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', t('meta.description'));

    setText(root, '#home-kicker', HOME_KICKER);
    setText(root, '#home-tagline', t('home.tagline'));
    setText(root, '#home-brand', HOME_WORDMARK);
    root
      .querySelector('#home-menu')
      ?.setAttribute('aria-label', t('home.mainNav'));
    setText(root, '#home-start-label', COPY.start);
    setText(root, '#home-continue-label', COPY.continue);
    setText(root, '#home-settings-open', COPY.settings);
    setText(root, '#home-how-open', COPY.howToPlay);
    setText(root, '#settings-title', COPY.settingsTitle);
    setText(root, '#settings-done', COPY.close);
    setText(root, '#how-title', COPY.howToPlayTitle);
    renderHowToPlay(howBody);
    setText(root, '#how-done', COPY.close);
    for (const selector of ['#settings-close', '#how-close', '#confirm-close']) {
      root.querySelector(selector)?.setAttribute('aria-label', COPY.close);
    }

    setText(root, '#settings-appearance-label', t('settings.sectionAppearance'));
    setText(root, '#settings-language-label', t('settings.sectionLanguage'));
    setText(root, '#settings-sound-label', t('settings.sectionSound'));
    setText(root, '#setting-theme-label', COPY.theme);
    setText(root, '#setting-theme-helper', COPY.themeHelper);
    setText(root, '#setting-motion-label', COPY.reduceMotion);
    setText(root, '#setting-motion-helper', COPY.motionHelper);
    setText(root, '#setting-language-label', t('settings.languageLabel'));
    setText(root, '#setting-language-helper', t('settings.languageHelper'));
    setText(root, '#setting-sound', COPY.sound);
    setText(root, '#setting-ambient', COPY.ambient);
    setText(root, '#setting-haptics', COPY.haptics);
    setText(root, '#setting-volume-label', COPY.volume);
    setText(root, '#settings-music-credit', COPY.musicCredit);
    root.querySelector('#slots')?.setAttribute('aria-label', t('hud.inventory'));

    const segmentedLabels = {
      theme: {
        system: COPY.themeSystem,
        light: COPY.themeLight,
        dark: COPY.themeDark,
      },
      reduceMotion: {
        system: COPY.motionSystem,
        on: COPY.motionOn,
        off: COPY.motionOff,
      },
      language: {
        en: t('settings.languageEnglish'),
        ru: t('settings.languageRussian'),
      },
    };
    for (const button of segmentedButtons) {
      const key = button.dataset.setting;
      const value = button.dataset.value;
      button.textContent = segmentedLabels[key]?.[value] ?? value;
    }

    setText(root, '#pause-title', COPY.paused);
    setText(root, '#pause-body', COPY.pauseBody);
    setText(root, '#pause-resume', COPY.resume);
    setText(root, '#pause-home', COPY.home);
    setText(root, '#pause-restart', COPY.restart);
    setText(root, '#pause-settings', COPY.settings);
    setText(root, '#pause-how', COPY.howToPlay);
    root.querySelector('#game-pause')?.setAttribute('aria-label', COPY.pause);
    setText(root, '#result-return', COPY.backToResult);
    resultReturn?.setAttribute('aria-label', COPY.backToResult);
    setText(root, '#confirm-cancel', COPY.cancel);

    resultView.refresh();
    hud.refresh();
    board.refreshLabel();
    syncHomeRun();
    syncSettingsUI();
    if (run) {
      board.update(run);
      hud.update(run);
    }
  }

  renderCopy();

  for (const button of settingButtons) {
    button.addEventListener('click', () => {
      togglePlayerSetting(button.dataset.setting);
    });
  }
  for (const button of segmentedButtons) {
    button.addEventListener('click', () => {
      setSegmentedSetting(button.dataset.setting, button.dataset.value);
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
  applyTheme();

  const darkMedia = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
  const motionMedia = globalThis.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  );
  darkMedia?.addEventListener?.('change', () => {
    if (settings.theme === 'system') applyTheme();
  });
  motionMedia?.addEventListener?.('change', () => {
    if (settings.reduceMotion === 'system') applyTheme();
  });

  root.querySelector('#home-start').addEventListener('click', () => {
    savedRun = loadRun();
    syncHomeRun();
    if (savedRun) {
      feedback.unlock();
      playCue(CUE.ui);
      askConfirm('new', homeStart);
      return;
    }
    feedback.unlock().then(() => {
      playCue(CUE.start);
      feedback.vibrate(CUE.start);
      startGame();
    });
  });
  homeContinue.addEventListener('click', () => {
    const candidate = loadRun();
    if (!candidate) {
      savedRun = null;
      syncHomeRun();
      return;
    }
    feedback.unlock().then(() => {
      playCue(CUE.start);
      feedback.vibrate(CUE.start);
      restoreRun(candidate);
    });
  });
  root.querySelector('#home-settings-open').addEventListener('click', () => {
    openSettings({ fromPause: false });
  });
  root.querySelector('#home-how-open').addEventListener('click', () => {
    openHowTo({ fromPause: false });
  });
  for (const selector of ['#settings-close', '#settings-done']) {
    root.querySelector(selector).addEventListener('click', () => {
      playCue(CUE.settingsClose);
      closeDialog(settingsDialog);
    });
  }
  for (const selector of ['#how-close', '#how-done']) {
    root.querySelector(selector).addEventListener('click', () => {
      playCue(CUE.settingsClose);
      closeDialog(howDialog);
    });
  }
  root.querySelector('#confirm-close').addEventListener('click', () => {
    playCue(CUE.settingsClose);
    closeDialog(confirmDialog);
  });
  pauseResume.addEventListener('click', resumeGame);
  pauseHome.addEventListener('click', () => {
    playCue(CUE.exitHome);
    goHomeFromPause();
  });
  pauseRestart.addEventListener('click', (event) => {
    playCue(CUE.restartOpen);
    feedback.vibrate(CUE.restartOpen);
    askConfirm('restart', event.currentTarget, { fromPause: true });
  });
  root.querySelector('#pause-settings').addEventListener('click', () => {
    openSettings({ fromPause: true });
  });
  root.querySelector('#pause-how').addEventListener('click', () => {
    openHowTo({ fromPause: true });
  });
  pauseDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    resumeGame();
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
    if (returnTo?.pause) {
      if (paused) openPause({ focus: true });
    } else if (returnTo?.dialog) {
      openDialog(returnTo.dialog);
      const focus = returnTo.focus;
      if (focus?.isConnected) {
        requestAnimationFrame(() => focus.focus({ preventScroll: true }));
      }
    }
    updateAmbient();
  });
  settingsDialog.addEventListener('close', handleSheetClosed);
  howDialog.addEventListener('close', handleSheetClosed);
  /* Backdrop click closes sheet dialogs. This mirrors DS quiet-grid.js
     initDialogs; the panel swallows its own clicks, so only the bare
     <dialog> target reaches here. */
  for (const dialog of [settingsDialog, howDialog, confirmDialog]) {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeDialog(dialog);
    });
  }
  pauseDialog.addEventListener('close', updateAmbient);
  root.querySelector('#result').addEventListener('close', updateAmbient);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) persistRun();
    else updateAmbient();
  });
  window.addEventListener('pagehide', persistRun);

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
    artifactFlightSerial += 1;
    for (const layer of activeFlightLayers) {
      const animations = layer.getAnimations?.({ subtree: true }) ?? [];
      for (const animation of animations) animation.cancel();
      removeFlightLayer(layer);
    }
    activeFlightLayers.clear();
  }

  function askConfirm(kind, trigger = null, { fromPause = false } = {}) {
    const copy =
      kind === 'restart'
        ? COPY.confirmRestart
        : kind === 'new'
          ? COPY.confirmNewRun
          : COPY.confirmExit;
    const returnDialog = settingsDialog.open
      ? settingsDialog
      : howDialog.open
        ? howDialog
        : null;
    pendingConfirm = kind;
    confirmReturn =
      fromPause && paused
        ? { pause: true }
        : returnDialog
          ? { dialog: returnDialog, focus: trigger }
          : null;
    confirmTitle.textContent = copy.title;
    confirmText.textContent = copy.text;
    confirmOk.textContent = copy.ok;
    if (pauseDialog.open) closeDialog(pauseDialog);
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
      paused = false;
      pauseReturnFocus = null;
      sheetReturnToPause = false;
      closeDialog(confirmDialog);
      closeDialog(settingsDialog);
      closeDialog(howDialog);
      closeDialog(pauseDialog);
      if (gameScreen.hidden) startGame();
      else newRun({ focusBoard: true });
      updateAmbient();
    } else if (action === 'new') {
      playCue(CUE.start);
      feedback.vibrate(CUE.start);
      paused = false;
      pauseReturnFocus = null;
      forgetRun();
      closeDialog(confirmDialog);
      closeDialog(settingsDialog);
      closeDialog(howDialog);
      closeDialog(pauseDialog);
      if (gameScreen.hidden) startGame();
      else newRun({ focusBoard: true });
      updateAmbient();
    } else if (action === 'exit') {
      playCue(CUE.exitHome);
      feedback.vibrate(CUE.exitHome);
      paused = false;
      pauseReturnFocus = null;
      closeDialog(confirmDialog);
      closeDialog(settingsDialog);
      closeDialog(howDialog);
      closeDialog(pauseDialog);
      exitToHome();
    } else {
      closeDialog(confirmDialog);
    }
  }

  function persistRun() {
    if (!run) return savedRun;
    if (run.phase !== PHASE.PLAYING) {
      forgetRun();
      return null;
    }
    savedRun = saveRun(run);
    return savedRun;
  }

  function forgetRun() {
    clearRun();
    savedRun = null;
  }

  function syncHomeRun() {
    const model = homeRunModel(savedRun);
    homeContinue.hidden = !model.continue;
    homeStart.classList.toggle(
      'ds-home__row--primary',
      model.play.primary,
    );
    if (model.continue) {
      homeContinueLabel.textContent = model.continue.label;
      homeContinueMeta.textContent = model.continue.meta;
      homeContinue.setAttribute('aria-label', model.continue.ariaLabel);
    } else {
      homeContinueMeta.textContent = '';
      homeContinue.removeAttribute('aria-label');
    }
  }

  function restoreRun(candidate) {
    resultView.close();
    paused = false;
    pauseReturnFocus = null;
    sheetReturnToPause = false;
    runEpoch += 1;
    cancelFlights();
    animating = false;
    pendingAutoUnlock = false;
    run = candidate;
    homeScreen.hidden = true;
    gameScreen.hidden = false;
    root.querySelector('#app').dataset.screen = 'game';
    alarmTicks.clear();
    savedRun = saveRun(run);
    board.update(run);
    hud.update(run);
    hud.say(COPY.resumeRun);
    feedback.setAlarm(run.alarm);
    updateAmbient();
    requestAnimationFrame(() => board.focusIndex(currentFloor(run).entryIndex));
  }

  function showHome() {
    persistRun();
    hud.cancelAlarmTween();
    paused = false;
    pauseReturnFocus = null;
    sheetReturnToPause = false;
    closeDialog(pauseDialog);
    closeDialog(settingsDialog);
    closeDialog(howDialog);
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
    syncHomeRun();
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
    paused = false;
    pauseReturnFocus = null;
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
    paused = false;
    pauseReturnFocus = null;
    sheetReturnToPause = false;
    if (pauseDialog.open) pauseDialog.close();
    runEpoch += 1;
    cancelFlights();
    animating = false;
    pendingAutoUnlock = false;
    run = createRun({
      cols: DEFAULT_COLUMNS,
      rows: measureRows(),
      seed: randomSeed(),
    });
    persistRun();

    alarmTicks.clear();
    feedback.setAlarm(0);
    board.update(run);
    hud.update(run);
    hud.say(COPY.intro);
    updateAmbient();
    if (focusBoard) board.focusIndex(currentFloor(run).entryIndex);
  }

  function messageFor(event) {
    let message = null;
    switch (event.type) {
      case EVENT.MARK:
        message = COPY.mark;
        break;
      case EVENT.CLEAR:
        message = COPY.clear;
        break;
      case EVENT.OPEN_EMPTY:
        message = COPY.empty(event.adjacent);
        break;
      case EVENT.GUARD:
        if (event.zoneDelta > 0) {
          return COPY.guardZone(event.alarm, run.alarmMax, event.delta);
        }
        message = COPY.guard(event.alarm, run.alarmMax);
        break;
      case EVENT.CAMERA:
        if (event.cameraZone === 'live') {
          if (event.zoneDelta > 0) {
            return COPY.cameraLiveZone(
              event.alarm,
              run.alarmMax,
              event.zoneDelta,
            );
          }
          message = COPY.cameraLive(event.alarm, run.alarmMax);
        } else if (event.cameraZone === 'spent') {
          message = COPY.cameraSpent(event.alarm, run.alarmMax);
        } else {
          message = COPY.camera(event.alarm, run.alarmMax);
        }
        break;
      case EVENT.SIREN:
        message =
          event.guardsAdded > 0
            ? COPY.siren(event.guardsAdded, event.alarm ?? run.alarm, run.alarmMax)
            : COPY.sirenNoGuards(event.alarm ?? run.alarm, run.alarmMax);
        break;
      case EVENT.LOST:
        message = COPY.lost(run.alarmMax);
        break;
      case EVENT.BREAKER:
        message = COPY.breaker(event.alarm ?? run.alarm, run.alarmMax);
        break;
      case EVENT.BREATHER: {
        const alarm = event.alarm ?? run.alarm;
        const drop = event.drop ?? 0;
        if (event.zoneDelta > 0) {
          return drop > 0
            ? COPY.breatherZone(drop, event.zoneDelta, alarm, run.alarmMax)
            : COPY.breatherZeroZone(event.zoneDelta, alarm, run.alarmMax);
        }
        return drop > 0
          ? COPY.breather(drop, alarm, run.alarmMax)
          : COPY.breatherZero(alarm, run.alarmMax);
      }
      case EVENT.KEY_FOUND:
        message = COPY.keyFound;
        break;
      case EVENT.PLAN_FOUND:
        message = COPY.planFound(event.planType);
        break;
      case EVENT.SAFE_LOCKED:
        message = COPY.safeLocked;
        break;
      case EVENT.ARTIFACT:
        message = COPY.artifact(event);
        break;
      case EVENT.EXIT_FOUND:
        message = COPY.exitFound(event.floorArtifacts, event.floorArtifactTarget);
        break;
      case EVENT.EXIT_LOCKED:
        message = COPY.exitLocked(event.floorArtifacts, event.floorArtifactTarget);
        break;
      case EVENT.FLOOR_ADVANCE:
        message = COPY.floorAdvance(event.floor, event.floorCount, event.plansApplied);
        break;
      case EVENT.WON:
        message = COPY.won;
        break;
      case EVENT.ALREADY_OPEN:
        message = COPY.alreadyOpen;
        break;
      default:
        return null;
    }
    if (
      message &&
      event.zoneDelta > 0 &&
      event.type !== EVENT.LOST &&
      event.type !== EVENT.CAMERA
    ) {
      return `${message}${COPY.zoneSuffix(
        event.alarm ?? run.alarm,
        run.alarmMax,
        event.zoneDelta,
      )}`;
    }
    return message;
  }

  function syncMusicStatus(state = feedback.getState()) {
    let text;
    if (!settings.ambient || !settings.sound) {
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
    setText(root, '#settings-music-status', text);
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
    const hint = root.querySelector('#settings-haptics-hint');
    if (hint) {
      hint.hidden = supported;
      hint.textContent = supported ? '' : hapticsHintText();
    }
    for (const button of settingButtons) {
      if (button.dataset.setting !== 'haptics') continue;
      if (supported) button.removeAttribute('aria-describedby');
      else if (hint) button.setAttribute('aria-describedby', hint.id);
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
    for (const button of segmentedButtons) {
      const key = button.dataset.setting;
      const selected =
        key === 'language'
          ? getLocale() === button.dataset.value
          : settings[key] === button.dataset.value;
      button.setAttribute('aria-pressed', String(selected));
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
    const nextSettings = feedback.setEnabled(key, next);
    settings = mergeFeedbackSettings(settings, nextSettings);
    syncSettingsUI();
    if (!turningOffSound && settings.sound) {
      playCue(next ? CUE.toggleOn : CUE.toggleOff);
    }
    if (settings.haptics) {
      feedback.vibrate(next ? CUE.toggleOn : CUE.toggleOff);
    }
  }

  function setSegmentedSetting(key, value) {
    if (!key || !value) return;
    feedback.unlock();
    if (key === 'language') {
      const locale = value === 'ru' ? 'ru' : 'en';
      if (getLocale() === locale) return;
      settings = { ...settings, language: locale };
      settingsStorage.save(settings);
      initI18n(locale);
      renderCopy();
      playCue(CUE.ui);
      return;
    }
    if (key === 'theme') {
      if (settings.theme === value) return;
      settings = { ...settings, theme: value };
      settingsStorage.save(settings);
      applyTheme();
    } else if (key === 'reduceMotion') {
      if (settings.reduceMotion === value) return;
      settings = { ...settings, reduceMotion: value };
      settingsStorage.save(settings);
      applyTheme();
    } else {
      return;
    }
    playCue(CUE.ui);
    syncSettingsUI();
  }

  function applyTheme() {
    const theme =
      settings.theme === 'dark'
        ? 'dark'
        : settings.theme === 'light'
          ? 'light'
          : prefersDark()
            ? 'dark'
            : 'light';
    const html = document.documentElement;
    html.dataset.theme = theme;
    html.dataset.dsTheme = theme === 'dark' ? 'casing-dark' : 'casing';
    html.style.colorScheme = theme;

    const themeColor = theme === 'dark' ? '#1c1b18' : '#f3efe4';
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', themeColor);
    });

    const reduced =
      settings.reduceMotion === 'on' ||
      (settings.reduceMotion !== 'off' && prefersReducedMotionMedia());
    html.dataset.motion = reduced ? 'reduced' : 'full';
  }

  function openPause({ focus = true } = {}) {
    if (pauseDialog.open) return;
    if (!run || gameScreen.hidden || resultView.isOpen()) return;
    persistRun();
    paused = true;
    if (pauseReturnFocus === null) {
      pauseReturnFocus =
        document.activeElement instanceof HTMLElement &&
        document.activeElement !== document.body
          ? document.activeElement
          : null;
    }
    pauseMeta.textContent = COPY.pauseMeta(run);
    updateAmbient();
    if (!pauseDialog.open) pauseDialog.showModal();
    if (focus) {
      requestAnimationFrame(() => {
        if (pauseDialog.open) pauseResume.focus({ preventScroll: true });
      });
    }
  }

  function resumeGame() {
    const target = pauseReturnFocus;
    paused = false;
    pauseReturnFocus = null;
    if (pauseDialog.open) pauseDialog.close();
    updateAmbient();
    requestAnimationFrame(() => {
      if (target?.isConnected) target.focus({ preventScroll: true });
      else if (run) board.focusIndex(currentFloor(run).entryIndex);
    });
  }

  function goHomeFromPause() {
    paused = false;
    pauseReturnFocus = null;
    if (pauseDialog.open) pauseDialog.close();
    showHome();
  }

  function openSettings({ fromPause = false } = {}) {
    feedback.unlock();
    playCue(CUE.settingsOpen);
    sheetReturnToPause = Boolean(fromPause && paused);
    if (pauseDialog.open) pauseDialog.close();
    if (!settingsDialog.open) settingsDialog.showModal();
    updateAmbient();
  }

  function openHowTo({ fromPause = false } = {}) {
    feedback.unlock();
    playCue(CUE.settingsOpen);
    renderHowToPlay(howBody);
    sheetReturnToPause = Boolean(fromPause && paused);
    if (pauseDialog.open) pauseDialog.close();
    if (!howDialog.open) howDialog.showModal();
    updateAmbient();
  }

  function handleSheetClosed() {
    const reopen = sheetReturnToPause && paused && run && !gameScreen.hidden;
    sheetReturnToPause = false;
    updateAmbient();
    if (reopen) openPause({ focus: true });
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

  /**
   * While the result sheet is dismissed after a win or a loss, the board is
   * read-only. Offer one explicit way back instead of leaving the screen inert.
   */
  function syncResultReturn() {
    resultReturn.hidden = !(
      run &&
      run.phase !== PHASE.PLAYING &&
      !gameScreen.hidden &&
      !resultView.isOpen()
    );
  }

  function showResultSheet() {
    if (!run || run.phase === PHASE.PLAYING || gameScreen.hidden) return;
    playCue(CUE.backToResult);
    resultView.show(run);
    updateAmbient();
  }

  function updateAmbient() {
    const playing = Boolean(
      run &&
        run.phase === PHASE.PLAYING &&
        !gameScreen.hidden &&
        !paused &&
        !settingsDialog.open &&
        !howDialog.open &&
        !confirmDialog.open &&
        !resultView.isOpen(),
    );
    feedback.setAmbient(playing);
    // Pause suspends the alarm/tension layers without losing the run's alarm;
    // resuming restores the current level.
    feedback.setAlarm(paused ? 0 : (run?.alarm ?? 0));
    syncResultReturn();
  }

  function checkAlarmThresholds(eventsInput) {
    const events = Array.isArray(eventsInput)
      ? eventsInput
      : eventsInput
        ? [eventsInput]
        : [];
    if (events.length === 0) return;
    const raised = events.some((event) => {
      if (!event) return false;
      const zoneAddsAlarm = event.zoneDelta > 0;
      if (
        event.type === EVENT.BREATHER ||
        (event.type !== EVENT.GUARD &&
          event.type !== EVENT.CAMERA &&
          !zoneAddsAlarm)
      ) {
        return false;
      }
      if (event.type === EVENT.CAMERA && event.delta === 0) {
        return false;
      }
      return true;
    });
    if (!raised) return;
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

  /**
   * A found plan/key icon flies from its cell to the matching inventory slot
   * while the state applies immediately. Arrival plays the normal found
   * cue/vibration and releases any queued safe auto-unlock; epoch cancellation
   * drops the flight on restart/floor change.
   */
  function startSlotFlight(event, { slotSelector, slotKey, iconName, flightCue }) {
    if (prefersReducedMotion() || gameScreen.hidden) return false;
    const slot = root.querySelector(slotSelector);
    const cell = gridMount.querySelector(`.ds-cell[data-index="${event.index}"]`);
    const from = cell?.getBoundingClientRect();
    const to = slot?.getBoundingClientRect();
    if (!from || !to || from.width === 0 || to.width === 0) return false;

    const epoch = runEpoch;
    animating = true;
    hud.holdSlot(slotKey, true);
    const layer = createTrackedFlightLayer();
    if (flightCue) playCue(flightCue);
    flyIcon(layer, iconName, from, to).then(() => {
      discardFlightLayer(layer);
      if (epoch !== runEpoch) return;
      animating = false;
      eventFeedback(event);
      if (pendingAutoUnlock) autoUnlockIfNeeded();
    });
    return true;
  }

  function startPlanFoundFlight(event) {
    const isEnemy =
      event.planType === PLAN_TYPE.GUARD || event.slot === PLAN_SLOT.ENEMY;
    return startSlotFlight(event, {
      slotSelector: isEnemy ? '#slot-enemy' : '#slot-object',
      slotKey: isEnemy ? 'enemyPlan' : 'objectPlan',
      iconName: isEnemy ? 'enemyPlan' : 'objectPlan',
      flightCue: CUE.planFlight,
    });
  }

  function startKeyFoundFlight(event) {
    return startSlotFlight(event, {
      slotSelector: '#slot-key',
      slotKey: 'key',
      iconName: 'key',
      flightCue: CUE.keyFlight,
    });
  }

  /**
   * Artifact collected on the floor (tap or safe): its icon flies from the
   * cell to the matching HUD counter icon (#artifact-icons .hud-artifact).
   * `delay` lets the safe flash/swap read before the artifact takes off.
   * Reduced motion or missing geometry skips the flight; state is already
   * applied and the cue plays once via the normal event feedback.
   */
  function startArtifactFlights(artifactEvents, { delay = 0 } = {}) {
    if (
      !artifactEvents?.length ||
      prefersReducedMotion() ||
      gameScreen.hidden
    ) {
      return false;
    }
    const targets = [
      ...root.querySelectorAll('#artifact-icons .hud-artifact'),
    ];
    if (targets.length === 0) return false;
    const floorArtifacts = currentFloor(run)?.artifactsTaken ?? 0;
    const flights = [];
    for (const artifactEvent of artifactEvents) {
      const slotIndex = artifactSlotIndex(
        artifactEvent,
        floorArtifacts,
        targets.length,
      );
      const target = targets[slotIndex];
      const cell = gridMount.querySelector(
        `.ds-cell[data-index="${artifactEvent.index}"]`,
      );
      const from = cell?.getBoundingClientRect();
      const to = target?.getBoundingClientRect();
      if (!from || !to || from.width === 0 || to.width === 0) continue;
      flights.push({ from, to });
    }
    if (flights.length === 0) return false;

    const epoch = runEpoch;
    const serial = ++artifactFlightSerial;
    animating = true;
    const layer = createTrackedFlightLayer();
    Promise.all(
      flights.map(({ from, to }, order) =>
        flyIcon(layer, 'artifact', from, to, {
          delay: delay + order * 140,
          duration: 340,
        }),
      ),
    ).then(() => {
      discardFlightLayer(layer);
      if (serial !== artifactFlightSerial) return;
      if (epoch !== runEpoch) {
        animating = false;
        return;
      }
      animating = false;
      if (pendingAutoUnlock) autoUnlockIfNeeded();
    });
    return true;
  }

  function pickPrimaryEvent(events) {
    if (!events || events.length === 0) return null;
    if (events.length === 1) return events[0];
    const priority = [
      EVENT.LOST,
      EVENT.GUARD,
      EVENT.CAMERA,
      EVENT.SIREN,
      EVENT.ARTIFACT,
      EVENT.EXIT_FOUND,
      EVENT.KEY_FOUND,
      EVENT.PLAN_FOUND,
      EVENT.BREAKER,
      EVENT.BREATHER,
      EVENT.SAFE_LOCKED,
      EVENT.OPEN_EMPTY,
    ];
    for (const type of priority) {
      const match = events.find((item) => item?.type === type);
      if (match) return match;
    }
    return events[events.length - 1];
  }

  function apply(outcome) {
    const wasPlaying = run.phase === PHASE.PLAYING;
    const beforeAlarm = run.alarm;
    const events = Array.isArray(outcome.events)
      ? outcome.events
      : outcome.event
        ? [outcome.event]
        : [];
    const opened = Array.isArray(outcome.opened) ? outcome.opened : [];
    const event = pickPrimaryEvent(events);
    run = outcome.run;
    persistRun();
    board.update(run);
    hud.update(run, {
      alarmFrom:
        event?.type === EVENT.BREATHER && run.phase === PHASE.PLAYING
          ? beforeAlarm
          : undefined,
    });
    feedback.setAlarm(run.alarm);

    const foundFlight =
      events.length === 1 && event?.type === EVENT.PLAN_FOUND
        ? startPlanFoundFlight(event)
        : events.length === 1 && event?.type === EVENT.KEY_FOUND
          ? startKeyFoundFlight(event)
          : false;

    const sirenEvent = events.find(
      (item) => item?.type === EVENT.SIREN && item.changedNumbers?.length,
    );
    if (sirenEvent) {
      // Siren v2: recalculated numbers flash once so the change is visible.
      board.pulseNumbers(sirenEvent.changedNumbers);
    }
    if (events.some((item) => item?.type === EVENT.BREAKER)) {
      // Every already-revealed camera on this floor just went spent.
      board.pulseCells(
        revealedCameraIndexes(currentFloor(run)),
        'is-breaker-pulse',
        380,
      );
    }
    const safeEvent = events.find(
      (item) => item?.type === EVENT.ARTIFACT && item.keyUsed,
    );
    if (safeEvent) {
      board.pulseCells([safeEvent.index], 'is-safe-flash', 400);
    }
    if (
      opened.length > 0 &&
      (opened.length > 1 || events.length > 1) &&
      !prefersReducedMotion()
    ) {
      board.pulseCascade(opened);
    }
    const artifactEvents = events.filter(
      (item) => item?.type === EVENT.ARTIFACT,
    );
    if (artifactEvents.length > 0) {
      startArtifactFlights(artifactEvents, {
        delay: artifactEvents.some((item) => item.keyUsed) ? 160 : 0,
      });
    }

    if (event) {
      let message;
      if (opened.length > 1) {
        if (event.type === EVENT.OPEN_EMPTY) {
          message = COPY.cascadeEmpty(opened.length);
        } else {
          const main = messageFor(event);
          message = main
            ? `${COPY.openedCount(opened.length)} ${main}`
            : COPY.openedCount(opened.length);
        }
      } else if (event.type === EVENT.MARK && dangerousStep(run, event.index)) {
        message = COPY.markRisk(run.alarmMax);
      } else {
        message = messageFor(event);
      }
      if (message) hud.say(message);

      const lostEvent = events.find((item) => item?.type === EVENT.LOST);
      if (lostEvent) {
        alarmFeedback(lostEvent.source === 'camera' ? 'camera' : 'guard');
      } else if (events.some((item) => item?.type === EVENT.GUARD)) {
        alarmFeedback('guard');
      } else if (
        events.some(
          (item) =>
            item?.zoneDelta > 0 ||
            (item?.type === EVENT.CAMERA && item.delta > 0),
        )
      ) {
        alarmFeedback('camera');
      }
      if (!foundFlight) eventFeedback(event);
      checkAlarmThresholds(events);
    }

    if (event?.type === EVENT.FLOOR_ADVANCE) {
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

  /**
   * Any tap on a still-closed safe while the key is held must go through the
   * key flight, whether the safe is hidden, marked or already revealed: the
   * engine opens a hidden safe with the key immediately, so calling it before
   * the flight lands would swap the safe for the artifact too early.
   */
  function isKeyUse(cell) {
    return (
      cell.type === CELL.SAFE &&
      !cell.taken &&
      Boolean(run.inventory.key)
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
      if (
        afterCell.type === CELL.KEY ||
        afterCell.type === CELL.EXIT ||
        (afterCell.type === CELL.SIREN && afterCell.disabled)
      ) {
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
      if (!target) {
        hud.holdSlot(slot, false);
        return;
      }
      if (!start) return;
      const cell = gridMount.querySelector(`.ds-cell[data-index="${target.index}"]`);
      const rect = cell?.getBoundingClientRect();
      if (!rect || rect.width === 0) {
        hud.holdSlot(slot, false);
        return;
      }
      const cover = addFlightCover(layer, rect);
      playCue(CUE.planFlight, delay / 1000);
      feedback.vibrate(CUE.planFlight);
      flights.push(
        flyIcon(layer, name, start, rect, { delay }).then(() => {
          cover?.remove();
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
    if (!run || animating || paused) return;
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

    if (cell.type === CELL.EMPTY) {
      const outcome = chordCell(run, index);
      if (outcome.changed) {
        apply(outcome);
        return;
      }
      if (outcome.reason === 'chord-need') {
        hud.say(COPY.chordNeed(outcome.count, outcome.marked));
        return;
      }
      if (outcome.reason === 'chord-nothing') {
        hud.say(COPY.chordNothing);
        return;
      }
      hud.say(COPY.cellDescription(cell, run));
      return;
    }

    if (cell.type === CELL.CAMERA && !cell.triggered) {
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
    if (!run || animating || paused) return;
    feedback.unlock();
    apply(markCell(run, index));
  }

  function handleClear(index) {
    if (!run || animating || paused) return;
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
