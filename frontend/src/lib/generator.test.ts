import { describe, expect, it } from "vitest";
import { DEFAULT_OPTIONS, generatePassword } from "./generator";

describe("generatePassword", () => {
  it("respects length and includes every selected type", () => {
    for (let i = 0; i < 50; i++) {
      const p = generatePassword({ ...DEFAULT_OPTIONS, length: 12 });
      expect(p).toHaveLength(12);
      expect(p).toMatch(/[a-z]/);
      expect(p).toMatch(/[A-Z]/);
      expect(p).toMatch(/[0-9]/);
      expect(p).toMatch(/[^a-zA-Z0-9]/);
    }
  });

  it("excludes unselected types", () => {
    const p = generatePassword({
      length: 40,
      lower: true,
      upper: false,
      digits: true,
      symbols: false,
    });
    expect(p).toMatch(/^[a-z0-9]+$/);
  });

  it("rejects invalid options", () => {
    const none = { length: 16, lower: false, upper: false, digits: false, symbols: false };
    expect(() => generatePassword(none)).toThrow();
    expect(() => generatePassword({ ...DEFAULT_OPTIONS, length: 4 })).toThrow();
    expect(() => generatePassword({ ...DEFAULT_OPTIONS, length: 500 })).toThrow();
  });

  it("returns different passwords each call", () => {
    expect(generatePassword()).not.toBe(generatePassword());
  });
});
