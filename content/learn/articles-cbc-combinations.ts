import type { Article } from "@/content/learn/articles";

/**
 * content/learn/articles-cbc-combinations.ts — Dec 2026 SEO set. Three
 * result-combination articles chosen from Semrush data (US) where the top ten
 * results are forums, social posts and small sites, and where Search Console
 * already shows the site earning impressions:
 *
 *  - "high neutrophils low lymphocytes" — 5,400/mo, KD 17 (site already shown
 *    ~1,100 times for "neutrophils high" at position ~37)
 *  - "mchc high" — 3,600/mo, KD 11
 *  - "high rdw low mcv" — 720/mo, KD 15
 *
 * Same standard as the rest of the catalogue: answer-first lede, question-form
 * H2s, sentences ≤25 words, inline `[Source, Year]` citations, an FAQ block (the
 * page turns it into FAQPage JSON-LD) and a Sources list. No diagnosis claims,
 * no medicine names or doses. Ranges match the parameter pages' printed ranges.
 */
export const ARTICLES_CBC_COMBINATIONS: Article[] = [
  {
    slug: "high-neutrophils-low-lymphocytes",
    category: "understanding-results",
    title: "High Neutrophils, Low Lymphocytes: What It Means",
    description:
      "Why neutrophils can be high while lymphocytes are low, what the neutrophil-to-lymphocyte ratio shows, the normal NLR range, and what to ask your doctor.",
    keywords: [
      "high neutrophils low lymphocytes",
      "neutrophils high",
      "neutrophil to lymphocyte ratio",
      "nlr normal range",
      "high neutrophils meaning",
    ],
    primaryKeyword: "high neutrophils low lymphocytes",
    secondaryKeywords: [
      "neutrophils high",
      "neutrophil to lymphocyte ratio",
      "nlr normal range",
      "high neutrophils meaning",
    ],
    reviewed: true,
    publishedAt: "2026-12-11",
    relatedParameters: [
      "Neutrophils",
      "Lymphocytes",
      "Absolute Neutrophil Count",
      "Absolute Lymphocyte Count",
      "WBC",
    ],
    content: `
<p><strong>High neutrophils with low lymphocytes is one of the most common patterns on a blood count. It is often the body's normal response to stress, infection or recent illness. On its own it does not point to any one condition [StatPearls, 2026].</strong></p>

<h2>What are neutrophils and lymphocytes?</h2>
<p>Both are types of white blood cell. Together they make up most of the white cells on your report.</p>
<p><a href="/parameters/neutrophils">Neutrophils</a> are the first responders. They rush to infections and injuries, especially those caused by bacteria.</p>
<p><a href="/parameters/lymphocytes">Lymphocytes</a> run the targeted defence. They make antibodies and remember germs you have met before.</p>
<div class="upload-cta-inline"><a href="/upload">Analyse your own report — upload it free here</a></div>

<h2>Why would neutrophils be high and lymphocytes low at the same time?</h2>
<p>When your body is under strain, it releases stress hormones such as cortisol. These hormones push stored neutrophils into the blood. At the same time, lymphocytes move out of the blood into tissues [StatPearls, 2026].</p>
<p>So one number rises while the other falls. This is a short-term shift, not a loss of lymphocytes.</p>
<p>Common reasons people discuss with their doctor include:</p>
<ul>
  <li>A bacterial infection, such as a chest or urine infection</li>
  <li>Recent surgery, injury or a burn</li>
  <li>Physical or emotional stress, including poor sleep</li>
  <li>Hard exercise shortly before the blood draw</li>
  <li>Smoking and pregnancy</li>
  <li>Steroid medicines, which copy the effect of cortisol</li>
</ul>
<p>Some longer-lasting inflammatory conditions can also keep this pattern in place [StatPearls, 2026]. Your doctor reads it alongside how you feel and your history.</p>

<h2>Should you look at the percentage or the absolute count?</h2>
<p>Look at the absolute counts first. A report often shows each white cell type twice: as a percentage and as an absolute number.</p>
<p>Percentages always add up to 100. So if neutrophils rise, the lymphocyte percentage falls, even when the real lymphocyte number is normal.</p>
<p>Many labs print about 1,800 to 7,700 per µL for the <a href="/parameters/absolute-neutrophil-count">absolute neutrophil count</a>. For the <a href="/parameters/absolute-lymphocyte-count">absolute lymphocyte count</a>, about 1,000 to 4,800 per µL is common. Use the range printed on your own report.</p>
<p>If only the percentages are outside range, the change may be smaller than it looks.</p>

<h2>What is the neutrophil-to-lymphocyte ratio (NLR)?</h2>
<p>The NLR is your absolute neutrophil count divided by your absolute lymphocyte count. It sums up this pattern in one number [Forget et al., 2017].</p>
<p>For example, 6,000 neutrophils and 1,500 lymphocytes give an NLR of 4. Dividing the two percentages gives the same answer, because both come from the same total.</p>
<p>Most reports do not print the NLR. You can work it out from the two counts on your report.</p>

<h2>What is a normal NLR?</h2>
<p>A study of healthy adults found a normal NLR of about 0.78 to 3.53, with an average near 1.65 [Forget et al., 2017].</p>
<p>That study left out older adults, so values can sit a little higher later in life. A single raised NLR is a prompt to look closer, not a result by itself.</p>
<p>Researchers have studied the NLR in heart disease, infections and some cancers [Forget et al., 2017]. That does not make it a test for any of them.</p>

<h2>When is this pattern worth discussing with your doctor?</h2>
<p>A mild change after a cold, a stressful week or a hard workout often settles. Your doctor may simply repeat the count in a few weeks.</p>
<p>It is worth raising sooner if the counts are far outside range, or if they stay changed on repeat tests. Mention any fever, weight loss, night sweats or tiredness you have noticed.</p>
<p>Seek urgent care straight away if you feel very unwell with a high fever, confusion or fast breathing.</p>

<h2>What could you ask your doctor?</h2>
<ul>
  <li>Are my absolute counts outside range, or only the percentages?</li>
  <li>Could a recent infection, stress or medicine explain this?</li>
  <li>Should we repeat the test, and when?</li>
  <li>Do my other results, such as <a href="/parameters/crp">CRP</a>, change how we read this?</li>
</ul>
<p>If your total white count is also high, see <a href="/patterns/high-wbc-high-neutrophils">high WBC with high neutrophils</a> for how that pattern is read.</p>

<h2>Frequently asked questions</h2>

<h3>Is high neutrophils and low lymphocytes serious?</h3>
<p>Often it is not. It is a common, short-lived response to stress, infection or recent illness [StatPearls, 2026]. Your doctor decides whether it needs follow-up, based on the size of the change and how you feel.</p>

<h3>Can stress cause high neutrophils and low lymphocytes?</h3>
<p>Yes. Stress hormones release neutrophils into the blood and move lymphocytes into tissues [StatPearls, 2026]. Physical stress, such as surgery or a hard workout, can do the same.</p>

<h3>What NLR is considered high?</h3>
<p>In healthy adults, NLR values above about 3.5 were uncommon in one large study [Forget et al., 2017]. There is no single cut-off for everyone, and your doctor reads it in context.</p>

<h3>Does a high NLR mean cancer?</h3>
<p>No. A high NLR is most often caused by infection, inflammation or stress. It has been studied in many conditions, but it cannot show that you have any one of them.</p>

<h3>Can a viral infection cause this pattern?</h3>
<p>It can. Some viral infections lower lymphocytes for a while, and a bacterial infection on top can raise neutrophils. The counts usually settle as you recover.</p>

<h3>Should I repeat the blood test?</h3>
<p>That is your doctor's call. A repeat test after you have recovered is a common way to see whether the change was short-lived.</p>

<h2>Sources</h2>

<ul>
  <li>Forget P, Khalifa C, Defour J-P, et al. What is the normal value of the neutrophil-to-lymphocyte ratio? BMC Research Notes, 2017;10:12.</li>
  <li>StatPearls. Neutrophilia; and Leukocytosis. StatPearls Publishing, National Library of Medicine Bookshelf, 2026.</li>
</ul>
`,
  },
  {
    slug: "high-mchc-blood-test",
    category: "understanding-results",
    title: "High MCHC: What It Means and Why It Is Often a Sample Issue",
    description:
      "What a high MCHC means, why it is often caused by the blood sample itself, the rarer conditions that raise it, and what usually happens next. Plain guide.",
    keywords: [
      "mchc high",
      "high mchc meaning",
      "high mchc causes",
      "mchc blood test high",
      "mchc normal range",
    ],
    primaryKeyword: "mchc high",
    secondaryKeywords: ["high mchc meaning", "high mchc causes", "mchc blood test high"],
    reviewed: true,
    publishedAt: "2026-12-11",
    relatedParameters: ["MCHC", "MCH", "Hemoglobin", "Hematocrit (PCV)", "Reticulocyte Count"],
    content: `
<p><strong>A high MCHC means your red cells look unusually packed with haemoglobin. Red cells cannot hold much more than normal. So a high MCHC is often caused by the blood sample itself, and labs treat it as a reason to recheck [Berda-Haddad et al., 2017].</strong></p>

<h2>What is MCHC?</h2>
<p><a href="/parameters/mchc">MCHC</a> stands for mean corpuscular haemoglobin concentration. It shows how densely your red cells are filled with haemoglobin, the protein that carries oxygen.</p>
<p>It is not measured directly. It is worked out from your <a href="/parameters/hemoglobin">haemoglobin</a> and your <a href="/parameters/hematocrit-pcv">haematocrit</a>, the share of your blood made up of red cells.</p>
<p>Many labs print a range of about 32 to 36 g/dL. Use the range printed on your own report.</p>
<div class="upload-cta-inline"><a href="/upload">Analyse your own report — upload it free here</a></div>

<h2>Why is a high MCHC unusual?</h2>
<p>A red cell can only hold so much haemoglobin. That keeps MCHC within a narrow band in most people.</p>
<p>When an analyser reports a very high MCHC, often above about 37 g/dL, labs check the sample before anything else [Berda-Haddad et al., 2017].</p>
<p>A small rise just above the range is common and often not meaningful. Your doctor looks at it together with your other red cell results.</p>

<h2>What sample problems can make MCHC look high?</h2>
<p>Several things in the tube can upset the calculation without any change in your red cells [Berda-Haddad et al., 2017]:</p>
<ul>
  <li><strong>A fatty sample.</strong> Blood drawn soon after a rich meal can be cloudy with fat. This makes haemoglobin read falsely high.</li>
  <li><strong>Red cells clumping in the cold.</strong> Some people have antibodies that make red cells stick together as blood cools. The analyser then counts clumps as single cells.</li>
  <li><strong>Red cells breaking in the tube.</strong> A difficult draw or a delay can burst some cells. This lowers the measured haematocrit.</li>
  <li><strong>A very yellow sample.</strong> High bilirubin can also interfere with the haemoglobin reading.</li>
</ul>
<p>Labs often fix these by warming the sample, replacing the plasma or drawing a fresh tube. Then the MCHC usually comes back within range.</p>

<h2>Which conditions can genuinely raise MCHC?</h2>
<p>A true high MCHC is less common. It happens when red cells become smaller and rounder while keeping their haemoglobin [Berda-Haddad et al., 2017].</p>
<p>Conditions doctors consider include [MedlinePlus, 2024]:</p>
<ul>
  <li><strong>Hereditary spherocytosis</strong>, an inherited condition that makes red cells round and fragile</li>
  <li><strong>Autoimmune haemolytic anaemia</strong>, where the immune system attacks red cells</li>
  <li><strong>Sickle cell disease</strong> and haemoglobin C disease</li>
  <li><strong>Severe burns</strong>, which can damage red cells</li>
</ul>
<p>These conditions usually bring other changes too, such as anaemia. A high MCHC with otherwise normal results points more towards a sample issue.</p>

<h2>What usually happens next?</h2>
<p>Often the first step is a repeat test, sometimes with the sample kept warm. If the MCHC is still high, your doctor may ask for a blood smear, where red cells are viewed under a microscope.</p>
<p>Other tests may include a <a href="/parameters/reticulocyte-count">reticulocyte count</a>, bilirubin and <a href="/parameters/ldh">LDH</a>. These show whether red cells are being broken down faster than usual.</p>

<h2>What could you ask your doctor?</h2>
<ul>
  <li>Is my MCHC only slightly high, or well above the range?</li>
  <li>Could the sample have caused this, and should we repeat it?</li>
  <li>Do my haemoglobin, <a href="/parameters/mch">MCH</a> and bilirubin results fit with a real change?</li>
  <li>Is anyone in my family known to have a red cell condition?</li>
</ul>

<h2>Frequently asked questions</h2>

<h3>Is a slightly high MCHC something to worry about?</h3>
<p>Usually not on its own. A result just above the range is common and often reflects the sample or the analyser [Berda-Haddad et al., 2017]. Your doctor reads it with your other results.</p>

<h3>Can eating before the test raise MCHC?</h3>
<p>It can. A meal high in fat can make the sample cloudy, and that can push the haemoglobin reading up. Ask whether you should fast before a repeat test.</p>

<h3>Does dehydration cause high MCHC?</h3>
<p>Usually not. Dehydration raises haemoglobin and haematocrit together. Because MCHC is a ratio of the two, it tends to stay the same.</p>

<h3>What does high MCH and high MCHC together mean?</h3>
<p>MCH is the haemoglobin in each cell, and MCHC is how densely it is packed. When both are high, a sample issue is still the first thing labs check.</p>

<h3>Is high MCHC the same as anaemia?</h3>
<p>No. Anaemia means low haemoglobin. MCHC describes how haemoglobin fills each cell, so it can be high with or without anaemia.</p>

<h2>Sources</h2>

<ul>
  <li>Berda-Haddad Y, Faure C, Boubaya M, et al. Increased mean corpuscular haemoglobin concentration: artefact or pathological condition? International Journal of Laboratory Hematology, 2017;39(1):32–41.</li>
  <li>MedlinePlus (US National Library of Medicine). Red Blood Cell (RBC) Indices, 2024.</li>
</ul>
`,
  },
  {
    slug: "high-rdw-low-mcv",
    category: "understanding-results",
    title: "High RDW and Low MCV: What This Blood Test Combination Means",
    description:
      "What a high RDW with a low MCV usually points to, how doctors tell iron deficiency from thalassaemia trait, the Mentzer index, and what tests come next.",
    keywords: [
      "high rdw low mcv",
      "high rdw low mcv meaning",
      "rdw high mcv low iron deficiency",
      "mentzer index",
      "rdw and mcv together",
    ],
    primaryKeyword: "high rdw low mcv",
    secondaryKeywords: ["high rdw low mcv meaning", "mentzer index", "rdw and mcv together"],
    reviewed: true,
    publishedAt: "2026-12-11",
    relatedParameters: ["RDW", "MCV", "RBC", "Hemoglobin", "Ferritin"],
    content: `
<p><strong>A high RDW with a low MCV means your red cells are smaller than usual and uneven in size. The most common reason is low iron. Doctors usually confirm it with a ferritin test [Bessman et al., 1983].</strong></p>

<h2>What do MCV and RDW measure?</h2>
<p><a href="/parameters/mcv">MCV</a> is the average size of your red cells. A low MCV means the cells are smaller than usual. Many labs print about 80 to 100 fL.</p>
<p><a href="/parameters/rdw">RDW</a> shows how much your red cells vary in size. A high RDW means the sizes are uneven. Many labs print about 11.5 to 14.5 percent.</p>
<p>Read together, the two numbers say more than either one alone [Bessman et al., 1983].</p>
<div class="upload-cta-inline"><a href="/upload">Analyse your own report — upload it free here</a></div>

<h2>What does a high RDW with a low MCV usually mean?</h2>
<p>This combination most often points to iron deficiency [Bessman et al., 1983]. Without enough iron, new red cells come out smaller.</p>
<p>Older, normal-sized cells are still in circulation alongside them. That mix of sizes pushes the RDW up.</p>
<p>The RDW often rises early, sometimes before the MCV falls or anaemia appears [Bessman et al., 1983]. So this pattern can show up while your <a href="/parameters/hemoglobin">haemoglobin</a> is still normal.</p>

<h2>How is this different from thalassaemia trait?</h2>
<p>Thalassaemia trait is an inherited difference in how haemoglobin is made. It is common in South Asia, the Middle East and the Mediterranean.</p>
<p>It also causes small red cells, so the MCV is low. But the cells tend to be evenly small, so the RDW is often normal [Bessman et al., 1983].</p>
<p>The red cell count is often normal or high in thalassaemia trait. In iron deficiency it tends to be low.</p>
<p>These patterns overlap, and some people have both. Blood counts alone cannot reliably tell them apart.</p>

<h2>What is the Mentzer index?</h2>
<p>The Mentzer index is a quick calculation doctors sometimes use. It is your MCV divided by your <a href="/parameters/rbc">red cell count</a> in millions per µL [Mentzer, 1973].</p>
<p>A value above 13 leans towards iron deficiency. A value below 13 leans towards thalassaemia trait [Mentzer, 1973].</p>
<p>For example, an MCV of 72 and a red cell count of 4.4 give about 16.4. It is a hint for your doctor, not an answer.</p>

<h2>Which tests usually come next?</h2>
<ul>
  <li><a href="/parameters/ferritin">Ferritin</a>, which shows your stored iron. It is the main test for iron deficiency.</li>
  <li><a href="/parameters/serum-iron">Serum iron</a> and related iron studies</li>
  <li>Haemoglobin electrophoresis, a test that looks for thalassaemia trait</li>
</ul>
<p>If iron is low, your doctor will want to know why. Heavy periods, pregnancy, diet and slow blood loss from the gut are common reasons people discuss.</p>
<p>For related patterns, see <a href="/patterns/low-hemoglobin-low-mcv">low haemoglobin with low MCV</a> and <a href="/patterns/low-hemoglobin-high-rdw">low haemoglobin with high RDW</a>.</p>

<h2>What could you ask your doctor?</h2>
<ul>
  <li>Could low iron explain my high RDW and low MCV?</li>
  <li>Should I have a ferritin test, or is there one on this report?</li>
  <li>Is thalassaemia trait worth checking for in my family?</li>
  <li>If my iron is low, what might be causing it?</li>
</ul>
<p>Please check with your doctor before starting any iron supplement. Too much iron can be harmful, and it does not help thalassaemia trait.</p>

<h2>Frequently asked questions</h2>

<h3>Can I have a high RDW and low MCV with normal haemoglobin?</h3>
<p>Yes. In early iron deficiency, the RDW can rise and the MCV can fall before haemoglobin drops [Bessman et al., 1983]. It is a useful early clue.</p>

<h3>Does a high RDW and low MCV mean thalassaemia?</h3>
<p>Not usually. Thalassaemia trait more often gives a low MCV with a normal RDW. Iron deficiency is the more common reason for this combination.</p>

<h3>Why did my RDW go up after I started iron?</h3>
<p>New, normal-sized cells start to mix with your older small cells. For a while that widens the range of sizes, so the RDW can rise before it settles.</p>

<h3>Is a high RDW alone a concern?</h3>
<p>A high RDW alone is non-specific. Your doctor reads it with your MCV, haemoglobin and iron results to see what it means for you.</p>

<h3>How long does it take for MCV and RDW to return to normal?</h3>
<p>Red cells live about 120 days. So once the cause is treated, the numbers usually change over a few months, not days.</p>

<h2>Sources</h2>

<ul>
  <li>Bessman JD, Gilmer PR, Gardner FH. Improved classification of anemias by MCV and RDW. American Journal of Clinical Pathology, 1983;80(3):322–326.</li>
  <li>Mentzer WC. Differentiation of iron deficiency from thalassaemia trait. The Lancet, 1973;1(7808):882.</li>
</ul>
`,
  },
];
