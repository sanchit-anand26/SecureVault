import { describe, expect, it } from "vitest";
import { relativeTime } from "./relative-time";

const NOW = new Date("2026-11-30T12:00:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms);
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe("relativeTime", () => {
  it("handles seconds, minutes and hours", () => {
    expect(relativeTime(ago(30_000), NOW)).toBe("just now");
    expect(relativeTime(ago(MIN), NOW)).toBe("1 minute ago");
    expect(relativeTime(ago(5 * MIN), NOW)).toBe("5 minutes ago");
    expect(relativeTime(ago(HOUR), NOW)).toBe("1 hour ago");
    expect(relativeTime(ago(23 * HOUR), NOW)).toBe("23 hours ago");
  });

  it("handles days, months and years", () => {
    expect(relativeTime(ago(DAY), NOW)).toBe("yesterday");
    expect(relativeTime(ago(12 * DAY), NOW)).toBe("12 days ago");
    expect(relativeTime(ago(45 * DAY), NOW)).toBe("1 month ago");
    expect(relativeTime(ago(200 * DAY), NOW)).toBe("6 months ago");
    expect(relativeTime(ago(400 * DAY), NOW)).toBe("1 year ago");
    expect(relativeTime(ago(800 * DAY), NOW)).toBe("2 years ago");
  });

  it("never shows a negative time for dates slightly in the future", () => {
    expect(relativeTime(new Date(NOW.getTime() + 5 * MIN), NOW)).toBe("just now");
  });
});
