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
    "खनिज", // मिनरल
    "ग्रंथि", // ग्लैंड
    "अभिभावक", // गार्डियन
    "परिणाम", "संदर्भ सीमा", "सारांश", "विश्लेषण", "सहेज", "जीवनशैली", "शब्दावली", "पठन", "आश्वस्त", "प्रारूप", "मसौदा", "प्रणाली", "गोपनीयता", "पैरामीटर", "चिकित्सा",
  ],
  bn: ["হৃদযন্ত্র", "শর্করা", "যকৃৎ", "বৃক্ক", "চিকিৎসক", "পরীক্ষণ", "রক্তাল্পতা", "খনিজ", "গ্রন্থি", "সাম্প্রতিক", "বিনামূল্যে", "বিশ্লেষণ", "ফলাফল", "প্যারামিটার", "সারাংশ", "শব্দকোষ", "রেফারেন্স সীমা"], // হার্ট, সুগার, লিভার, কিডনি, ডাক্তার, টেস্ট, অ্যানিমিয়া, মিনারেল, গ্ল্যান্ড, কয়েকদিন আগের, ফ্রি, বোঝানো
  te: ["హృదయం", "మూత్రపిండ", "కాలేయం", "చక్కెర స్థాయి", "వైద్యుడు", "విచ్ఛిన్నం", "ఖనిజ", "గ్రంథి", "విశ్లేషి", "చట్టపర", "సంరక్షకు", "కాలక్రమ", "బీమా", "వ్యాసాలు", "పరామితి", "పరామితు", "సారాంశ", "పదకోశ"], // గుండె, కిడ్నీలు, లివర్, షుగర్, డాక్టర్
  ta: ["இரத்தம்", "சிறுநீரக", "கல்லீரல்", "மருத்துவர்", "பரிசோதனை", "இரத்த", "அறிக்கை", "அளவுரு", "பகுப்பாய்வு", "வருடாந்திர", "தாது", "சொற்களஞ்சியம்", "ஆய்வக", "வரம்ப"], // ரத்தம், கிட்னி, லிவர், டாக்டர், டெஸ்ட், ரத்தம், ரிப்போர்ட், டெஸ்ட், விளக்கம், வருஷாவருஷம், மினரல், சொற்களின் அர்த்தம்
  kn: ["ಹೃದಯ", "ಮೂತ್ರಪಿಂಡ", "ಯಕೃತ್", "ವೈದ್ಯರು", "ಪರೀಕ್ಷೆ", "ವಿಶ್ಲೇಷ", "ಕಾಲಕ್ರಮ", "ಮೌಲ್ಯ", "ವರದಿ", "ನಿಯತಾಂಕ", "ಶೇಖರ", "ಜೀವಮಾನ", "ಡಾಕ್ಟರ್‌ಗೆ ಕೇಳ", "ಮೀರಾಗೆ ಕೇಳ", "ಶ್ರೇಣಿ", "ಸಾರಾಂಶ", "ಪದಕೋಶ", "ಪ್ರಯೋಗಾಲಯ"], // ಹಾರ್ಟ್, ಕಿಡ್ನಿ, ಲಿವರ್, ಡಾಕ್ಟರ್, ಟೆಸ್ಟ್, ವಿವರಿಸಿ, ದಿನ ಕಳೆದಂತೆ, ಸಂಖ್ಯೆ, ರಿಪೋರ್ಟ್, ಟೆಸ್ಟ್, ಕೂಡಿಟ್ಟ, ಲೈಫ್‌ಟೈಮ್, ಡಾಕ್ಟರ್ ಹತ್ತಿರ ಕೇಳಿ, ಮೀರಾ ಹತ್ತಿರ ಕೇಳಿ
  ml: ["ഹൃദയ", "വൃക്ക", "പഞ്ചസാരയുടെ അളവ്", "ധാതു", "വിശകലനം", "അടിയന്തരാവസ്ഥ", "വൈദ്യോപദേശ", "ആജീവനാന്ത", "കാലക്രമേണ", "ഉൽപ്പന്ന", "പാരാമീറ്റർ", "സംഗ്രഹം", "റഫറൻസ് പരിധി", "പദാവലി"], // ഹാർട്ട്, കിഡ്നി, ഷുഗർ, മിനറൽ, പരിശോധിക്കൽ, എമർജൻസി, മെഡിക്കൽ ഉപദേശം, ലൈഫ്‌ടൈം, (say it simply), പ്രോഡക്റ്റ്
  es: ["glucemia", "hepático", "hepática", "renal", "renales", "eritrocitos", "pigmento", "tramos", "nítida", "usted", "ustedes", "parámetro", "parámetros", "glosario", "requiere"], // azúcar en la sangre, del hígado, de los riñones, glóbulos rojos, sustancia, rangos, clara
  pt: ["taxa glicêmica", "hepático", "hepática", "renal", "renais", "hemácias", "parâmetro", "parâmetros", "contate", "requer", "pigmento", "glossário", "tumorais", "de mostra", "peso a mais", "necessita"], // açúcar no sangue, do fígado, dos rins, glóbulos vermelhos, exame, fale com, precisa, substância, dicionário, de tumor, de exemplo, excesso de peso
  // Stiff, classical connectors and words; use the everyday ones.
  ar: ["علاوة على ذلك", "ومن ثم", "لا سيما", "حيثما", "إبّان", "آنف الذكر", "بيد أن", "إذ إن", "صبغة", "تضارب مصالح", "وليّه", "يُرجى", "النطاق المرجعي", "مجددًا", "استنادًا", "تعذّر", "مسرد"], // مادة، مصلحة ضدك، المسؤول عنه
};

/**
 * The short list that makes the report localizer throw a model's sentence away
 * (the reader then sees English for that field): only the truly hard medical
 * words. The longer AVOID_WORDS above still goes to the model as "never use",
 * and still applies to every string we write ourselves.
 */
export const HARD_AVOID_WORDS: Record<string, string[]> = {
  hi: ["हृदय", "रक्त", "मूत्र", "शर्करा", "यकृत", "वृक्क", "परीक्षण", "चिकित्सक", "तथाकथित", "घनत्व"],
  bn: ["হৃদযন্ত্র", "শর্করা", "যকৃৎ", "বৃক্ক", "চিকিৎসক", "পরীক্ষণ"],
  te: ["హృదయం", "మూత్రపిండ", "కాలేయం", "వైద్యుడు", "విచ్ఛిన్నం"],
  ta: ["இரத்த", "சிறுநீரக", "கல்லீரல்", "மருத்துவர்", "பரிசோதனை"],
  kn: ["ಹೃದಯ", "ಮೂತ್ರಪಿಂಡ", "ಯಕೃತ್", "ವೈದ್ಯರು"],
  ml: ["ഹൃദയം", "വൃക്ക", "പഞ്ചസാരയുടെ അളവ്"],
  es: ["glucemia", "hepático", "renal", "eritrocitos"],
  pt: ["taxa glicêmica", "hepático", "renal", "hemácias"],
  ar: AVOID_WORDS.ar,
};
