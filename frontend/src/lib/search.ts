import type { VaultItemData } from "./vault-crypto";

/** Case-insensitive match on name, username, website and tags. Passwords and notes are never searched. */
export function matchesQuery(item: VaultItemData, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [item.title, item.username, item.url ?? "", ...(item.tags ?? [])].some((field) =>
    field.toLowerCase().includes(q)
  );
}
