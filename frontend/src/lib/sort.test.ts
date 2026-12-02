import { describe, expect, it } from "vitest";
import { sortEntries } from "./sort";

const at = (day: number) => new Date(Date.UTC(2026, 10, day));
const e = (id: number, title: string, day = 1) => ({ id, data: { title }, updatedAt: at(day) });

describe("sortEntries", () => {
  it("sorts by name ignoring case and comparing numbers naturally", () => {
    const sorted = sortEntries(
      [e(1, "banana"), e(2, "Apple"), e(3, "apple 10"), e(4, "apple 2"), e(5, "cherry")],
      "name"
    );
    expect(sorted.map((x) => x.data.title)).toEqual([
      "Apple",
      "apple 2",
      "apple 10",
      "banana",
      "cherry",
    ]);
  });

  it("sorts newest first by id", () => {
    expect(sortEntries([e(1, "a"), e(3, "c"), e(2, "b")], "newest").map((x) => x.id)).toEqual([3, 2, 1]);
  });

  it("sorts recently updated first, using the id to break ties", () => {
    const sorted = sortEntries([e(1, "a", 5), e(2, "b", 20), e(3, "c", 5)], "updated");
    expect(sorted.map((x) => x.id)).toEqual([2, 3, 1]);
  });

  it("puts undecryptable items last in every mode", () => {
    const broken = { id: 9, data: null, updatedAt: at(30) };
    for (const mode of ["name", "newest", "updated"] as const) {
      const sorted = sortEntries([broken, e(1, "a"), e(2, "b")], mode);
      expect(sorted[sorted.length - 1].id).toBe(9);
    }
  });

  it("does not modify the input", () => {
    const input = [e(2, "b"), e(1, "a")];
    sortEntries(input, "name");
    expect(input.map((x) => x.id)).toEqual([2, 1]);
  });
});
