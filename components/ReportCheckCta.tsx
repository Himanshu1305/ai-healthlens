/**
 * ReportCheckCta — the early "check your own report free" box on pages people
 * land on from search (parameters, native-language pages, understand guides,
 * foods, patterns, blog/learn). It sits near the top, after the first answer,
 * so a reader who came for "MCHC meaning in Tamil" sees the next step before
 * they leave. The existing bottom CTAs stay.
 *
 * Claims are only what is true today: photo or PDF upload, plain-language
 * explanation of every value, under a minute (live test: 29 s for 24 tests),
 * 1 report free every month (lib/entitlements.ts free), and results in
 * the 10 languages the results page supports (locales/*.json).
 */
import Link from "next/link";

export const CTA_COPY: Record<
  string,
  { title: string; body: string; button: string; langs: string }
> = {
  en: {
    title: "Got your own blood test report?",
    body: "Upload a photo or PDF and see every value explained in plain words, in under a minute. 1 report free every month.",
    button: "Check my report free →",
    langs:
      "Also in Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Spanish, Portuguese and Arabic.",
  },
  hi: {
    title: "आपकी अपनी रिपोर्ट है?",
    body: "रिपोर्ट की फोटो या PDF डालें। हर वैल्यू आसान शब्दों में समझें, एक मिनट से कम में। हर महीने 1 रिपोर्ट फ्री।",
    button: "मेरी रिपोर्ट फ्री में चेक करें →",
    langs: "समझाइश हिंदी में भी मिलती है।",
  },
  te: {
    title: "మీ రిపోర్ట్ మీ దగ్గర ఉందా?",
    body: "రిపోర్ట్ ఫోటో లేదా PDF పెట్టండి. ప్రతి విలువ సులభమైన మాటల్లో, ఒక నిమిషంలోపే. ప్రతి నెల 1 రిపోర్ట్ ఉచితం.",
    button: "నా రిపోర్ట్ ఉచితంగా చూడండి →",
    langs: "తెలుగులో కూడా వివరిస్తాం.",
  },
  ta: {
    title: "உங்கள் ரிப்போர்ட் கையில் இருக்கிறதா?",
    body: "ரிப்போர்ட்டின் போட்டோ அல்லது PDF-ஐப் போடுங்கள். ஒவ்வொரு அளவும் எளிய வார்த்தைகளில், ஒரு நிமிடத்துக்குள். ஒவ்வொரு மாதமும் 1 ரிப்போர்ட் இலவசம்.",
    button: "என் ரிப்போர்ட்டை இலவசமாகப் பாருங்கள் →",
    langs: "தமிழிலும் விளக்கம் கிடைக்கும்.",
  },
  kn: {
    title: "ನಿಮ್ಮ ರಿಪೋರ್ಟ್ ಕೈಯಲ್ಲಿದೆಯಾ?",
    body: "ರಿಪೋರ್ಟ್‌ನ ಫೋಟೋ ಅಥವಾ PDF ಹಾಕಿ. ಪ್ರತಿ ಸಂಖ್ಯೆಯೂ ಸುಲಭ ಮಾತಿನಲ್ಲಿ, ಒಂದು ನಿಮಿಷದೊಳಗೆ. ಪ್ರತಿ ತಿಂಗಳು 1 ರಿಪೋರ್ಟ್ ಉಚಿತ.",
    button: "ನನ್ನ ರಿಪೋರ್ಟ್ ಉಚಿತವಾಗಿ ನೋಡಿ →",
    langs: "ಕನ್ನಡದಲ್ಲೂ ವಿವರಿಸುತ್ತೇವೆ.",
  },
  ml: {
    title: "നിങ്ങളുടെ റിപ്പോർട്ട് കയ്യിലുണ്ടോ?",
    body: "റിപ്പോർട്ടിന്റെ ഫോട്ടോ അല്ലെങ്കിൽ PDF ഇടൂ. ഓരോ നമ്പറും ലളിതമായ വാക്കുകളിൽ, ഒരു മിനിറ്റിനുള്ളിൽ. എല്ലാ മാസവും 1 റിപ്പോർട്ട് സൗജന്യം.",
    button: "എന്റെ റിപ്പോർട്ട് സൗജന്യമായി നോക്കൂ →",
    langs: "മലയാളത്തിലും വിശദീകരിക്കും.",
  },
  bn: {
    title: "আপনার রিপোর্ট হাতে আছে?",
    body: "রিপোর্টের ছবি বা PDF দিন। প্রতিটি সংখ্যা সহজ কথায়, এক মিনিটের মধ্যে। প্রতি মাসে ১টি রিপোর্ট ফ্রি।",
    button: "আমার রিপোর্ট ফ্রিতে দেখুন →",
    langs: "বাংলাতেও বুঝিয়ে দিই।",
  },
  es: {
    title: "¿Tienes tu propio informe de análisis?",
    body: "Sube una foto o PDF y entiende cada valor en palabras sencillas, en menos de un minuto. 1 informe gratis cada mes.",
    button: "Revisar mi informe gratis →",
    langs: "También te lo explicamos en español.",
  },
  pt: {
    title: "Tem o resultado do seu exame?",
    body: "Envie uma foto ou PDF e entenda cada valor em palavras simples, em menos de um minuto. 1 exame grátis por mês.",
    button: "Ver meu exame grátis →",
    langs: "Também explicamos em português.",
  },
  ar: {
    title: "هل لديك تقرير تحاليلك؟",
    body: "ارفع صورة أو ملف PDF وافهم كل قيمة بكلمات بسيطة، في أقل من دقيقة. تقرير واحد مجانًا كل شهر.",
    button: "افحص تقريري مجانًا ←",
    langs: "نشرح لك بالعربية أيضًا.",
  },
};

export function ReportCheckCta({
  lang = "en",
  source,
  title,
}: {
  lang?: string;
  source: string;
  title?: string;
}) {
  const c = CTA_COPY[lang] ?? CTA_COPY.en;
  return (
    <div className="py-4">
      <aside
        className="space-y-3 rounded-xl border border-brand/30 bg-brand/5 p-5"
        data-testid="report-check-cta"
        data-source={source}
        dir={lang === "ar" ? "rtl" : undefined}
      >
        <p className="font-serif text-lg font-semibold text-ink">
          {title ?? c.title}
        </p>
        <p className="leading-relaxed text-ink">{c.body}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            href="/signup?next=%2Fupload"
            className="inline-flex rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95"
            data-testid="report-check-cta-button"
          >
            {c.button}
          </Link>
          <span className="text-sm text-muted">{c.langs}</span>
        </div>
      </aside>
    </div>
  );
}
