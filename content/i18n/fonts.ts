/**
 * content/i18n/fonts.ts — FINAL task-4. Per-language Noto web fonts (self-hosted
 * via next/font/google, `display: "swap"` so loading never blocks render). Applied
 * ONLY to that language's index + parameter pages — English keeps the brand stack
 * (Fraunces + Source Sans 3 in app/layout.tsx), never an Indic/Arabic font.
 *
 * Server-only: next/font must run in a Server Component / at the module root. This
 * module is imported by the language ROUTE files and by LangParameterView (both
 * server) — NEVER by a client component or by content/i18n/index-meta.ts (which
 * vitest imports), so the Node test runner never executes next/font.
 *
 * Only the script subset is loaded (no "latin") — English test names (HbA1c, TSH)
 * fall back to the system stack; the native script uses Noto.
 */
import {
  Noto_Sans_Devanagari,
  Noto_Sans_Telugu,
  Noto_Sans_Kannada,
  Noto_Sans_Malayalam,
  Noto_Sans_Tamil,
  Noto_Sans_Bengali,
  Noto_Naskh_Arabic,
} from "next/font/google";

const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "600"], display: "swap" });
const telugu = Noto_Sans_Telugu({ subsets: ["telugu"], weight: ["400", "600"], display: "swap" });
const kannada = Noto_Sans_Kannada({ subsets: ["kannada"], weight: ["400", "600"], display: "swap" });
const malayalam = Noto_Sans_Malayalam({ subsets: ["malayalam"], weight: ["400", "600"], display: "swap" });
const tamil = Noto_Sans_Tamil({ subsets: ["tamil"], weight: ["400", "600"], display: "swap" });
const bengali = Noto_Sans_Bengali({ subsets: ["bengali"], weight: ["400", "600"], display: "swap" });
const arabic = Noto_Naskh_Arabic({ subsets: ["arabic"], weight: ["400", "600"], display: "swap" });

/** BCP-47 code → the generated font className for that script. English absent. */
export const LANG_FONT_CLASS: Record<string, string> = {
  hi: devanagari.className,
  te: telugu.className,
  kn: kannada.className,
  ml: malayalam.className,
  ta: tamil.className,
  bn: bengali.className,
  ar: arabic.className,
};

/** The Noto font class for a language, or "" for English / unknown codes. */
export function langFontClass(code: string): string {
  return LANG_FONT_CLASS[code] ?? "";
}
