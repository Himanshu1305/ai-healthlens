/**
 * content/understand/landings.ts — single-parameter "results explained" landing
 * pages (GROWTH Tasks 8-12). AUTO-ASSEMBLED by scripts/assemble-understand.ts.
 * Prose is Gemini-authored and carries NO numbers; every figure on the built page
 * is derived from the cited parameter data (content/understand/data.ts).
 */
import type { UnderstandLanding } from "@/content/understand/types";

export const UNDERSTAND_LANDINGS: UnderstandLanding[] = [
  {
    kind: "landing",
    slug: "hemoglobin",
    paramSlug: "hemoglobin",
    h1: "Understanding your Hemoglobin results",
    title: "Understanding your Hemoglobin results",
    metaDescription: "Hemoglobin results explained: the normal range, what a high or low value can mean, and what your doctor will consider. A plain-language guide for…",
    primaryKeyword: "Hemoglobin results",
    intro: "A hemoglobin test measures the protein inside your red blood cells that carries oxygen throughout your body. It helps healthcare providers understand how effectively your blood is delivering oxygen to your tissues.",
    affects: "Results can be influenced by daily fluid intake, nutritional habits, altitude, smoking, and recent blood loss.",
    foodHubSlug: "iron-rich-foods",
    extraFaqs: [
      { q: "What does a low hemoglobin result mean?", a: "When hemoglobin is lower than expected, a doctor will consider factors such as iron intake, recent blood loss, or red blood cell production. They will review this alongside your other blood markers to determine the cause." },
      { q: "What does a high hemoglobin result mean?", a: "Higher readings prompt a doctor to evaluate factors such as hydration levels, oxygen exposure, or lifestyle habits. Your healthcare provider will look at your overall medical history to understand the pattern." },
      { q: "Do I need to fast before a hemoglobin test?", a: "A basic hemoglobin check generally does not require fasting unless your doctor orders it alongside other tests that do. It is best to check the specific instructions provided by your lab." },
    ],
    lastReviewed: "2026-09-06",
  },
  {
    kind: "landing",
    slug: "wbc",
    paramSlug: "wbc",
    h1: "Understanding your WBC results",
    title: "Understanding your WBC results",
    metaDescription: "WBC results explained: the normal range, what a high or low value can mean, and what your doctor will consider. A plain-language guide for Indian lab…",
    primaryKeyword: "WBC results",
    intro: "White blood cells are an essential part of your immune system that help your body fight off infections. This test measures the total number of these defense cells circulating in your bloodstream.",
    affects: "Recent infections, emotional stress, intense physical exercise, pregnancy, and regular daily rhythms can cause these levels to fluctuate naturally.",
    extraFaqs: [
      { q: "What does a high white blood cell count mean?", a: "A doctor will typically consider whether your body is reacting to an infection, physical stress, or inflammation. They will look at your symptoms and other test markers together to understand the context." },
      { q: "What does a low white blood cell count mean?", a: "Your doctor may check for recent viral illnesses, immune system changes, or bone marrow concerns when reviewing low levels. They will decide if this is a temporary change or something that needs monitoring." },
      { q: "Can stress or exercise change my test results?", a: "Yes, intense physical workouts and significant emotional stress can prompt your body to release more cells into circulation temporarily. Doctors take these lifestyle factors into account when interpreting your report." },
    ],
    lastReviewed: "2026-09-06",
  },
  {
    kind: "landing",
    slug: "platelets",
    paramSlug: "platelet-count",
    h1: "Understanding your Platelet Count results",
    title: "Understanding your Platelet Count results",
    metaDescription: "Platelet Count results explained: the normal range, what a high or low value can mean, and what your doctor will consider.",
    primaryKeyword: "Platelet Count results",
    intro: "A platelet count measures tiny cell fragments in your blood that stick together to form clots and stop bleeding. It helps your healthcare team see how well your body manages bleeding and repairs tissue.",
    affects: "Recent viral fevers, heavy exercise, pregnancy, and common lifestyle factors can temporarily change your platelet levels.",
    extraFaqs: [
      { q: "What does it mean if my platelet count is low?", a: "When levels are lower than expected, your doctor will consider possibilities like recent viral infections, nutritional factors, or temporary bone marrow stress. They will usually check for other symptoms and may order a follow-up test." },
      { q: "What does a high platelet count mean?", a: "A higher reading often prompts a doctor to check for underlying inflammation, an ongoing infection, or tissue recovery. They will look at your overall health and other blood markers to determine the cause." },
      { q: "Why would my doctor ask me to repeat a platelet test?", a: "Platelet levels can change quickly, and platelets sometimes clump together inside the collection tube, leading to an artificially lower reading. A repeat sample helps your doctor confirm your true count." },
    ],
    lastReviewed: "2026-09-06",
  },
  {
    kind: "landing",
    slug: "hematocrit",
    paramSlug: "hematocrit-pcv",
    h1: "Understanding your Hematocrit (PCV) results",
    title: "Understanding your Hematocrit (PCV) results",
    metaDescription: "Hematocrit (PCV) results explained: the normal range, what a high or low value can mean, and what your doctor will consider.",
    primaryKeyword: "Hematocrit (PCV) results",
    intro: "A hematocrit test, also known as a PCV test, measures the proportion of your blood made up of red blood cells. It shows how much space these oxygen-carrying cells take up compared to the liquid part of your blood.",
    affects: "Daily hydration levels, recent fluid loss, pregnancy, altitude, and temporary illness can all shift this result.",
    extraFaqs: [
      { q: "What does a low hematocrit result mean?", a: "When a result is low, a doctor will consider factors like nutritional intake, recent blood loss, or changes in how the body makes red blood cells. They will compare this with your symptoms and other blood markers to understand the full picture." },
      { q: "What does a high hematocrit result mean?", a: "A high result often prompts a doctor to check for dehydration, which concentrates red blood cells in the bloodstream. They may also evaluate lung function, heart health, or living at higher elevations." },
      { q: "Is hematocrit the same thing as hemoglobin?", a: "They are related but measure different things. Hemoglobin measures the amount of oxygen-carrying protein, while hematocrit measures the physical space red blood cells occupy in your blood." },
    ],
    lastReviewed: "2026-09-06",
  },
  {
    kind: "landing",
    slug: "rbc",
    paramSlug: "rbc",
    h1: "Understanding your RBC results",
    title: "Understanding your RBC results",
    metaDescription: "RBC results explained: the normal range, what a high or low value can mean, and what your doctor will consider. A plain-language guide for Indian lab…",
    primaryKeyword: "RBC results",
    intro: "The RBC count test checks the total number of red blood cells carrying oxygen through your body. It gives doctors a general picture of your blood health and how well your tissues are supplied with oxygen.",
    affects: "Everyday factors such as your daily fluid intake, living at higher altitudes, recent illness, or smoking can influence your result.",
    extraFaqs: [
      { q: "What does a low RBC count mean?", a: "A lower count suggests that fewer red blood cells are circulating in your bloodstream. Your doctor will look at this alongside other blood markers to check for potential nutritional gaps or blood loss." },
      { q: "Why would my RBC count be high?", a: "A higher count means your body may be producing extra cells, which can happen if tissues need more oxygen or during dehydration. Your doctor will evaluate your fluid balance, lifestyle, and overall health to understand the cause." },
      { q: "Does an unusual RBC result confirm a medical condition?", a: "No, a single reading does not confirm any illness. Doctors evaluate your RBC count together with other routine blood tests and your personal medical history." },
    ],
    lastReviewed: "2026-09-06",
  },
];
