export const AUTOLOCK_OPTIONS = [1, 5, 15, 30, 60] as const;
export const DEFAULT_AUTOLOCK_MINUTES = 5;

const KEY = "securevault-autolock-minutes";

/** Only allowed values are accepted, so a tampered value cannot disable auto-lock. */
export function parseAutoLockMinutes(raw: string | null): number {
  const n = Number(raw);
  return (AUTOLOCK_OPTIONS as readonly number[]).includes(n) ? n : DEFAULT_AUTOLOCK_MINUTES;
}

// This is a harmless UI preference, not a secret, so localStorage is fine here.
export function readAutoLockMinutes(): number {
  try {
    return parseAutoLockMinutes(localStorage.getItem(KEY));
  } catch {
    return DEFAULT_AUTOLOCK_MINUTES;
  }
}

export function writeAutoLockMinutes(minutes: number): void {
  try {
    localStorage.setItem(KEY, String(minutes));
  } catch {
    // storage unavailable: the setting just won't persist
  }
}
