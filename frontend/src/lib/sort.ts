export type SortMode = "name" | "newest" | "updated";

export const SORT_MODES: readonly (readonly [SortMode, string])[] = [
  ["name", "Name (A-Z)"],
  ["newest", "Newest first"],
  ["updated", "Recently updated"],
];

interface Sortable {
  id: number;
  data: { title: string } | null; // null = could not be decrypted
  updatedAt: Date;
}

/** Sorts a copy of the list. Items that could not be decrypted always go last. */
export function sortEntries<T extends Sortable>(entries: T[], mode: SortMode): T[] {
  const compare = (a: T, b: T): number => {
    if (!a.data || !b.data) return Number(!a.data) - Number(!b.data);
    switch (mode) {
      case "name":
        return (
          a.data.title.localeCompare(b.data.title, undefined, {
            sensitivity: "base",
            numeric: true, // "site 2" before "site 10"
          }) || a.id - b.id
        );
      case "newest":
        return b.id - a.id; // ids grow with every new item
      case "updated":
        return b.updatedAt.getTime() - a.updatedAt.getTime() || b.id - a.id;
    }
  };
  return [...entries].sort(compare);
}
