/**
 * Security headers sent on every page the Worker renders.
 *
 * public/_headers only reaches files Cloudflare serves straight from the assets
 * bucket; pages rendered by the Worker never see it. These headers are attached
 * through next.config.ts `headers()`, which OpenNext applies to every route.
 *
 * CSP notes (every origin below is used by the app today):
 * - script-src 'unsafe-inline': Next.js inlines hydration scripts; nonces would
 *   force every page to render dynamically. Razorpay Checkout loads its script
 *   from checkout.razorpay.com; Cloudflare Web Analytics may inject its beacon.
 * - connect-src: browser Supabase client (REST + realtime websocket), Razorpay.
 * - frame-src: Razorpay Checkout opens in an iframe from api.razorpay.com.
 * - img-src https: — content pages use Wikimedia images; uploads preview as blob:.
 */
const SUPABASE = "https://ayoqespnnkoqkxdahihv.supabase.co";
const SUPABASE_WS = "wss://ayoqespnnkoqkxdahihv.supabase.co";

export function contentSecurityPolicy(dev = false): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(dev ? ["'unsafe-eval'"] : []),
      "https://checkout.razorpay.com",
      "https://static.cloudflareinsights.com",
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", "https:"],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      SUPABASE,
      SUPABASE_WS,
      "https://*.razorpay.com",
      "https://cloudflareinsights.com",
      ...(dev ? ["ws:"] : []),
    ],
    "frame-src": ["https://api.razorpay.com", "https://checkout.razorpay.com"],
    "worker-src": ["'self'", "blob:"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'", "https://*.razorpay.com"],
    "frame-ancestors": ["'none'"],
  };
  return [
    ...Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`),
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export function securityHeaders(dev = false): { key: string; value: string }[] {
  return [
    { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
    { key: "Content-Security-Policy", value: contentSecurityPolicy(dev) },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // The upload form's capture="environment" opens the phone camera app, which
    // Permissions-Policy does not govern, so the camera API stays off.
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ];
}
