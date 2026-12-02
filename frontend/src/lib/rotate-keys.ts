import type { ServerItem } from "@/lib/api";
import { decryptItem, encryptItem } from "@/lib/vault-crypto";

export class ReencryptError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReencryptError";
  }
}

export async function reencryptItems(
  oldKey: CryptoKey,
  newKey: CryptoKey,
  items: ServerItem[]
): Promise<ServerItem[]> {
  try {
    const out: ServerItem[] = [];
    for (const item of items) {
      const plain = await decryptItem(oldKey, {
        ciphertext: item.ciphertext,
        iv: item.iv,
      });
      const reencrypted = await encryptItem(newKey, plain);
      out.push({
        ...item,
        ciphertext: reencrypted.ciphertext,
        iv: reencrypted.iv,
      });
    }
    return out;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to re-encrypt vault items.";
    throw new ReencryptError(msg);
  }
}
