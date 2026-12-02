import { describe, expect, it } from "vitest";
import { DEFAULT_OPTIONS, generatePassword, generatorEntropyBits, poolSize } from "./generator";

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

describe("look-alike characters", () => {
  it("are never used when excluded", () => {
    for (let i = 0; i < 200; i++) {
      const p = generatePassword({ ...DEFAULT_OPTIONS, excludeAmbiguous: true });
      expect(p).not.toMatch(/[0O1lI]/);
    }
  });

  it("still include every selected type when excluded", () => {
    const p = generatePassword({ ...DEFAULT_OPTIONS, length: 8, excludeAmbiguous: true });
    expect(p).toMatch(/[a-z]/);
    expect(p).toMatch(/[A-Z]/);
    expect(p).toMatch(/[2-9]/);
    expect(p).toMatch(/[^a-zA-Z0-9]/);
  });
});

describe("poolSize and generatorEntropyBits", () => {
  it("counts the characters in use", () => {
    expect(poolSize(DEFAULT_OPTIONS)).toBe(85);
    expect(poolSize({ ...DEFAULT_OPTIONS, excludeAmbiguous: true })).toBe(80);
    expect(poolSize({ length: 8, lower: false, upper: false, digits: true, symbols: false })).toBe(10);
  });

  it("estimates length x log2(pool size)", () => {
    const bits = generatorEntropyBits(DEFAULT_OPTIONS);
    expect(bits).toBeGreaterThan(128);
    expect(bits).toBeLessThan(129);
    const digitsOnly = { length: 8, lower: false, upper: false, digits: true, symbols: false };
    expect(generatorEntropyBits(digitsOnly)).toBeCloseTo(8 * Math.log2(10), 5);
  });

  it("is 0 when nothing is selected", () => {
    const none = { length: 16, lower: false, upper: false, digits: false, symbols: false };
    expect(generatorEntropyBits(none)).toBe(0);
  });
});
