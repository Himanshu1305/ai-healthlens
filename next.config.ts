import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  // Pin the tracing root to this project (a stray parent lockfile otherwise
  // makes Next infer the wrong workspace root, which breaks OpenNext tracing).
  outputFileTracingRoot: fileURLToPath(new URL(".", import.meta.url)),
  images: {
    // Cloudflare Workers cannot run the default Next image optimizer.
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
  },
};

export default withNextIntl(nextConfig);

// Make Cloudflare bindings (KV/R2/Queue) available during `next dev`.
// Guarded so it never runs at build/deploy time.
if (process.env.NODE_ENV === "development") {
  import("@opennextjs/cloudflare")
    .then(({ initOpenNextCloudflareForDev }) => initOpenNextCloudflareForDev())
    .catch(() => {
      /* bindings optional in local dev */
    });
}
