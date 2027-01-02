import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    react(),
    // Extra addresses are allowed only in test builds (empty in a real build).
    { name: "csp", transformIndexHtml: (html) => html.replace("%VITE_EXTRA_CONNECT%", process.env.VITE_EXTRA_CONNECT ?? "") },
  ],
  // Keep in step with minWebViewVersion in capacitor.config.json; older phones see public/outdated.html.
  build: { target: "chrome95", sourcemap: false, chunkSizeWarningLimit: 900 },
});
