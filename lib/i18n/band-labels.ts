/**
 * lib/i18n/band-labels.ts — Dec 2026. The published-scale band names on result
 * cards (content/parameters/value-bands.ts: ADA, KDIGO, NCEP …) in the reader's
 * language, written in everyday words. Only OUR authored scale is relabelled;
 * bands a lab printed on the report keep the lab's own words.
 *
 * Every English label in VALUE_BANDS must have an entry in every language
 * (tests/band-labels-i18n.test.ts). A label missing here falls back to English.
 */

type Lang = "hi" | "bn" | "te" | "ta" | "kn" | "ml" | "es" | "pt" | "ar";

/** English label → [hi, bn, te, ta, kn, ml, es, pt, ar] */
const ROWS: Record<string, [string, string, string, string, string, string, string, string, string]> = {
  "Within the usual range": ["आम रेंज में", "সাধারণ রেঞ্জের মধ্যে", "సాధారణ రేంజ్‌లో", "வழக்கமான ரேஞ்சில்", "ಸಾಮಾನ್ಯ ರೇಂಜ್‌ನಲ್ಲಿ", "സാധാരണ റേഞ്ചിൽ", "Dentro del rango habitual", "Dentro da faixa habitual", "ضمن المعدل المعتاد"],
  "High": ["ज़्यादा", "বেশি", "ఎక్కువ", "அதிகம்", "ಹೆಚ್ಚು", "കൂടുതൽ", "Alto", "Alto", "مرتفع"],
  "Borderline high": ["सीमा पर ज़्यादा", "সীমার কাছে বেশি", "బార్డర్‌లో ఎక్కువ", "எல்லையில் அதிகம்", "ಗಡಿಯಲ್ಲಿ ಹೆಚ್ಚು", "അതിരിൽ കൂടുതൽ", "Alto en el límite", "Alto no limite", "مرتفع على الحد"],
  "Very high": ["बहुत ज़्यादा", "খুব বেশি", "చాలా ఎక్కువ", "மிக அதிகம்", "ತುಂಬಾ ಹೆಚ್ಚು", "വളരെ കൂടുതൽ", "Muy alto", "Muito alto", "مرتفع جدًا"],
  "Severe low (severe anaemia)": ["बहुत कम (खून की भारी कमी)", "খুব কম (রক্ত খুব কম)", "చాలా తక్కువ (రక్తం బాగా తక్కువ)", "மிகக் குறைவு (ரத்தம் மிகக் குறைவு)", "ತುಂಬಾ ಕಡಿಮೆ (ರಕ್ತ ತುಂಬಾ ಕಡಿಮೆ)", "വളരെ കുറവ് (രക്തം വളരെ കുറവ്)", "Muy bajo (anemia fuerte)", "Muito baixo (anemia forte)", "منخفض جدًا (فقر دم شديد)"],
  "Protective": ["बचाव करने वाला", "সুরক্ষা দেয়", "రక్షణ ఇచ్చే స్థాయి", "பாதுகாப்பு தரும் அளவு", "ರಕ್ಷಣೆ ನೀಡುವ ಮಟ್ಟ", "സംരക്ഷണം നൽകുന്ന നില", "Protector", "Protetor", "واقٍ"],
  "Moderate low": ["मध्यम कमी", "মাঝারি কম", "మధ్యస్థంగా తక్కువ", "நடுத்தரக் குறைவு", "ಮಧ್ಯಮ ಕಡಿಮೆ", "മിതമായ കുറവ്", "Bajo moderado", "Baixo moderado", "انخفاض متوسط"],
  "Mild low": ["हल्की कमी", "একটু কম", "కొంచెం తక్కువ", "சிறிது குறைவு", "ಸ್ವಲ್ಪ ಕಡಿಮೆ", "അല്പം കുറവ്", "Un poco bajo", "Um pouco baixo", "انخفاض بسيط"],
  "Low (less protective)": ["कम (कम बचाव)", "কম (সুরক্ষা কম)", "తక్కువ (రక్షణ తక్కువ)", "குறைவு (பாதுகாப்பு குறைவு)", "ಕಡಿಮೆ (ರಕ್ಷಣೆ ಕಡಿಮೆ)", "കുറവ് (സംരക്ഷണം കുറവ്)", "Bajo (protege menos)", "Baixo (protege menos)", "منخفض (حماية أقل)"],
  "Diabetes range": ["डायबिटीज़ रेंज", "ডায়াবেটিস রেঞ্জ", "డయాబెటిస్ రేంజ్", "டயபடீஸ் ரேஞ்ச்", "ಡಯಾಬಿಟಿಸ್ ರೇಂಜ್", "ഡയബറ്റിസ് റേഞ്ച്", "Rango de diabetes", "Faixa de diabetes", "نطاق السكري"],
  "Acceptable": ["ठीक है", "চলবে", "పర్వాలేదు", "பரவாயில்லை", "ಪರವಾಗಿಲ್ಲ", "കുഴപ്പമില്ല", "Aceptable", "Aceitável", "مقبول"],
  "Sufficiency": ["काफ़ी मात्रा", "যথেষ্ট", "సరిపడా", "போதுமான அளவு", "ಸಾಕಷ್ಟು", "ആവശ്യത്തിന്", "Suficiente", "Suficiente", "كافٍ"],
  "Severely reduced (G4)": ["बहुत घटा हुआ (G4)", "অনেকটা কমে গেছে (G4)", "బాగా తగ్గింది (G4)", "மிகவும் குறைந்துள்ளது (G4)", "ತುಂಬಾ ಕಡಿಮೆಯಾಗಿದೆ (G4)", "വളരെ കുറഞ്ഞു (G4)", "Muy reducido (G4)", "Muito reduzido (G4)", "منخفض كثيرًا (G4)"],
  "Prediabetes range": ["प्रीडायबिटीज़ रेंज", "প্রিডায়াবেটিস রেঞ্জ", "ప్రీడయాబెటిస్ రేంజ్", "ப்ரீடயபடீஸ் ரேஞ்ச்", "ಪ್ರಿಡಯಾಬಿಟಿಸ್ ರೇಂಜ್", "പ്രീഡയബറ്റിസ് റേഞ്ച്", "Rango de prediabetes", "Faixa de pré-diabetes", "نطاق ما قبل السكري"],
  "Prediabetes range (impaired fasting glucose)": ["प्रीडायबिटीज़ रेंज (खाली पेट शुगर थोड़ी ज़्यादा)", "প্রিডায়াবেটিস রেঞ্জ (খালি পেটে সুগার একটু বেশি)", "ప్రీడయాబెటిస్ రేంజ్ (పరగడుపు షుగర్ కొంచెం ఎక్కువ)", "ப்ரீடயபடீஸ் ரேஞ்ச் (வெறும் வயிற்று சுகர் சற்று அதிகம்)", "ಪ್ರಿಡಯಾಬಿಟಿಸ್ ರೇಂಜ್ (ಖಾಲಿ ಹೊಟ್ಟೆ ಶುಗರ್ ಸ್ವಲ್ಪ ಹೆಚ್ಚು)", "പ്രീഡയബറ്റിസ് റേഞ്ച് (വെറും വയറ്റിലെ ഷുഗർ അല്പം കൂടുതൽ)", "Rango de prediabetes (azúcar en ayunas algo alta)", "Faixa de pré-diabetes (açúcar em jejum um pouco alto)", "نطاق ما قبل السكري (سكر الصيام مرتفع قليلًا)"],
  "Optimal": ["सबसे अच्छा", "সবচেয়ে ভালো", "చాలా మంచిది", "மிகச் சிறந்தது", "ತುಂಬಾ ಒಳ್ಳೆಯದು", "ഏറ്റവും നല്ലത്", "Óptimo", "Ótimo", "مثالي"],
  "Normal": ["नॉर्मल", "নরমাল", "నార్మల్", "நார்மல்", "ನಾರ್ಮಲ್", "നോർമൽ", "Normal", "Normal", "طبيعي"],
  "Normal or high (G1)": ["नॉर्मल या ज़्यादा (G1)", "নরমাল বা বেশি (G1)", "నార్మల్ లేదా ఎక్కువ (G1)", "நார்மல் அல்லது அதிகம் (G1)", "ನಾರ್ಮಲ್ ಅಥವಾ ಹೆಚ್ಚು (G1)", "നോർമൽ അല്ലെങ്കിൽ കൂടുതൽ (G1)", "Normal o alto (G1)", "Normal ou alto (G1)", "طبيعي أو مرتفع (G1)"],
  "Normal fasting range": ["खाली पेट की नॉर्मल रेंज", "খালি পেটের নরমাল রেঞ্জ", "పరగడుపు నార్మల్ రేంజ్", "வெறும் வயிற்று நார்மல் ரேஞ்ச்", "ಖಾಲಿ ಹೊಟ್ಟೆ ನಾರ್ಮಲ್ ರೇಂಜ್", "വെറും വയറ്റിലെ നോർമൽ റേഞ്ച്", "Rango normal en ayunas", "Faixa normal em jejum", "النطاق الطبيعي للصيام"],
  "Near optimal": ["लगभग सबसे अच्छा", "প্রায় সবচেয়ে ভালো", "దాదాపు చాలా మంచిది", "கிட்டத்தட்ட மிகச் சிறந்தது", "ಬಹುತೇಕ ತುಂಬಾ ಒಳ್ಳೆಯದು", "ഏകദേശം ഏറ്റവും നല്ലത്", "Casi óptimo", "Quase ótimo", "قريب من المثالي"],
  "Moderate–severe reduction (G3b)": ["मध्यम से ज़्यादा कमी (G3b)", "মাঝারি থেকে অনেকটা কম (G3b)", "మధ్యస్థం నుంచి బాగా తగ్గింది (G3b)", "நடுத்தரம் முதல் அதிகக் குறைவு (G3b)", "ಮಧ್ಯಮದಿಂದ ತುಂಬಾ ಕಡಿಮೆ (G3b)", "മിതം മുതൽ കൂടിയ കുറവ് (G3b)", "Baja de moderada a fuerte (G3b)", "Queda de moderada a forte (G3b)", "انخفاض متوسط إلى شديد (G3b)"],
  "Mild–moderate reduction (G3a)": ["हल्की से मध्यम कमी (G3a)", "একটু থেকে মাঝারি কম (G3a)", "కొంచెం నుంచి మధ్యస్థంగా తగ్గింది (G3a)", "சிறிது முதல் நடுத்தரக் குறைவு (G3a)", "ಸ್ವಲ್ಪದಿಂದ ಮಧ್ಯಮ ಕಡಿಮೆ (G3a)", "അല്പം മുതൽ മിതമായ കുറവ് (G3a)", "Baja de leve a moderada (G3a)", "Queda de leve a moderada (G3a)", "انخفاض بسيط إلى متوسط (G3a)"],
  "Mildly reduced (G2)": ["थोड़ा घटा हुआ (G2)", "একটু কমে গেছে (G2)", "కొంచెం తగ్గింది (G2)", "சிறிது குறைந்துள்ளது (G2)", "ಸ್ವಲ್ಪ ಕಡಿಮೆಯಾಗಿದೆ (G2)", "അല്പം കുറഞ്ഞു (G2)", "Un poco reducido (G2)", "Um pouco reduzido (G2)", "منخفض قليلًا (G2)"],
  "Low iron stores": ["शरीर में आयरन कम जमा", "আয়রনের জমা কম", "ఐరన్ నిల్వ తక్కువ", "அயர்ன் சேமிப்பு குறைவு", "ಐರನ್ ಸಂಗ್ರಹ ಕಡಿಮೆ", "അയൺ ശേഖരം കുറവ്", "Reservas de hierro bajas", "Estoque de ferro baixo", "مخزون الحديد منخفض"],
  "Kidney failure range (G5)": ["किडनी फेलियर रेंज (G5)", "কিডনি ফেলিওর রেঞ্জ (G5)", "కిడ్నీ ఫెయిల్యూర్ రేంజ్ (G5)", "கிட்னி ஃபெயிலியர் ரேஞ்ச் (G5)", "ಕಿಡ್ನಿ ಫೇಲ್ಯೂರ್ ರೇಂಜ್ (G5)", "കിഡ്നി ഫെയിലിയർ റേഞ്ച് (G5)", "Rango de falla de los riñones (G5)", "Faixa de falência dos rins (G5)", "نطاق فشل الكلى (G5)"],
  "Insufficiency": ["थोड़ी कमी", "একটু ঘাটতি", "కొంచెం లోపం", "சிறிது பற்றாக்குறை", "ಸ್ವಲ್ಪ ಕೊರತೆ", "ചെറിയ കുറവ്", "Insuficiente", "Insuficiente", "غير كافٍ"],
  "Desirable": ["अच्छा", "ভালো", "మంచిది", "நல்லது", "ಒಳ್ಳೆಯದು", "നല്ലത്", "Deseable", "Desejável", "مرغوب"],
  "Depleted iron stores": ["जमा आयरन लगभग खत्म", "আয়রনের জমা শেষ", "ఐరన్ నిల్వ అయిపోయింది", "அயர்ன் சேமிப்பு தீர்ந்துவிட்டது", "ಐರನ್ ಸಂಗ್ರಹ ಖಾಲಿ", "അയൺ ശേഖരം തീർന്നു", "Reservas de hierro agotadas", "Estoque de ferro esgotado", "مخزون الحديد نفد"],
  "Deficiency": ["कमी", "ঘাটতি", "లోపం", "பற்றாக்குறை", "ಕೊರತೆ", "വേണ്ടത്ര ഇല്ല", "Falta", "Falta", "نقص"],
  "Below the prediabetes range": ["प्रीडायबिटीज़ से नीचे", "প্রিডায়াবেটিসের নিচে", "ప్రీడయాబెటిస్ కంటే తక్కువ", "ப்ரீடயபடீஸுக்குக் கீழே", "ಪ್ರಿಡಯಾಬಿಟಿಸ್‌ಗಿಂತ ಕಡಿಮೆ", "പ്രീഡയബറ്റിസിന് താഴെ", "Por debajo del rango de prediabetes", "Abaixo da faixa de pré-diabetes", "أقل من نطاق ما قبل السكري"],
  // 30 Dec 2026 — common band names LABS print (bb356e77 beta feedback: "High
  // risk / Low risk" stayed English in a Hindi report). Matched case-insensitively.
  "High risk": ["ज़्यादा रिस्क", "বেশি ঝুঁকি", "ఎక్కువ రిస్క్", "அதிக ரிஸ்க்", "ಹೆಚ್ಚು ರಿಸ್ಕ್", "കൂടിയ റിസ്ക്", "Riesgo alto", "Risco alto", "خطر مرتفع"],
  "Low risk": ["कम रिस्क", "কম ঝুঁকি", "తక్కువ రిస్క్", "குறைந்த ரிஸ்க்", "ಕಡಿಮೆ ರಿಸ್ಕ್", "കുറഞ്ഞ റിസ്ക്", "Riesgo bajo", "Risco baixo", "خطر منخفض"],
  "Average risk": ["औसत रिस्क", "মাঝামাঝি ঝুঁকি", "సగటు రిస్క్", "சராசரி ரிஸ்க்", "ಸರಾಸರಿ ರಿಸ್ಕ್", "ശരാശരി റിസ്ക്", "Riesgo medio", "Risco médio", "خطر متوسط"],
  "Moderate risk": ["मध्यम रिस्क", "মাঝারি ঝুঁকি", "మధ్యస్థ రిస్క్", "நடுத்தர ரிஸ்க்", "ಮಧ್ಯಮ ರಿಸ್ಕ್", "മിതമായ റിസ്ക്", "Riesgo moderado", "Risco moderado", "خطر معتدل"],
  "Above desirable": ["अच्छे से थोड़ा ऊपर", "ভালোর চেয়ে একটু বেশি", "మంచిదానికంటే కొంచెం ఎక్కువ", "நல்ல அளவை விடச் சற்று அதிகம்", "ಒಳ್ಳೆಯದಕ್ಕಿಂತ ಸ್ವಲ್ಪ ಹೆಚ್ಚು", "നല്ലതിനേക്കാൾ അല്പം കൂടുതൽ", "Por encima de lo deseable", "Acima do desejável", "أعلى من المرغوب"],
  "Borderline": ["सीमा पर", "সীমার কাছে", "బార్డర్‌లో", "எல்லையில்", "ಗಡಿಯಲ್ಲಿ", "അതിരിൽ", "En el límite", "No limite", "على الحد"],
  "Low (desirable)": ["कम (अच्छा)", "কম (ভালো)", "తక్కువ (మంచిది)", "குறைவு (நல்லது)", "ಕಡಿಮೆ (ಒಳ್ಳೆಯದು)", "കുറവ് (നല്ലത്)", "Bajo (deseable)", "Baixo (desejável)", "منخفض (مرغوب)"],
  "Moderate (borderline)": ["मध्यम (सीमा पर)", "মাঝারি (সীমার কাছে)", "మధ్యస్థం (బార్డర్‌లో)", "நடுத்தரம் (எல்லையில்)", "ಮಧ್ಯಮ (ಗಡಿಯಲ್ಲಿ)", "മിതം (അതിരിൽ)", "Moderado (en el límite)", "Moderado (no limite)", "متوسط (على الحد)"],
  "Toxicity possible": ["ज़्यादा होने से नुकसान हो सकता है", "বেশি হলে ক্ষতি হতে পারে", "ఎక్కువైతే హాని కావచ్చు", "அதிகமானால் தீங்கு ஆகலாம்", "ಹೆಚ್ಚಾದರೆ ಹಾನಿ ಆಗಬಹುದು", "കൂടിയാൽ ദോഷം വരാം", "Puede ser tóxico", "Pode ser tóxico", "قد يكون ضارًا"],
  "Healthy individuals": ["सेहतमंद लोग", "সুস্থ মানুষ", "ఆరోగ్యంగా ఉన్నవాళ్లు", "ஆரோக்கியமானவர்கள்", "ಆರೋಗ್ಯವಂತರು", "ആരോഗ്യമുള്ളവർ", "Personas sanas", "Pessoas saudáveis", "الأشخاص الأصحاء"],
  "Low": ["कम", "কম", "తక్కువ", "குறைவு", "ಕಡಿಮೆ", "കുറവ്", "Bajo", "Baixo", "منخفض"],
  "Elevated": ["बढ़ा हुआ", "বাড়তি", "పెరిగింది", "உயர்ந்துள்ளது", "ಏರಿದೆ", "കൂടിയിട്ടുണ്ട്", "Elevado", "Elevado", "مرتفع"],
  "Prediabetes": ["प्रीडायबिटीज़", "প্রিডায়াবেটিস", "ప్రీడయాబెటిస్", "ப்ரீடயபடீஸ்", "ಪ್ರಿಡಯಾಬಿಟಿಸ್", "പ്രീഡയബറ്റിസ്", "Prediabetes", "Pré-diabetes", "ما قبل السكري"],
  "Diabetes": ["डायबिटीज़", "ডায়াবেটিস", "డయాబెటిస్", "டயபடீஸ்", "ಡಯಾಬಿಟಿಸ್", "ഡയബറ്റിസ്", "Diabetes", "Diabetes", "السكري"],
  "Non-diabetic": ["डायबिटीज़ नहीं", "ডায়াবেটিস নয়", "డయాబెటిస్ లేదు", "டயபடீஸ் இல்லை", "ಡಯಾಬಿಟಿಸ್ ಇಲ್ಲ", "ഡയബറ്റിസ് ഇല്ല", "Sin diabetes", "Sem diabetes", "غير مصاب بالسكري"],
  "Deficient": ["कमी", "ঘাটতি", "లోపం", "பற்றாக்குறை", "ಕೊರತೆ", "വേണ്ടത്ര ഇല്ല", "Falta", "Falta", "نقص"],
  "Insufficient": ["थोड़ी कमी", "একটু ঘাটতি", "కొంచెం లోపం", "சிறிது பற்றாக்குறை", "ಸ್ವಲ್ಪ ಕೊರತೆ", "ചെറിയ കുറവ്", "Insuficiente", "Insuficiente", "غير كافٍ"],
  "Sufficient": ["काफ़ी मात्रा", "যথেষ্ট", "సరిపడా", "போதுமான அளவு", "ಸಾಕಷ್ಟು", "ആവശ്യത്തിന്", "Suficiente", "Suficiente", "كافٍ"],
};

const ORDER: Lang[] = ["hi", "bn", "te", "ta", "kn", "ml", "es", "pt", "ar"];

/** Worded bounds (lib/results/bands.ts formatBound) in each language. */
const OR_UNDER: Record<Lang, (n: string) => string> = {
  hi: (n) => `${n} या कम`,
  bn: (n) => `${n} বা কম`,
  te: (n) => `${n} లేదా తక్కువ`,
  ta: (n) => `${n} அல்லது குறைவு`,
  kn: (n) => `${n} ಅಥವಾ ಕಡಿಮೆ`,
  ml: (n) => `${n} അല്ലെങ്കിൽ കുറവ്`,
  es: (n) => `${n} o menos`,
  pt: (n) => `${n} ou menos`,
  ar: (n) => `${n} أو أقل`,
};
const OVER: Record<Lang, (n: string) => string> = {
  hi: (n) => `${n} से ज़्यादा`,
  bn: (n) => `${n}-এর বেশি`,
  te: (n) => `${n} కంటే ఎక్కువ`,
  ta: (n) => `${n}-க்கு மேல்`,
  kn: (n) => `${n}ಕ್ಕಿಂತ ಹೆಚ್ಚು`,
  ml: (n) => `${n}-ൽ കൂടുതൽ`,
  es: (n) => `más de ${n}`,
  pt: (n) => `mais de ${n}`,
  ar: (n) => `أكثر من ${n}`,
};
const AND_ABOVE: Record<Lang, (n: string) => string> = {
  hi: (n) => `${n} या ज़्यादा`,
  bn: (n) => `${n} বা তার বেশি`,
  te: (n) => `${n} లేదా ఎక్కువ`,
  ta: (n) => `${n} அல்லது அதிகம்`,
  kn: (n) => `${n} ಅಥವಾ ಹೆಚ್ಚು`,
  ml: (n) => `${n} അല്ലെങ്കിൽ കൂടുതൽ`,
  es: (n) => `${n} o más`,
  pt: (n) => `${n} ou mais`,
  ar: (n) => `${n} أو أكثر`,
};

/** "under N" in each language. */
const UNDER: Record<Lang, (n: string) => string> = {
  hi: (n) => `${n} से कम`,
  bn: (n) => `${n}-এর কম`,
  te: (n) => `${n} కంటే తక్కువ`,
  ta: (n) => `${n}-க்குக் கீழ்`,
  kn: (n) => `${n}ಕ್ಕಿಂತ ಕಡಿಮೆ`,
  ml: (n) => `${n}-ൽ താഴെ`,
  es: (n) => `menos de ${n}`,
  pt: (n) => `menos de ${n}`,
  ar: (n) => `أقل من ${n}`,
};

function isLang(l: string): l is Lang {
  return (ORDER as string[]).includes(l);
}

/** The band name in the reader's language; English (or unknown) stays as is. */
const ROWS_LC = new Map(Object.entries(ROWS).map(([k, v]) => [k.toLowerCase(), v]));

export function bandLabel(label: string, lang: string): string {
  if (!isLang(lang)) return label;
  const row = ROWS[label] ?? ROWS_LC.get(label.trim().replace(/\s+/g, " ").toLowerCase());
  return row ? row[ORDER.indexOf(lang)] : label;
}

/** The band's bound text ("under 100", "130–160", "190+") in the reader's language. */
export function bandText(text: string, lang: string): string {
  if (!isLang(lang)) return text;
  let m = /^under (\d[\d.]*)(.*)$/.exec(text);
  if (m) return UNDER[lang](m[1]) + m[2];
  if ((m = /^(\d[\d.]*) or under(.*)$/.exec(text))) return OR_UNDER[lang](m[1]) + m[2];
  if ((m = /^over (\d[\d.]*)(.*)$/.exec(text))) return OVER[lang](m[1]) + m[2];
  if ((m = /^(\d[\d.]*) and above(.*)$/.exec(text))) return AND_ABOVE[lang](m[1]) + m[2];
  return text;
}

/** Every English label this file covers (for the coverage test). */
export const BAND_LABEL_KEYS = Object.keys(ROWS);
