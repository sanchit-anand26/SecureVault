import { describe, expect, it } from "vitest";
import { parseServerDate } from "./dates";

describe("parseServerDate", () => {
  it("treats timestamps without a timezone as UTC", () => {
    expect(parseServerDate("2026-11-28T10:00:00.123456").toISOString()).toBe(
      "2026-11-28T10:00:00.123Z"
    );
  });

  it("keeps explicit timezones", () => {
    expect(parseServerDate("2026-11-28T10:00:00+05:30").toISOString()).toBe(
      "2026-11-28T04:30:00.000Z"
    );
  });
});
