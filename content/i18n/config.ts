/**
 * content/i18n/config.ts — the language registry for the native staging languages.
 * Tamil is deliberately absent (no reviewer available yet).
 */
import type { LangConfig } from "@/content/i18n/types";

export const LANG_CONFIG: Record<string, LangConfig> = {
  te: { code: "te", htmlLang: "te", name: "Telugu", script: "Telugu" },
  kn: { code: "kn", htmlLang: "kn", name: "Kannada", script: "Kannada" },
  ml: { code: "ml", htmlLang: "ml", name: "Malayalam", script: "Malayalam" },
};

export const LANG_CODES = Object.keys(LANG_CONFIG);
