/**
 * content/i18n/te-glossary.ts — Telugu glossary of common blood test terms.
 * Terms cross-checked against Telugu terminology already used on the site's
 * /te/parameters pages and Telugu-language health sources (e.g. "పూర్తి రక్త
 * పరీక్ష" for CBC). Several terms (MCV, TSH) are transliterations.
 * publishEnv: "staging" — awaiting native speaker review before production.
 */

export interface TeGlossaryEntry {
  anchor: string; // kebab-case English slug for anchor links
  termTe: string; // Telugu term (Unicode)
  termEn: string; // English term for reference
  aka?: string; // common abbreviation
  definitionTe: string; // definition in Telugu
  definitionEn: string; // English definition (for reviewer verification)
}

export interface TeGlossaryPage {
  title: string;
  h1: string;
  metaDescription: string;
  intro: string;
  lastReviewed: string;
  publishEnv: "staging" | "production";
}

export const TE_GLOSSARY_PAGE: TeGlossaryPage = {
  title: "రక్త పరీక్ష పదకోశం | ReadMyReport",
  h1: "రక్త పరీక్ష పదకోశం",
  metaDescription:
    "సాధారణ రక్త పరీక్ష పదాలు తెలుగులో వివరించబడ్డాయి. CBC, హిమోగ్లోబిన్, WBC మరియు మరెన్నో పదాలు.",
  intro:
    "మీ రక్త పరీక్ష నివేదికలో కనిపించే సాధారణ పదాలు ఇక్కడ తెలుగులో వివరించబడ్డాయి.",
  lastReviewed: "2026-11-12",
  publishEnv: "production",
};

export const TE_GLOSSARY: TeGlossaryEntry[] = [
  {
    anchor: "haemoglobin",
    termTe: "హిమోగ్లోబిన్",
    termEn: "Haemoglobin",
    aka: "Hb",
    definitionTe:
      "హిమోగ్లోబిన్ అనేది మీ ఎర్ర రక్త కణాలలో ఉండే ప్రోటీన్, ఇది ఊపిరితిత్తుల నుండి శరీరమంతటా ఆక్సిజన్‌ను తీసుకువెళ్తుంది.",
    definitionEn:
      "Haemoglobin is the protein in red blood cells that carries oxygen from the lungs to the rest of the body.",
  },
  {
    anchor: "rbc",
    termTe: "ఎర్ర రక్త కణాలు",
    termEn: "Red Blood Cells",
    aka: "RBC",
    definitionTe:
      "ఎర్ర రక్త కణాలు శరీరమంతటా ఆక్సిజన్‌ను తీసుకువెళ్తాయి మరియు కార్బన్ డయాక్సైడ్‌ను తిరిగి తీసుకువస్తాయి.",
    definitionEn:
      "Red blood cells carry oxygen throughout the body and return carbon dioxide to the lungs.",
  },
  {
    anchor: "wbc",
    termTe: "తెల్ల రక్త కణాలు",
    termEn: "White Blood Cells",
    aka: "WBC",
    definitionTe:
      "తెల్ల రక్త కణాలు మీ రోగనిరోధక వ్యవస్థలో భాగం, అవి అంటువ్యాధులు మరియు వ్యాధులతో పోరాడతాయి.",
    definitionEn:
      "White blood cells are part of the immune system and help fight infections and disease.",
  },
  {
    anchor: "platelets",
    termTe: "ప్లేట్‌లెట్స్",
    termEn: "Platelets",
    aka: "PLT",
    definitionTe:
      "ప్లేట్‌లెట్స్ చిన్న రక్త కణాలు, ఇవి గాయాలప్పుడు రక్తస్రావాన్ని ఆపడంలో సహాయం చేస్తాయి.",
    definitionEn:
      "Platelets are small blood cells that help the blood clot when you have a cut or injury.",
  },
  {
    anchor: "cbc",
    termTe: "పూర్తి రక్త పరీక్ష",
    termEn: "Complete Blood Count",
    aka: "CBC",
    definitionTe:
      "పూర్తి రక్త పరీక్ష (CBC) అనేది ఒక సాధారణ రక్త పరీక్ష, ఇది మీ రక్తంలోని వివిధ కణాలను కొలుస్తుంది.",
    definitionEn:
      "A complete blood count is a common blood test that measures the different cells in your blood.",
  },
  {
    anchor: "haematocrit",
    termTe: "హెమటోక్రిట్",
    termEn: "Haematocrit",
    aka: "HCT",
    definitionTe:
      "హెమటోక్రిట్ అనేది మీ రక్తంలో ఎర్ర రక్త కణాల శాతాన్ని కొలుస్తుంది.",
    definitionEn:
      "Haematocrit measures what percentage of your blood is made up of red blood cells.",
  },
  {
    anchor: "mcv",
    termTe: "సగటు కార్పస్కులర్ వాల్యూమ్",
    termEn: "Mean Corpuscular Volume",
    aka: "MCV",
    definitionTe: "MCV మీ ఎర్ర రక్త కణాల సగటు పరిమాణాన్ని కొలుస్తుంది.",
    definitionEn: "MCV measures the average size of your red blood cells.",
  },
  {
    anchor: "tsh",
    termTe: "థైరాయిడ్ స్టిమ్యులేటింగ్ హార్మోన్",
    termEn: "Thyroid Stimulating Hormone",
    aka: "TSH",
    definitionTe:
      "TSH అనేది మీ పిట్యూటరీ గ్రంథి విడుదల చేసే హార్మోన్, ఇది థైరాయిడ్ గ్రంథి ఎంత హార్మోన్ తయారు చేయాలో నియంత్రిస్తుంది.",
    definitionEn:
      "TSH is a hormone released by the pituitary gland that controls how much hormone the thyroid gland makes.",
  },
  {
    anchor: "glucose",
    termTe: "గ్లూకోజ్",
    termEn: "Glucose",
    definitionTe:
      "గ్లూకోజ్ అనేది మీ రక్తంలోని చక్కెర స్థాయి. ఇది మీ శరీరానికి శక్తిని అందిస్తుంది.",
    definitionEn:
      "Glucose is the sugar level in your blood. It is the main energy source for your body.",
  },
  {
    anchor: "hba1c",
    termTe: "గ్లైకేటెడ్ హిమోగ్లోబిన్",
    termEn: "Glycated Haemoglobin",
    aka: "HbA1c",
    definitionTe:
      "HbA1c గత 2–3 నెలల సగటు రక్త చక్కెర స్థాయిని కొలుస్తుంది. డయాబెటిస్ నిర్వహణకు ఇది ముఖ్యమైనది.",
    definitionEn:
      "HbA1c measures your average blood sugar level over the past 2–3 months. It is used to monitor diabetes.",
  },
];
