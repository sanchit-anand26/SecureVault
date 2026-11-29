import type { VaultItemData } from "./vault-crypto";

const keyOf = (i: VaultItemData) =>
  JSON.stringify([i.title, i.username, i.password, i.url ?? ""]);

/** Items from `incoming` that are not already in `existing` (exact match), without repeats. */
export function mergeNew(
  existing: VaultItemData[],
  incoming: VaultItemData[]
): VaultItemData[] {
  const seen = new Set(existing.map(keyOf));
  const fresh: VaultItemData[] = [];
  for (const item of incoming) {
    const key = keyOf(item);
    if (!seen.has(key)) {
      seen.add(key);
      fresh.push(item);
    }
  }
  return fresh;
}
