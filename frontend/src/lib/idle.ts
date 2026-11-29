/** Events that count as "the user is still here". */
export const ACTIVITY_EVENTS = [
  "mousemove",
  "mousedown",
  "keydown",
  "touchstart",
  "scroll",
] as const;

/** True when the user has been inactive for at least `limitMs`. */
export function shouldLock(lastActivity: number, now: number, limitMs: number): boolean {
  return now - lastActivity >= limitMs;
}
