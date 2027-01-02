import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    react(),
    // Extra addresses are allowed only in test builds (empty in a real build).
    { name: "csp", transformIndexHtml: (html) => html.replace("%VITE_EXTRA_CONNECT%", process.env.VITE_EXTRA_CONNECT ?? "") },
  ],
  build: { target: "es2022", sourcemap: false, chunkSizeWarningLimit: 900 },
});
