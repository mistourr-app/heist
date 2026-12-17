import {
  ARTIFACTS_PER_FLOOR,
  CELL,
  PHASE,
  PLAN_TYPE,
} from '../engine/constants.js';
import {
  actionableFor,
  chordReady,
  currentFloor,
  dangerousStep,
  inCameraZone,
} from '../engine/selectors.js';
import { COPY } from './copy.js';
import { createIcon } from './icons.js';

const LONG_PRESS_MS = 500;
const MOVE_TOLERANCE = 8;
const SUPPRESS_CLICK_MS = 700;
const GRID_GAP = 1;
const GRID_BORDER = 1;

const ICON_FOR_TYPE = {
  [CELL.GUARD]: 'guard',
  [CELL.CAMERA]: 'camera',
  [CELL.KEY]: 'key',
  [CELL.ARTIFACT]: 'artifact',
  [CELL.ENTRY]: 'entry',
  [CELL.EXIT]: 'exit',
  [CELL.SAFE]: 'safe',
  [CELL.BREAKER]: 'breaker',
  [CELL.SIREN]: 'siren',
  [CELL.BREATHER]: 'breather',
};

const CORNER_NUMBER_TYPES = new Set([
  CELL.ENTRY,
  CELL.EXIT,
  CELL.KEY,
  CELL.ARTIFACT,
  CELL.SAFE,
  CELL.PLAN,
  CELL.BREAKER,
  CELL.BREATHER,
]);

function showsCornerNumber(cell) {
  if (CORNER_NUMBER_TYPES.has(cell.type)) return true;
  if (cell.type === CELL.SIREN && cell.disabled === true) return true;
  return (
    (cell.type === CELL.GUARD || cell.type === CELL.CAMERA) &&
    cell.revealedByPlan
  );
}

export function iconForCell(cell) {
  if (cell.type === CELL.PLAN) {
    if (cell.planType === PLAN_TYPE.GUARD) return 'enemyPlan';
    return 'objectPlan';
  }
  // An opened safe has given up its artifact: it reads as the artifact now.
  if (cell.type === CELL.SAFE && cell.taken) return 'artifact';
  return ICON_FOR_TYPE[cell.type] ?? null;
}

/** Revealed camera cells on a floor (including plan-revealed ones). */
export function revealedCameraIndexes(floor) {
  if (!floor || !Array.isArray(floor.cells)) return [];
  const indexes = [];
  for (let index = 0; index < floor.cells.length; index += 1) {
    const cell = floor.cells[index];
    if (cell.type === CELL.CAMERA && cell.revealed === true) {
      indexes.push(index);
    }
  }
  return indexes;
}

/**
 * Visual state of a revealed threat (Figma 2266:11820). Hidden cells and
 * non-threats return null; neutralized threats use the restrained rose fill
 * with no slash, active threats use the alert fill with the accent-ink glyph.
 */
export function threatStateFor(cell, floor) {
  if (!cell || cell.revealed !== true) return null;
  if (cell.type === CELL.GUARD) {
    // A guard is never neutralized: it stays an active threat even after it
    // has fired once.
    return 'active';
  }
  if (cell.type === CELL.CAMERA) {
    if (floor?.neutralized === true || cell.zone === 'spent') {
      return 'neutralized';
    }
    return cell.zone === 'live' ? 'active' : null;
  }
  if (cell.type === CELL.SIREN) {
    if (cell.disabled === true || cell.triggered === true) {
      return 'neutralized';
    }
    return 'active';
  }
  return null;
}

/**
 * DOM board. Renders action state (passive paper / active ochre) and type as a
 * Phosphor fill icon. Numbers stay numbers; no type letters on cells.
 */
export function createBoardView({ mount, boardLabel, onTap, onMark, onClear }) {
  let run = null;
  let buttons = [];
  let suppressClick = false;
  let suppressTimer = null;
  let press = null;
  let pressTimer = null;
  let longPressFired = false;

  mount.setAttribute('aria-label', boardLabel);

  function refreshLabel() {
    mount.setAttribute('aria-label', boardLabel);
  }

  function cancelPress() {
    if (pressTimer !== null) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
    press = null;
  }

  function suppressNextClick() {
    suppressClick = true;
    if (suppressTimer !== null) clearTimeout(suppressTimer);
    suppressTimer = window.setTimeout(() => {
      suppressClick = false;
      suppressTimer = null;
    }, SUPPRESS_CLICK_MS);
  }

  function indexFromEvent(event) {
    const button = event.target?.closest?.('.ds-cell');
    if (!button || !mount.contains(button)) return -1;
    const index = Number(button.dataset.index);
    return Number.isInteger(index) ? index : -1;
  }

  function setRoving(index) {
    for (let i = 0; i < buttons.length; i += 1) {
      buttons[i].tabIndex = i === index ? 0 : -1;
    }
  }

  function focusAt(index) {
    const button = buttons[index];
    if (!button) return;
    button.focus({ preventScroll: true });
    setRoving(index);
  }

  function build(next) {
    cancelPress();
    buttons = [];
    const fragment = document.createDocumentFragment();

    for (let index = 0; index < next.cells.length; index += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ds-cell is-hidden';
      button.dataset.index = String(index);
      button.dataset.icon = '';
      button.tabIndex = index === 0 ? 0 : -1;

      const value = document.createElement('span');
      value.className = 'ds-cell__value';
      value.hidden = true;

      const corner = document.createElement('span');
      corner.className = 'ds-cell__corner cell-badge';
      corner.hidden = true;

      button.append(value, corner);
      fragment.appendChild(button);
      buttons.push(button);
    }

    mount.replaceChildren(fragment);
    mount.style.setProperty('--ds-grid-cols', String(next.cols));
    mount.style.setProperty('--ds-grid-rows', String(next.rows));
    mount.dataset.dsCols = String(next.cols);
    mount.dataset.cols = String(next.cols);
    mount.dataset.rows = String(next.rows);
  }

  function setIcon(button, value, name) {
    if (button.dataset.icon === (name ?? '')) return;
    value.replaceChildren();
    button.dataset.icon = name ?? '';
    if (name) {
      const icon = createIcon(name, 'ds-cell__icon');
      if (icon) value.appendChild(icon);
    }
  }

  function updateCell(button, cell, index) {
    const floor = currentFloor(run);
    const open = cell.revealed;
    const actionable = open && actionableFor(run, index);
    const zoneMarked = !open && inCameraZone(run, index);
    const value = button.children[0];
    const corner = button.children[1];

    button.className = open ? 'ds-cell is-open' : 'ds-cell is-hidden';
    button.classList.toggle('is-marked', cell.marked);
    button.classList.toggle('is-camera-zone', zoneMarked);
    value.className = 'ds-cell__value';
    corner.textContent = '';
    corner.hidden = true;

    if (open) {
      button.classList.add(`is-${cell.type}`);
      if (cell.type === CELL.SAFE && cell.taken) {
        button.classList.add('is-artifact');
      }
      if (
        cell.type === CELL.EXIT &&
        floor.artifactsTaken >= ARTIFACTS_PER_FLOOR &&
        run.phase === PHASE.PLAYING
      ) {
        button.classList.add('is-exit-ready');
      }
      if (cell.type === CELL.CAMERA && cell.zone) {
        button.classList.add(`is-zone-${cell.zone}`);
      }
      if (cell.type === CELL.SIREN && cell.disabled) {
        button.classList.add('is-siren-off');
      }
      const threatState = threatStateFor(cell, floor);
      if (threatState) {
        button.classList.add(`is-threat-${threatState}`);
      }
      if (cell.type === CELL.BREATHER && cell.taken) {
        button.classList.add('is-breather-taken');
      }
      if (cell.type === CELL.EMPTY) {
        setIcon(button, value, null);
        value.textContent = String(cell.adjacent);
        value.hidden = false;
        button.classList.add('is-empty', 'is-revealed');
        button.classList.toggle('is-zero', cell.adjacent === 0);
        button.classList.toggle('is-heavy', cell.adjacent >= 3);
      } else {
        button.classList.add(actionable ? 'is-active' : 'is-passive');
        setIcon(button, value, iconForCell(cell));
        value.hidden = false;
        if (showsCornerNumber(cell)) {
          button.classList.add('has-corner');
          corner.textContent = String(cell.adjacent);
          corner.hidden = false;
        }
      }
    } else {
      setIcon(button, value, null);
      value.hidden = true;
    }

    const risky = !open && cell.marked && dangerousStep(run, index);
    const canChord = open && cell.type === CELL.EMPTY && chordReady(run, index);
    button.setAttribute(
      'aria-label',
      COPY.cellLabel({
        row: Math.floor(index / floor.cols),
        col: index % floor.cols,
        cell,
        run,
        actionable,
        inCameraZone: zoneMarked,
        risky,
        chordReady: canChord,
      }),
    );
  }

  function syncSize() {
    if (!run) return;
    const floor = currentFloor(run);
    const field = mount.parentElement;
    if (!field) return;
    const width = field.clientWidth;
    const height = field.clientHeight;
    const cellWidth =
      (width - GRID_BORDER * 2 - (floor.cols - 1) * GRID_GAP) / floor.cols;
    const cellHeight =
      (height - GRID_BORDER * 2 - (floor.rows - 1) * GRID_GAP) / floor.rows;
    const cell = Math.max(0, Math.min(cellWidth, cellHeight));
    if (floor.index === 2) {
      mount.dataset.layout = 'fill';
      mount.style.width = '';
      mount.style.height = '';
      // The fill grid has no fixed width/height, but cell glyph sizing still
      // needs the cell edge (min of the measured column and row pitch).
      mount.style.setProperty('--ds-cell-size', `${cell}px`);
      return;
    }

    mount.dataset.layout = 'boxed';
    mount.style.width = `${
      GRID_BORDER * 2 + floor.cols * cell + (floor.cols - 1) * GRID_GAP
    }px`;
    mount.style.height = `${
      GRID_BORDER * 2 + floor.rows * cell + (floor.rows - 1) * GRID_GAP
    }px`;
    mount.style.setProperty('--ds-cell-size', `${cell}px`);
  }

  function update(next) {
    run = next;
    const floor = currentFloor(run);
    if (
      buttons.length !== floor.cells.length ||
      mount.dataset.cols !== String(floor.cols) ||
      mount.dataset.rows !== String(floor.rows)
    ) {
      build({ cols: floor.cols, rows: floor.rows, cells: floor.cells });
    }

    mount.style.setProperty('--ds-grid-cols', String(floor.cols));
    mount.style.setProperty('--ds-grid-rows', String(floor.rows));
    mount.dataset.dsCols = String(floor.cols);
    mount.dataset.cols = String(floor.cols);
    mount.dataset.rows = String(floor.rows);
    mount.dataset.floor = String(run.floorIndex + 1);
    mount.dataset.phase = run.phase;
    syncSize();

    for (let index = 0; index < floor.cells.length; index += 1) {
      updateCell(buttons[index], floor.cells[index], index);
    }
  }

  /**
   * One-shot CSS class pulse on the given cell nodes (Siren number changes,
   * breaker cameras, safe unlock flash, exit ready). Reduced motion is handled
   * by the CSS animation kill rules; the class is removed after the window.
   */
  function pulseCells(indexes, className, duration = 360) {
    if (!run || !Array.isArray(indexes) || !className) return;
    for (const index of indexes) {
      const button = buttons[index];
      if (!button) continue;
      button.classList.remove(className);
      void button.offsetWidth;
      button.classList.add(className);
      window.setTimeout(() => {
        button.classList.remove(className);
      }, duration);
    }
  }

  /**
   * Siren v2: numbers were recalculated after guards were added. Flash the
   * cells whose numbers changed once (120-200 ms; reduced motion: state only,
   * the CSS kills the animation).
   */
  function pulseNumbers(indexes) {
    pulseCells(indexes, 'is-number-pulse', 240);
  }

  /** One-wave pulse over every cell opened by a cascade or chord. */
  function pulseCascade(indexes) {
    pulseCells(indexes, 'is-cascade-pulse', 360);
  }

  function onPointerDown(event) {
    if (event.button !== 0 || !run || run.phase !== PHASE.PLAYING) return;
    const index = indexFromEvent(event);
    if (index < 0) return;
    const cell = currentFloor(run).cells[index];
    if (!cell || cell.revealed || !cell.marked) return;

    cancelPress();
    longPressFired = false;
    press = { index, pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    pressTimer = window.setTimeout(() => {
      pressTimer = null;
      press = null;
      if (!run || run.phase !== PHASE.PLAYING) return;
      const live = currentFloor(run).cells[index];
      if (!live || live.revealed || !live.marked) return;
      longPressFired = true;
      suppressClick = true;
      if (suppressTimer !== null) {
        clearTimeout(suppressTimer);
        suppressTimer = null;
      }
      onClear(index);
    }, LONG_PRESS_MS);
  }

  function onPointerMove(event) {
    if (!press || event.pointerId !== press.pointerId) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > MOVE_TOLERANCE) {
      cancelPress();
    }
  }

  function onPointerEnd(event) {
    if (longPressFired) {
      longPressFired = false;
      if (suppressTimer !== null) clearTimeout(suppressTimer);
      suppressTimer = window.setTimeout(() => {
        suppressClick = false;
        suppressTimer = null;
      }, SUPPRESS_CLICK_MS);
    }
    if (!press || event.pointerId === press.pointerId) cancelPress();
  }

  function onContextMenu(event) {
    const index = indexFromEvent(event);
    if (index < 0) return;
    event.preventDefault();
    longPressFired = false;
    cancelPress();
    suppressNextClick();
    if (!run || run.phase !== PHASE.PLAYING) return;
    const cell = currentFloor(run).cells[index];
    if (!cell || cell.revealed || !cell.marked) return;
    onClear(index);
  }

  function onClick(event) {
    const index = indexFromEvent(event);
    if (index < 0) return;
    setRoving(index);

    if (suppressClick) {
      suppressClick = false;
      longPressFired = false;
      if (suppressTimer !== null) {
        clearTimeout(suppressTimer);
        suppressTimer = null;
      }
      return;
    }
    if (!run || run.phase !== PHASE.PLAYING) return;
    onTap(index);
  }

  function onKeyDown(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!run) return;
    const index = indexFromEvent(event);
    if (index < 0) return;

    const floor = currentFloor(run);
    const row = Math.floor(index / floor.cols);
    const col = index % floor.cols;
    let target = null;

    switch (event.key) {
      case 'ArrowLeft':
        if (col > 0) target = index - 1;
        break;
      case 'ArrowRight':
        if (col < floor.cols - 1) target = index + 1;
        break;
      case 'ArrowUp':
        if (row > 0) target = index - floor.cols;
        break;
      case 'ArrowDown':
        if (row < floor.rows - 1) target = index + floor.cols;
        break;
      case 'Home':
        target = row * floor.cols;
        break;
      case 'End':
        target = row * floor.cols + floor.cols - 1;
        break;
      case 'm':
      case 'M':
        event.preventDefault();
        onMark(index);
        return;
      case 'Backspace':
      case 'Delete':
        event.preventDefault();
        onClear(index);
        return;
      default:
        return;
    }

    if (target !== null) {
      event.preventDefault();
      focusAt(target);
    }
  }

  function onWindowBlur() {
    cancelPress();
  }

  mount.addEventListener('pointerdown', onPointerDown);
  mount.addEventListener('click', onClick);
  mount.addEventListener('contextmenu', onContextMenu);
  mount.addEventListener('keydown', onKeyDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerEnd);
  window.addEventListener('pointercancel', onPointerEnd);
  window.addEventListener('blur', onWindowBlur);
  window.addEventListener('resize', syncSize);

  // The notice can wrap to another line, which changes the field height.
  // Keep the pixel-sized grid in sync with the space it actually has.
  let resizeObserver = null;
  if (typeof ResizeObserver === 'function') {
    const field = mount.parentElement;
    if (field) {
      resizeObserver = new ResizeObserver(syncSize);
      resizeObserver.observe(field);
    }
  }

  return {
    update,
    pulseCells,
    pulseNumbers,
    pulseCascade,
    refreshLabel,
    focusIndex(index) {
      focusAt(index);
    },
    destroy() {
      cancelPress();
      resizeObserver?.disconnect();
      if (suppressTimer !== null) clearTimeout(suppressTimer);
      mount.removeEventListener('pointerdown', onPointerDown);
      mount.removeEventListener('click', onClick);
      mount.removeEventListener('contextmenu', onContextMenu);
      mount.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', syncSize);
    },
  };
}
