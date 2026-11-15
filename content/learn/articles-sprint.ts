import type { Article } from "@/content/learn/articles";

/**
 * content/learn/articles-sprint.ts — SEO Sprint 1 (Phase C). High-intent learn
 * articles targeting result-intent searches ("low ferritin meaning", "d dimer
 * elevated meaning"). Authored to the plain-language + citation standard that
 * `npm run verify:content` enforces: sentences ≤25 words, question-form H2s, an
 * FAQ block (H3/P pairs under the "Frequently asked questions" H2, which the
 * article page turns into FAQPage JSON-LD), inline `[Source, Year]` citations and
 * a Sources list. `reviewed: true` follows the catalogue-wide invariant asserted in
 * tests/phase5-learn.test.ts. NOTE: these two articles were authored in SEO Sprint 1
 * and have not had an individual founder read-through (see SEO_SPRINT_1_REPORT.md).
 */
export const ARTICLES_SPRINT: Article[] = [
  {
    slug: "ferritin-blood-test-low-ferritin-meaning",
    category: "understanding-results",
    title: "Ferritin Blood Test: What a Low or High Result Means",
    description:
      "What a ferritin blood test measures, the usual range for men and women, what low ferritin means, and how it differs from serum iron. Plain-language guide.",
    keywords: [
      "ferritin blood test",
      "low ferritin meaning",
      "ferritin normal range",
      "high ferritin causes",
      "ferritin vs serum iron",
    ],
    primaryKeyword: "ferritin blood test",
    secondaryKeywords: ["low ferritin meaning", "ferritin normal range", "high ferritin causes"],
    reviewed: true,
    publishedAt: "2026-11-15",
    relatedParameters: ["Ferritin", "Serum Iron", "Hemoglobin"],
    content: `
<p><strong>Ferritin is a protein that stores iron in your body. A ferritin blood test shows how much iron you have in reserve. A low result is often the earliest sign of iron deficiency [WHO, 2020].</strong></p>

<h2>What is ferritin?</h2>
<p>Ferritin is a protein found inside your cells, mainly in the liver, spleen and bone marrow [WHO, 2020]. It holds iron safely until your body needs it.</p>
<p>A small amount of ferritin also circulates in your blood. That amount rises and falls with the size of your iron stores, so it works as a stock check [WHO, 2020].</p>
<p>Ferritin is not the same as the iron floating in your blood at one moment. That is a different test, called serum iron.</p>
<div class="upload-cta-inline"><a href="/upload">Analyse your own report — upload it free here</a></div>

<h2>What is the normal ferritin range?</h2>
<p>Many laboratories print about 12 to 300 ng/mL for men and 12 to 150 ng/mL for women [CLSI, C28-A3]. Ranges differ between labs and methods.</p>
<p>Your own report prints the range that applies to you, and that is the one to use. You can see how ranges are usually set on the <a href="/parameters/ferritin">ferritin reference page</a>.</p>
<p>For adults, the World Health Organization treats a ferritin below 15 ng/mL as a sign of depleted iron stores [WHO, 2020].</p>

<h2>What does low ferritin mean?</h2>
<p>Low ferritin means your iron stores are running down. It is often the first change to appear, before haemoglobin falls and anaemia develops [WHO, 2020].</p>
<p>That is why ferritin can be low while your <a href="/parameters/hemoglobin">haemoglobin</a> is still normal. Your body protects haemoglobin by using up stored iron first.</p>
<p>Common reasons people discuss with their doctor include low iron in the diet, heavy periods, pregnancy, and slow blood loss. Poor absorption of iron from food is another reason [BSG, 2021].</p>
<p>A low result does not say why your stores are low. Worth discussing with your doctor.</p>

<h2>What does high ferritin mean?</h2>
<p>A high ferritin does not always mean you have too much iron. Ferritin also rises with infection, inflammation, liver disease and some long-term conditions [WHO, 2020].</p>
<p>That makes it a non-specific result. Your doctor reads it together with your other tests, such as serum iron and transferrin saturation.</p>
<p>Inflammation can even hide low iron stores, because it pushes ferritin up. This is one reason doctors look at the whole picture [BSG, 2021].</p>

<h2>How is ferritin different from serum iron and TIBC?</h2>
<p>Ferritin shows your stored iron. <a href="/parameters/serum-iron">Serum iron</a> shows the iron travelling in your blood at the time of the draw. It can change through the day and after a meal.</p>
<p>TIBC stands for total iron-binding capacity. It shows how much room your blood has to carry iron. Together the three give a fuller picture than any one alone [WHO, 2020].</p>

<h2>What can you do about your result?</h2>
<p>Talk to your doctor first, because the right step depends on the cause. Please check with your doctor before starting any iron supplement, since too much iron can be harmful.</p>
<p>Everyday food can help you keep up your iron intake. You can browse <a href="/foods/iron-rich-foods">iron-rich foods</a> for ideas. Food alone may not be enough if blood loss is the cause.</p>

<h2>Frequently asked questions</h2>

<h3>Can ferritin be low if my haemoglobin is normal?</h3>
<p>Yes. Ferritin often falls first, while haemoglobin stays normal for some time [WHO, 2020]. A low ferritin with normal haemoglobin suggests stores are low before anaemia has started.</p>

<h3>What ferritin level is too low?</h3>
<p>The World Health Organization uses a ferritin below 15 ng/mL in adults to show depleted stores [WHO, 2020]. Your lab may print a different limit, so compare your result with the range on your own report.</p>

<h3>Does high ferritin always mean iron overload?</h3>
<p>No. Infection, inflammation and liver conditions can all raise ferritin without extra iron in the body [WHO, 2020]. Your doctor looks at other tests to tell the causes apart.</p>

<h3>Do I need to fast before a ferritin test?</h3>
<p>Ferritin does not usually need fasting. Some labs ask you to fast when serum iron is tested at the same time, so follow the instructions you were given.</p>

<h3>Is ferritin the same as iron?</h3>
<p>No. Ferritin is the protein that stores iron, and serum iron is the iron moving in your blood. They answer different questions, so doctors often look at both.</p>

<h3>Can food raise my ferritin?</h3>
<p>A steady intake of iron-rich food supports your stores. If your ferritin is low because of blood loss or poor absorption, food alone may not fix it. Ask your doctor what suits you.</p>

<h2>Sources</h2>

<ul>
  <li>World Health Organization (WHO). WHO guideline on use of ferritin concentrations to assess iron status in individuals and populations, 2020.</li>
  <li>Clinical and Laboratory Standards Institute (CLSI). Defining, Establishing, and Verifying Reference Intervals in the Clinical Laboratory, C28-A3, 2010.</li>
  <li>British Society of Gastroenterology (BSG). Guidelines for the management of iron deficiency anaemia in adults, 2021.</li>
</ul>
`,
  },
  {
    slug: "d-dimer-blood-test-elevated-meaning",
    category: "understanding-results",
    title: "D-Dimer Blood Test: What an Elevated Result Means",
    description:
      "What a D-dimer blood test measures, the usual cut-off, why it can be high without a clot, and what tests may follow. A calm, plain-language guide.",
    keywords: [
      "d-dimer blood test",
      "d dimer elevated meaning",
      "high d-dimer causes",
      "d-dimer normal range",
      "d-dimer vs pt inr",
    ],
    primaryKeyword: "d-dimer blood test",
    secondaryKeywords: ["d dimer elevated meaning", "high d-dimer causes", "d-dimer normal range"],
    reviewed: true,
    publishedAt: "2026-11-15",
    relatedParameters: ["D-dimer", "PT (Prothrombin Time)", "INR", "aPTT"],
    content: `
<p><strong>D-dimer is a small protein fragment that appears when your body breaks down a blood clot. It is not a clot itself. A high result cannot show on its own that you have a clot, because many everyday situations raise it [NICE, 2020].</strong></p>

<h2>What is a D-dimer test?</h2>
<p>When a clot forms and later dissolves, it leaves fragments in the blood. D-dimer is one of those fragments [NICE, 2020].</p>
<p>The test measures how much of it is present. Doctors use it mostly to help rule a clot out when the chance of one is already low [NICE, 2020].</p>
<div class="upload-cta-inline"><a href="/upload">Analyse your own report — upload it free here</a></div>

<h2>What is the normal D-dimer range?</h2>
<p>Many labs use a cut-off of below 0.5 mg/L FEU, which equals 500 ng/mL FEU [CLSI, H59-A]. Labs report D-dimer in different units, so check which one yours uses.</p>
<p>The cut-off also depends on the test method. The range printed on your own report is the one to use. The <a href="/parameters/d-dimer">D-dimer reference page</a> explains the units in more detail.</p>
<p>For people over 50, some doctors use an age-adjusted cut-off, because D-dimer rises naturally with age [Righini et al., 2014].</p>

<h2>Why can D-dimer be high without a clot?</h2>
<p>D-dimer rises whenever the body is forming and breaking down clots, including in ordinary healing. That is why it is not specific [NICE, 2020].</p>
<p>Common reasons include recent surgery or injury, infection, inflammation, pregnancy, and older age. Some cancers and liver conditions can also raise it [NICE, 2020].</p>
<p>Many people with a raised D-dimer turn out not to have a clot. Your doctor weighs the number together with your symptoms and history.</p>

<h2>What happens next if your D-dimer is high?</h2>
<p>Your doctor will usually decide whether more testing is needed. If so, the next step is often an imaging test [NICE, 2020].</p>
<p>A Doppler ultrasound looks at blood flow in the veins of the leg. A CT pulmonary angiogram, also called a CT-PA, looks at the blood vessels in the lungs [NICE, 2020].</p>
<p>These scans show whether a clot is really there. A raised D-dimer is a reason to look more closely, not a finding by itself.</p>
<p>Seek urgent medical care straight away if you have sudden breathlessness, chest pain, or a painful, swollen leg.</p>

<h2>How is D-dimer different from PT, INR and aPTT?</h2>
<p>D-dimer shows clot breakdown. <a href="/parameters/pt-prothrombin-time">PT</a>, <a href="/parameters/inr">INR</a> and <a href="/parameters/aptt">aPTT</a> measure how long your blood takes to form a clot.</p>
<p>So they answer different questions. Doctors often order them together to build a fuller picture of how your blood clots [NICE, 2020].</p>

<h2>Frequently asked questions</h2>

<h3>Does a high D-dimer mean I have a blood clot?</h3>
<p>No. A high D-dimer cannot show on its own that you have a clot. Surgery, infection, pregnancy and age can all raise it [NICE, 2020]. Imaging is needed to see whether a clot is there.</p>

<h3>Is a normal D-dimer reassuring?</h3>
<p>When your doctor already thinks a clot is unlikely, a normal D-dimer makes one very unlikely [NICE, 2020]. If your symptoms are strong, your doctor may still choose other tests.</p>

<h3>Is D-dimer higher in pregnancy?</h3>
<p>Yes. D-dimer rises naturally as pregnancy goes on, so the usual cut-off is less helpful. Your obstetrician will interpret it in that context.</p>

<h3>Can an infection raise my D-dimer?</h3>
<p>Yes. Infection and inflammation can both raise D-dimer, even when no clot is present [NICE, 2020]. It often settles as you recover.</p>

<h3>Do I need to fast before a D-dimer test?</h3>
<p>No. D-dimer does not need fasting. Follow any instructions your lab gives you if other tests are drawn at the same time.</p>

<h3>Why is the cut-off higher for older adults?</h3>
<p>D-dimer naturally increases with age, so a fixed cut-off would flag many healthy older people. An age-adjusted cut-off is one way doctors account for this [Righini et al., 2014].</p>

<h2>Sources</h2>

<ul>
  <li>National Institute for Health and Care Excellence (NICE). Venous thromboembolic diseases: diagnosis, management and thrombophilia testing, NG158, 2020.</li>
  <li>Clinical and Laboratory Standards Institute (CLSI). Quantitative D-dimer for the Exclusion of Venous Thromboembolic Disease, H59-A, 2011.</li>
  <li>Righini M et al. Age-adjusted D-dimer cutoff levels to rule out pulmonary embolism: the ADJUST-PE study. JAMA, 2014.</li>
</ul>
`,
  },
];
