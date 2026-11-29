import type { VaultItemData } from "./vault-crypto";

export const MAX_TAGS = 10;
export const MAX_TAG_LENGTH = 24;

/** Trim, drop a leading #, collapse spaces, lowercase and cap the length. */
export function normalizeTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .slice(0, MAX_TAG_LENGTH)
    .trim();
}

/** "Work, #Banking, work" -> ["work", "banking"] (deduplicated, at most MAX_TAGS). */
export function parseTags(input: string): string[] {
  const seen = new Set<string>();
  for (const part of input.split(",")) {
    const tag = normalizeTag(part);
    if (tag) seen.add(tag);
    if (seen.size >= MAX_TAGS) break;
  }
  return [...seen];
}

export interface TagCount {
  tag: string;
  count: number;
}

/** Every tag in use with how many items have it, most used first. */
export function collectTags(items: VaultItemData[]): TagCount[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const tag of new Set(item.tags ?? [])) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/** A null tag means "no filter". */
export function hasTag(item: VaultItemData, tag: string | null): boolean {
  return tag === null || (item.tags ?? []).includes(tag);
}
