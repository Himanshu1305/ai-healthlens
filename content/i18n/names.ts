// Kept apart from hub.ts: client components import this, and hub.ts pulls in
// every guide page.

/** Native + English display names for every supported language. NO flags. */
export const LANG_NAMES: Record<string, { native: string; english: string }> = {
  en: { native: "English", english: "English" },
  hi: { native: "हिंदी", english: "Hindi" },
  te: { native: "తెలుగు", english: "Telugu" },
  kn: { native: "ಕನ್ನಡ", english: "Kannada" },
  ml: { native: "മലയാളം", english: "Malayalam" },
  ta: { native: "தமிழ்", english: "Tamil" },
  es: { native: "Español", english: "Spanish" },
  pt: { native: "Português", english: "Portuguese" },
  bn: { native: "বাংলা", english: "Bengali" },
  ar: { native: "العربية", english: "Arabic" },
};
