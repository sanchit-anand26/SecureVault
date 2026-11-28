import { describe, expect, it } from "vitest";
import { passwordStrength } from "./strength";
import { generatePassword } from "./generator";

describe("passwordStrength", () => {
  it("rates common passwords as very weak", () => {
    expect(passwordStrength("password")).toBe(0);
    expect(passwordStrength("Password1")).toBe(0);
    expect(passwordStrength("")).toBe(0);
  });

  it("rates short or repetitive passwords as weak", () => {
    expect(passwordStrength("abcdefgh")).toBeLessThanOrEqual(1);
    expect(passwordStrength("aaaaaaaaaaaa")).toBeLessThanOrEqual(1);
  });

  it("rates longer mixed passwords higher", () => {
    expect(passwordStrength("k7#Vq9!mZp2$")).toBeGreaterThanOrEqual(3);
  });

  it("rates generated passwords as very strong", () => {
    expect(passwordStrength(generatePassword())).toBe(4);
  });
});
