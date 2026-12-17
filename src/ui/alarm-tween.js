/**
 * Pure alarm-counter tween helper for the Breather rollback. The HUD drives it
 * with requestAnimationFrame; the bar transition reads the same duration via
 * the --alarm-tween-ms custom property.
 */

export const ALARM_TWEEN_MS = 900;

/** Ease-out cubic interpolation, rounded to the integer alarm value. */
export function alarmTweenAt(from, to, progress) {
  const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
  const eased = 1 - Math.pow(1 - clamped, 3);
  return Math.round(from + (to - from) * eased);
}
