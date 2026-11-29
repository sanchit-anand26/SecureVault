import { passwordStrength } from "./strength";

export const OLD_AFTER_DAYS = 180;

export interface HealthInput {
  id: number;
  password: string;
  updatedAt: Date;
}

export interface HealthReport {
  score: number; // 0-100
  weak: number[];
  reused: number[];
  old: number[];
  breached: number[]; // found in a known data breach (only after the user runs the check)
}

export function analyzeVault(
  items: HealthInput[],
  now = new Date(),
  breachedIds: ReadonlySet<number> = new Set()
): HealthReport {
  const weak = items.filter((i) => passwordStrength(i.password) <= 1).map((i) => i.id);
  const breached = items.filter((i) => breachedIds.has(i.id)).map((i) => i.id);

  const byPassword = new Map<string, number[]>();
  for (const i of items) {
    byPassword.set(i.password, [...(byPassword.get(i.password) ?? []), i.id]);
  }
  const reused = [...byPassword.values()].filter((ids) => ids.length > 1).flat();

  const cutoff = now.getTime() - OLD_AFTER_DAYS * 86_400_000;
  const old = items.filter((i) => i.updatedAt.getTime() < cutoff).map((i) => i.id);

  if (items.length === 0) return { score: 100, weak, reused, old, breached };

  // Each item loses up to 1 point: breached or weak 1.0, reused 0.7, old 0.3 (capped at 1).
  let penalty = 0;
  for (const i of items) {
    let p = 0;
    if (breached.includes(i.id)) p += 1;
    if (weak.includes(i.id)) p += 1;
    if (reused.includes(i.id)) p += 0.7;
    if (old.includes(i.id)) p += 0.3;
    penalty += Math.min(1, p);
  }
  return {
    score: Math.round(100 * (1 - penalty / items.length)),
    weak,
    reused,
    old,
    breached,
  };
}
