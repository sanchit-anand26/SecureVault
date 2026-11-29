import { describe, expect, it } from "vitest";
import { analyzeVault } from "./vault-health";

const NOW = new Date("2026-11-28T00:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000);
const STRONG_A = "k7#Vq9!mZp2$Lx8w";
const STRONG_B = "T4&nR8@eWc1%Yb6j";

describe("analyzeVault", () => {
  it("scores an empty vault as 100", () => {
    expect(analyzeVault([], NOW).score).toBe(100);
  });

  it("scores strong, unique, recent passwords as 100", () => {
    const r = analyzeVault(
      [
        { id: 1, password: STRONG_A, updatedAt: daysAgo(5) },
        { id: 2, password: STRONG_B, updatedAt: daysAgo(30) },
      ],
      NOW
    );
    expect(r).toEqual({ score: 100, weak: [], reused: [], old: [], breached: [] });
  });

  it("flags reused passwords on every item that shares them", () => {
    const r = analyzeVault(
      [
        { id: 1, password: STRONG_A, updatedAt: daysAgo(1) },
        { id: 2, password: STRONG_A, updatedAt: daysAgo(1) },
        { id: 3, password: STRONG_B, updatedAt: daysAgo(1) },
      ],
      NOW
    );
    expect(r.reused).toEqual([1, 2]);
    expect(r.score).toBeLessThan(100);
  });

  it("flags weak and old passwords", () => {
    const r = analyzeVault(
      [
        { id: 1, password: "password1", updatedAt: daysAgo(1) },
        { id: 2, password: STRONG_A, updatedAt: daysAgo(200) },
      ],
      NOW
    );
    expect(r.weak).toEqual([1]);
    expect(r.old).toEqual([2]);
    expect(r.score).toBe(35);
  });

  it("flags breached passwords and scores them as worst", () => {
    const r = analyzeVault(
      [{ id: 1, password: STRONG_A, updatedAt: daysAgo(1) }],
      NOW,
      new Set([1])
    );
    expect(r.breached).toEqual([1]);
    expect(r.score).toBe(0);
  });

  it("ignores breached ids that are not in the vault", () => {
    const r = analyzeVault(
      [{ id: 1, password: STRONG_A, updatedAt: daysAgo(1) }],
      NOW,
      new Set([99])
    );
    expect(r.breached).toEqual([]);
    expect(r.score).toBe(100);
  });
});
