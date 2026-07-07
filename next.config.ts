import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy.
 *
 * `script-src 'unsafe-inline'` is required by the Next.js App Router bootstrap
 * scripts (framework-injected inline scripts without nonces); `'unsafe-eval'`
 * is added in development only for React Fast Refresh. The production
 * hardening path (nonce-based CSP via middleware) is documented in
 * SECURITY.md. No third-party origin is allowed anywhere: scripts, styles,
 * fonts, images and connections are all same-origin.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/**
 * Security headers applied to every response. Asserted by e2e tests.
 * HSTS is intentionally not set here: it must only be served over HTTPS by
 * the fronting proxy/host (see SECURITY.md → Production hardening).
 */
const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "X-Frame-Options", value: "DENY" },
];

const nextConfig: NextConfig = {
  headers() {
    return Promise.resolve([{ source: "/(.*)", headers: securityHeaders }]);
  },
};

export default nextConfig;
