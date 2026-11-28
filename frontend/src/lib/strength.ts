const COMMON = new Set([
  "password", "password1", "123456", "1234567", "12345678", "123456789",
  "qwerty", "qwerty123", "letmein", "admin", "welcome", "iloveyou",
  "abc123", "111111", "000000", "monkey", "dragon", "football",
]);

export type Strength = 0 | 1 | 2 | 3 | 4;
export const STRENGTH_LABELS = [
  "Very weak",
  "Weak",
  "Fair",
  "Strong",
  "Very strong",
] as const;

/**
 * Rough entropy estimate: character pool size x effective length.
 * Repeated characters count for less. This is a heuristic, not a guarantee.
 */
export function estimateBits(pw: string): number {
  if (!pw) return 0;
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 33;
  const unique = new Set(pw).size;
  const effectiveLength = Math.min(pw.length, unique * 2);
  return effectiveLength * Math.log2(pool);
}

export function passwordStrength(pw: string): Strength {
  if (COMMON.has(pw.toLowerCase())) return 0;
  const bits = estimateBits(pw);
  if (bits < 28) return 0;
  if (bits < 50) return 1;
  if (bits < 70) return 2;
  if (bits < 90) return 3;
  return 4;
}
