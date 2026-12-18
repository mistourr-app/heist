/**
 * "How to play" body. Builds the whole section with DOM nodes so the content
 * is safe and can be rebuilt on every language switch.
 *
 * The layout is five sections: goal, moves, alarm, icon legend and saving.
 * Icons come from the shared Figma icon set (icons.js); the live zone and the
 * mark are CSS glyphs because they have no icon in the set.
 */

import { COPY } from './copy.js';
import { createIcon } from './icons.js';

/** The icon legend, split into three groups. */
const GROUPS = Object.freeze([
  {
    title: 'groupThreats',
    items: [
      ['guard', 'icon', 'enemy'],
      ['camera', 'icon', 'enemy'],
      ['zone', 'glyph', 'zone'],
      ['siren', 'icon', 'enemy'],
      ['breaker', 'icon', 'neutral'],
    ],
  },
  {
    title: 'groupItems',
    items: [
      ['entry', 'icon', 'neutral'],
      ['key', 'icon', 'key'],
      ['breather', 'icon', 'neutral'],
      ['safe', 'icon', 'artifact'],
      ['artifact', 'icon', 'artifact'],
      ['exit', 'icon', 'exit'],
      ['mark', 'glyph', 'mark'],
    ],
  },
  {
    title: 'groupPlans',
    items: [
      ['objectPlan', 'icon', 'plan'],
      ['enemyPlan', 'icon', 'plan'],
    ],
  },
]);

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function section(title) {
  const node = element('section', 'how-section');
  node.appendChild(element('h3', 'how-section__title', title));
  return node;
}

function buildItems(list) {
  const node = element('ul', 'how-list');
  for (const item of list) {
    node.appendChild(element('li', 'how-list__item', item));
  }
  return node;
}

function buildEntry([key, kind, tone], entity) {
  const row = element('div', 'how-entry');
  const term = element('dt', 'how-entry__term');
  if (kind === 'glyph') {
    const glyph = element(
      'span',
      `how-glyph how-glyph--${tone}`,
    );
    glyph.setAttribute('aria-hidden', 'true');
    term.appendChild(glyph);
  } else {
    const icon = createIcon(
      key,
      `how-icon how-entry__icon how-entry__icon--${tone}`,
    );
    if (icon) term.appendChild(icon);
  }
  term.appendChild(element('span', 'how-entry__name', entity.name));
  row.appendChild(term);
  row.appendChild(element('dd', 'how-entry__text', entity.text));
  return row;
}

function buildLegend(copy) {
  const node = section(copy.icons.title);
  for (const group of GROUPS) {
    node.appendChild(
      element('h4', 'how-group__title', copy.icons[group.title]),
    );
    const list = element('dl', 'how-legend');
    for (const item of group.items) {
      list.appendChild(buildEntry(item, copy.entities[item[0]]));
    }
    node.appendChild(list);
  }
  node.appendChild(element('p', 'how-note', copy.icons.plansNote));
  return node;
}

/**
 * Render the how-to-play content into a container. Idempotent: the container
 * is emptied first, so repeated calls never duplicate the sections.
 * @param {Element | null | undefined} container
 */
export function renderHowToPlay(container) {
  if (!container) return;
  const copy = COPY.howToPlayContent;

  const goal = section(copy.goal.title);
  goal.appendChild(element('p', 'how-text', copy.goal.text));

  const moves = section(copy.moves.title);
  moves.appendChild(buildItems(copy.moves.items));

  const alarm = section(copy.alarm.title);
  alarm.appendChild(buildItems(copy.alarm.items));

  const saving = section(copy.saving.title);
  saving.appendChild(element('p', 'how-text', copy.saving.text));

  container.replaceChildren(
    goal,
    moves,
    alarm,
    buildLegend(copy),
    saving,
  );
}
