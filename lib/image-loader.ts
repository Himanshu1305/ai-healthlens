/**
 * Cloudflare-compatible image loader.
 *
 * The default Next.js image optimizer does not run on Cloudflare Workers. This
 * loader is a passthrough that keeps the app portable: it returns the source
 * URL unchanged (optionally honoring width/quality query params for remote
 * hosts that support them). When Cloudflare Images is enabled later, this is the
 * single place to switch to the `/cdn-cgi/image/...` transform URL format.
 */
export default function cloudflareLoader({
  src,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  return src;
}
