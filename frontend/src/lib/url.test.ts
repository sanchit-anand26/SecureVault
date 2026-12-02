import { describe, expect, it } from "vitest";
import { normalizeUrl } from "./url";

describe("normalizeUrl", () => {
  it("adds https:// when the scheme is missing", () => {
    expect(normalizeUrl("example.com")).toBe("https://example.com/");
    expect(normalizeUrl("example.com:8080/login")).toBe("https://example.com:8080/login");
    expect(normalizeUrl("  github.com/login  ")).toBe("https://github.com/login");
  });

  it("keeps http and https URLs", () => {
    expect(normalizeUrl("HTTP://EXAMPLE.COM/path")).toBe("http://example.com/path");
    expect(normalizeUrl("https://bank.example/a?b=1")).toBe("https://bank.example/a?b=1");
  });

  it("rejects dangerous and unsupported schemes", () => {
    for (const bad of [
      "javascript:alert(1)",
      "JaVaScRiPt:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "ftp://example.com",
      "file:///etc/passwd",
      "mailto:a@b.com",
    ]) {
      expect(normalizeUrl(bad)).toBeNull();
    }
  });

  it("rejects embedded credentials, empty and invalid input", () => {
    expect(normalizeUrl("https://user:pass@example.com")).toBeNull();
    expect(normalizeUrl("")).toBeNull();
    expect(normalizeUrl("   ")).toBeNull();
    expect(normalizeUrl("http://")).toBeNull();
  });
});
