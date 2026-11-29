import { describe, expect, it } from "vitest";
import { shouldLock } from "./idle";

const MIN = 60_000;

describe("shouldLock", () => {
  it("does not lock before the limit", () => {
    expect(shouldLock(0, 4 * MIN + 59_000, 5 * MIN)).toBe(false);
  });

  it("locks exactly at and after the limit", () => {
    expect(shouldLock(0, 5 * MIN, 5 * MIN)).toBe(true);
    expect(shouldLock(0, 60 * MIN, 5 * MIN)).toBe(true);
  });

  it("counts from the last activity", () => {
    expect(shouldLock(10 * MIN, 14 * MIN, 5 * MIN)).toBe(false);
  });
});
