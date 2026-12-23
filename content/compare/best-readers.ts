/**
 * "Best AI medical report readers" comparison (Dec 2026).
 *
 * Every competitor fact below was checked on the tool's own page (or, where
 * noted, its App Store listing or launch coverage) on CHECKED_ON. Prices change:
 * re-check every row before changing CHECKED_ON. ReadMyReport's own price is
 * NOT typed here — the page reads it from lib/payments/plans.ts so it can never
 * drift from checkout.
 *
 * We make ReadMyReport and the page says so up front. No invented ratings,
 * reviews or user counts — only features a reader can verify.
 */

export const CHECKED_ON = "2026-12-23";

export const BEST_READERS_PATH = "/best-ai-medical-report-readers";

export interface ReaderTool {
  id: string;
  name: string;
  url: string;
  bestFor: string;
  /** Free option, in a few words. */
  free: string;
  /** Paid price, in a few words. ReadMyReport's is filled in by the page. */
  paid: string;
  uploads: string;
  languages: string;
  privacy: string;
  summary: string[];
  /** Where each fact was checked. */
  sources: string[];
}

export const READER_TOOLS: ReaderTool[] = [
  {
    id: "readmyreport",
    name: "ReadMyReport",
    url: "/",
    bestFor: "Indian lab reports, and anyone who wants a quick, private read",
    free: "2 reports, no sign-up needed to try",
    paid: "", // filled from lib/payments/plans.ts
    uploads: "PDF or photos (up to 10 photos for one report)",
    languages: "Guides in 10 languages, including 6 Indian languages",
    privacy: "Your file is deleted within seconds of being read",
    summary: [
      "Upload a PDF or a phone photo of your report.",
      "Every value is checked against the range printed by your own lab.",
      "Out-of-range values are flagged, with questions to ask your doctor.",
      "It runs in the browser, so there is nothing to install.",
      "For PDFs, your name is removed before the AI sees the values.",
      "For photos, the whole image goes to the AI, including any printed text.",
    ],
    sources: ["/compare", "/privacy-first"],
  },
  {
    id: "wizey",
    name: "Wizey",
    url: "https://wizey.one",
    bestFor: "Paying per report instead of a monthly plan",
    free: "1 report, no card needed",
    paid: "From about $1.30 per report",
    uploads: "Photo, screenshot or PDF",
    languages: "Website in 8 languages",
    privacy: "Says it does not keep results after analysis",
    summary: [
      "Reads lab reports, discharge summaries and prescriptions.",
      "Pay-per-report pricing suits people who test once or twice a year.",
      "Its own app includes a chat for follow-up questions.",
    ],
    sources: ["https://wizey.one/alternatives/", "https://apps.apple.com/us/app/-/id6744994210"],
  },
  {
    id: "kantesti",
    name: "Kantesti",
    url: "https://www.kantesti.net",
    bestFor: "Long PDF reports and diet plans built from results",
    free: "1 basic report",
    paid: "$9.99 per report, or $49.99 a year for 12",
    uploads: "PDF, JPG, PNG, HEIC, WEBP, or type values in",
    languages: "100+ languages",
    privacy: "Check its privacy policy before uploading",
    summary: [
      "Produces a long PDF report from your blood test.",
      "Paid plans add diet plans, supplement suggestions and trend charts.",
      "Works on the web, iPhone, iPad and as a Chrome extension.",
    ],
    sources: ["https://www.kantesti.net/ai-blood-test-analyzer-pricing/"],
  },
  {
    id: "chatgpt-health",
    name: "ChatGPT Health",
    url: "https://openai.com/index/introducing-chatgpt-health/",
    bestFor: "US users who already use ChatGPT",
    free: "Included in free ChatGPT",
    paid: "Included in paid ChatGPT plans",
    uploads: "Upload files, or link US medical records",
    languages: "Many languages",
    privacy: "OpenAI says linked health data is not used to train its models",
    summary: [
      "A health space inside ChatGPT, launched by OpenAI in January 2026.",
      "In the US, it can link Labcorp, Quest and some hospital records.",
      "It is a general assistant, not built only for lab reports.",
      "Chats can still be used to improve models if that setting is on.",
    ],
    sources: [
      "https://openai.com/index/introducing-chatgpt-health/",
      "https://digitaltrends.com/computing/chatgpt-health-wants-to-read-your-lab-results-now-and-it-can-do-more-than-explain-them",
    ],
  },
];

export const BEST_READERS_FAQS = [
  {
    q: "What is the best AI to read a medical report?",
    a: "It depends on your report and where you live. For Indian lab reports and phone photos, ReadMyReport is built for that. For pay-per-report pricing, Wizey is simple. For diet plans, Kantesti goes further. In the US, ChatGPT Health can link your lab accounts.",
  },
  {
    q: "Is it safe to upload my lab report to an AI tool?",
    a: "Check what each tool keeps. Look for a clear answer on how long your file is stored and whether it is used to train AI models. ReadMyReport deletes your file within seconds of reading it.",
  },
  {
    q: "Can an AI tool replace my doctor?",
    a: "No. These tools help you understand your numbers and prepare questions. Only your doctor can tell you what your results mean for you.",
  },
  {
    q: "Can I use a photo of my report instead of a PDF?",
    a: "Yes, all four tools here accept photos. Take the photo in good light, flat, with every value in frame.",
  },
];
