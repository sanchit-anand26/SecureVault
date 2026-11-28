const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?";

export interface GeneratorOptions {
  length: number;
  lower: boolean;
  upper: boolean;
  digits: boolean;
  symbols: boolean;
}

export const DEFAULT_OPTIONS: GeneratorOptions = {
  length: 20,
  lower: true,
  upper: true,
  digits: true,
  symbols: true,
};

/** Uniform random integer in [0, max) using rejection sampling (no modulo bias). */
function randomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % max;
}

export function generatePassword(opts: GeneratorOptions = DEFAULT_OPTIONS): string {
  const pools = [
    opts.lower ? LOWER : "",
    opts.upper ? UPPER : "",
    opts.digits ? DIGITS : "",
    opts.symbols ? SYMBOLS : "",
  ].filter((p) => p.length > 0);

  if (pools.length === 0) throw new Error("Select at least one character type");
  if (opts.length < 8 || opts.length > 128) {
    throw new Error("Length must be between 8 and 128");
  }

  const all = pools.join("");
  // One guaranteed character from every selected type, then fill the rest.
  const chars = pools.map((p) => p[randomInt(p.length)]);
  while (chars.length < opts.length) chars.push(all[randomInt(all.length)]);

  // Fisher-Yates shuffle so the guaranteed characters are not at the start.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
