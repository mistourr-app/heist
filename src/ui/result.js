import { PHASE } from '../engine/constants.js';
import { COPY } from './copy.js';

/** Native dialog result sheet with View board + New heist actions. */
export function createResultView(root, { onNew, onView } = {}) {
  const dialog = root.querySelector('#result');
  const kicker = root.querySelector('#result-kicker');
  const title = root.querySelector('#result-title');
  const text = root.querySelector('#result-text');
  const reason = root.querySelector('#result-reason');
  const viewButton = root.querySelector('#result-view');
  const newButton = root.querySelector('#result-new');
  const statLabels = {
    artifacts: root.querySelector('#result-artifacts-label'),
    alarm: root.querySelector('#result-alarm-label'),
    floor: root.querySelector('#result-floor-label'),
  };
  const statValues = {
    artifacts: root.querySelector('#result-artifacts-value'),
    alarm: root.querySelector('#result-alarm-value'),
    floor: root.querySelector('#result-floor-value'),
  };

  let lastRun = null;

  function applyLabels() {
    viewButton.textContent = COPY.viewBoard;
    newButton.textContent = COPY.newHeist;
    newButton.setAttribute('aria-label', COPY.newHeistLabel);
    for (const key of Object.keys(statLabels)) {
      statLabels[key].textContent = COPY.resultStats[key];
    }
  }

  function render(run) {
    const copy =
      run.phase === PHASE.WON ? COPY.resultWon(run) : COPY.resultLost(run);
    kicker.textContent = copy.kicker;
    title.textContent = copy.title;
    text.textContent = copy.text;
    reason.textContent = copy.reason ?? '';
    reason.hidden = !copy.reason;

    statValues.artifacts.textContent = `${run.artifacts}/${run.artifactTarget}`;
    statValues.alarm.textContent = `${run.alarm}/${run.alarmMax}`;
    statValues.floor.textContent = `${run.floorIndex + 1}/${run.floors.length}`;
  }

  function isOpen() {
    return dialog.open || dialog.hasAttribute('open');
  }

  function show(run) {
    lastRun = run;
    applyLabels();
    render(run);
    if (isOpen()) return;
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    newButton.focus({ preventScroll: true });
  }

  function refresh() {
    applyLabels();
    if (lastRun) render(lastRun);
  }

  function close() {
    if (!isOpen()) return;
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  viewButton.addEventListener('click', () => {
    close();
    onView?.();
  });
  newButton.addEventListener('click', () => onNew?.());

  applyLabels();

  return { show, close, isOpen, refresh };
}
