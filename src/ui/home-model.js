/**
 * Pure Home view model for Continue/Play. No DOM.
 *
 * A playing save shows `00 Continue` as the primary row; Play becomes the
 * secondary row and asks before overwriting. Without a save, `01 Play` is the
 * only row and is primary.
 */

import { PHASE } from '../engine/constants.js';
import { COPY } from './copy.js';

export function homeRunModel(savedRun) {
  const hasSave = Boolean(savedRun && savedRun.phase === PHASE.PLAYING);
  return {
    hasSave,
    continue: hasSave
      ? {
          index: '00',
          label: COPY.continue,
          meta: COPY.continueMeta(savedRun),
          ariaLabel: COPY.continueAria(savedRun),
        }
      : null,
    play: {
      index: '01',
      label: COPY.start,
      primary: !hasSave,
      confirmOverwrite: hasSave,
    },
  };
}
