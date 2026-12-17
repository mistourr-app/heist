/**
 * Artifact flight target helpers. Kept pure so tests can cover the counter
 * slot mapping without a DOM.
 */

export const ARTIFACT_SLOTS = 3;

/**
 * HUD artifact icon index (0-based) for an ARTIFACT event: the icon matching
 * the new floor counter (1st, 2nd or 3rd artifact collected on the floor).
 */
export function artifactSlotIndex(event, floorArtifacts = 0, slotCount = ARTIFACT_SLOTS) {
  const count = Number.isInteger(event?.floorArtifacts)
    ? event.floorArtifacts
    : floorArtifacts;
  const index = count - 1;
  if (!Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(slotCount - 1, index));
}
