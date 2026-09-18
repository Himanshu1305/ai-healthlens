/**
 * content/i18n/panel-names.ts — NIGHT6 Task 2. Native panel names + accordion UI
 * labels for the /[lang]/parameters index accordion (the same two-level panel
 * accordion as English /parameters).
 *
 * Panel names are NAVIGATION labels only (no health claims). Well-known test
 * abbreviations (CBC, LFT) stay Latin, as they appear on printed lab reports.
 */
import type { PanelKey } from "@/content/parameters/types";

export interface LangAccordionLabels {
  /** "Expand all" / "Collapse all" control. */
  expandAll: string;
  collapseAll: string;
  /** Per-panel count line — `{n}` is replaced with the number. */
  countOne: string;
  countMany: string;
}

export const LANG_ACCORDION_LABELS: Record<string, LangAccordionLabels> = {
  hi: { expandAll: "सभी खोलें", collapseAll: "सभी बंद करें", countOne: "{n} पैरामीटर", countMany: "{n} पैरामीटर" },
  te: { expandAll: "అన్నీ తెరవండి", collapseAll: "అన్నీ మూసివేయండి", countOne: "{n} పరామితి", countMany: "{n} పరామితులు" },
  kn: { expandAll: "ಎಲ್ಲವನ್ನೂ ತೆರೆಯಿರಿ", collapseAll: "ಎಲ್ಲವನ್ನೂ ಮುಚ್ಚಿ", countOne: "{n} ಅಂಶ", countMany: "{n} ಅಂಶಗಳು" },
  ml: { expandAll: "എല്ലാം തുറക്കുക", collapseAll: "എല്ലാം അടയ്ക്കുക", countOne: "{n} ഘടകം", countMany: "{n} ഘടകങ്ങൾ" },
  ta: { expandAll: "அனைத்தையும் திற", collapseAll: "அனைத்தையும் மூடு", countOne: "{n} அளவுரு", countMany: "{n} அளவுருக்கள்" },
  es: { expandAll: "Abrir todo", collapseAll: "Cerrar todo", countOne: "{n} parámetro", countMany: "{n} parámetros" },
  pt: { expandAll: "Abrir tudo", collapseAll: "Fechar tudo", countOne: "{n} parâmetro", countMany: "{n} parâmetros" },
  bn: { expandAll: "সব খুলুন", collapseAll: "সব বন্ধ করুন", countOne: "{n}টি প্যারামিটার", countMany: "{n}টি প্যারামিটার" },
  ar: { expandAll: "فتح الكل", collapseAll: "إغلاق الكل", countOne: "{n} مؤشر", countMany: "{n} مؤشرات" },
};

export const LANG_PANEL_NAMES: Record<string, Record<PanelKey, string>> = {
  hi: {
    cbc: "पूर्ण रक्त गणना (CBC)", lipid: "लिपिड प्रोफ़ाइल", liver: "लिवर फ़ंक्शन", kidney: "किडनी फ़ंक्शन",
    thyroid: "थायरॉइड", diabetes: "डायबिटीज़ (शुगर)", vitamins: "विटामिन", minerals: "खनिज",
    electrolytes: "इलेक्ट्रोलाइट्स", iron: "आयरन जाँच", cardiac: "हृदय मार्कर", inflammation: "सूजन (इन्फ्लेमेशन)",
    urine: "पेशाब जाँच", hormones: "हार्मोन", tumour: "ट्यूमर मार्कर", coagulation: "रक्त जमाव (कोएगुलेशन)",
  },
  te: {
    cbc: "పూర్తి రక్త గణన (CBC)", lipid: "లిపిడ్ ప్రొఫైల్", liver: "కాలేయ పనితీరు", kidney: "మూత్రపిండాల పనితీరు",
    thyroid: "థైరాయిడ్", diabetes: "మధుమేహం (షుగర్)", vitamins: "విటమిన్లు", minerals: "ఖనిజాలు",
    electrolytes: "ఎలక్ట్రోలైట్లు", iron: "ఐరన్ పరీక్షలు", cardiac: "గుండె మార్కర్లు", inflammation: "వాపు (ఇన్ఫ్లమేషన్)",
    urine: "మూత్ర పరీక్ష", hormones: "హార్మోన్లు", tumour: "ట్యూమర్ మార్కర్లు", coagulation: "రక్తం గడ్డకట్టడం",
  },
  kn: {
    cbc: "ಸಂಪೂರ್ಣ ರಕ್ತ ಎಣಿಕೆ (CBC)", lipid: "ಲಿಪಿಡ್ ಪ್ರೊಫೈಲ್", liver: "ಯಕೃತ್ತಿನ ಕಾರ್ಯ", kidney: "ಮೂತ್ರಪಿಂಡದ ಕಾರ್ಯ",
    thyroid: "ಥೈರಾಯ್ಡ್", diabetes: "ಮಧುಮೇಹ (ಶುಗರ್)", vitamins: "ಜೀವಸತ್ವಗಳು", minerals: "ಖನಿಜಗಳು",
    electrolytes: "ಎಲೆಕ್ಟ್ರೋಲೈಟ್‌ಗಳು", iron: "ಕಬ್ಬಿಣದ ಪರೀಕ್ಷೆಗಳು", cardiac: "ಹೃದಯ ಮಾರ್ಕರ್‌ಗಳು", inflammation: "ಉರಿಯೂತ",
    urine: "ಮೂತ್ರ ಪರೀಕ್ಷೆ", hormones: "ಹಾರ್ಮೋನುಗಳು", tumour: "ಗಡ್ಡೆ ಮಾರ್ಕರ್‌ಗಳು", coagulation: "ರಕ್ತ ಹೆಪ್ಪುಗಟ್ಟುವಿಕೆ",
  },
  ml: {
    cbc: "സമ്പൂർണ്ണ രക്ത കൗണ്ട് (CBC)", lipid: "ലിപിഡ് പ്രൊഫൈൽ", liver: "കരൾ പ്രവർത്തനം", kidney: "വൃക്ക പ്രവർത്തനം",
    thyroid: "തൈറോയ്ഡ്", diabetes: "പ്രമേഹം (ഷുഗർ)", vitamins: "വിറ്റാമിനുകൾ", minerals: "ധാതുക്കൾ",
    electrolytes: "ഇലക്ട്രോലൈറ്റുകൾ", iron: "ഇരുമ്പ് പരിശോധനകൾ", cardiac: "ഹൃദയ മാർക്കറുകൾ", inflammation: "വീക്കം (ഇൻഫ്ലമേഷൻ)",
    urine: "മൂത്ര പരിശോധന", hormones: "ഹോർമോണുകൾ", tumour: "ട്യൂമർ മാർക്കറുകൾ", coagulation: "രക്തം കട്ടപിടിക്കൽ",
  },
  ta: {
    cbc: "முழு இரத்த எண்ணிக்கை (CBC)", lipid: "லிப்பிட் விவரம்", liver: "கல்லீரல் செயல்பாடு", kidney: "சிறுநீரக செயல்பாடு",
    thyroid: "தைராய்டு", diabetes: "நீரிழிவு (சர்க்கரை)", vitamins: "வைட்டமின்கள்", minerals: "தாதுக்கள்",
    electrolytes: "எலக்ட்ரோலைட்டுகள்", iron: "இரும்புச்சத்து பரிசோதனைகள்", cardiac: "இதய குறிப்பான்கள்", inflammation: "அழற்சி",
    urine: "சிறுநீர் பரிசோதனை", hormones: "ஹார்மோன்கள்", tumour: "கட்டி குறிப்பான்கள்", coagulation: "இரத்த உறைதல்",
  },
  es: {
    cbc: "Hemograma completo (CBC)", lipid: "Perfil lipídico", liver: "Función hepática", kidney: "Función renal",
    thyroid: "Tiroides", diabetes: "Diabetes (glucosa)", vitamins: "Vitaminas", minerals: "Minerales",
    electrolytes: "Electrolitos", iron: "Estudios de hierro", cardiac: "Marcadores cardíacos", inflammation: "Inflamación",
    urine: "Análisis de orina", hormones: "Hormonas", tumour: "Marcadores tumorales", coagulation: "Coagulación",
  },
  pt: {
    cbc: "Hemograma completo (CBC)", lipid: "Perfil lipídico", liver: "Função hepática", kidney: "Função renal",
    thyroid: "Tireoide", diabetes: "Diabetes (glicose)", vitamins: "Vitaminas", minerals: "Minerais",
    electrolytes: "Eletrólitos", iron: "Exames de ferro", cardiac: "Marcadores cardíacos", inflammation: "Inflamação",
    urine: "Exame de urina", hormones: "Hormônios", tumour: "Marcadores tumorais", coagulation: "Coagulação",
  },
  bn: {
    cbc: "সম্পূর্ণ রক্ত গণনা (CBC)", lipid: "লিপিড প্রোফাইল", liver: "লিভারের কার্যকারিতা", kidney: "কিডনির কার্যকারিতা",
    thyroid: "থাইরয়েড", diabetes: "ডায়াবেটিস (সুগার)", vitamins: "ভিটামিন", minerals: "খনিজ",
    electrolytes: "ইলেক্ট্রোলাইট", iron: "আয়রন পরীক্ষা", cardiac: "হৃদ্‌যন্ত্রের মার্কার", inflammation: "প্রদাহ",
    urine: "প্রস্রাব পরীক্ষা", hormones: "হরমোন", tumour: "টিউমার মার্কার", coagulation: "রক্ত জমাট বাঁধা",
  },
  ar: {
    cbc: "تعداد الدم الكامل (CBC)", lipid: "صورة الدهون", liver: "وظائف الكبد", kidney: "وظائف الكلى",
    thyroid: "الغدة الدرقية", diabetes: "السكري (الغلوكوز)", vitamins: "الفيتامينات", minerals: "المعادن",
    electrolytes: "الأملاح (الشوارد)", iron: "فحوصات الحديد", cardiac: "مؤشرات القلب", inflammation: "الالتهاب",
    urine: "تحليل البول", hormones: "الهرمونات", tumour: "مؤشرات الأورام", coagulation: "تخثر الدم",
  },
};

/** Fill the `{n}` placeholder of a count label. */
export function formatPanelCount(labels: LangAccordionLabels, n: number): string {
  return (n === 1 ? labels.countOne : labels.countMany).replace("{n}", String(n));
}

/** English /parameters panel display order (mirrors PANELS in parameters/types). */
export const PANEL_ORDER: PanelKey[] = [
  "cbc", "lipid", "liver", "kidney", "thyroid", "diabetes", "vitamins", "minerals",
  "electrolytes", "iron", "cardiac", "inflammation", "urine", "hormones", "tumour", "coagulation",
];
