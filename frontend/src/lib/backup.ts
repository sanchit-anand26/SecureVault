import { fromBase64, toBase64 } from "./encoding";
import { deriveKeys, generateSalt } from "./keys";
import type { VaultItemData } from "./vault-crypto";

export class BackupError extends Error {}

const FORMAT = "securevault-backup";
const VERSION = 1;
const KDF = "pbkdf2-sha256-600000+hkdf";

interface BackupFile {
  format: string;
  version: number;
  kdf: string;
  salt: string; // base64, random per backup
  iv: string; // base64
  ciphertext: string; // base64, AES-256-GCM
}

function isHistoryEntry(v: unknown): boolean {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.password === "string" && typeof o.replacedAt === "string";
}

export function isVaultItemData(v: unknown): v is VaultItemData {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.title === "string" &&
    typeof o.username === "string" &&
    typeof o.password === "string" &&
    (o.url === undefined || typeof o.url === "string") &&
    (o.notes === undefined || typeof o.notes === "string") &&
    (o.tags === undefined ||
      (Array.isArray(o.tags) && o.tags.every((t) => typeof t === "string"))) &&
    (o.history === undefined ||
      (Array.isArray(o.history) && o.history.every(isHistoryEntry)))
  );
}

/**
 * Encrypts items with a key derived from a separate passphrase. The file holds
 * only ciphertext, so it is useless without that passphrase.
 */
export async function createBackup(
  items: VaultItemData[],
  passphrase: string
): Promise<string> {
  const salt = generateSalt();
  const { encKey } = await deriveKeys(passphrase, salt);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(
    JSON.stringify({ exportedAt: new Date().toISOString(), items })
  );
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, encKey, plain);
  const file: BackupFile = {
    format: FORMAT,
    version: VERSION,
    kdf: KDF,
    salt,
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(cipher)),
  };
  return JSON.stringify(file, null, 2);
}

export async function readBackup(
  json: string,
  passphrase: string
): Promise<VaultItemData[]> {
  const notBackup = "This file is not a SecureVault backup.";
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new BackupError(notBackup);
  }
  const file = parsed as Partial<BackupFile> | null;
  if (
    !file ||
    file.format !== FORMAT ||
    typeof file.salt !== "string" ||
    typeof file.iv !== "string" ||
    typeof file.ciphertext !== "string"
  ) {
    throw new BackupError(notBackup);
  }
  if (file.version !== VERSION || file.kdf !== KDF) {
    throw new BackupError("This backup was made by an unsupported version.");
  }

  let payload: unknown;
  try {
    const { encKey } = await deriveKeys(passphrase, file.salt);
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64(file.iv) },
      encKey,
      fromBase64(file.ciphertext)
    );
    payload = JSON.parse(new TextDecoder().decode(plain));
  } catch {
    throw new BackupError("Wrong passphrase, or the file is damaged.");
  }

  const items = (payload as { items?: unknown } | null)?.items;
  if (!Array.isArray(items) || !items.every(isVaultItemData)) {
    throw new BackupError("The backup contents are not valid.");
  }
  return items;
}
