import { describe, expect, it } from "vitest";
import { mergeNew } from "./import-merge";

const A = { title: "A", username: "u", password: "p1" };
const B = { title: "B", username: "u", password: "p2" };

describe("mergeNew", () => {
  it("skips items that already exist", () => {
    expect(mergeNew([A], [A, B])).toEqual([B]);
  });

  it("treats a changed password as a different item", () => {
    expect(mergeNew([A], [{ ...A, password: "new" }])).toHaveLength(1);
  });

  it("removes repeats inside the incoming list", () => {
    expect(mergeNew([], [A, A, B])).toEqual([A, B]);
  });

  it("returns nothing when everything exists", () => {
    expect(mergeNew([A, B], [B, A])).toEqual([]);
  });
});
