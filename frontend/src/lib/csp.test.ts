import { describe, expect, it } from "vitest";
import { buildCsp, securityHeaders } from "../../csp.mjs";

const API = "https://api.example.com";
const directive = (csp: string, name: string) =>
  csp.split("; ").find((d) => d.startsWith(name + " ")) ?? "";

describe("buildCsp", () => {
  it("blocks framing, plugins and foreign forms", () => {
    const csp = buildCsp({ apiUrl: API });
    expect(directive(csp, "frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(directive(csp, "object-src")).toBe("object-src 'none'");
    expect(directive(csp, "form-action")).toBe("form-action 'self'");
    expect(directive(csp, "base-uri")).toBe("base-uri 'self'");
  });

  it("limits connections to itself, the API and the breach service", () => {
    const csp = buildCsp({ apiUrl: API });
    expect(directive(csp, "connect-src")).toBe(
      "connect-src 'self' https://api.example.com https://api.pwnedpasswords.com"
    );
  });

  it("uses only the origin of the API url", () => {
    const csp = buildCsp({ apiUrl: "https://api.example.com/v1/path?x=1" });
    expect(directive(csp, "connect-src")).toContain("https://api.example.com ");
    expect(csp).not.toContain("/v1/path");
  });

  it("still builds a policy when the API url is invalid", () => {
    const csp = buildCsp({ apiUrl: "not a url" });
    expect(directive(csp, "connect-src")).toBe(
      "connect-src 'self' https://api.pwnedpasswords.com"
    );
  });

  it("never allows eval or wildcard sources", () => {
    const csp = buildCsp({ apiUrl: API });
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toMatch(/ \*( |;|$)/);
  });

  it("allows data: images for the QR code only", () => {
    expect(directive(buildCsp({ apiUrl: API }), "img-src")).toBe("img-src 'self' data:");
  });
});

describe("securityHeaders", () => {
  const find = (list: { key: string; value: string }[], key: string) =>
    list.find((h) => h.key === key);

  it("includes the CSP and the standard hardening headers in production", () => {
    const list = securityHeaders({ apiUrl: API });
    expect(find(list, "Content-Security-Policy")).toBeDefined();
    expect(find(list, "X-Frame-Options")?.value).toBe("DENY");
    expect(find(list, "X-Content-Type-Options")?.value).toBe("nosniff");
    expect(find(list, "Referrer-Policy")?.value).toBe("no-referrer");
    expect(find(list, "Strict-Transport-Security")).toBeDefined();
  });

  it("uses the report-only header when asked", () => {
    const list = securityHeaders({ apiUrl: API, reportOnly: true });
    expect(find(list, "Content-Security-Policy-Report-Only")).toBeDefined();
    expect(find(list, "Content-Security-Policy")).toBeUndefined();
  });

  it("skips the CSP in development but keeps the other headers", () => {
    const list = securityHeaders({ apiUrl: API, isDev: true });
    expect(find(list, "Content-Security-Policy")).toBeUndefined();
    expect(find(list, "X-Frame-Options")).toBeDefined();
  });
});
