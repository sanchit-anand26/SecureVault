import { fromBase64, toBase64 } from "./encoding";

export interface PasswordHistoryEntry {
  password: string;
  replacedAt: string; // ISO date when this password was replaced
}

export interface VaultItemData {
  title: string;
  username: string;
  password: string;
  url?: string;
  notes?: string;
  tags?: string[]; // lives inside the encrypted blob, so the server never sees it
  history?: PasswordHistoryEntry[]; // previous passwords of this item, newest first
}

export interface EncryptedItem {
  ciphertext: string; // base64 (includes the GCM auth tag)
  iv: string; // base64, 12 random bytes, unique per encryption
}

export async function encryptItem(
  key: CryptoKey,
  data: VaultItemData
): Promise<EncryptedItem> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(data));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  return { ciphertext: toBase64(new Uint8Array(cipher)), iv: toBase64(iv) };
}

/** Rejects if the key is wrong or the data was modified (GCM authentication). */
export async function decryptItem(
  key: CryptoKey,
  item: EncryptedItem
): Promise<VaultItemData> {
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(item.iv) },
    key,
    fromBase64(item.ciphertext)
  );
  return JSON.parse(new TextDecoder().decode(plain)) as VaultItemData;
}
