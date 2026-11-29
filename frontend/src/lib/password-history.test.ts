import { describe, expect, it } from "vitest";
import { MAX_HISTORY, recordPasswordChange } from "./password-history";
import type { VaultItemData } from "./vault-crypto";

const NOW = new Date("2026-11-29T10:00:00Z");
const item = (password: string, history?: VaultItemData["history"]): VaultItemData => ({
  title: "Bank",
  username: "me",
  password,
  history,
});

describe("recordPasswordChange", () => {
  it("pushes the old password when it changes", () => {
    const out = recordPasswordChange(item("old"), item("new"), NOW);
    expect(out.password).toBe("new");
    expect(out.history).toEqual([{ password: "old", replacedAt: "2026-11-29T10:00:00.000Z" }]);
  });

  it("keeps the newest entry first", () => {
    const first = recordPasswordChange(item("one"), item("two"), NOW);
    const second = recordPasswordChange(first, item("three"), NOW);
    expect(second.history?.map((h) => h.password)).toEqual(["two", "one"]);
  });

  it("caps the history length", () => {
    let current = item("p0");
    for (let i = 1; i <= MAX_HISTORY + 4; i++) {
      current = recordPasswordChange(current, item(`p${i}`), NOW);
    }
    expect(current.history).toHaveLength(MAX_HISTORY);
    expect(current.history?.[0].password).toBe(`p${MAX_HISTORY + 3}`);
  });

  it("keeps existing history when the password is unchanged", () => {
    const history = [{ password: "older", replacedAt: "2026-01-01T00:00:00.000Z" }];
    const out = recordPasswordChange(item("same", history), item("same"), NOW);
    expect(out.history).toEqual(history);
  });

  it("does not add an empty history to a new item", () => {
    const out = recordPasswordChange(item("same"), item("same"), NOW);
    expect(out.history).toBeUndefined();
    expect("history" in JSON.parse(JSON.stringify(out))).toBe(false);
  });

  it("clears the history when next.history is an empty list", () => {
    const history = [{ password: "older", replacedAt: "2026-01-01T00:00:00.000Z" }];
    const out = recordPasswordChange(item("same", history), { ...item("same"), history: [] }, NOW);
    expect(out.history).toBeUndefined();
  });

  it("does not modify its inputs", () => {
    const previous = item("old");
    const next = item("new");
    recordPasswordChange(previous, next, NOW);
    expect(previous.history).toBeUndefined();
    expect(next.history).toBeUndefined();
  });
});
