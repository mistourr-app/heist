import { PHASE } from '../engine/constants.js';
import { anyDangerousMark } from '../engine/selectors.js';
import { ALARM_TWEEN_MS, alarmTweenAt } from './alarm-tween.js';
import { feedbackFor } from './alarm-feedback.js';
import { COPY } from './copy.js';
import { createIcon } from './icons.js';
import { prefersReducedMotion } from './motion.js';

/**
 * HUD composition: labels + values (floor, alarm, artifacts), alarm progress
 * bar, pause, three inventory slots and one status line. No brand, no bottom
 * bar.
 */
export function createHud(root, { onPause, onSlot } = {}) {
  const refs = {
    hud: root.querySelector('#hud'),
    floorStat: root.querySelector('#floor-stat'),
    floorLabel: root.querySelector('#floor-label'),
    floor: root.querySelector('#floor-value'),
    alarmStat: root.querySelector('#alarm-stat'),
    alarmLabel: root.querySelector('#alarm-label'),
    alarm: root.querySelector('#alarm-value'),
    alarmBarFill: root.querySelector('#alarm-bar-fill'),
    artifactStat: root.querySelector('#artifact-stat'),
    artifactLabel: root.querySelector('#artifact-label'),
    artifactIcons: root.querySelector('#artifact-icons'),
    pause: root.querySelector('#game-pause'),
    notice: root.querySelector('#notice'),
    slots: {
      key: root.querySelector('#slot-key'),
      objectPlan: root.querySelector('#slot-object'),
      enemyPlan: root.querySelector('#slot-enemy'),
    },
    icons: {
      key: root.querySelector('#slot-key-icon'),
      objectPlan: root.querySelector('#slot-object-icon'),
      enemyPlan: root.querySelector('#slot-enemy-icon'),
    },
    labels: {
      key: root.querySelector('#slot-key-label'),
      objectPlan: root.querySelector('#slot-object-label'),
      enemyPlan: root.querySelector('#slot-enemy-label'),
    },
  };

  // One duration for the counter tween and the alarm bar CSS transition.
  refs.hud.style.setProperty('--alarm-tween-ms', `${ALARM_TWEEN_MS}ms`);

  const slots = ['key', 'objectPlan', 'enemyPlan'];
  for (const slot of slots) {
    const icon = createIcon(slot, 'ds-icon');
    if (icon) refs.icons[slot].appendChild(icon);
    refs.slots[slot].addEventListener('click', () => onSlot?.(slot));
  }

  // Three artifact marks: 24 px each, filled when collected, outline otherwise.
  const artifactItems = [];
  for (let index = 0; index < 3; index += 1) {
    const item = document.createElement('span');
    item.className = 'hud-artifact';
    const filled = createIcon('artifact', 'ds-icon hud-artifact__filled');
    const empty = createIcon('artifactEmpty', 'ds-icon hud-artifact__empty');
    if (filled) item.appendChild(filled);
    if (empty) item.appendChild(empty);
    refs.artifactIcons?.appendChild(item);
    artifactItems.push(item);
  }

  let lastRun = null;

  function applyLabels({ intro = false } = {}) {
    for (const slot of slots) {
      refs.labels[slot].textContent = COPY.slotLabels[slot];
    }
    refs.pause.setAttribute('aria-label', COPY.pause);
    refs.floorLabel.textContent = COPY.floorLabel;
    refs.alarmLabel.textContent = COPY.alarmLabel;
    refs.artifactLabel.textContent = COPY.artifactLabel;
    if (intro) refs.notice.textContent = COPY.intro;
  }

  applyLabels({ intro: true });
  refs.pause.addEventListener('click', () => onPause?.());

  const timers = new Map();
  let alarmPulseTimer = null;
  let alarmTween = null;
  let alarmTweenToken = 0;
  let previousSeed = null;
  let previous = {
    key: false,
    objectPlan: false,
    enemyPlan: false,
  };

  function pulse(slot) {
    const element = refs.slots[slot];
    element.classList.remove('is-spent');
    void element.offsetWidth;
    element.classList.add('is-spent');
    if (timers.has(slot)) clearTimeout(timers.get(slot));
    timers.set(
      slot,
      window.setTimeout(() => {
        element.classList.remove('is-spent');
        timers.delete(slot);
      }, 220),
    );
  }

  /** Endless alarm pulse while a dangerous marked cell exists. */
  function setRisk(risk) {
    const on = Boolean(risk);
    refs.alarm.classList.toggle('is-risk', on);
    refs.alarmBarFill.classList.toggle('is-risk', on);
  }

  function updateAlarmBar(run) {
    // Percentage of the real track width in the DOM; no fixed pixel maths.
    const ratio = run.alarmMax > 0 ? run.alarm / run.alarmMax : 0;
    const percent = Math.max(0, Math.min(100, ratio * 100));
    refs.alarmBarFill.style.width = `${percent}%`;
  }

  function cancelAlarmTween() {
    alarmTweenToken += 1;
    if (!alarmTween) return;
    if (alarmTween.isRaf) window.cancelAnimationFrame(alarmTween.id);
    else window.clearTimeout(alarmTween.id);
    alarmTween = null;
  }

  function requestTweenFrame(callback) {
    if (typeof window.requestAnimationFrame === 'function') {
      const id = window.requestAnimationFrame(callback);
      alarmTween = { id, isRaf: true };
    } else {
      const id = window.setTimeout(() => callback(performance.now()), 16);
      alarmTween = { id, isRaf: false };
    }
  }

  function syncAlarmClass(value, max, extraLong = false) {
    const text = COPY.alarmValue(value, max);
    refs.hud.classList.toggle(
      'hud--long-values',
      extraLong || text.length > 5,
    );
  }

  function update(run, options = {}) {
    lastRun = run;
    setRisk(anyDangerousMark(run));
    const sameRun = previousSeed === run.seed;
    const floor = run.floors[run.floorIndex];
    const floorValue = COPY.floorValue(
      run.floorIndex + 1,
      run.floors.length,
    );
    refs.floor.textContent = floorValue;
    refs.floorStat.setAttribute(
      'aria-label',
      `${COPY.floorLabel} ${floorValue}`,
    );

    // Any new state cancels a running counter tween first: loss, floor
    // change, restart and ordinary updates always land on the exact value.
    cancelAlarmTween();
    const alarmValue = COPY.alarmValue(run.alarm, run.alarmMax);
    const alarmFrom = options.alarmFrom;
    const canTween =
      Number.isFinite(alarmFrom) &&
      alarmFrom > run.alarm &&
      run.phase === PHASE.PLAYING &&
      !prefersReducedMotion();

    if (canTween) {
      const from = alarmFrom;
      const to = run.alarm;
      const token = alarmTweenToken;
      refs.alarm.textContent = COPY.alarmValue(from, run.alarmMax);
      syncAlarmClass(from, run.alarmMax, alarmValue.length > 5);
      const startedAt = performance.now();
      const step = (now) => {
        if (token !== alarmTweenToken) return;
        const elapsed = Math.max(0, now - startedAt);
        const progress = Math.min(1, elapsed / ALARM_TWEEN_MS);
        if (progress >= 1) {
          alarmTween = null;
          refs.alarm.textContent = COPY.alarmValue(to, run.alarmMax);
          syncAlarmClass(to, run.alarmMax);
          return;
        }
        const value = alarmTweenAt(from, to, progress);
        refs.alarm.textContent = COPY.alarmValue(value, run.alarmMax);
        requestTweenFrame(step);
      };
      requestTweenFrame(step);
    } else {
      refs.alarm.textContent = alarmValue;
      // Longer values (e.g. 30/100, 100/100) need the compact stats step so
      // the row stays inside the HUD and clear of the pause button (hud.css).
      syncAlarmClass(run.alarm, run.alarmMax);
    }
    refs.alarmStat.setAttribute(
      'aria-label',
      `${COPY.alarmLabel} ${alarmValue}`,
    );
    updateAlarmBar(run);
    refs.artifactStat.setAttribute(
      'aria-label',
      COPY.artifactAria(floor.artifactsTaken),
    );
    artifactItems.forEach((item, index) => {
      item.classList.toggle('is-collected', index < floor.artifactsTaken);
    });

    for (const slot of slots) {
      const filled = Boolean(run.inventory[slot]);
      refs.slots[slot].classList.toggle('is-filled', filled);
      refs.slots[slot].setAttribute(
        'data-state',
        filled ? 'filled' : 'empty',
      );
      refs.slots[slot].setAttribute(
        'aria-label',
        `${COPY.slotLabels[slot]}, ${COPY.slotState(filled)}`,
      );
      if (sameRun && previous[slot] && !filled) pulse(slot);
    }

    previousSeed = run.seed;
    previous = {
      key: Boolean(run.inventory.key),
      objectPlan: Boolean(run.inventory.objectPlan),
      enemyPlan: Boolean(run.inventory.enemyPlan),
    };
  }

  function say(text) {
    refs.notice.textContent = text;
  }

  function holdSlot(slot, filled) {
    refs.slots[slot]?.classList.toggle('is-filled', filled);
  }

  function pulseAlarm(source) {
    const profile = feedbackFor(source);
    if (alarmPulseTimer !== null) clearTimeout(alarmPulseTimer);
    refs.alarm.classList.remove('is-alarm-strong', 'is-alarm-soft');
    refs.notice.classList.remove('ds-status--danger');
    void refs.alarm.offsetWidth;
    refs.alarm.classList.add(profile.className);
    refs.notice.classList.add('ds-status--danger');
    alarmPulseTimer = window.setTimeout(() => {
      refs.alarm.classList.remove('is-alarm-strong', 'is-alarm-soft');
      refs.notice.classList.remove('ds-status--danger');
      alarmPulseTimer = null;
    }, profile.duration + 20);
  }

  function refresh() {
    applyLabels();
    if (lastRun) update(lastRun);
  }

  return {
    update,
    say,
    holdSlot,
    pulseAlarm,
    setRisk,
    cancelAlarmTween,
    refresh,
  };
}
