// Content-Security-Policy and other security headers for the Next.js app.
// Kept as plain .mjs so next.config.mjs can import it (a .d.mts file gives it types).

const PWNED_API = "https://api.pwnedpasswords.com";

function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

export function buildCsp({ apiUrl }) {
  const apiOrigin = originOf(apiUrl);
  const directives = {
    "default-src": ["'self'"],
    // Next.js adds small inline bootstrap scripts, so 'unsafe-inline' is still needed here.
    "script-src": ["'self'", "'unsafe-inline'"],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:"], // data: is used for the two-factor QR code
    "font-src": ["'self'"],
    // The only places the page may talk to: itself, our API and the breach-check service.
    "connect-src": ["'self'", ...(apiOrigin ? [apiOrigin] : []), PWNED_API],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(" ")}`)
    .join("; ");
}

export function securityHeaders({ apiUrl, isDev = false, reportOnly = false }) {
  const headers = [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "no-referrer" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    { key: "Strict-Transport-Security", value: "max-age=31536000" },
  ];
  // The dev server needs eval and websockets, so the CSP only applies to production builds.
  if (!isDev) {
    headers.unshift({
      key: reportOnly ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy",
      value: buildCsp({ apiUrl }),
    });
  }
  return headers;
}
