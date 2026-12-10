/**
 * Casing - Russian copy.
 *
 * Calm, neutral Russian: no exclamation marks, no emoji, no gendered forms for
 * the player. Brand marks (Casing, Safehouse) stay in English.
 */

export const BRAND = Object.freeze({
  name: 'Casing',
  kicker: 'A QUIET',
  wordmark: 'HEIST',
  tagline: 'One floor at a time.',
  description:
    'A quiet heist. Floors, keys and a safe, taken in order. Offline, no accounts, no noise.',
});

export const ru = {
  brand: BRAND,

  meta: {
    title: 'Casing — тихая кража',
    description:
      'Тихая кража. Этажи, ключи и сейф — по порядку. Офлайн, без аккаунтов, без шума.',
  },

  home: {
    mainNav: 'Основное меню',
    tagline: 'Этаж за этажом.',
    start: 'Играть',
    continue: 'Продолжить',
    settings: 'Настройки',
    howToPlay: 'Как играть',
    continueMeta: 'Этаж {floor}/{total} · Тревога {alarm}/{max}',
    continueAria:
      'Продолжить, этаж {floor} из {total}, тревога {alarm} из {max}',
    resumeRun: 'Текущий забег восстановлен.',
  },

  board: {
    label: 'Этаж',
  },

  hud: {
    floor: 'Этаж',
    alarm: 'Тревога',
    artifacts: 'Артефакты',
    inventory: 'Инвентарь',
    key: 'Ключ',
    objectPlan: 'План объекта',
    enemyPlan: 'План врага',
    filled: 'есть',
    empty: 'пусто',
    floorAria: '{label} {value}',
    alarmAria: '{label} {value}',
    artifactAria: 'Артефакты {count} из {target}',
    slotAria: '{label}, {state}',
    pause: 'Пауза',
  },

  status: {
    intro:
      'Найдите ключ, откройте сейф и доберитесь до выхода. Удерживайте, чтобы снять отметку.',
    mark:
      'Отмечено. Нажмите ещё раз, чтобы открыть. Удерживайте, чтобы снять отметку.',
    clear: 'Отметка снята.',
    alreadyOpen: 'Уже открыто.',
    nearbyZero: 'Рядом нет угроз.',
    nearby: 'Рядом {count} {threat}.',
    threatOne: 'угроза',
    threatFew: 'угрозы',
    threatMany: 'угроз',
    guard: 'Охранник. Тревога +{delta}. Тревога {alarm}/{max}.',
    camera: 'Камера. Тревога +{delta}. Тревога {alarm}/{max}.',
    lost: 'Вас поймали. Тревога {max}/{max}.',
    keyFound: 'Ключ найден. Он открывает запертый сейф на этом этаже.',
    planObject: 'План объекта найден. Он действует на следующем этаже.',
    planEnemy: 'План врага найден. Он действует на следующем этаже.',
    safeLocked: 'Сейф заперт. Найдите ключ на этом этаже.',
    artifact: 'Артефакт {floorCount}/{floorTarget}. Всего {total}/{target}.',
    artifactKeyUsed:
      'Ключ использован. Артефакт {floorCount}/{floorTarget}. Всего {total}/{target}.',
    exitReadySuffix: ' Выход открыт.',
    exitLocked: 'Выход заперт. Артефакты {count}/{target}.',
    exitFound: 'Выход найден. Нажмите ещё раз, чтобы уйти.',
    exitFoundLocked:
      'Выход найден. Заперт до {target}/{target} артефактов.',
    floorAdvance: 'Этаж {floor}/{total}.',
    plansObjectEnemy: 'Планы объекта и врага применены.',
    plansObject: 'План объекта применён.',
    plansEnemy: 'План врага применён.',
    won: 'Чистый уход.',
  },

  descriptions: {
    slot: {
      keyFull: 'Ключ. Он открывает запертый сейф на этом этаже.',
      keyEmpty: 'Ячейка ключа. Найдите ключ на этом этаже.',
      objectFull:
        'План объекта. На следующем этаже открывает ключ или выход.',
      objectEmpty:
        'Ячейка плана объекта. Найдите план этажа на этом этаже.',
      enemyFull:
        'План врага. Показывает одного охранника или камеру на следующем этаже.',
      enemyEmpty:
        'Ячейка плана врага. Найдите план охраны на этом этаже.',
    },
    cell: {
      guardTriggered: 'Охранник. Уже сработал.',
      cameraTriggered: 'Камера. Уже сработала.',
      keyCollected:
        'Ключ собран. Он открывает запертый сейф на этом этаже.',
      key: 'Ключ.',
      planObject: 'План объекта. Он действует на следующем этаже.',
      planEnemy: 'План врага. Он действует на следующем этаже.',
      artifact: 'Артефакт собран. {count}/{target} на этом этаже.',
      safeEmpty: 'Пустой сейф.',
      safeReady: 'Сейф. Нажмите, чтобы открыть и забрать артефакт.',
      safeLocked: 'Сейф заперт. Найдите ключ на этом этаже.',
      entry: 'Вход на этаж.',
      exitReady: 'Выход открыт. Нажмите, чтобы уйти.',
      exitLocked: 'Выход заперт. Артефакты {count}/{target}.',
    },
  },

  aria: {
    row: 'Строка {row}, столбец {col}',
    hidden: 'скрыто',
    marked: 'отмечено',
    open: 'открыто',
    threatsNearby: 'рядом {count} {threat}',
    guard: 'охранник',
    camera: 'камера',
    activeGuard: 'активен',
    activeCamera: 'активна',
    alreadyTriggeredGuard: 'уже сработал',
    alreadyTriggeredCamera: 'уже сработала',
    key: 'ключ',
    planObject: 'план объекта',
    planEnemy: 'план врага',
    artifactCollected: 'артефакт собран',
    safe: 'сейф',
    empty: 'пусто',
    readyToOpen: 'можно открыть',
    lockedSafe: 'сейф заперт',
    keyRequired: 'нужен ключ',
    entry: 'вход',
    exit: 'выход',
    readyToLeave: 'можно уйти',
    locked: 'заперт',
  },

  settings: {
    title: 'Настройки',
    close: 'Закрыть',
    sectionAppearance: 'Оформление',
    sectionSound: 'Звук',
    sectionLanguage: 'Язык',
    languageLabel: 'Язык интерфейса',
    languageHelper: 'Применяется ко всему интерфейсу сразу.',
    languageEnglish: 'English',
    languageRussian: 'Русский',
    sound: 'Звук',
    ambient: 'Фоновая музыка',
    haptics: 'Вибрация',
    volume: 'Громкость',
    theme: 'Тема',
    themeSystem: 'Системная',
    themeLight: 'Светлая',
    themeDark: 'Тёмная',
    reduceMotion: 'Уменьшить движение',
    motionSystem: 'Системная',
    motionOn: 'Вкл.',
    motionOff: 'Выкл.',
    themeHelper: 'Следует за устройством, пока вы не выберете тему.',
    motionHelper: 'Следует за устройством, пока вы не выберете режим.',
    musicCredit: 'Фоновая музыка: «Ana» — mobygratis.',
    musicOff: 'Фоновая музыка выключена',
    musicLoading: 'Ana загружается',
    musicReady: 'Ana готова',
    musicUnavailable: 'Музыка недоступна',
    hapticsUnavailableShort: 'недоступно',
    hapticsIos:
      'Вибрация недоступна на iPhone и iPad в этом браузере.',
    hapticsAndroidFirefox:
      'Вибрация недоступна в Android Firefox. Используйте Chrome.',
    hapticsGeneric: 'Вибрация недоступна в этом браузере.',
    on: 'вкл.',
    off: 'выкл.',
  },

  pause: {
    title: 'Пауза',
    body: 'Игра приостановлена. Продолжите, когда будете готовы.',
    meta: 'Этаж {floor}/{total}',
    resume: 'Продолжить',
    home: 'Главная',
    restart: 'Начать заново',
    settings: 'Настройки',
    howToPlay: 'Как играть',
  },

  how: {
    title: 'Как играть',
    intro: 'Найдите ключ, откройте сейф, затем доберитесь до выхода.',
    done: 'Закрыть',
    steps: [
      'Нажмите на клетку этажа, чтобы открыть её. Удерживайте, чтобы снять отметку.',
      'Соберите три артефакта на каждом этаже, чтобы открыть выход.',
      'Шум поднимает тревогу. Планы и предметы помогают найти путь.',
    ],
  },

  confirm: {
    restartTitle: 'Начать заново?',
    restartText: 'Текущий прогресс будет потерян.',
    restartOk: 'Начать заново',
    newTitle: 'Начать новую кражу?',
    newText: 'Текущий забег будет потерян.',
    newOk: 'Новая кража',
    exitTitle: 'Выйти на главную?',
    exitText: 'Текущий прогресс будет потерян.',
    exitOk: 'Выйти',
    cancel: 'Отмена',
  },

  result: {
    wonKicker: 'Кража завершена',
    wonTitle: 'Чистый уход',
    wonText:
      'Артефакты {artifacts}/{target} · Тревога {alarm}/{max} · 3 этажа',
    lostKicker: 'Кража не удалась',
    lostTitle: 'Вас поймали',
    lostText:
      'Этаж {floor}/3 · артефакты {artifacts}/{target} · тревога {alarm}/{max}',
    lostReasonGuard: 'Охранник на этаже {floor}.',
    lostReasonCamera: 'Камера на этаже {floor}.',
    artifacts: 'Артефакты',
    alarm: 'Тревога',
    floor: 'Этаж',
    viewBoard: 'К полю',
    newHeist: 'Новая кража',
    newHeistLabel: 'Начать новую кражу',
  },

  errors: {
    boot: 'Не удалось начать игру.',
  },

  footer: {
    noAccount: 'Без аккаунта. Без рекламы. Без аналитики.',
    offline: 'Работает офлайн после первой загрузки.',
    saved: 'Настройки сохраняются на этом устройстве.',
    version: 'Версия {version}+{build}',
    homeVersion: 'v{version}+{build}',
  },
};

export default ru;
