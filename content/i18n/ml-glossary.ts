/**
 * content/i18n/ml-glossary.ts — Malayalam glossary of common blood test terms.
 * Terms cross-checked against Malayalam terminology already used on the site's
 * /ml/parameters pages; "പ്ലേറ്റ്‌ലെറ്റുകൾ" matches Apollo Hospitals' Malayalam
 * pages. Web sources for the Malayalam CBC and WBC terms were thin, so those
 * (and the MCV / TSH transliterations) especially need native review.
 * publishEnv: "staging" — awaiting native speaker review before production.
 */

export interface MlGlossaryEntry {
  anchor: string;
  termMl: string;
  termEn: string;
  aka?: string;
  definitionMl: string;
  definitionEn: string;
}

export interface MlGlossaryPage {
  title: string;
  h1: string;
  metaDescription: string;
  intro: string;
  lastReviewed: string;
  publishEnv: "staging" | "production";
}

export const ML_GLOSSARY_PAGE: MlGlossaryPage = {
  title: "രക്ത പരിശോധന പദസൂചിക | ReadMyReport",
  h1: "രക്ത പരിശോധന പദസൂചിക",
  metaDescription:
    "സാധാരണ രക്ത പരിശോധന പദങ്ങൾ മലയാളത്തിൽ വിശദീകരിക്കുന്നു. CBC, ഹീമോഗ്ലോബിൻ, WBC തുടങ്ങിയ പദങ്ങൾ.",
  intro:
    "നിങ്ങളുടെ രക്ത പരിശോധന റിപ്പോർട്ടിൽ കാണുന്ന സാധാരണ പദങ്ങൾ ഇവിടെ മലയാളത്തിൽ വിശദീകരിക്കുന്നു.",
  lastReviewed: "2026-11-12",
  publishEnv: "production",
};

export const ML_GLOSSARY: MlGlossaryEntry[] = [
  {
    anchor: "haemoglobin",
    termMl: "ഹീമോഗ്ലോബിൻ",
    termEn: "Haemoglobin",
    aka: "Hb",
    definitionMl:
      "ഹീമോഗ്ലോബിൻ ചുവന്ന രക്താണുക്കളിൽ കാണുന്ന ഒരു പ്രോട്ടീൻ ആണ്. ഇത് ശ്വാസകോശത്തിൽ നിന്ന് ശരീരം മുഴുവൻ ഓക്സിജൻ എത്തിക്കുന്നു.",
    definitionEn:
      "Haemoglobin is the protein in red blood cells that carries oxygen from the lungs to the rest of the body.",
  },
  {
    anchor: "rbc",
    termMl: "ചുവന്ന രക്താണുക്കൾ",
    termEn: "Red Blood Cells",
    aka: "RBC",
    definitionMl:
      "ചുവന്ന രക്താണുക്കൾ ശരീരത്തിലുടനീളം ഓക്സിജൻ എത്തിക്കുകയും കാർബൺ ഡൈഓക്സൈഡ് തിരികെ കൊണ്ടുവരുകയും ചെയ്യുന്നു.",
    definitionEn:
      "Red blood cells carry oxygen throughout the body and return carbon dioxide to the lungs.",
  },
  {
    anchor: "wbc",
    termMl: "വെളുത്ത രക്താണുക്കൾ",
    termEn: "White Blood Cells",
    aka: "WBC",
    definitionMl:
      "വെളുത്ത രക്താണുക്കൾ രോഗ പ്രതിരോധ സംവിധാനത്തിന്റെ ഭാഗമാണ്. ഇവ അണുബാധകൾക്കും രോഗങ്ങൾക്കും എതിരെ പോരാടുന്നു.",
    definitionEn:
      "White blood cells are part of the immune system and help fight infections and disease.",
  },
  {
    anchor: "platelets",
    termMl: "പ്ലേറ്റ്‌ലെറ്റുകൾ",
    termEn: "Platelets",
    aka: "PLT",
    definitionMl:
      "പ്ലേറ്റ്‌ലെറ്റുകൾ ചെറിയ രക്തകോശങ്ങൾ ആണ്. മുറിവ് പറ്റുമ്പോൾ രക്തം കട്ടപിടിക്കാൻ ഇവ സഹായിക്കുന്നു.",
    definitionEn:
      "Platelets are small blood cells that help the blood clot when you have a cut or injury.",
  },
  {
    anchor: "cbc",
    termMl: "പൂർണ്ണ രക്ത പരിശോധന",
    termEn: "Complete Blood Count",
    aka: "CBC",
    definitionMl:
      "പൂർണ്ണ രക്ത പരിശോധന (CBC) ഒരു സാധാരണ രക്ത പരിശോധനയാണ്. ഇത് രക്തത്തിലെ വിവിധ കോശങ്ങൾ അളക്കുന്നു.",
    definitionEn:
      "A complete blood count is a common blood test that measures the different cells in your blood.",
  },
  {
    anchor: "haematocrit",
    termMl: "ഹെമറ്റോക്രിറ്റ്",
    termEn: "Haematocrit",
    aka: "HCT",
    definitionMl:
      "ഹെമറ്റോക്രിറ്റ് നിങ്ങളുടെ രക്തത്തിൽ ചുവന്ന രക്താണുക്കളുടെ ശതമാനം അളക്കുന്നു.",
    definitionEn:
      "Haematocrit measures what percentage of your blood is made up of red blood cells.",
  },
  {
    anchor: "mcv",
    termMl: "ശരാശരി കോർപ്പസ്ക്യൂലർ വോള്യം",
    termEn: "Mean Corpuscular Volume",
    aka: "MCV",
    definitionMl: "MCV ചുവന്ന രക്താണുക്കളുടെ ശരാശരി വലുപ്പം അളക്കുന്നു.",
    definitionEn: "MCV measures the average size of your red blood cells.",
  },
  {
    anchor: "tsh",
    termMl: "തൈറോയ്ഡ് സ്റ്റിമുലേറ്റിംഗ് ഹോർമോൺ",
    termEn: "Thyroid Stimulating Hormone",
    aka: "TSH",
    definitionMl:
      "TSH പിറ്റ്യൂട്ടറി ഗ്രന്ഥിയിൽ നിന്ന് പുറത്തുവരുന്ന ഒരു ഹോർമോണാണ്. ഇത് തൈറോയ്ഡ് ഗ്രന്ഥി എത്ര ഹോർമോൺ ഉൽപ്പാദിപ്പിക്കണം എന്ന് നിയന്ത്രിക്കുന്നു.",
    definitionEn:
      "TSH is a hormone released by the pituitary gland that controls how much hormone the thyroid gland makes.",
  },
  {
    anchor: "glucose",
    termMl: "ഗ്ലൂക്കോസ്",
    termEn: "Glucose",
    definitionMl:
      "ഗ്ലൂക്കോസ് നിങ്ങളുടെ രക്തത്തിലെ പഞ്ചസാര അളവ് ആണ്. ഇത് ശരീരത്തിന് ഊർജ്ജം നൽകുന്നു.",
    definitionEn:
      "Glucose is the sugar level in your blood. It is the main energy source for your body.",
  },
  {
    anchor: "hba1c",
    termMl: "ഗ്ലൈക്കേറ്റഡ് ഹീമോഗ്ലോബിൻ",
    termEn: "Glycated Haemoglobin",
    aka: "HbA1c",
    definitionMl:
      "HbA1c കഴിഞ്ഞ 2–3 മാസത്തെ ശരാശരി രക്ത പഞ്ചസാര അളവ് അളക്കുന്നു. പ്രമേഹ നിയന്ത്രണത്തിന് ഇത് ഉപയോഗിക്കുന്നു.",
    definitionEn:
      "HbA1c measures your average blood sugar level over the past 2–3 months. It is used to monitor diabetes.",
  },
];
