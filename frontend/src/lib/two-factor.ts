/** "ABCDEFGHIJ" -> "ABCD EFGH IJ" so a setup key is easier to type. */
export function formatSecret(secret: string): string {
  return secret.replace(/\s+/g, "").replace(/(.{4})/g, "$1 ").trim();
}

/** A 6-digit authenticator code (spaces allowed). */
export function isTotpCode(code: string): boolean {
  return /^\d{6}$/.test(code.replace(/\s+/g, ""));
}

/** A 6-digit code or a recovery code like "abcde-12345". */
export function isValidCodeFormat(code: string): boolean {
  return isTotpCode(code) || /^[0-9a-f]{5}[- ]?[0-9a-f]{5}$/i.test(code.trim());
}
