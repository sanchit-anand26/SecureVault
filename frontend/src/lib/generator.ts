const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?";
// Characters that are easy to mix up when reading or typing a password by hand.
const AMBIGUOUS = new Set("0O1lI");

export interface GeneratorOptions {
  length: number;
  lower: boolean;
  upper: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous?: boolean;
}

export const DEFAULT_OPTIONS: GeneratorOptions = {
  length: 20,
  lower: true,
  upper: true,
  digits: true,
  symbols: true,
  excludeAmbiguous: false,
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

/** The character sets that are switched on, with look-alikes removed if requested. */
function activePools(opts: GeneratorOptions): string[] {
  const keep = (set: string) =>
    opts.excludeAmbiguous ? [...set].filter((c) => !AMBIGUOUS.has(c)).join("") : set;
  return [
    opts.lower ? keep(LOWER) : "",
    opts.upper ? keep(UPPER) : "",
    opts.digits ? keep(DIGITS) : "",
    opts.symbols ? keep(SYMBOLS) : "",
  ].filter((p) => p.length > 0);
}

/** How many different characters a password can be built from. */
export function poolSize(opts: GeneratorOptions): number {
  return activePools(opts).reduce((total, pool) => total + pool.length, 0);
}

/** Rough randomness estimate: length x log2(pool size). Shown as "about N bits". */
export function generatorEntropyBits(opts: GeneratorOptions): number {
  const size = poolSize(opts);
  return size > 0 ? opts.length * Math.log2(size) : 0;
}

export function generatePassword(opts: GeneratorOptions = DEFAULT_OPTIONS): string {
  const pools = activePools(opts);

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
