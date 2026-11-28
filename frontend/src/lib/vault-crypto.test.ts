import { beforeAll, describe, expect, it, vi } from "vitest";
import { fromBase64, toBase64 } from "./encoding";
import { generateSalt, deriveKeys } from "./keys";
import { decryptItem, encryptItem, VaultItemData } from "./vault-crypto";

vi.setConfig({ testTimeout: 30000 });

const ITEM: VaultItemData = {
  title: "GitHub",
  username: "me@example.com",
  password: "s3cret-P@ss",
};

let key: CryptoKey;
let otherKey: CryptoKey;

beforeAll(async () => {
  key = (await deriveKeys("master-one", generateSalt())).encKey;
  otherKey = (await deriveKeys("master-two", generateSalt())).encKey;
});

describe("vault encryption", () => {
  it("round-trips an item", async () => {
    const enc = await encryptItem(key, ITEM);
    expect(await decryptItem(key, enc)).toEqual(ITEM);
  });

  it("does not leak plaintext and uses a fresh IV each time", async () => {
    const a = await encryptItem(key, ITEM);
    const b = await encryptItem(key, ITEM);
    expect(a.iv).not.toBe(b.iv);
    expect(a.ciphertext).not.toBe(b.ciphertext);
    expect(atob(a.ciphertext)).not.toContain("s3cret");
    expect(fromBase64(a.iv).length).toBe(12);
  });

  it("fails with the wrong key", async () => {
    const enc = await encryptItem(key, ITEM);
    await expect(decryptItem(otherKey, enc)).rejects.toThrow();
  });

  it("fails if the ciphertext was tampered with", async () => {
    const enc = await encryptItem(key, ITEM);
    const bytes = fromBase64(enc.ciphertext);
    bytes[0] ^= 1;
    await expect(
      decryptItem(key, { ...enc, ciphertext: toBase64(bytes) })
    ).rejects.toThrow();
  });
});
