/**
 * A Quiet Heist - English copy.
 *
 * Every player-visible string and accessible name lives here. Brand marks stay
 * identical in every locale; the brand is never translated.
 */

export const BRAND = Object.freeze({
  name: 'A Quiet Heist',
  kicker: 'A QUIET',
  wordmark: 'HEIST',
  tagline: 'One floor at a time.',
  description:
    'A quiet heist. Floors, keys and a safe, taken in order. Offline, no accounts, no noise.',
});

export const en = {
  brand: BRAND,

  meta: {
    title: 'A Quiet Heist',
    description: BRAND.description,
  },

  home: {
    mainNav: 'Main',
    tagline: 'One floor at a time.',
    start: 'Play',
    continue: 'Continue',
    settings: 'Settings',
    howToPlay: 'How to play',
    continueMeta: 'Floor {floor}/{total} · Alarm {alarm}/{max}',
    continueAria:
      'Continue, floor {floor} of {total}, alarm {alarm} of {max}',
    resumeRun: 'Run restored.',
  },

  board: {
    label: 'Floor',
  },

  hud: {
    floor: 'Floor',
    alarm: 'Alarm',
    artifacts: 'Artifacts',
    inventory: 'Inventory',
    key: 'Key',
    objectPlan: 'Object plan',
    enemyPlan: 'Security plan',
    filled: 'filled',
    empty: 'empty',
    floorAria: '{label} {value}',
    alarmAria: '{label} {value}',
    artifactAria: 'Artifacts {count} of {target}',
    slotAria: '{label}, {state}',
    pause: 'Pause',
  },

  status: {
    intro: 'Find the key, open the vault, find the exit. Hold to clear.',
    mark: 'Marked. Tap again to open. Hold to clear.',
    clear: 'Mark cleared.',
    alreadyOpen: 'Already open.',
    openedCount: 'Cells opened: {count}.',
    cascadeEmpty: 'Cells opened: {count}. No threats nearby.',
    chordNeed: 'Mark {count} nearby: {marked} marked.',
    chordNothing: 'Neighbours are already open or marked.',
    markRisk: 'Caution: this step can reach max alarm. Tap again to open.',
    nearbyZero: 'No threats nearby.',
    nearby: '{count} {threat} nearby.',
    threatOne: 'threat',
    threatFew: 'threats',
    threatMany: 'threats',
    guard: 'Guard. +{delta} alarm. Alarm {alarm}/{max}.',
    camera: 'Camera. +{delta} alarm. Alarm {alarm}/{max}.',
    siren: 'Siren. {count} {guards} added. Alarm {alarm}/{max}.',
    sirenNoGuards: 'Siren. No guards added. Alarm {alarm}/{max}.',
    guardOne: 'guard',
    guardFew: 'guards',
    guardMany: 'guards',
    cameraLive: 'Camera. Zone is live. Alarm {alarm}/{max}.',
    cameraLiveZone:
      'Camera. Zone is live; the previous one triggered: +{delta}. Alarm {alarm}/{max}.',
    cameraSpent: 'Camera. Zone is spent. Alarm {alarm}/{max}.',
    cameraZone: 'Camera zone spent: +{delta}. Alarm {alarm}/{max}.',
    guardZone:
      'Guard and camera zone spent: +{delta}. Alarm {alarm}/{max}.',
    zoneSuffix: ' Camera zone spent: +{delta}. Alarm {alarm}/{max}.',
    breaker: 'Breaker. Cameras on this floor are off. Alarm {alarm}/{max}.',
    breather: 'Breather. Alarm -{delta}. Alarm {alarm}/{max}.',
    breatherZero: 'Breather. No alarm to lower. Alarm {alarm}/{max}.',
    breatherZone:
      'Breather. Alarm -{delta}; camera zone spent: +{zoneDelta}. Alarm {alarm}/{max}.',
    breatherZeroZone:
      'Breather. No alarm to lower; camera zone spent: +{zoneDelta}. Alarm {alarm}/{max}.',
    lost: 'Caught. Alarm {max}/{max}.',
    keyFound: 'Key found. It opens the locked safe on this floor.',
    planObject: 'Object plan found. It applies on the next floor.',
    planEnemy: 'Security plan found. It applies on the next floor.',
    plansApplied: 'Plans applied.',
    objectPlanSiren:
      'Object plan: siren found and disabled on this floor.',
    safeLocked: 'Locked safe. Find the key on this floor.',
    artifact:
      'Artifact {floorCount}/{floorTarget}. {total}/{target} total.',
    artifactKeyUsed:
      'Key used. Artifact {floorCount}/{floorTarget}. {total}/{target} total.',
    exitReadySuffix: ' Exit ready.',
    exitLocked: 'Exit locked. {count}/{target} artifacts.',
    exitFound: 'Exit found. Tap again to leave.',
    exitFoundLocked:
      'Exit found. Locked until {target}/{target} artifacts.',
    floorAdvance: 'Floor {floor}/{total}.',
    plansObjectEnemy: 'Object and security plans applied.',
    plansObject: 'Object plan applied.',
    plansEnemy: 'Security plan applied.',
    won: 'Clean getaway.',
  },

  descriptions: {
    slot: {
      keyFull: 'Key. It opens the locked safe on this floor.',
      keyEmpty: 'Key slot. Find the key on this floor.',
      objectFull:
        'Object plan. On the next floor: key, exit, or the siren is switched off.',
      objectEmpty:
        'Object plan slot. Find the floor plan on this floor.',
      enemyFull:
        'Security plan. Reveals one guard or camera on the next floor.',
      enemyEmpty:
        'Security plan slot. Find the guard plan on this floor.',
    },
    cell: {
      guardTriggered: 'Guard. Already triggered.',
      guardActive: 'Guard. Active.',
      cameraTriggered: 'Camera. Already triggered.',
      cameraLive: 'Camera. Zone is live.',
      cameraSpent: 'Camera. Zone is spent.',
      sirenTriggered: 'Siren. Already triggered.',
      sirenOff: 'Siren. Off.',
      keyCollected:
        'Key collected. It opens the locked safe on this floor.',
      key: 'Key.',
      breaker: 'Breaker. Cameras on this floor are off.',
      breather: 'Breather. Lowers the alarm by up to 30.',
      breatherUsed: 'Breather. Already used.',
      planObject: 'Object plan. It applies on the next floor.',
      planEnemy: 'Security plan. It applies on the next floor.',
      artifact: 'Artifact collected. {count}/{target} this floor.',
      safeEmpty: 'Empty safe.',
      safeReady: 'Safe. Tap to open it and take the artifact.',
      safeLocked: 'Locked safe. Find the key on this floor.',
      entry: 'Floor entrance.',
      exitReady: 'Exit ready. Tap to leave.',
      exitLocked: 'Exit locked. {count}/{target} artifacts.',
    },
  },

  aria: {
    row: 'Row {row}, column {col}',
    hidden: 'hidden',
    marked: 'marked',
    open: 'open',
    threatsNearby: '{count} {threat} nearby',
    guard: 'guard',
    camera: 'camera',
    siren: 'siren',
    sirenOff: 'off',
    activeSiren: 'active',
    sirenTriggered: 'already triggered',
    activeGuard: 'active',
    activeCamera: 'active',
    cameraZoneLive: 'zone live',
    cameraZoneSpent: 'zone spent',
    inCameraZone: 'in camera zone, opening costs 10 alarm',
    chordReady: 'tap opens unmarked neighbours',
    riskyStep: 'opening may reach max alarm',
    alreadyTriggeredGuard: 'already triggered',
    alreadyTriggeredCamera: 'already triggered',
    key: 'key',
    breaker: 'breaker',
    breakerOff: 'cameras on this floor are off',
    breather: 'breather',
    breatherUsed: 'used',
    planObject: 'object plan',
    planEnemy: 'security plan',
    artifactCollected: 'artifact collected',
    safe: 'safe',
    empty: 'empty',
    readyToOpen: 'ready to open',
    lockedSafe: 'locked safe',
    keyRequired: 'key required',
    entry: 'entry',
    exit: 'exit',
    readyToLeave: 'ready to leave',
    locked: 'locked',
  },

  settings: {
    title: 'Settings',
    close: 'Close',
    sectionAppearance: 'Appearance',
    sectionSound: 'Sound',
    sectionLanguage: 'Language',
    languageLabel: 'Interface language',
    languageHelper: 'Applies to the whole interface right away.',
    languageEnglish: 'English',
    languageRussian: 'Русский',
    sound: 'Sound',
    ambient: 'Ambient',
    haptics: 'Haptics',
    volume: 'Volume',
    theme: 'Theme',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
    reduceMotion: 'Reduce motion',
    motionSystem: 'System',
    motionOn: 'On',
    motionOff: 'Off',
    themeHelper: 'Follows your device unless you choose one.',
    motionHelper: 'Follows your device unless you choose one.',
    musicCredit: 'Ambient music: "Ana" provided by mobygratis.',
    musicOff: 'Ambient off',
    musicLoading: 'Ana loading',
    musicReady: 'Ana ready',
    musicUnavailable: 'Ambient unavailable',
    hapticsUnavailableShort: 'unavailable',
    hapticsIos:
      'Haptics are not available on iPhone or iPad in this browser.',
    hapticsAndroidFirefox:
      'Haptics are not available in Android Firefox. Use Chrome.',
    hapticsGeneric: 'Haptics are not available in this browser.',
    on: 'on',
    off: 'off',
  },

  pause: {
    title: 'Paused',
    body: 'The heist is paused. Resume when you are ready.',
    meta: 'Floor {floor}/{total}',
    resume: 'Resume',
    home: 'Home',
    restart: 'Restart',
    settings: 'Settings',
    howToPlay: 'How to play',
  },

  how: {
    title: 'How to play',
    done: 'Close',
    goal: {
      title: 'Goal',
      text: 'Take one heist through three floors: on each, collect three artifacts and leave through the hidden exit. One artifact on each floor is locked in the safe and needs the key. On the third floor the exit ends the heist.',
    },
    moves: {
      title: 'Moves',
      items: [
        'Cells are hidden apart from the entry. The first tap marks a cell, the second opens it; a long press clears the mark. Marks are free.',
        'A number in the corner of an open cell counts the guards, cameras and sirens in its eight neighbours. Zero means none nearby.',
        'A zero opens its neighbours on its own. When every threat next to an open number is marked, tapping it opens the neighbouring unmarked cells.',
      ],
    },
    alarm: {
      title: 'Alarm',
      items: [
        'The alarm starts at 0 and carries over to the next floor. Guards, cameras and sirens raise it; only the Breather on floors 2 and 3 can lower it, by up to 30.',
        'At 100 the heist is stopped and the floor is revealed. Each icon below shows what adds alarm.',
      ],
    },
    icons: {
      title: 'Icons',
      groupThreats: 'Threats and cover',
      groupItems: 'Items and field',
      groupPlans: 'Plans',
      plansNote:
        'Plans lie on floors 1 and 2, never raise the alarm and take effect on the next floor.',
    },
    entities: {
      guard: {
        name: 'Guard',
        text: 'Opening adds 30 to the alarm. Triggers once.',
      },
      camera: {
        name: 'Camera',
        text: 'Opens for 0 and starts a live zone around it.',
      },
      zone: {
        name: 'Live zone',
        text: 'The eight neighbours of an open camera; hidden cells in the zone have a reddish background. The first hidden cell opened in the zone adds 10 to the alarm; then the zone goes out.',
      },
      siren: {
        name: 'Siren',
        text: 'On floors 2 and 3. Opens for 0 but adds hidden guards to the floor. Crossed out means off.',
      },
      breaker: {
        name: 'Breaker',
        text: 'On floors 2 and 3. Opens for 0 and switches off every camera on the floor.',
      },
      breather: {
        name: 'Breather',
        text: 'On floors 2 and 3. Opens for 0 and lowers the alarm by 30, never below 0. Then the live zone applies, if any.',
      },
      entry: {
        name: 'Entry',
        text: 'Where the floor starts. On floor 1 the cells around the entry are safe.',
      },
      key: {
        name: 'Key',
        text: 'One per floor. Opens the locked safe on this floor and is spent.',
      },
      safe: {
        name: 'Safe',
        text: 'The locked artifact. Opened with the key.',
      },
      artifact: {
        name: 'Artifact',
        text: 'Three per floor: one in the safe, two need no key.',
      },
      exit: {
        name: 'Exit',
        text: 'Hidden, no key needed. Opens after three artifacts on the floor.',
      },
      mark: {
        name: 'Mark',
        text: 'A marker on a hidden cell. Never raises the alarm.',
      },
      objectPlan: {
        name: 'Object plan',
        text: 'Gives a key, opens the exit, or reveals and switches off the siren — one of the three, at random on the next floor.',
      },
      enemyPlan: {
        name: 'Security plan',
        text: 'Reveals one guard or one camera; the threat stays active.',
      },
    },
    saving: {
      title: 'Saving',
      text: 'The run is saved on this device: Continue on the home screen resumes the current heist.',
    },
  },

  confirm: {
    restartTitle: 'Restart this heist?',
    restartText: 'Current progress will be lost.',
    restartOk: 'Restart',
    newTitle: 'Start a new heist?',
    newText: 'Current run will be lost.',
    newOk: 'New heist',
    exitTitle: 'Leave to home?',
    exitText: 'Current progress will be lost.',
    exitOk: 'Exit',
    cancel: 'Cancel',
  },

  result: {
    wonKicker: 'Heist complete',
    wonTitle: 'Clean getaway',
    wonText: '{artifacts}/{target} artifacts · Alarm {alarm}/{max} · 3 floors',
    lostKicker: 'Heist failed',
    lostTitle: 'Caught',
    lostText:
      'Floor {floor}/3 · {artifacts}/{target} artifacts · Alarm {alarm}/{max}',
    lostReasonGuard: 'A guard on floor {floor}.',
    lostReasonCamera: 'A camera on floor {floor}.',
    artifacts: 'Artifacts',
    alarm: 'Alarm',
    floor: 'Floor',
    viewBoard: 'View board',
    backToResult: 'Back to result',
    newHeist: 'New heist',
    newHeistLabel: 'Start a new heist',
  },

  errors: {
    boot: 'Could not start the heist.',
  },

  footer: {
    noAccount: 'No account. No ads. No analytics.',
    offline: 'Works offline after the first load.',
    saved: 'Settings are saved on this device.',
    version: 'Version {version}+{build}',
    homeVersion: 'v{version}+{build}',
  },
};

export default en;
