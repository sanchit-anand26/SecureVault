import { describe, expect, it, vi } from "vitest";
import { BackupError, createBackup, isVaultItemData, readBackup } from "./backup";
import { fromBase64, toBase64 } from "./encoding";

vi.setConfig({ testTimeout: 30000 });

const ITEMS = [
  { title: "GitHub", username: "me", password: "s3cret-one" },
  { title: "Bank", username: "me", password: "s3cret-two", url: "https://bank.example", notes: "n", tags: ["banking"] },
];
const PASS = "backup-passphrase-1";

describe("backup", () => {
  it("round-trips items and hides the plaintext", async () => {
    const file = await createBackup(ITEMS, PASS);
    expect(file).not.toContain("s3cret");
    expect(file).not.toContain("GitHub");
    expect(await readBackup(file, PASS)).toEqual(ITEMS);
  });

  it("rejects a wrong passphrase", async () => {
    const file = await createBackup(ITEMS, PASS);
    await expect(readBackup(file, "another-passphrase")).rejects.toBeInstanceOf(BackupError);
  });

  it("rejects tampered ciphertext", async () => {
    const file = JSON.parse(await createBackup(ITEMS, PASS));
    const bytes = fromBase64(file.ciphertext);
    bytes[0] ^= 1;
    file.ciphertext = toBase64(bytes);
    await expect(readBackup(JSON.stringify(file), PASS)).rejects.toBeInstanceOf(BackupError);
  });

  it("rejects files that are not backups", async () => {
    await expect(readBackup("not json", PASS)).rejects.toBeInstanceOf(BackupError);
    await expect(readBackup("null", PASS)).rejects.toBeInstanceOf(BackupError);
    await expect(readBackup(JSON.stringify({ format: "other" }), PASS)).rejects.toBeInstanceOf(BackupError);
  });

  it("rejects unsupported versions", async () => {
    const file = JSON.parse(await createBackup(ITEMS, PASS));
    file.version = 99;
    await expect(readBackup(JSON.stringify(file), PASS)).rejects.toThrow(/unsupported/);
  });
});

describe("isVaultItemData", () => {
  it("accepts valid items and rejects malformed ones", () => {
    expect(isVaultItemData(ITEMS[0])).toBe(true);
    expect(isVaultItemData({ title: "x", username: "y" })).toBe(false);
    expect(isVaultItemData({ title: "x", username: "y", password: 1 })).toBe(false);
    expect(isVaultItemData(null)).toBe(false);
    expect(isVaultItemData({ ...ITEMS[0], tags: ["a", "b"] })).toBe(true);
    expect(isVaultItemData({ ...ITEMS[0], tags: "a" })).toBe(false);
    expect(isVaultItemData({ ...ITEMS[0], tags: [1] })).toBe(false);
    const entry = { password: "old", replacedAt: "2026-01-01T00:00:00.000Z" };
    expect(isVaultItemData({ ...ITEMS[0], history: [entry] })).toBe(true);
    expect(isVaultItemData({ ...ITEMS[0], history: [{ password: "old" }] })).toBe(false);
    expect(isVaultItemData({ ...ITEMS[0], history: "old" })).toBe(false);
  });
});
