import { describe, expect, it } from "vitest";
import { matchesQuery } from "./search";

const ITEM = {
  title: "GitHub",
  username: "Me@Example.com",
  password: "hunter2-hunter2",
  url: "https://github.com",
  notes: "recovery codes in the drawer",
};

describe("matchesQuery", () => {
  it("matches everything for an empty query", () => {
    expect(matchesQuery(ITEM, "")).toBe(true);
    expect(matchesQuery(ITEM, "   ")).toBe(true);
  });

  it("matches title, username and website, ignoring case", () => {
    expect(matchesQuery(ITEM, "github")).toBe(true);
    expect(matchesQuery(ITEM, "me@example")).toBe(true);
    expect(matchesQuery(ITEM, "HTTPS://GITHUB")).toBe(true);
  });

  it("never matches on password or notes", () => {
    expect(matchesQuery(ITEM, "hunter2")).toBe(false);
    expect(matchesQuery(ITEM, "recovery")).toBe(false);
  });

  it("handles items without a website", () => {
    expect(matchesQuery({ ...ITEM, url: undefined }, "nothing")).toBe(false);
  });

  it("matches on tags", () => {
    const tagged = { ...ITEM, tags: ["work", "git"] };
    expect(matchesQuery(tagged, "WORK")).toBe(true);
    expect(matchesQuery(ITEM, "work")).toBe(false);
  });
});
