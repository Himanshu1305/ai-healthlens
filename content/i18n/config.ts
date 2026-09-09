/**
 * content/i18n/config.ts — the language registry for the native staging languages.
 */
import type { LangConfig } from "@/content/i18n/types";

export const LANG_CONFIG: Record<string, LangConfig> = {
  te: { code: "te", htmlLang: "te", name: "Telugu", script: "Telugu" },
  kn: { code: "kn", htmlLang: "kn", name: "Kannada", script: "Kannada" },
  ml: { code: "ml", htmlLang: "ml", name: "Malayalam", script: "Malayalam" },
  ta: { code: "ta", htmlLang: "ta", name: "Tamil", script: "Tamil" },
  es: { code: "es", htmlLang: "es", name: "Spanish", script: "Latin" },
  pt: { code: "pt", htmlLang: "pt-BR", name: "Portuguese", script: "Latin" },
  bn: { code: "bn", htmlLang: "bn", name: "Bengali", script: "Bengali" },
  ar: { code: "ar", htmlLang: "ar", name: "Arabic", script: "Arabic" },
};

export const LANG_CODES = Object.keys(LANG_CONFIG);
