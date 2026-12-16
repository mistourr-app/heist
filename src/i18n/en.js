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
    enemyPlan: 'Enemy plan',
    silencePlan: 'Silence plan',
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
    lost: 'Caught. Alarm {max}/{max}.',
    keyFound: 'Key found. It opens the locked safe on this floor.',
    planObject: 'Object plan found. It applies on the next floor.',
    planEnemy: 'Enemy plan found. It applies on the next floor.',
    silenceFound: 'Silence plan found. Siren off on the next floor.',
    silenceApplied: 'Siren off on this floor.',
    plansApplied: 'Plans applied.',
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
      silenceFull:
        'Silence plan. No siren on the next floor.',
      silenceEmpty:
        'Silence plan slot. Find it to switch off the siren on the next floor.',
    },
    cell: {
      guardTriggered: 'Guard. Already triggered.',
      cameraTriggered: 'Camera. Already triggered.',
      cameraLive: 'Camera. Zone is live.',
      cameraSpent: 'Camera. Zone is spent.',
      sirenTriggered: 'Siren. Already triggered.',
      sirenOff: 'Siren. Off.',
      keyCollected:
        'Key collected. It opens the locked safe on this floor.',
      key: 'Key.',
      breaker: 'Breaker. Cameras on this floor are off.',
      planObject: 'Object plan. It applies on the next floor.',
      planEnemy: 'Enemy plan. It applies on the next floor.',
      planSilence: 'Silence plan. Switches off the siren on the next floor.',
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
    alreadyTriggeredGuard: 'already triggered',
    alreadyTriggeredCamera: 'already triggered',
    key: 'key',
    breaker: 'breaker',
    breakerOff: 'cameras on this floor are off',
    planObject: 'object plan',
    planEnemy: 'enemy plan',
    planSilence: 'silence plan',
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
    body: [
      '<h3>Goal</h3>',
      '<p>Take one heist through three floors. On each floor, find the key, open the safe, collect three artifacts and leave through the hidden exit. The alarm carries across floors: if it reaches 100, the heist is over.</p>',
      '<h3>Floor and marks</h3>',
      '<p>The first floor is 6×6, the second 8×12, and the third is 10 columns across the full height of the screen. Cells are hidden apart from the entry. The first tap marks a cell; the second opens it. Hold a cell or right-click it; Delete also clears a mark. Marks are free: they help you remember cells and never raise the alarm.</p>',
      '<h3>Numbers</h3>',
      '<p>A number in the corner of an open cell counts the guards and cameras in its eight neighbouring cells. Zero means nothing is nearby. Guards and cameras have no number. The mix stays hidden: two may be two guards, two cameras, or one of each.</p>',
      '<h3>Security and alarm</h3>',
      '<p>A guard adds 30 to the alarm, a camera adds 10. An opened threat does not trigger again. The alarm never drops. Four guards, or a mix of guards and cameras, can push it to 100: the heist is lost and the whole floor is revealed.</p>',
      '<h3>Key and safe</h3>',
      '<p>Each floor hides one key. It opens the safe on the same floor and is spent. The safe holds one of the three artifacts on the floor; the other two can be taken without a key. A found key appears in the inventory slot.</p>',
      '<h3>Artifacts and exit</h3>',
      '<p>Collect three artifacts on a floor and the exit can be opened. The exit is hidden too and needs no key: if you find it early, it shows how many artifacts are still missing. Once the floor is complete, tap the found exit to move on. On the third floor, the found exit ends the heist once all nine artifacts are collected.</p>',
      '<h3>Plans</h3>',
      '<p>The object plan and the enemy plan appear on the first and second floors and take effect at the start of the next one. The object plan gives a key or reveals the exit — exactly one. The enemy plan shows one guard or one camera: the cell is visible, but the threat stays active and triggers as usual when opened. Plans never raise the alarm and are spent on the floor change.</p>',
      '<h3>Keyboard and saving</h3>',
      '<p>Arrow keys move across the floor, Enter or Space opens a cell or marks it, M marks a cell, Backspace or Delete clears a mark. The run is saved on this device: Continue resumes the current heist.</p>',
    ].join(''),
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
