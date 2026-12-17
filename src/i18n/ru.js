/**
 * A Quiet Heist - Russian copy.
 *
 * Calm, neutral Russian: no exclamation marks, no emoji, no gendered forms for
 * the player. Brand marks (A Quiet Heist, Safehouse) stay in English.
 */

export const BRAND = Object.freeze({
  name: 'A Quiet Heist',
  kicker: 'A QUIET',
  wordmark: 'HEIST',
  tagline: 'One floor at a time.',
  description:
    'A quiet heist. Floors, keys and a safe, taken in order. Offline, no accounts, no noise.',
});

export const ru = {
  brand: BRAND,

  meta: {
    title: 'A Quiet Heist — тихая кража',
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
    enemyPlan: 'План безопасности',
    filled: 'заполнен',
    empty: 'пуст',
    floorAria: '{label} {value}',
    alarmAria: '{label} {value}',
    artifactAria: 'Артефакты {count} из {target}',
    slotAria: '{label}, {state}',
    pause: 'Пауза',
  },

  status: {
    intro:
      'Найдите ключ, откройте сейф и выйдите. Удерживайте, чтобы снять отметку.',
    mark:
      'Отмечено. Нажмите ещё раз, чтобы открыть. Удерживайте — снять отметку.',
    clear: 'Отметка снята.',
    alreadyOpen: 'Уже открыто.',
    openedCount: 'Открыто клеток: {count}.',
    cascadeEmpty: 'Открыто клеток: {count}. Рядом нет угроз.',
    chordNeed: 'Нужно отметить {count} клеток рядом: отмечено {marked}.',
    chordNothing: 'Соседи уже открыты или отмечены.',
    markRisk:
      'Осторожно: этот шаг может добить тревогу до {max}. Нажмите ещё раз, чтобы открыть.',
    nearbyZero: 'Рядом нет угроз.',
    nearby: 'Рядом {count} {threat}.',
    threatOne: 'угроза',
    threatFew: 'угрозы',
    threatMany: 'угроз',
    guard: 'Охранник. Тревога +{delta}. Тревога {alarm}/{max}.',
    camera: 'Камера. Тревога +{delta}. Тревога {alarm}/{max}.',
    siren: 'Сирена. Добавлено {count} {guards}. Тревога {alarm}/{max}.',
    sirenNoGuards: 'Сирена. Охранники не добавлены. Тревога {alarm}/{max}.',
    guardOne: 'охранник',
    guardFew: 'охранника',
    guardMany: 'охранников',
    cameraLive: 'Камера. Зона активна. Тревога {alarm}/{max}.',
    cameraLiveZone:
      'Камера. Зона активна; предыдущая сработала: +{delta}. Тревога {alarm}/{max}.',
    cameraSpent: 'Камера. Зона отработала. Тревога {alarm}/{max}.',
    cameraZone: 'Зона камеры отработала: +{delta}. Тревога {alarm}/{max}.',
    guardZone:
      'Охранник; зона камеры отработала: +{delta}. Тревога {alarm}/{max}.',
    zoneSuffix: ' Зона камеры отработала: +{delta}. Тревога {alarm}/{max}.',
    breaker: 'Щиток. Камеры на этом этаже отключены. Тревога {alarm}/{max}.',
    breather: 'Передышка. Тревога -{delta}. Тревога {alarm}/{max}.',
    breatherZero: 'Передышка. Снижать нечего. Тревога {alarm}/{max}.',
    breatherZone:
      'Передышка. Тревога -{delta}; зона камеры отработала: +{zoneDelta}. Тревога {alarm}/{max}.',
    breatherZeroZone:
      'Передышка. Снижать нечего; зона камеры отработала: +{zoneDelta}. Тревога {alarm}/{max}.',
    lost: 'Вас поймали. Тревога {max}/{max}.',
    keyFound: 'Ключ найден. Он открывает запертый сейф на этом этаже.',
    planObject: 'План объекта найден. Он действует на следующем этаже.',
    planEnemy: 'План безопасности найден. Он действует на следующем этаже.',
    plansApplied: 'Планы применены.',
    objectPlanSiren: 'План объекта: сирена найдена и отключена.',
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
    plansObjectEnemy: 'Планы объекта и безопасности применены.',
    plansObject: 'План объекта применён.',
    plansEnemy: 'План безопасности применён.',
    won: 'Чистый уход.',
  },

  descriptions: {
    slot: {
      keyFull: 'Ключ. Он открывает запертый сейф на этом этаже.',
      keyEmpty: 'Ячейка ключа. Найдите ключ на этом этаже.',
      objectFull:
        'План объекта. На следующем этаже: ключ, выход или отключённая сирена.',
      objectEmpty:
        'Ячейка плана объекта. Найдите план этажа на этом этаже.',
      enemyFull:
        'План безопасности. На следующем этаже показывает охранника или камеру.',
      enemyEmpty:
        'Ячейка плана безопасности. Найдите план охраны на этом этаже.',
    },
    cell: {
      guardTriggered: 'Охранник. Уже сработал.',
      guardActive: 'Охранник. Активен.',
      cameraTriggered: 'Камера. Уже сработала.',
      cameraLive: 'Камера. Зона активна.',
      cameraSpent: 'Камера. Зона отработала.',
      sirenTriggered: 'Сирена. Уже сработала.',
      sirenOff: 'Сирена. Отключена.',
      keyCollected:
        'Ключ собран. Он открывает запертый сейф на этом этаже.',
      key: 'Ключ.',
      breaker: 'Щиток. Камеры на этом этаже отключены.',
      breather: 'Передышка. Снижает тревогу не более чем на 30.',
      breatherUsed: 'Передышка. Уже использована.',
      planObject: 'План объекта. Он действует на следующем этаже.',
      planEnemy: 'План безопасности. Он действует на следующем этаже.',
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
    siren: 'сирена',
    sirenOff: 'отключена',
    activeSiren: 'активна',
    sirenTriggered: 'уже сработала',
    activeGuard: 'активен',
    activeCamera: 'активна',
    cameraZoneLive: 'зона активна',
    cameraZoneSpent: 'зона отработала',
    inCameraZone: 'в зоне камеры, открытие стоит 10 тревоги',
    chordReady: 'нажатие откроет соседей без отметок',
    riskyStep: 'открытие может добить тревогу до максимума',
    alreadyTriggeredGuard: 'уже сработал',
    alreadyTriggeredCamera: 'уже сработала',
    key: 'ключ',
    breaker: 'щиток',
    breakerOff: 'камеры на этом этаже отключены',
    breather: 'передышка',
    breatherUsed: 'использована',
    planObject: 'план объекта',
    planEnemy: 'план безопасности',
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
    done: 'Закрыть',
    goal: {
      title: 'Цель',
      text: 'Проведите кражу через три этажа: на каждом соберите три артефакта и уйдите через скрытый выход. Один артефакт на этаже заперт в сейфе — для него нужен ключ. На третьем этаже выход завершает кражу.',
    },
    moves: {
      title: 'Ход',
      items: [
        'Клетки скрыты, кроме входа. Первое нажатие ставит отметку, второе открывает клетку; долгое нажатие снимает отметку. Отметки бесплатны.',
        'Число в углу открытой клетки — сколько охранников, камер и сирен в восьми соседях. Ноль — рядом никого.',
        'Ноль сам открывает соседние клетки. Если все угрозы рядом с открытым числом отмечены, нажатие на него открывает соседние клетки без отметок.',
      ],
    },
    alarm: {
      title: 'Тревога',
      items: [
        'Тревога начинается с 0 и переносится на следующий этаж. Растёт она от охраны, камер и сирен; снизить её может только «Передышка» на 2-м и 3-м этажах — не более чем на 30.',
        'На 100 кражу останавливают, а поле раскрывается. Что добавляет тревогу — у значков ниже.',
      ],
    },
    icons: {
      title: 'Значки',
      groupThreats: 'Угрозы и защита',
      groupItems: 'Предметы и поле',
      groupPlans: 'Планы',
      plansNote:
        'Планы лежат на 1-м и 2-м этажах, тревогу не поднимают и срабатывают на следующем этаже.',
    },
    entities: {
      guard: {
        name: 'Охранник',
        text: 'Открытие +30 к тревоге. Срабатывает один раз.',
      },
      camera: {
        name: 'Камера',
        text: 'Открывается за 0 и включает живую зону вокруг себя.',
      },
      zone: {
        name: 'Живая зона',
        text: 'Восемь соседей открытой камеры; скрытые клетки в зоне выделены красноватым фоном. Первое открытие скрытой клетки в зоне — +10 к тревоге, затем зона гаснет.',
      },
      siren: {
        name: 'Сирена',
        text: 'На 2-м и 3-м этажах. Открывается за 0, но добавляет на этаж скрытых охранников. Перечёркнутая — отключена.',
      },
      breaker: {
        name: 'Щиток',
        text: 'На 2-м и 3-м этажах. Открывается за 0 и отключает все камеры этажа.',
      },
      breather: {
        name: 'Передышка',
        text: 'На 2-м и 3-м этажах. Открывается за 0 и снижает тревогу на 30, не ниже 0. Затем срабатывает живая зона, если она есть.',
      },
      entry: {
        name: 'Вход',
        text: 'С него начинается этаж. На первом этаже клетки вокруг входа безопасны.',
      },
      key: {
        name: 'Ключ',
        text: 'Один на этаже. Открывает запертый сейф на этом этаже и расходуется.',
      },
      safe: {
        name: 'Сейф',
        text: 'Запертый артефакт. Открывается ключом.',
      },
      artifact: {
        name: 'Артефакт',
        text: 'Три на этаже: один в сейфе, два — без ключа.',
      },
      exit: {
        name: 'Выход',
        text: 'Скрыт, ключ не нужен. Открывается после трёх артефактов этажа.',
      },
      mark: {
        name: 'Отметка',
        text: 'Метка на скрытой клетке. Тревогу не поднимает.',
      },
      objectPlan: {
        name: 'План объекта',
        text: 'Даёт ключ, открывает выход или показывает и отключает сирену — одно из трёх, случайно на следующем этаже.',
      },
      enemyPlan: {
        name: 'План безопасности',
        text: 'Показывает одного охранника или одну камеру; угроза остаётся активной.',
      },
    },
    saving: {
      title: 'Сохранение',
      text: 'Забег сохраняется на этом устройстве: «Продолжить» на главной возвращает текущую кражу.',
    },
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
    backToResult: 'К результату',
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
