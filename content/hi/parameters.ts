/**
 * content/hi/parameters.ts — Hindi (Devanagari) parameter pages (GROWTH Tasks 6-7).
 * AUTO-ASSEMBLED by scripts/assemble-hindi.ts from reviewed Gemini output. Simple,
 * conversational Hindi; English test names kept as users search them; every numeric
 * range is the fixed, already-cited fact from the English page (never model output).
 * No health claim, no diagnosis language, no medicine/dose — enforced by
 * tests/growth-hindi.test.ts.
 */
import type { HindiParameterPage } from "@/content/hi/types";

export const HINDI_PARAMETERS: HindiParameterPage[] = [
  {
    slug: "hemoglobin",
    enSlug: "hemoglobin",
    testName: "Haemoglobin",
    h1: "हीमोग्लोबिन क्या होता है?",
    metaDescription: "जानिए Haemoglobin टेस्ट क्या है, इसकी सामान्य रेंज और रिपोर्ट में कम या ज्यादा स्तर का क्या मतलब हो सकता है। आसान भाषा में समझें।",
    intro: "Haemoglobin टेस्ट आपके खून में लाल रक्त कोशिकाओं में मौजूद एक खास प्रोटीन की मात्रा को मापता है। यह प्रोटीन फेफड़ों से शरीर के बाकी हिस्सों तक ऑक्सीजन पहुंचाने का जरूरी काम करता है। इस जांच के जरिए डॉक्टर आपके खून और सामान्य सेहत की स्थिति को समझ पाते हैं।",
    whatItMeasures: "यह जांच खून में ऑक्सीजन का प्रवाह करने वाले Haemoglobin के स्तर को मापती है। वयस्कों के लिए इसकी मानक सीमा Men: 13.0–17.0 g/dL; Women: 12.0–15.0 g/dL [ICMR-NIN, 2020] मानी जाती है। यह स्तर व्यक्ति की उम्र, लिंग और शारीरिक अवस्था के अनुसार भिन्न हो सकता है।",
    rangeFact: "Men: 13.0–17.0 g/dL; Women: 12.0–15.0 g/dL [ICMR-NIN, 2020]",
    citation: "[ICMR-NIN, 2020]",
    lowMeans: "यदि जांच में Haemoglobin का स्तर सामान्य से कम आता है, तो डॉक्टर इसे एनीमिया की संभावना से जोड़कर देख सकते हैं। इसके संभावित कारणों में शरीर में आयरन या जरूरी विटामिन की कमी, या किसी प्रकार का रक्तस्राव शामिल हो सकता है, जिस पर डॉक्टर आगे की जांच के दौरान विचार करते हैं।",
    highMeans: "Haemoglobin का स्तर सामान्य से अधिक होने पर डॉक्टर शरीर में पानी की कमी (डिहाइड्रेशन) या फेफड़ों से जुड़ी कुछ स्थितियों पर विचार कर सकते हैं। इसके अलावा, अत्यधिक ऊंचाई पर रहने वाले लोगों या धूम्रपान करने वालों में भी डॉक्टर इस स्तर को सामान्य से अधिक पा सकते हैं।",
    foodsNote: "पोषण विज्ञान के अनुसार, हरी पत्तेदार सब्जियां, दालें और गुड़ ऐसे खाद्य पदार्थ हैं जो शरीर को प्राकृतिक रूप से आयरन प्रदान करते हैं। आयरन वह अनिवार्य तत्व है जिसकी शरीर को Haemoglobin का निर्माण करने के लिए आवश्यकता होती है।",
    foodHubSlug: "iron-rich-foods",
    faqs: [
      { q: "Haemoglobin क्या होता है?", a: "Haemoglobin लाल रक्त कोशिकाओं में पाया जाने वाला एक महत्वपूर्ण प्रोटीन है, जिसमें आयरन होता है। इसका मुख्य कार्य फेफड़ों से ऑक्सीजन लेकर उसे शरीर के सभी अंगों तक पहुंचाना है।" },
      { q: "Haemoglobin कम होने के क्या कारण हो सकते हैं?", a: "डॉक्टर कम स्तर के पीछे शरीर में आयरन या विटामिन B12 की कमी, रक्त की हानि, या लाल रक्त कोशिकाओं के कम बनने जैसे कारणों पर विचार करते हैं।" },
      { q: "Haemoglobin के स्तर को संतुलित रखने के क्या उपाय हैं?", a: "चिकित्सक आमतौर पर आयरन और आवश्यक पोषक तत्वों से भरपूर संतुलित आहार को महत्वपूर्ण मानते हैं। किसी भी विशेष बदलाव या सप्लीमेंट के लिए डॉक्टर चिकित्सकीय परामर्श के आधार पर ही सलाह देते हैं।" },
      { q: "Haemoglobin की सामान्य रेंज क्या होती है?", a: "मानक दिशानिर्देशों के अनुसार वयस्कों के लिए सामान्य संदर्भ सीमा Men: 13.0–17.0 g/dL; Women: 12.0–15.0 g/dL [ICMR-NIN, 2020] है।" },
      { q: "क्या डिहाइड्रेशन की वजह से Haemoglobin अधिक आ सकता है?", a: "हाँ, शरीर में तरल की कमी होने पर खून में प्लाज्मा की मात्रा घट जाती है, जिससे परीक्षण में Haemoglobin का स्तर अस्थायी रूप से अधिक दिख सकता है।" },
    ],
    lastReviewed: "2026-09-06",
  },
];

export function getHindiParameter(slug: string): HindiParameterPage | null {
  return HINDI_PARAMETERS.find((p) => p.slug === slug) ?? null;
}
