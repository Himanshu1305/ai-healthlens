import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "out/**",
      "build/**",
      ".open-next/**",
      ".wrangler/**",
      "next-env.d.ts",
      "playwright-report/**",
      "test-results/**",
      // The Android app has its own toolchain.
      "mobile/**",
      // Deno-only Edge Function entrypoint + its generated bundle (uses Deno
      // globals; linted/typechecked under Deno, not the app toolchain).
      "supabase/functions/process-report/**",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];

export default eslintConfig;
