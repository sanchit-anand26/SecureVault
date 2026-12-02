import { securityHeaders } from "./csp.mjs";

const isDev = process.env.NODE_ENV !== "production";
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders({
          apiUrl,
          isDev,
          // Set CSP_REPORT_ONLY=1 to log violations instead of blocking them.
          reportOnly: process.env.CSP_REPORT_ONLY === "1",
        }),
      },
    ];
  },
};

export default nextConfig;
