/**
 * content/i18n/plain-words.ts — bookish words we do not use in reader-facing
 * copy, per language. The rule: write the word people say out loud. The
 * comment after each word is what to write instead. tests/plain-words.test.ts
 * fails when one of these appears in a homepage, upload or footer string.
 */
export const AVOID_WORDS: Record<string, string[]> = {
  hi: [
    "हृदय", // दिल
    "रक्त", // खून
    "मूत्र", // पेशाब
    "शर्करा", // शुगर
    "यकृत", // लिवर
    "वृक्क", // किडनी
    "परीक्षण", // टेस्ट / जांच
    "चिकित्सक", // डॉक्टर
    "अत्यधिक", // बहुत ज़्यादा
    "उपचार", // इलाज
    "रक्त वाहिकाएं", // नसें
    "तथाकथित",
    "उपरोक्त", // ऊपर वाला
    "घनत्व",
  ],
  bn: ["হৃদযন্ত্র", "শর্করা", "যকৃৎ", "বৃক্ক", "চিকিৎসক", "পরীক্ষণ"], // হার্ট, সুগার, লিভার, কিডনি, ডাক্তার, টেস্ট
  te: ["హృదయం", "మూత్రపిండ", "కాలేయం", "చక్కెర స్థాయి", "వైద్యుడు", "విచ్ఛిన్నం"], // గుండె, కిడ్నీలు, లివర్, షుగర్, డాక్టర్
  ta: ["இரத்தம்", "சிறுநீரக", "கல்லீரல்", "மருத்துவர்", "பரிசோதனை"], // ரத்தம், கிட்னி, லிவர், டாக்டர், டெஸ்ட்
  kn: ["ಹೃದಯ", "ಮೂತ್ರಪಿಂಡ", "ಯಕೃತ್", "ವೈದ್ಯರು", "ಪರೀಕ್ಷೆ"], // ಹಾರ್ಟ್, ಕಿಡ್ನಿ, ಲಿವರ್, ಡಾಕ್ಟರ್, ಟೆಸ್ಟ್
  ml: ["ഹൃദയ", "വൃക്ക", "പഞ്ചസാരയുടെ അളവ്"], // ഹാർട്ട്, കിഡ്നി, ഷുഗർ
  es: ["glucemia", "hepático", "hepática", "renal", "renales", "eritrocitos"], // azúcar en la sangre, del hígado, de los riñones, glóbulos rojos
  pt: ["taxa glicêmica", "hepático", "hepática", "renal", "renais", "hemácias"], // açúcar no sangue, do fígado, dos rins, glóbulos vermelhos
  // Stiff, classical connectors and words; use the everyday ones.
  ar: ["علاوة على ذلك", "ومن ثم", "لا سيما", "حيثما", "إبّان", "آنف الذكر", "بيد أن", "إذ إن"],
};
