import { liveLanguagesFor } from "@/content/i18n/hub";

/** { en, hi, ta, … } → absolute URL, for every language that has this test. */
export function hreflangFor(enSlug: string, base: string): Record<string, string> {
  return Object.fromEntries(liveLanguagesFor(enSlug).map((l) => [l.code, `${base}${l.href}`]));
}
