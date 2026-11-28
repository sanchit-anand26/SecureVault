import { describe, expect, it, vi } from "vitest";
import { fromBase64 } from "./encoding";
import { deriveKeys, generateSalt } from "./keys";

vi.setConfig({ testTimeout: 30000 });

describe("deriveKeys", () => {
  it("is deterministic and returns a 64-char hex authKey", async () => {
    const salt = generateSalt();
    const a = await deriveKeys("correct horse", salt);
    const b = await deriveKeys("correct horse", salt);
    expect(a.authKey).toBe(b.authKey);
    expect(a.authKey).toMatch(/^[0-9a-f]{64}$/);
  });

  it("changes with password and with salt", async () => {
    const salt = generateSalt();
    const base = await deriveKeys("password-one", salt);
    const otherPw = await deriveKeys("password-two", salt);
    const otherSalt = await deriveKeys("password-one", generateSalt());
    expect(otherPw.authKey).not.toBe(base.authKey);
    expect(otherSalt.authKey).not.toBe(base.authKey);
  });

  it("produces a non-extractable encryption key", async () => {
    const { encKey } = await deriveKeys("pw", generateSalt());
    expect(encKey.extractable).toBe(false);
  });
});

describe("generateSalt", () => {
  it("is 16 random bytes and differs each time", () => {
    const a = generateSalt();
    expect(fromBase64(a).length).toBe(16);
    expect(a).not.toBe(generateSalt());
  });
});
