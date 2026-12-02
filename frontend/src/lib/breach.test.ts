import { describe, expect, it } from "vitest";
import { BreachCheckError, checkBreaches, parseRange, sha1Hex } from "./breach";

// SHA-1("password") = 5BAA6 | 1E4C9B93F3F0682250B6CF8331B7EE68FD8
const PASSWORD_BODY =
  "1E4C9B93F3F0682250B6CF8331B7EE68FD8:10\r\n00000000000000000000000000000000000:0";

function fakeFetcher() {
  const urls: string[] = [];
  const fetcher = async (url: string) => {
    urls.push(url);
    return new Response(url.endsWith("5BAA6") ? PASSWORD_BODY : "");
  };
  return { urls, fetcher };
}

describe("sha1Hex", () => {
  it("matches the known SHA-1 of 'password'", async () => {
    expect(await sha1Hex("password")).toBe("5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8");
  });
});

describe("parseRange", () => {
  it("parses counts, handles CRLF and ignores padding entries", () => {
    const map = parseRange(PASSWORD_BODY);
    expect(map.get("1E4C9B93F3F0682250B6CF8331B7EE68FD8")).toBe(10);
    expect(map.size).toBe(1);
  });
});

describe("checkBreaches", () => {
  it("finds breached passwords and reports 0 for the rest", async () => {
    const { fetcher } = fakeFetcher();
    const out = await checkBreaches(
      [
        { id: 1, password: "password" },
        { id: 2, password: "never-seen-before-xyz-123" },
        { id: 3, password: "password" },
      ],
      fetcher
    );
    expect(out.get(1)).toBe(10);
    expect(out.get(2)).toBe(0);
    expect(out.get(3)).toBe(10);
  });

  it("only ever sends a 5-character hash prefix, once per distinct prefix", async () => {
    const { urls, fetcher } = fakeFetcher();
    await checkBreaches(
      [
        { id: 1, password: "password" },
        { id: 2, password: "password" },
        { id: 3, password: "something-else-entirely" },
      ],
      fetcher
    );
    expect(urls).toHaveLength(2);
    for (const url of urls) {
      expect(url.split("/range/")[1]).toMatch(/^[0-9A-F]{5}$/);
      expect(url).not.toContain("5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8");
    }
  });

  it("handles an empty list without any request", async () => {
    const { urls, fetcher } = fakeFetcher();
    expect((await checkBreaches([], fetcher)).size).toBe(0);
    expect(urls).toHaveLength(0);
  });

  it("throws BreachCheckError on network failure or bad status", async () => {
    const items = [{ id: 1, password: "password" }];
    const offline = async () => {
      throw new TypeError("offline");
    };
    await expect(checkBreaches(items, offline)).rejects.toBeInstanceOf(BreachCheckError);
    const broken = async () => new Response("no", { status: 503 });
    await expect(checkBreaches(items, broken)).rejects.toBeInstanceOf(BreachCheckError);
  });
});
