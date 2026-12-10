/**
 * Casing - English copy.
 *
 * Every player-visible string and accessible name lives here. Brand marks stay
 * identical in every locale; the brand is never translated.
 */

export const BRAND = Object.freeze({
  name: 'Casing',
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
    enemyPlan: 'Enemy plan',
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
    nearbyZero: 'No threats nearby.',
    nearby: '{count} {threat} nearby.',
    threatOne: 'threat',
    threatFew: 'threats',
    threatMany: 'threats',
    guard: 'Guard. +{delta} alarm. Alarm {alarm}/{max}.',
    camera: 'Camera. +{delta} alarm. Alarm {alarm}/{max}.',
    lost: 'Caught. Alarm {max}/{max}.',
    keyFound: 'Key found. It opens the locked safe on this floor.',
    planObject: 'Object plan found. It applies on the next floor.',
    planEnemy: 'Enemy plan found. It applies on the next floor.',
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
    plansObjectEnemy: 'Object and enemy plans applied.',
    plansObject: 'Object plan applied.',
    plansEnemy: 'Enemy plan applied.',
    won: 'Clean getaway.',
  },

  descriptions: {
    slot: {
      keyFull: 'Key. It opens the locked safe on this floor.',
      keyEmpty: 'Key slot. Find the key on this floor.',
      objectFull:
        'Object plan. On the next floor it opens the key or the exit.',
      objectEmpty:
        'Object plan slot. Find the floor plan on this floor.',
      enemyFull:
        'Enemy plan. Reveals one guard or camera on the next floor.',
      enemyEmpty:
        'Enemy plan slot. Find the guard plan on this floor.',
    },
    cell: {
      guardTriggered: 'Guard. Already triggered.',
      cameraTriggered: 'Camera. Already triggered.',
      keyCollected:
        'Key collected. It opens the locked safe on this floor.',
      key: 'Key.',
      planObject: 'Object plan. It applies on the next floor.',
      planEnemy: 'Enemy plan. It applies on the next floor.',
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
    activeGuard: 'active',
    activeCamera: 'active',
    alreadyTriggeredGuard: 'already triggered',
    alreadyTriggeredCamera: 'already triggered',
    key: 'key',
    planObject: 'object plan',
    planEnemy: 'enemy plan',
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
    intro: 'Find the key, open the vault, then reach the exit.',
    done: 'Close',
    steps: [
      'Tap a floor tile to open it. Hold to clear a mark.',
      'Collect three artifacts on each floor to unlock the exit.',
      'The alarm rises on noise. Plans and objects help you find the way.',
    ],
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
