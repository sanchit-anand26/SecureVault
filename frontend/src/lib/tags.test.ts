import { describe, expect, it } from "vitest";
import { collectTags, hasTag, MAX_TAG_LENGTH, MAX_TAGS, normalizeTag, parseTags } from "./tags";

const item = (tags?: string[]) => ({ title: "t", username: "u", password: "p", tags });

describe("normalizeTag", () => {
  it("trims, lowercases and strips a leading #", () => {
    expect(normalizeTag("  #Banking ")).toBe("banking");
    expect(normalizeTag("Social   Media")).toBe("social media");
  });

  it("caps the length", () => {
    expect(normalizeTag("x".repeat(100))).toHaveLength(MAX_TAG_LENGTH);
  });
});

describe("parseTags", () => {
  it("splits on commas, removes empties and duplicates", () => {
    expect(parseTags("Work, #banking, work, , ")).toEqual(["work", "banking"]);
    expect(parseTags("")).toEqual([]);
  });

  it("keeps at most MAX_TAGS", () => {
    const many = Array.from({ length: 30 }, (_, i) => `tag${i}`).join(",");
    expect(parseTags(many)).toHaveLength(MAX_TAGS);
  });
});

describe("collectTags", () => {
  it("counts items per tag, most used first, then alphabetical", () => {
    const out = collectTags([item(["work", "git"]), item(["work"]), item(["bank"]), item()]);
    expect(out).toEqual([
      { tag: "work", count: 2 },
      { tag: "bank", count: 1 },
      { tag: "git", count: 1 },
    ]);
  });

  it("counts a tag once per item even if repeated", () => {
    expect(collectTags([item(["a", "a"])])).toEqual([{ tag: "a", count: 1 }]);
  });
});

describe("hasTag", () => {
  it("treats null as no filter", () => {
    expect(hasTag(item(), null)).toBe(true);
  });

  it("matches only items that carry the tag", () => {
    expect(hasTag(item(["work"]), "work")).toBe(true);
    expect(hasTag(item(["work"]), "bank")).toBe(false);
    expect(hasTag(item(), "work")).toBe(false);
  });
});
