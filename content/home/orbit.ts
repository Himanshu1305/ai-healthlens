/**
 * content/home/orbit.ts — the homepage "health in orbit" hero data.
 *
 * Seven health topics, each with the lab markers that are commonly read together
 * for it. Every value here is an illustrative SAMPLE (labelled "Sample" in the UI),
 * never a user's result. Flags are relative to a sample lab range only. Copy stays
 * educational: what a marker measures and a question to bring to a doctor — no
 * risk scores, no diagnosis, no treatment advice.
 *
 * Every `slug` must be a real parameter page (guarded by tests/homepage-orbit.test.ts).
 */
export type MarkerFlag = "Low" | "High" | "Borderline" | "Normal";

export interface OrbitMarker {
  name: string;
  slug: string;
  /** Sample value + unit in US/conventional units. */
  us: [string, string];
  /** The same sample value converted to SI units. */
  si: [string, string];
  flag: MarkerFlag;
  why: string;
  ask: string;
}

export interface OrbitTopic {
  key: "heart" | "diabetes" | "kidney" | "liver" | "thyroid" | "anaemia" | "bones";
  label: string;
  /** Word used in "What your report says about your …". */
  word: string;
  eyebrow: string;
  /** Body-system page this topic links to (content/systems/taxonomy.ts). */
  system: string;
  color: string;
  intro: string;
  markers: OrbitMarker[];
}

export const ORBIT_TOPICS: OrbitTopic[] = [
  {
    key: "heart", label: "Heart", word: "heart", eyebrow: "Heart health", system: "heart-cholesterol", color: "#c2554a",
    intro: "Cholesterol, blood fats, sugar and inflammation markers all shape heart health. Here is how they fit together.",
    markers: [
      { name: "LDL cholesterol", slug: "ldl-cholesterol", us: ["132", "mg/dL"], si: ["3.4", "mmol/L"], flag: "High", why: "The main cholesterol that builds up in artery walls over time.", ask: "Is my LDL worth lowering, and what would help most?" },
      { name: "HDL cholesterol", slug: "hdl-cholesterol", us: ["48", "mg/dL"], si: ["1.2", "mmol/L"], flag: "Normal", why: "Helps carry cholesterol away from the arteries.", ask: "Is my HDL in a good place for my age?" },
      { name: "Triglycerides", slug: "triglycerides", us: ["180", "mg/dL"], si: ["2.0", "mmol/L"], flag: "High", why: "Blood fats that rise with sugar, alcohol and extra weight.", ask: "Should I recheck triglycerides after a proper fast?" },
      { name: "Non-HDL", slug: "non-hdl-cholesterol", us: ["162", "mg/dL"], si: ["4.2", "mmol/L"], flag: "Borderline", why: "All the cholesterol that can clog arteries, in one number.", ask: "Should we track non-HDL as well as LDL?" },
      { name: "hs-CRP", slug: "hs-crp", us: ["2.4", "mg/L"], si: ["2.4", "mg/L"], flag: "Borderline", why: "A marker of low-level inflammation, read alongside heart health.", ask: "Could a recent cold have raised my CRP?" },
      { name: "HbA1c", slug: "hba1c", us: ["6.1", "%"], si: ["43", "mmol/mol"], flag: "Borderline", why: "High sugar over the years also affects blood vessels.", ask: "How often should I recheck my HbA1c?" },
      { name: "Lipoprotein(a)", slug: "lipoprotein-a", us: ["25", "mg/dL"], si: ["25", "mg/dL"], flag: "Normal", why: "A mostly inherited cholesterol particle, often checked once in life.", ask: "Do I need to test Lp(a) again?" },
    ],
  },
  {
    key: "diabetes", label: "Diabetes", word: "blood sugar", eyebrow: "Diabetes & sugar", system: "blood-sugar", color: "#d9762f",
    intro: "Your sugar today, your sugar over 3 months and how hard your body works to keep it steady.",
    markers: [
      { name: "HbA1c", slug: "hba1c", us: ["6.1", "%"], si: ["43", "mmol/mol"], flag: "Borderline", why: "Your average blood sugar over about 3 months.", ask: "Is my HbA1c in the prediabetes range for my lab?" },
      { name: "Fasting glucose", slug: "fasting-glucose", us: ["108", "mg/dL"], si: ["6.0", "mmol/L"], flag: "Borderline", why: "Sugar in your blood after an overnight fast.", ask: "Should I repeat this on another morning?" },
      { name: "Fasting insulin", slug: "fasting-insulin", us: ["14", "µIU/mL"], si: ["97", "pmol/L"], flag: "Normal", why: "How much insulin your body needs to keep sugar down.", ask: "Is my insulin level worth tracking?" },
      { name: "HOMA-IR", slug: "homa-ir", us: ["3.7", "score"], si: ["3.7", "score"], flag: "Borderline", why: "An insulin-resistance estimate from glucose and insulin.", ask: "What does my HOMA-IR mean for me?" },
      { name: "Triglycerides", slug: "triglycerides", us: ["180", "mg/dL"], si: ["2.0", "mmol/L"], flag: "High", why: "Often rise along with insulin resistance.", ask: "Are my triglycerides linked to my sugar?" },
      { name: "Urine albumin (UACR)", slug: "albumin-creatinine-ratio-acr", us: ["18", "mg/g"], si: ["2.0", "mg/mmol"], flag: "Normal", why: "An early sign of how sugar affects the kidneys.", ask: "How often should my urine albumin be checked?" },
    ],
  },
  {
    key: "kidney", label: "Kidney", word: "kidneys", eyebrow: "Kidney health", system: "kidney", color: "#3878aa",
    intro: "Your kidneys filter waste all day. These markers show how well they keep up.",
    markers: [
      { name: "Creatinine", slug: "creatinine", us: ["0.9", "mg/dL"], si: ["80", "µmol/L"], flag: "Normal", why: "A muscle waste product that the kidneys clear.", ask: "Is my creatinine right for my muscle mass?" },
      { name: "eGFR", slug: "egfr", us: ["92", "mL/min"], si: ["92", "mL/min"], flag: "Normal", why: "How well your kidneys filter, estimated from creatinine.", ask: "What eGFR should I aim to keep?" },
      { name: "Urea (BUN)", slug: "urea", us: ["16", "mg/dL"], si: ["5.7", "mmol/L"], flag: "Normal", why: "Another waste product, affected by protein and fluids.", ask: "Could being dehydrated change this?" },
      { name: "Uric acid", slug: "uric-acid", us: ["7.4", "mg/dL"], si: ["440", "µmol/L"], flag: "High", why: "Linked to gout and kidney stones.", ask: "Should I do anything about my uric acid?" },
      { name: "Urine albumin (UACR)", slug: "albumin-creatinine-ratio-acr", us: ["18", "mg/g"], si: ["2.0", "mg/mmol"], flag: "Normal", why: "Protein leaking into urine is an early kidney sign.", ask: "Should this be part of my yearly tests?" },
      { name: "Potassium", slug: "potassium", us: ["4.4", "mmol/L"], si: ["4.4", "mmol/L"], flag: "Normal", why: "Kidneys keep it in a tight, safe range.", ask: "Is my potassium fine with my other results?" },
    ],
  },
  {
    key: "liver", label: "Liver", word: "liver", eyebrow: "Liver health", system: "liver", color: "#9c5530",
    intro: "Enzymes and proteins that show whether your liver is under strain.",
    markers: [
      { name: "ALT", slug: "alt-sgpt", us: ["52", "U/L"], si: ["52", "U/L"], flag: "High", why: "An enzyme released when liver cells are stressed.", ask: "What could be raising my ALT?" },
      { name: "AST", slug: "ast-sgot", us: ["38", "U/L"], si: ["38", "U/L"], flag: "Normal", why: "A second enzyme, found in liver and muscle.", ask: "Is my AST-to-ALT pattern meaningful?" },
      { name: "GGT", slug: "ggt", us: ["60", "U/L"], si: ["60", "U/L"], flag: "High", why: "Rises with alcohol, fatty liver and some medicines.", ask: "Should we look at fatty liver?" },
      { name: "ALP", slug: "alkaline-phosphatase-alp", us: ["90", "U/L"], si: ["90", "U/L"], flag: "Normal", why: "An enzyme from the liver and bones.", ask: "Is my ALP in range for my age?" },
      { name: "Bilirubin", slug: "total-bilirubin", us: ["0.8", "mg/dL"], si: ["14", "µmol/L"], flag: "Normal", why: "A yellow pigment the liver clears.", ask: "Is my bilirubin anything to watch?" },
      { name: "Albumin", slug: "albumin", us: ["4.3", "g/dL"], si: ["43", "g/L"], flag: "Normal", why: "A protein your liver makes every day.", ask: "Does my albumin look healthy?" },
    ],
  },
  {
    key: "thyroid", label: "Thyroid", word: "thyroid", eyebrow: "Thyroid", system: "thyroid", color: "#8a5cb8",
    intro: "The small gland that sets your body’s pace, read through its signals and hormones.",
    markers: [
      { name: "TSH", slug: "tsh", us: ["5.2", "mIU/L"], si: ["5.2", "mIU/L"], flag: "High", why: "The brain’s signal to the thyroid. High can mean it is running slow.", ask: "Should we repeat my TSH in a few weeks?" },
      { name: "Free T4", slug: "free-t4-ft4", us: ["1.0", "ng/dL"], si: ["13", "pmol/L"], flag: "Normal", why: "The main hormone the thyroid makes.", ask: "Is my Free T4 fine even with a higher TSH?" },
      { name: "Free T3", slug: "free-t3-ft3", us: ["2.9", "pg/mL"], si: ["4.5", "pmol/L"], flag: "Normal", why: "The active form of thyroid hormone.", ask: "Do I need Free T3 tested regularly?" },
      { name: "Anti-TPO", slug: "anti-tpo-antibody", us: ["85", "IU/mL"], si: ["85", "IU/mL"], flag: "High", why: "Antibodies against the thyroid.", ask: "What do positive thyroid antibodies mean for me?" },
      { name: "Total cholesterol", slug: "total-cholesterol", us: ["210", "mg/dL"], si: ["5.4", "mmol/L"], flag: "Borderline", why: "Can rise when the thyroid is slow.", ask: "Could my thyroid affect my cholesterol?" },
    ],
  },
  {
    key: "anaemia", label: "Anaemia", word: "blood", eyebrow: "Anaemia & iron", system: "blood-haemoglobin", color: "#c0504a",
    intro: "How well your blood carries oxygen, and whether iron, B12 or folate are running low.",
    markers: [
      { name: "Haemoglobin", slug: "hemoglobin", us: ["11.2", "g/dL"], si: ["112", "g/L"], flag: "Low", why: "The protein in red cells that carries oxygen.", ask: "What could be causing my low haemoglobin?" },
      { name: "Ferritin", slug: "ferritin", us: ["12", "ng/mL"], si: ["12", "µg/L"], flag: "Low", why: "Your body’s iron stores.", ask: "Should I be checked for low iron?" },
      { name: "Serum iron", slug: "serum-iron", us: ["45", "µg/dL"], si: ["8.1", "µmol/L"], flag: "Low", why: "Iron moving in your blood right now.", ask: "Should iron be rechecked after a few months?" },
      { name: "MCV", slug: "mcv", us: ["76", "fL"], si: ["76", "fL"], flag: "Low", why: "Red cell size. Small cells often point to low iron.", ask: "Do my small red cells fit with low iron?" },
      { name: "RDW", slug: "rdw", us: ["16.2", "%"], si: ["16.2", "%"], flag: "High", why: "How much red cell size varies.", ask: "What does a high RDW mean here?" },
      { name: "Vitamin B12", slug: "vitamin-b12", us: ["310", "pg/mL"], si: ["229", "pmol/L"], flag: "Normal", why: "Needed to make healthy red cells.", ask: "Is my B12 enough?" },
      { name: "Folate", slug: "folate", us: ["9", "ng/mL"], si: ["20", "nmol/L"], flag: "Normal", why: "A B vitamin that helps build red cells.", ask: "Is my folate fine?" },
    ],
  },
  {
    key: "bones", label: "Bones", word: "bones", eyebrow: "Bones & vitamin D", system: "bone-calcium", color: "#a8822b",
    intro: "Vitamin D, calcium and the hormones that keep your bones strong.",
    markers: [
      { name: "Vitamin D", slug: "vitamin-d-25-oh", us: ["18", "ng/mL"], si: ["45", "nmol/L"], flag: "Low", why: "Helps your body absorb calcium.", ask: "Should my vitamin D be rechecked?" },
      { name: "Calcium", slug: "calcium", us: ["9.4", "mg/dL"], si: ["2.35", "mmol/L"], flag: "Normal", why: "The main mineral in bone.", ask: "Is my calcium fine with low vitamin D?" },
      { name: "Phosphorus", slug: "phosphorus", us: ["3.5", "mg/dL"], si: ["1.13", "mmol/L"], flag: "Normal", why: "Works with calcium to build bone.", ask: "Is my phosphorus in balance?" },
      { name: "PTH", slug: "parathyroid-hormone-pth", us: ["72", "pg/mL"], si: ["7.6", "pmol/L"], flag: "High", why: "Rises when vitamin D or calcium runs low.", ask: "Is my PTH high because of low vitamin D?" },
      { name: "ALP", slug: "alkaline-phosphatase-alp", us: ["90", "U/L"], si: ["90", "U/L"], flag: "Normal", why: "An enzyme that rises when bone is turning over.", ask: "Is my ALP fine for my bones?" },
    ],
  },
];

/** Hero tagline + upload CTA in the 10 site languages (follows the header language selector). */
export const HERO_I18N: Record<string, { tagline: [string, string]; cta: string; guides: string }> = {
  en: { tagline: ["Understand the report.", "Not just the numbers."], cta: "Upload my report — free", guides: "" },
  hi: { tagline: ["रिपोर्ट को समझें,", "सिर्फ़ नंबर नहीं।"], cta: "मेरी रिपोर्ट अपलोड करें — मुफ़्त", guides: "हिंदी में गाइड पढ़ें" },
  te: { tagline: ["రిపోర్ట్‌ను అర్థం చేసుకోండి.", "కేవలం సంఖ్యలు కాదు."], cta: "నా రిపోర్ట్ అప్‌లోడ్ చేయండి — ఉచితం", guides: "తెలుగులో గైడ్‌లు చదవండి" },
  ta: { tagline: ["அறிக்கையைப் புரிந்துகொள்ளுங்கள்.", "வெறும் எண்களை அல்ல."], cta: "என் அறிக்கையைப் பதிவேற்று — இலவசம்", guides: "தமிழில் வழிகாட்டிகளைப் படியுங்கள்" },
  kn: { tagline: ["ವರದಿಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ.", "ಕೇವಲ ಸಂಖ್ಯೆಗಳನ್ನಲ್ಲ."], cta: "ನನ್ನ ವರದಿ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ — ಉಚಿತ", guides: "ಕನ್ನಡದಲ್ಲಿ ಮಾರ್ಗದರ್ಶಿಗಳನ್ನು ಓದಿ" },
  ml: { tagline: ["റിപ്പോർട്ട് മനസ്സിലാക്കൂ.", "വെറും അക്കങ്ങളല്ല."], cta: "എന്റെ റിപ്പോർട്ട് അപ്‌ലോഡ് ചെയ്യുക — സൗജന്യം", guides: "മലയാളത്തിൽ ഗൈഡുകൾ വായിക്കൂ" },
  bn: { tagline: ["রিপোর্টটা বুঝুন,", "শুধু সংখ্যা নয়।"], cta: "আমার রিপোর্ট আপলোড করুন — বিনামূল্যে", guides: "বাংলায় গাইড পড়ুন" },
  ar: { tagline: ["افهم التقرير،", "لا الأرقام فقط."], cta: "ارفع تقريري — مجانًا", guides: "اقرأ الأدلة بالعربية" },
  es: { tagline: ["Entiende el informe.", "No solo los números."], cta: "Subir mi informe — gratis", guides: "Leer las guías en español" },
  pt: { tagline: ["Entenda o exame.", "Não só os números."], cta: "Enviar meu exame — grátis", guides: "Ler os guias em português" },
};
