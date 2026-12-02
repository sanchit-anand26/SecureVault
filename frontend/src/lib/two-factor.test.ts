import { describe, expect, it } from "vitest";
import { formatSecret, isTotpCode, isValidCodeFormat } from "./two-factor";

describe("formatSecret", () => {
  it("groups the key in blocks of four", () => {
    expect(formatSecret("ABCDEFGHIJ")).toBe("ABCD EFGH IJ");
    expect(formatSecret("ABCD EFGH")).toBe("ABCD EFGH");
  });
});

describe("isTotpCode", () => {
  it("accepts exactly six digits, ignoring spaces", () => {
    expect(isTotpCode("123456")).toBe(true);
    expect(isTotpCode("123 456")).toBe(true);
    expect(isTotpCode("12345")).toBe(false);
    expect(isTotpCode("1234567")).toBe(false);
    expect(isTotpCode("12345a")).toBe(false);
  });
});

describe("isValidCodeFormat", () => {
  it("accepts authenticator and recovery codes", () => {
    for (const ok of ["123456", "abcde-12345", "ABCDE12345", "abcde 12345"]) {
      expect(isValidCodeFormat(ok)).toBe(true);
    }
  });

  it("rejects everything else", () => {
    for (const bad of ["", "abc", "12345", "abcde-1234", "zzzzz-12345"]) {
      expect(isValidCodeFormat(bad)).toBe(false);
    }
  });
});
