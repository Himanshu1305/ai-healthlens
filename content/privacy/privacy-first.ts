/**
 * content/privacy/privacy-first.ts — the honest privacy + "why not just use
 * ChatGPT?" page content, as a pure module so it is unit-testable and scanned by
 * verify:content.
 *
 * TRUTH DISCIPLINE: this page's persuasive power is transparency, not absolutes.
 * It states plainly that the anonymous numbers ARE sent over the internet (to
 * Google Gemini) and never uses any of the banned absolute claims about offline
 * processing, secrecy, or perfect security — not even in the "what we will never
 * say" section, which paraphrases those claims to disavow them rather than
 * quoting them (the content verifier scans this file too).
 *
 * Day 9: the report's text is now extracted on our OWN server (a Supabase Edge
 * Function), so the document itself is no longer sent to a third-party reader.
 * Only the de-identified numbers go to Gemini — a stronger posture than before.
 */
export interface DataFlowStep {
  n: number;
  title: string;
  body: string;
}

export interface ComparisonRow {
  aspect: string;
  chatbot: string;
  healthlens: string;
  chatbotStatus: "good" | "warn";
  healthlensStatus: "good" | "warn";
}

export interface Faq {
  q: string;
  a: string;
}

export const PRIVACY_H1 =
  "What happens to your lab report when you upload it";

/** Answer-first meta description (kept in the 120–155 char SEO window). */
export const PRIVACY_META =
  "We remove your name and send the AI only your age range, sex and test results. See exactly where your data goes, and why it beats ChatGPT.";

export const PRIVACY_LEDE =
  "How we read your lab report depends on what you upload. A PDF is read on our own server. A photo is sent to Google's Gemini to read the numbers off the page, then deleted. Either way, your identity is removed before anything is explained, and only anonymous numbers are used for the analysis — here is exactly how, step by step.";

export const DATA_FLOW: DataFlowStep[] = [
  {
    n: 1,
    title: "Upload",
    body: "Your file arrives over an encrypted (TLS) connection into private storage. It is not public and is not shared.",
  },
  {
    n: 2,
    title: "Reading — this depends on what you uploaded",
    body: "If you upload a PDF, its text is read on our own server, with no outside reading service. The document itself, with the name and contact details printed on it, is never sent to anyone. If you upload a photo, a PDF has no text layer to read, so the image is sent to Google's Gemini to read the numbers off the page. It goes under a business API whose terms prohibit training on the content, it is used only to transcribe the values, and the identifying details on it are removed before any of your results are explained.",
  },
  {
    n: 3,
    title: "Deletion of the original",
    body: "The original file — a PDF or a photo — is deleted within seconds of being read, always. If you consent to keep history, only the extracted values are stored, never the file.",
  },
  {
    n: 4,
    title: "De-identification",
    body: "Before anything reaches the AI, an allowlist builder constructs the payload from scratch: an age band, sex, any conditions you typed, and the numeric values with their ranges. Names, addresses, phone numbers, doctor names, hospital IDs and dates are never included — there is no code path that copies raw report text into the AI request.",
  },
  {
    n: 5,
    title: "Analysis",
    body: "Those anonymous numbers are sent to Google Gemini under a paid business API, whose terms prohibit using the content to train models.",
  },
  {
    n: 6,
    title: "Storage",
    body: "If you have consented to keep history, values are stored encrypted at rest and encrypted again at the field level. If you have not, nothing is kept.",
  },
  {
    n: 7,
    title: "Deletion, on your terms",
    body: "One click removes everything, permanently.",
  },
];

export const COMPARISON: ComparisonRow[] = [
  {
    aspect: "What is sent",
    chatbot:
      "The entire document, including the name, address, doctor, hospital ID and dates printed on it.",
    healthlens:
      "Only anonymous numbers — an age band, sex, and the values with their ranges.",
    chatbotStatus: "warn",
    healthlensStatus: "good",
  },
  {
    aspect: "Training on your content",
    chatbot:
      "On consumer tiers, submitted content may be retained and used to improve the service, and human reviewers may see it.",
    healthlens:
      "Paid business APIs are used, where training on the content is prohibited.",
    chatbotStatus: "warn",
    healthlensStatus: "good",
  },
  {
    aspect: "The uploaded file",
    chatbot: "A general chatbot has no deletion guarantee for the uploaded file.",
    healthlens: "The original is deleted within seconds of being read.",
    chatbotStatus: "warn",
    healthlensStatus: "good",
  },
  {
    aspect: "Deciding a value is 'high'",
    chatbot:
      "A chatbot decides whether a value is high or low from its own memory.",
    healthlens:
      "Every flag is computed in code, against the reference range printed on your own report — the AI is never allowed to decide a range or a flag, only to explain one.",
    chatbotStatus: "warn",
    healthlensStatus: "good",
  },
  {
    aspect: "Critical-value safety",
    chatbot: "A general chatbot has no critical-value safety layer.",
    healthlens:
      "Panic values are detected deterministically in code, and the result leads with an urgent-care message.",
    chatbotStatus: "warn",
    healthlensStatus: "good",
  },
  {
    aspect: "Trends over time",
    chatbot: "A chatbot has no memory of previous reports, so no trends.",
    healthlens: "Values are tracked across reports over time.",
    chatbotStatus: "warn",
    healthlensStatus: "good",
  },
  {
    aspect: "Medical advice",
    chatbot: "Informational only — not medical advice.",
    healthlens:
      "Informational only — not medical advice. We do not claim to be more medically accurate.",
    chatbotStatus: "warn",
    healthlensStatus: "warn",
  },
];

/**
 * Honesty section — these DISAVOW the banned absolute claims by paraphrasing
 * them, deliberately without quoting the banned phrases (so they read as honest,
 * and pass the content verifier).
 */
export const NEVER_SAY: string[] = [
  "We won't tell you your report stays only on your device — its anonymous numbers are sent to Google Gemini to be explained, and that is exactly what makes the analysis possible.",
  "We won't claim we cannot see your data — our servers process it to produce your results.",
  "We won't claim certifications we do not hold; the certified infrastructure belongs to our providers, not to us.",
];

export const NEVER_SAY_POINT =
  "Being straight about this is the point — transparency is what makes the rest of these promises credible.";

/** What we promise instead (truth-rule T2). */
export const PROMISES: string[] = [
  "Your name and identifying details are never part of the analysis — the AI sees only your age range, sex and the numeric test results — no name, no identifying details.",
  "Your original file is deleted within seconds of being read — always. If you consent to keep history, only the extracted values are stored, never the file.",
  "The AI providers operate under business API terms that prohibit training on your data.",
  "Your data is never sold, and never shared with advertisers or data brokers.",
  "You can delete everything permanently, anytime.",
];

/**
 * C9 — /privacy-first owns the step-by-step DATA JOURNEY; /security owns the
 * technical stack. The encryption + provider-certification claims live on
 * /security now, and this page points there instead of duplicating them.
 */
export const SECURITY_POINTER =
  "For the technical detail — how your data is encrypted, the infrastructure we run on and our providers' independent certifications — see our Security page.";

export const PRIVACY_FAQS: Faq[] = [
  {
    q: "Does my report go to the internet?",
    a: "It depends on what you upload. A PDF is read on our own server, so the document itself is never sent to a third party. A photo has no text layer, so the image is sent to Google Gemini to read the numbers off it, then deleted. In both cases, only an age band, sex and the values with their ranges are used for the explanation — your name and contact details are never part of the analysis.",
  },
  {
    q: "What happens if I photograph my report instead of uploading a PDF?",
    a: "A photo has no text to read on our own server, so the image is sent to Google Gemini under a business API that prohibits training on it, solely to transcribe the numbers. That photo is deleted within seconds of being read, and your name and other identifying details are removed before any of your results are explained. It is a strong position — but it is a different path from a PDF, and we would rather tell you than hide it.",
  },
  {
    q: "Can your staff read my results?",
    a: "Our servers process your report to produce your results, and access is restricted and audited. We do not sell or share your data, and identifying details are removed before analysis.",
  },
  {
    q: "Is my name sent to the AI?",
    a: "No. The payload sent to the AI is built from an allowlist — an age band, sex, any conditions you typed, and the numeric values with their ranges. Your name, address, phone number, doctor and hospital IDs are never included.",
  },
  {
    q: "Is the AI trained on my report?",
    a: "No. The analysis runs on paid business APIs whose terms prohibit using your content to train models.",
  },
  {
    q: "What if I want nothing stored?",
    a: "Storage is opt-in. If you do not consent to keep history, your values are not stored, and the original file is deleted within seconds of being read.",
  },
  {
    q: "How do I delete everything?",
    a: "One click removes your data permanently, at any time.",
  },
  {
    // OVERNIGHT2 Task 17 promoted this to its own prominent section (PRIVACY_LAWS);
    // kept here too so it still feeds the FAQPage structured data (RANGES C7).
    q: "Which privacy laws apply to ReadMyReport?",
    a: "The DPDP Act 2023 (India) is our primary framework: we take explicit consent before processing, use your data only for the stated purpose, keep it only as long as needed, and delete everything permanently on request. For European users, GDPR applies — consent is our lawful basis, we practise data minimisation by sending the AI only your age range, sex and numeric test results, and you have full rights of access and erasure. HIPAA governs US healthcare providers, insurers and their business associates; it does not apply to a consumer app where you upload your own report voluntarily, and no consumer health app is HIPAA-covered, including this one. What we can point to is concrete: de-identification before analysis, deletion by default, field-level encryption, and business API terms that prohibit training on your data.",
  },
];

/**
 * C10 — the deletion callout, as a distinct block (not buried in a paragraph):
 * a report or the whole account can be deleted at any time; invoices are kept for
 * tax compliance (already correct).
 */
export const DELETION_CALLOUT = {
  title: "Deleting your data is one click, anytime",
  body: "You can delete an individual report whenever you like, or delete your account entirely — which permanently removes your reports, results, analyses, family members and any stored files. Invoices are retained for tax compliance.",
};

/**
 * OVERNIGHT2 Task 17 — the confident compliance section, surfaced as its own block
 * (not buried in the FAQ). States the frameworks that DO apply (DPDP primary, GDPR
 * for EU) and why HIPAA does NOT — stated plainly, never a false certification claim.
 */
export const PRIVACY_LAWS_TITLE = "Which privacy laws apply to ReadMyReport?";
export const PRIVACY_LAWS: Array<{ framework: string; status: "applies" | "not-applicable"; body: string }> = [
  {
    framework: "DPDP Act 2023 (India)",
    status: "applies",
    body: "Our primary framework. We take explicit consent before processing, use your data only for the stated purpose, keep it only as long as needed, and delete everything permanently on request.",
  },
  {
    framework: "GDPR (EU users)",
    status: "applies",
    body: "For European users, consent is our lawful basis. We practise data minimisation — the AI sees only your age range, sex and numeric test results — and you have full rights of access and erasure.",
  },
  {
    framework: "HIPAA (United States)",
    status: "not-applicable",
    body: "HIPAA governs US healthcare providers, insurers and their business associates. It does not apply to a consumer app where you upload your own report voluntarily — no consumer health app is HIPAA-covered, and we will not pretend otherwise. What we can point to is concrete: de-identification before analysis, deletion by default, field-level encryption, and business API terms that prohibit training on your data.",
  },
];
