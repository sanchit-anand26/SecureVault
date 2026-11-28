import { fromBase64, toBase64, toHex } from "./encoding";

// OWASP-recommended minimum for PBKDF2-HMAC-SHA256.
export const PBKDF2_ITERATIONS = 600_000;

const textEncoder = new TextEncoder();

export interface DerivedKeys {
  /** Non-extractable AES-256-GCM key. Never leaves the browser. */
  encKey: CryptoKey;
  /** Sent to the server for login. Cannot be used to derive encKey. */
  authKey: string;
}

/** 16 random bytes, base64. Generated once at signup and stored on the server. */
export function generateSalt(): string {
  return toBase64(crypto.getRandomValues(new Uint8Array(16)));
}

/**
 * master password -> PBKDF2 -> master secret -> HKDF -> two independent keys.
 * The server only ever receives authKey.
 */
export async function deriveKeys(
  masterPassword: string,
  saltB64: string
): Promise<DerivedKeys> {
  const password = textEncoder.encode(masterPassword.normalize("NFKC"));
  const pwKey = await crypto.subtle.importKey("raw", password, "PBKDF2", false, [
    "deriveBits",
  ]);
  const master = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: fromBase64(saltB64),
      iterations: PBKDF2_ITERATIONS,
    },
    pwKey,
    256
  );

  const hkdfKey = await crypto.subtle.importKey("raw", master, "HKDF", false, [
    "deriveBits",
    "deriveKey",
  ]);
  const hkdf = (label: string) => ({
    name: "HKDF",
    hash: "SHA-256",
    salt: new Uint8Array(0),
    info: textEncoder.encode(label),
  });

  const encKey = await crypto.subtle.deriveKey(
    hkdf("securevault-enc-v1"),
    hkdfKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
  const authBits = await crypto.subtle.deriveBits(
    hkdf("securevault-auth-v1"),
    hkdfKey,
    256
  );

  return { encKey, authKey: toHex(new Uint8Array(authBits)) };
}
