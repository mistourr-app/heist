import { feedbackFor } from './alarm-feedback.js';
import { COPY } from './copy.js';
import { createIcon } from './icons.js';

/**
 * HUD composition: one appbar stats line (floor, alarm, artifacts), pause,
 * four inventory buttons and one status line. No brand, no bottom bar.
 */
export function createHud(root, { onPause, onSlot } = {}) {
  const refs = {
    floorStat: root.querySelector('#floor-stat'),
    floorLabel: root.querySelector('#floor-label'),
    floor: root.querySelector('#floor-value'),
    alarmStat: root.querySelector('#alarm-stat'),
    alarmLabel: root.querySelector('#alarm-label'),
    alarm: root.querySelector('#alarm-value'),
    artifactStat: root.querySelector('#artifact-stat'),
    artifactLabel: root.querySelector('#artifact-label'),
    artifactPips: [...root.querySelectorAll('#artifact-stat .ds-pip')],
    pause: root.querySelector('#game-pause'),
    notice: root.querySelector('#notice'),
    slots: {
      key: root.querySelector('#slot-key'),
      objectPlan: root.querySelector('#slot-object'),
      enemyPlan: root.querySelector('#slot-enemy'),
      silencePlan: root.querySelector('#slot-silence'),
    },
    icons: {
      key: root.querySelector('#slot-key-icon'),
      objectPlan: root.querySelector('#slot-object-icon'),
      enemyPlan: root.querySelector('#slot-enemy-icon'),
      silencePlan: root.querySelector('#slot-silence-icon'),
    },
    labels: {
      key: root.querySelector('#slot-key-label'),
      objectPlan: root.querySelector('#slot-object-label'),
      enemyPlan: root.querySelector('#slot-enemy-label'),
      silencePlan: root.querySelector('#slot-silence-label'),
    },
  };

  const slots = ['key', 'objectPlan', 'enemyPlan', 'silencePlan'];
  for (const slot of slots) {
    const icon = createIcon(slot, 'ds-icon');
    if (icon) refs.icons[slot].appendChild(icon);
    refs.slots[slot].addEventListener('click', () => onSlot?.(slot));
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
  const stampTimers = new Map();
  let alarmPulseTimer = null;
  let previousSeed = null;
  let previous = {
    key: false,
    objectPlan: false,
    enemyPlan: false,
    silencePlan: false,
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

  /** Just-filled stamp pulse: tone 30% -> 14%, one short flash. */
  function stamp(slot) {
    const element = refs.slots[slot];
    element.classList.remove('is-stamped');
    void element.offsetWidth;
    element.classList.add('is-stamped');
    if (stampTimers.has(slot)) clearTimeout(stampTimers.get(slot));
    stampTimers.set(
      slot,
      window.setTimeout(() => {
        element.classList.remove('is-stamped');
        stampTimers.delete(slot);
      }, 240),
    );
  }

  function update(run) {
    lastRun = run;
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
    const alarmValue = COPY.alarmValue(run.alarm, run.alarmMax);
    refs.alarm.textContent = alarmValue;
    refs.alarmStat.setAttribute(
      'aria-label',
      `${COPY.alarmLabel} ${alarmValue}`,
    );
    refs.artifactStat.setAttribute(
      'aria-label',
      COPY.artifactAria(floor.artifactsTaken),
    );
    refs.artifactPips.forEach((pip, index) => {
      pip.classList.toggle('is-filled', index < floor.artifactsTaken);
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
      if (sameRun) {
        if (previous[slot] && !filled) pulse(slot);
        else if (!previous[slot] && filled) stamp(slot);
      }
    }

    previousSeed = run.seed;
    previous = {
      key: Boolean(run.inventory.key),
      objectPlan: Boolean(run.inventory.objectPlan),
      enemyPlan: Boolean(run.inventory.enemyPlan),
      silencePlan: Boolean(run.inventory.silencePlan),
    };
  }

  function say(text) {
    refs.notice.textContent = text;
  }

  function holdSlot(slot, filled) {
    refs.slots[slot].classList.toggle('is-filled', filled);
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

  return { update, say, holdSlot, pulseAlarm, refresh };
}
