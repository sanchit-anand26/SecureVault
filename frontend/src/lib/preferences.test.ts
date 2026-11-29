import { describe, expect, it } from "vitest";
import { DEFAULT_AUTOLOCK_MINUTES, parseAutoLockMinutes } from "./preferences";

describe("parseAutoLockMinutes", () => {
  it("accepts the allowed options", () => {
    expect(parseAutoLockMinutes("1")).toBe(1);
    expect(parseAutoLockMinutes("30")).toBe(30);
    expect(parseAutoLockMinutes("60")).toBe(60);
  });

  it("falls back to the default for anything else", () => {
    for (const bad of [null, "", "0", "-5", "7", "abc", "99999", "Infinity"]) {
      expect(parseAutoLockMinutes(bad)).toBe(DEFAULT_AUTOLOCK_MINUTES);
    }
  });
});
