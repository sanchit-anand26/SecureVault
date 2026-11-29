import type { PasswordHistoryEntry, VaultItemData } from "./vault-crypto";

export const MAX_HISTORY = 5;

function withHistory(item: VaultItemData, history: PasswordHistoryEntry[]): VaultItemData {
  // An empty history is dropped entirely so it takes no space in the encrypted item.
  return { ...item, history: history.length > 0 ? history : undefined };
}

/**
 * Returns the item to save when `previous` is edited into `next`.
 * - A changed password pushes the old one onto the history (newest first, capped).
 * - `next.history` left undefined keeps the existing history.
 * - `next.history = []` clears it.
 */
export function recordPasswordChange(
  previous: VaultItemData,
  next: VaultItemData,
  now: Date = new Date()
): VaultItemData {
  const base = next.history ?? previous.history ?? [];
  if (previous.password === next.password) return withHistory(next, base);
  const entry: PasswordHistoryEntry = {
    password: previous.password,
    replacedAt: now.toISOString(),
  };
  return withHistory(next, [entry, ...base].slice(0, MAX_HISTORY));
}
