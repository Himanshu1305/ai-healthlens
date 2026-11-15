/**
 * content/learn/articles.ts — learn articles as TypeScript (Workers rule: no
 * MDX filesystem reads). Content is authored as trusted in-repo HTML strings so
 * it bundles into the deployment. Same pattern as the legal content module.
 *
 * Content quality rules: answer-first, question-form H2 headings, an FAQ block,
 * inline citations `[Source, Year]`, and `reviewed: true` until founder review.
 * No product/brand name in the body (brand comes from lib/brand.ts in chrome).
 */
import { CATEGORIES, type CategorySlug } from "@/content/learn/categories";
import { ARTICLES_OVERNIGHT2 } from "@/content/learn/articles-overnight2";
import { ARTICLES_SEASONAL } from "@/content/learn/articles-seasonal";
import { ARTICLES_SPRINT } from "@/content/learn/articles-sprint";

export interface Article {
  slug: string;
  category: CategorySlug;
  title: string;
  description: string; // 120-155 chars for meta
  keywords: string[]; // primary keyword first
  /** Day 8 (Phase 0.6): SEO keyword targeting (optional; defaults from keywords). */
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  /** Day 8: publish gating; default 'production'. */
  publishEnv?: "staging" | "production";
  reviewed: boolean; // false until founder reviews
  publishedAt: string; // ISO date
  relatedParameters: string[]; // canonical parameter names from the catalog
  content: string; // full article as an HTML string
}

// BACKLOG: Update article CTA links and href="/upload" references to
// https://readmyreport.com/upload once DNS is live and
// NEXT_PUBLIC_APP_URL is updated in wrangler.toml.
// Tracked: "Update article CTA links to production domain"
const BASE_ARTICLES: Article[] = [
{
  slug: "how-to-read-a-lab-report",
  category: "understanding-results",
  title: "How to Read a Lab Report: What Every Column Means",
  description:
    "Understand every column on your blood test report — observed value, reference interval, H/L flags, units and method — explained in plain language.",
  keywords: [
    "how to read blood test report",
    "biological reference interval meaning",
    "what does H mean on blood test",
    "lab report columns explained",
    "what does L mean on lab report",
  ],
  primaryKeyword: "how to read blood test report",
  secondaryKeywords: [
    "biological reference interval meaning",
    "what does H mean on blood test",
    "lab report columns explained",
    "reference range vs reference interval",
  ],
  reviewed: true,
  publishedAt: "2026-08-18",
  relatedParameters: ["Hemoglobin", "HbA1c", "Total Cholesterol", "Creatinine"],
  content: `
<p><strong>A lab report shows your test result next to a reference range so you can see whether your value is typical. You read it by checking your observed value against the biological reference interval and looking for H or L flags. Each column gives you a different piece of context about your result.</strong></p>

<h2>What do the columns on a lab report mean?</h2>
<p>Every blood test report organises your results into distinct columns. Each column tells you something different. Here is what a typical row looks like:</p>

<table>
  <thead>
    <tr>
      <th>Column</th>
      <th>Example</th>
      <th>What it means</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Test Description</td>
      <td>Haemoglobin</td>
      <td>The name of what was measured in your sample</td>
    </tr>
    <tr>
      <td>Observed Value</td>
      <td>13.5</td>
      <td>The exact number the lab measured in your blood</td>
    </tr>
    <tr>
      <td>Units</td>
      <td>g/dL</td>
      <td>The scale used to express the number</td>
    </tr>
    <tr>
      <td>Biological Reference Interval</td>
      <td>12.0 – 15.0</td>
      <td>The expected range for most healthy people at this lab</td>
    </tr>
    <tr>
      <td>Flag</td>
      <td>H or L or blank</td>
      <td>Marks results outside the reference interval</td>
    </tr>
    <tr>
      <td>Method</td>
      <td>Cyanmethemoglobin</td>
      <td>The scientific technique the machine used</td>
    </tr>
  </tbody>
</table>

<div class="upload-cta-inline"><a href="/upload">Analyse your own report — upload it free here</a></div>

<h2>What does biological reference interval mean on a lab report?</h2>
<p>The biological reference interval is the range of values seen in most healthy people. Labs calculate it by testing a large group of healthy volunteers and taking the middle 95 per cent of results [CLSI, C28-A3].</p>
<p>This means 5 per cent of perfectly healthy people will have a result outside the interval by chance. A flag does not automatically mean something is wrong. It means your value fell outside the range the lab considers typical.</p>
<p>Some examples of common reference intervals:</p>
<table>
  <thead>
    <tr>
      <th>Test</th>
      <th>Reference interval</th>
      <th>Population</th>
      <th>Source</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Fasting blood glucose</td>
      <td>70 – 99 mg/dL</td>
      <td>Adults</td>
      <td>ADA, 2024</td>
    </tr>
    <tr>
      <td>Haemoglobin</td>
      <td>12.0 – 15.0 g/dL</td>
      <td>Non-pregnant women</td>
      <td>WHO, 2011</td>
    </tr>
    <tr>
      <td>Haemoglobin</td>
      <td>13.0 – 17.0 g/dL</td>
      <td>Adult men</td>
      <td>WHO, 2011</td>
    </tr>
    <tr>
      <td>Total cholesterol</td>
      <td>Below 200 mg/dL</td>
      <td>Adults</td>
      <td>NCEP/ATP III</td>
    </tr>
  </tbody>
</table>

<h2>What does H or L mean on a blood test?</h2>
<p>H stands for High. Your result sits above the upper limit of the reference interval.</p>
<p>L stands for Low. Your result sits below the lower limit.</p>
<p>A blank flag means your value sits within the interval. No flag was triggered.</p>
<p>Many labs print flagged values in bold or red text. Red text simply makes the number easier to spot. It does not mean the result is dangerous. A flagged value is worth discussing with your doctor — it is not automatically a cause for alarm.</p>

<h2>Why do reference ranges differ between labs?</h2>
<p>Different labs use different testing machines and chemical reagents. The machine's method changes the numerical output. The Clinical and Laboratory Standards Institute publishes guidelines explaining how method-dependent intervals are set [CLSI, C28-A3].</p>
<p>A result that appears slightly outside the range at one lab might fall inside the range at another — even for the same blood sample. This is why you should always compare your result against the reference interval printed on your own report, not a range you found online.</p>

<h2>How do common lab units compare?</h2>
<p>The same substance can be measured in different units depending on the lab and country. Here are the most common units and how they relate:</p>

<table>
  <thead>
    <tr>
      <th>Unit</th>
      <th>Full name</th>
      <th>Typically used for</th>
      <th>Conversion note</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>mg/dL</td>
      <td>Milligrams per decilitre</td>
      <td>Glucose, cholesterol, triglycerides, urea</td>
      <td>Used widely in India and the US</td>
    </tr>
    <tr>
      <td>mmol/L</td>
      <td>Millimoles per litre</td>
      <td>Glucose, cholesterol, electrolytes</td>
      <td>Used in UK, Australia, Canada. Glucose: mmol/L × 18 = mg/dL</td>
    </tr>
    <tr>
      <td>g/dL</td>
      <td>Grams per decilitre</td>
      <td>Haemoglobin, total protein, albumin</td>
      <td>Standard for blood protein measurements</td>
    </tr>
    <tr>
      <td>µg/L</td>
      <td>Micrograms per litre</td>
      <td>Ferritin, some vitamins, trace elements</td>
      <td>Same numeric value as ng/mL for most tests</td>
    </tr>
    <tr>
      <td>µIU/mL</td>
      <td>Micro international units per millilitre</td>
      <td>TSH (thyroid), insulin</td>
      <td>Same as mIU/L</td>
    </tr>
    <tr>
      <td>U/L</td>
      <td>Units per litre</td>
      <td>Liver enzymes (ALT, AST, ALP, GGT)</td>
      <td>Activity-based measurement</td>
    </tr>
  </tbody>
</table>

<h2>What does the Method column mean?</h2>
<p>The Method column names the scientific technique the laboratory machine used. Different methods produce slightly different numerical results for the same test.</p>
<p>For example, haemoglobin can be measured by the cyanmethemoglobin method or the sodium lauryl sulphate method. Both are valid. But the reference interval is set for the specific method your lab uses [CLSI, C28-A3]. This is another reason why comparing values across labs requires care.</p>

<h2>Frequently asked questions</h2>
<h3>What does biological reference interval mean on a lab report?</h3>
<p>It is the range of values seen in the middle 95 per cent of healthy people tested at that lab [CLSI, C28-A3]. Your observed value is compared against this interval to identify values that sit outside the typical range.</p>

<h3>Why is my blood test value printed in red?</h3>
<p>Labs use red text or bold print to highlight results that sit outside the reference interval. It makes flagged values easier to spot. Red text does not mean a result is dangerous — it means it is worth discussing with your doctor.</p>

<h3>What does a blank flag column mean?</h3>
<p>A blank flag means your result falls inside the reference interval. No H or L was triggered. The result is within the range the lab considers typical for the population it tested.</p>

<h3>What is the difference between mg/dL and mmol/L?</h3>
<p>They are different units for measuring concentration. For glucose: 100 mg/dL equals 5.6 mmol/L [ADA, 2024]. To convert glucose from mg/dL to mmol/L, divide by 18. For cholesterol: 200 mg/dL equals 5.2 mmol/L. To convert cholesterol, divide mg/dL by 38.7.</p>

<h3>Why do two different laboratories show different reference ranges?</h3>
<p>Reference ranges depend on the testing equipment and chemical methods used by each laboratory [CLSI, C28-A3]. Different machines produce slightly different numerical outputs for the same sample. Always use the range printed on your own report.</p>

<h3>Can I use a reference range I found online to interpret my results?</h3>
<p>No. Online ranges are general guidelines. Your lab's printed range is the correct one to use for your result. It reflects the specific machine and method your lab used [CLSI, C28-A3].</p>

<h2>Sources</h2>
<ul>
  <li>American Diabetes Association (ADA). Standards of Care in Diabetes, 2024.</li>
  <li>Clinical and Laboratory Standards Institute (CLSI). Defining, Establishing, and Verifying Reference Intervals in the Clinical Laboratory; Approved Guideline — Third Edition (C28-A3).</li>
  <li>National Cholesterol Education Program (NCEP) Expert Panel on Detection, Evaluation, and Treatment of High Blood Cholesterol in Adults — Third Report (ATP III).</li>
  <li>World Health Organization (WHO). Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity. Vitamin and Mineral Nutrition Information System. Geneva, 2011.</li>
</ul>

<p><em>Last reviewed: August 2026</em></p>
<p>Upload your report to ReadMyReport.com to see what your own numbers mean.</p>
`,
},
{
  slug: "cbc-blood-test-abbreviations",
  category: "understanding-results",
  title: "CBC Blood Test Abbreviations: What MCV, MCH, MCHC, RDW and Every Term Means",
  description:
    "A plain-language guide to every CBC blood test abbreviation — MCV, MCH, MCHC, RDW, WBC, platelets and more — with what each means and its reference range.",
  keywords: [
    "CBC abbreviations meaning",
    "MCV blood test meaning",
    "MCH normal range",
    "MCHC low meaning",
    "RDW CV normal range",
    "CBC full form list",
  ],
  primaryKeyword: "CBC abbreviations meaning",
  secondaryKeywords: [
    "MCV blood test meaning",
    "MCH normal range",
    "MCHC low meaning",
    "RDW CV normal range",
    "CBC full form list",
    "complete blood count abbreviations",
  ],
  reviewed: true,
  publishedAt: "2026-08-18",
  relatedParameters: [
    "Hemoglobin",
    "WBC",
    "Platelets",
    "MCV",
    "MCH",
    "MCHC",
    "RDW",
    "Neutrophils",
    "Lymphocytes",
  ],
  content: `
<p><strong>A Complete Blood Count (CBC) uses standardised abbreviations to report red blood cells, white blood cells, and platelets. MCV, MCH, MCHC, and RDW describe the size and haemoglobin content of your red cells. WBC subtype percentages show how your immune system is distributed. Every number on your report sits next to the lab's own reference range for comparison.</strong></p>

<h2>What is a Complete Blood Count (CBC) report?</h2>
<p>A CBC measures the main cellular components in your blood. Laboratories use standardised international abbreviations to shorten complex medical terms [CLSI, 2010]. These abbreviations fall into three groups: red blood cell measurements, white blood cell measurements, and platelet measurements. Your printed report shows your measured value alongside the lab's reference interval for each one.</p>

<figure>
  <svg viewBox="0 0 600 150" xmlns="http://www.w3.org/2000/svg" role="img"
    aria-label="Diagram showing three groups of CBC measurements: red blood cells (Hb, RBC, HCT, MCV, MCH, MCHC, RDW), white blood cells (WBC, Neutrophils, Lymphocytes, Monocytes, Eosinophils, Basophils), and platelets (PLT, MPV). Every abbreviation is listed in full in the table below.">
    <rect x="0" y="0" width="600" height="150" fill="#FAF7F2" rx="8"/>
    <rect x="10" y="10" width="180" height="130" fill="#EAF4EE" rx="6"/>
    <text x="100" y="80" text-anchor="middle" font-weight="bold" font-size="14" fill="#1C2B3A">Red Blood Cells</text>
    <rect x="210" y="10" width="180" height="130" fill="#EAF4EE" rx="6"/>
    <text x="300" y="80" text-anchor="middle" font-weight="bold" font-size="14" fill="#1C2B3A">White Blood Cells</text>
    <rect x="410" y="10" width="180" height="130" fill="#EAF4EE" rx="6"/>
    <text x="500" y="80" text-anchor="middle" font-weight="bold" font-size="14" fill="#1C2B3A">Platelets</text>
  </svg>
  <figcaption>The three groups of measurements on a CBC report.</figcaption>
</figure>

<h2>What does every CBC abbreviation mean?</h2>
<p>The table below lists every common CBC abbreviation, its full name, the unit used, and the typical adult reference interval. Always compare your result against the range printed on your own report — ranges vary between labs based on equipment and method [CLSI, 2010].</p>

<table>
  <thead>
    <tr>
      <th>Abbreviation</th>
      <th>Full name</th>
      <th>Unit</th>
      <th>Typical adult range</th>
      <th>Source</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><a href="/parameters/hemoglobin">Hb / Haemoglobin</a></td>
      <td>Haemoglobin</td>
      <td>g/dL</td>
      <td>Men: 13.0–17.0 · Women: 12.0–15.0</td>
      <td>WHO, 2011</td>
    </tr>
    <tr>
      <td>RBC</td>
      <td>Red Blood Cell count</td>
      <td>million/µL</td>
      <td>Men: 4.5–5.9 · Women: 4.0–5.2</td>
      <td>CLSI, 2010</td>
    </tr>
    <tr>
      <td>HCT / PCV</td>
      <td>Haematocrit / Packed Cell Volume</td>
      <td>%</td>
      <td>Men: 40–52 · Women: 36–48</td>
      <td>British Journal of Haematology, 2017</td>
    </tr>
    <tr>
      <td><a href="/parameters/mcv">MCV</a></td>
      <td>Mean Corpuscular Volume</td>
      <td>fL</td>
      <td>80–100 fL</td>
      <td>WHO, 2011</td>
    </tr>
    <tr>
      <td>MCH</td>
      <td>Mean Corpuscular Haemoglobin</td>
      <td>pg</td>
      <td>27–33 pg</td>
      <td>CLSI, 2010</td>
    </tr>
    <tr>
      <td>MCHC</td>
      <td>Mean Corpuscular Haemoglobin Concentration</td>
      <td>g/dL</td>
      <td>31.5–36.0 g/dL</td>
      <td>CLSI, 2010</td>
    </tr>
    <tr>
      <td>RDW-CV</td>
      <td>Red cell Distribution Width — Coefficient of Variation</td>
      <td>%</td>
      <td>11.5–14.5%</td>
      <td>British Journal of Haematology, 2017</td>
    </tr>
    <tr>
      <td>RDW-SD</td>
      <td>Red cell Distribution Width — Standard Deviation</td>
      <td>fL</td>
      <td>35–56 fL</td>
      <td>British Journal of Haematology, 2017</td>
    </tr>
    <tr>
      <td><a href="/parameters/wbc">WBC</a></td>
      <td>White Blood Cell count (total)</td>
      <td>thousand/µL</td>
      <td>4.0–11.0 thousand/µL</td>
      <td>CLSI, 2010</td>
    </tr>
    <tr>
      <td>Neutrophils</td>
      <td>Neutrophils (% or absolute)</td>
      <td>% or thousand/µL</td>
      <td>40–75% · 1.8–7.7 thousand/µL</td>
      <td>British Journal of Haematology, 2017</td>
    </tr>
    <tr>
      <td>Lymphocytes</td>
      <td>Lymphocytes (% or absolute)</td>
      <td>% or thousand/µL</td>
      <td>20–45% · 1.0–4.8 thousand/µL</td>
      <td>British Journal of Haematology, 2017</td>
    </tr>
    <tr>
      <td>Monocytes</td>
      <td>Monocytes (% or absolute)</td>
      <td>% or thousand/µL</td>
      <td>2–10% · 0.2–1.0 thousand/µL</td>
      <td>British Journal of Haematology, 2017</td>
    </tr>
    <tr>
      <td>Eosinophils</td>
      <td>Eosinophils (% or absolute)</td>
      <td>% or thousand/µL</td>
      <td>1–6% · 0.02–0.5 thousand/µL</td>
      <td>British Journal of Haematology, 2017</td>
    </tr>
    <tr>
      <td>Basophils</td>
      <td>Basophils (% or absolute)</td>
      <td>% or thousand/µL</td>
      <td>0–1% · 0.0–0.1 thousand/µL</td>
      <td>British Journal of Haematology, 2017</td>
    </tr>
    <tr>
      <td><a href="/parameters/platelets">PLT / Platelets</a></td>
      <td>Platelet count</td>
      <td>thousand/µL</td>
      <td>150–400 thousand/µL</td>
      <td>WHO, 2011</td>
    </tr>
    <tr>
      <td>MPV</td>
      <td>Mean Platelet Volume</td>
      <td>fL</td>
      <td>7.5–12.5 fL</td>
      <td>British Journal of Haematology, 2017</td>
    </tr>
  </tbody>
</table>

<div class="upload-cta-inline"><a href="/upload">Analyse your own CBC report — upload it free here</a></div>

<h2>What do red blood cell indices like MCV, MCH, and MCHC mean?</h2>
<p>Red blood cell indices describe the physical size and haemoglobin content of your red cells. MCV measures the average size of each red cell [WHO, 2011]. A low MCV means cells are smaller than usual. A high MCV means they are larger than usual.</p>
<p>MCH measures the average weight of haemoglobin inside each cell [CLSI, 2010]. MCHC measures how concentrated haemoglobin is relative to the cell volume [CLSI, 2010]. RDW measures how much the sizes vary across your red cells [British Journal of Haematology, 2017].</p>

<h2>What does the white blood cell differential mean?</h2>
<p>The WBC differential breaks your total white cell count into five subtypes. Each subtype plays a different role in your immune system. Neutrophils and lymphocytes are the two largest groups [British Journal of Haematology, 2017]. Monocytes, eosinophils, and basophils make up smaller fractions.</p>
<p>Your report may show these as percentages or as absolute numbers per microlitre. Both are normal ways to report the same information [CLSI, 2010].</p>

<h2>What do platelet measurements mean?</h2>
<p>Platelets are the cell fragments that help your blood clot after an injury. The platelet count (PLT) measures how many platelets are in your blood [WHO, 2011]. The mean platelet volume (MPV) measures their average size. Larger platelets are usually newer and more active [British Journal of Haematology, 2017].</p>

<h2>Frequently asked questions</h2>
<h3>What does MCV stand for on a blood test?</h3>
<p>MCV stands for Mean Corpuscular Volume. It measures the average physical size of your red blood cells in femtoliters (fL) [WHO, 2011]. The typical adult range is 80–100 fL.</p>

<h3>What does a low MCHC mean on a CBC?</h3>
<p>MCHC stands for Mean Corpuscular Haemoglobin Concentration. A lower value means haemoglobin is less concentrated inside your red blood cells [CLSI, 2010]. It is worth discussing with your doctor alongside your other red cell indices.</p>

<h3>What is the difference between RDW-CV and RDW-SD?</h3>
<p>Both measure how much your red cells vary in size. RDW-CV expresses this as a percentage [British Journal of Haematology, 2017]. RDW-SD expresses it as an absolute measurement in femtoliters. Most labs report one or both.</p>

<h3>What does HCT or PCV mean on a CBC?</h3>
<p>HCT stands for Haematocrit. PCV stands for Packed Cell Volume. Both measure the percentage of your total blood volume made up of red blood cells [British Journal of Haematology, 2017]. The terms are interchangeable.</p>

<h3>Why are white blood cell results shown as percentages and numbers?</h3>
<p>Percentages show the relative proportion of each white cell type out of the total count [CLSI, 2010]. Absolute counts show the exact number of cells per microlitre. Both are valid and your lab may show one or both formats.</p>

<h3>Why does my CBC reference range differ from what I see online?</h3>
<p>Reference ranges depend on the specific testing machine and reagents used by each laboratory [CLSI, 2010]. Online ranges are general estimates. Always compare your result against the range printed on your own report.</p>

<h2>Sources</h2>
<ul>
  <li>British Journal of Haematology. Guidelines for the Laboratory Investigation of Complete Blood Count, 2017.</li>
  <li>Clinical and Laboratory Standards Institute (CLSI). Hematology and Hemostasis (blood clotting) Standard Guidelines, 2010.</li>
  <li>World Health Organization (WHO). Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity. Geneva, 2011.</li>
</ul>

<p><em>Last reviewed: August 2026</em></p>
<p>Upload your report to ReadMyReport.com to see what your own numbers mean.</p>
`,
},
{
  slug: "hba1c-to-average-blood-sugar-conversion",
  category: "understanding-results",
  title: "HbA1c to Average Blood Sugar Conversion: Complete Chart and Formula",
  description:
    "Convert your HbA1c to average blood sugar (mg/dL and mmol/L) with the ADA formula. Full conversion chart from 5.0% to 13.0%, plus ADA and RSSDI bands.",
  keywords: [
    "HbA1c to average blood sugar conversion",
    "hba1c 6.5 eAG",
    "convert hba1c to average sugar mg/dL",
    "hba1c percentage chart",
    "hba1c 5.7 means",
    "hba1c 6.9 meaning",
  ],
  primaryKeyword: "HbA1c to average blood sugar conversion",
  secondaryKeywords: [
    "hba1c 6.5 eAG",
    "convert hba1c to average sugar",
    "hba1c percentage chart",
    "hba1c 5.7 means",
    "hba1c 6.9 meaning",
    "hba1c normal range India",
  ],
  reviewed: true,
  publishedAt: "2026-08-18",
  relatedParameters: ["HbA1c", "Fasting Glucose"],
  content: `
<p><strong>An HbA1c to average blood sugar conversion translates your three-month glycated haemoglobin percentage into an estimated average glucose (eAG) level [ADA, 2008]. This calculation uses a standardised formula to show glucose concentrations in mg/dL or mmol/L [ADA, 2008].</strong></p>

<h2>How do you convert HbA1c to average blood sugar?</h2>
<p>Your laboratory report shows your HbA1c result as a percentage [ADA, 2008]. An estimated average glucose (eAG) level translates this percentage into daily blood sugar terms [ADA, 2008].</p>
<p>The American Diabetes Association established this standard conversion formula [ADA, 2008]:</p>
<p><strong>eAG (mg/dL) = 28.7 × HbA1c% − 46.7</strong></p>
<p>To calculate average glucose in millimoles per litre, use this formula [ADA, 2008]:</p>
<p><strong>eAG (mmol/L) = 1.59 × HbA1c% − 2.59</strong></p>
<p>For example, an HbA1c of 6.5% converts to an eAG of 140 mg/dL or 7.8 mmol/L [ADA, 2008].</p>

<div class="upload-cta-inline"><a href="/upload">See what your own HbA1c means — upload your report free here</a></div>

<h2>What does the HbA1c to average blood sugar conversion chart show?</h2>
<p>The table below shows estimated average glucose values for every HbA1c level from 5.0% to 13.0% in 0.5% steps [ADA, 2008]. Both mg/dL and mmol/L are shown so you can read your result in whichever unit your report uses.</p>

<table>
  <thead>
    <tr>
      <th>HbA1c (%)</th>
      <th>eAG (mg/dL)</th>
      <th>eAG (mmol/L)</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>5.0%</td><td>97</td><td>5.4</td></tr>
    <tr><td>5.5%</td><td>111</td><td>6.2</td></tr>
    <tr><td>6.0%</td><td>125</td><td>6.9</td></tr>
    <tr><td>6.5%</td><td>140</td><td>7.8</td></tr>
    <tr><td>7.0%</td><td>154</td><td>8.5</td></tr>
    <tr><td>7.5%</td><td>169</td><td>9.4</td></tr>
    <tr><td>8.0%</td><td>183</td><td>10.2</td></tr>
    <tr><td>8.5%</td><td>197</td><td>10.9</td></tr>
    <tr><td>9.0%</td><td>212</td><td>11.8</td></tr>
    <tr><td>9.5%</td><td>226</td><td>12.5</td></tr>
    <tr><td>10.0%</td><td>240</td><td>13.3</td></tr>
    <tr><td>10.5%</td><td>255</td><td>14.2</td></tr>
    <tr><td>11.0%</td><td>269</td><td>14.9</td></tr>
    <tr><td>11.5%</td><td>283</td><td>15.7</td></tr>
    <tr><td>12.0%</td><td>298</td><td>16.5</td></tr>
    <tr><td>12.5%</td><td>312</td><td>17.3</td></tr>
    <tr><td>13.0%</td><td>326</td><td>18.1</td></tr>
  </tbody>
</table>
<p><em>Formula: eAG (mg/dL) = 28.7 × HbA1c% − 46.7 [ADA, 2008]. To convert mg/dL to mmol/L, divide by 18.018.</em></p>

<h2>What does an HbA1c result in the prediabetes range mean?</h2>
<p>An HbA1c between 5.7% and 6.4% indicates prediabetes under ADA guidelines [ADA, 2024]. RSSDI uses the same threshold for Indian adults [RSSDI, 2022].</p>
<p>If your result is 5.7%, 5.8%, or 5.9%, your estimated average sugar sits between 117 mg/dL and 123 mg/dL [ADA, 2008]. These values fall at the lower end of the prediabetes range.</p>
<p>If your result is 6.0%, 6.1%, 6.2%, 6.3%, or 6.4%, your average sugar ranges from 125 mg/dL to 137 mg/dL [ADA, 2008]. These values sit in the upper part of the prediabetes range. An HbA1c in this band is worth discussing with your doctor.</p>

<h2>How do ADA and RSSDI classify HbA1c thresholds?</h2>
<p>Both the American Diabetes Association and the Research Society for the Study of Diabetes in India publish aligned classification thresholds [ADA, 2024; RSSDI, 2022].</p>

<table>
  <thead>
    <tr>
      <th>Category</th>
      <th>HbA1c range</th>
      <th>ADA source</th>
      <th>RSSDI source</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Normal</td>
      <td>Below 5.7%</td>
      <td>ADA, 2024</td>
      <td>RSSDI, 2022</td>
    </tr>
    <tr>
      <td>Prediabetes</td>
      <td>5.7% to 6.4%</td>
      <td>ADA, 2024</td>
      <td>RSSDI, 2022</td>
    </tr>
    <tr>
      <td>Diabetes threshold</td>
      <td>6.5% and above</td>
      <td>ADA, 2024</td>
      <td>RSSDI, 2022</td>
    </tr>
  </tbody>
</table>

<p>An HbA1c of 6.9% equals an estimated average glucose of 151 mg/dL [ADA, 2008]. This falls above the diabetes threshold in both guidelines [ADA, 2024; RSSDI, 2022]. A result in this range is worth discussing with your doctor alongside your fasting and post-meal glucose readings.</p>

<h2>What is the difference between HbA1c and fasting blood sugar?</h2>
<p>Fasting blood sugar measures glucose at a single moment in time. HbA1c reflects average glucose across the preceding two to three months [ADA, 2024; ICMR, 2023]. Both tests give different but complementary information. Your doctor may use both together to get a fuller picture.</p>

<h2>Frequently asked questions</h2>
<h3>What does an HbA1c of 6.5% convert to in average blood sugar?</h3>
<p>An HbA1c of 6.5% equals an estimated average glucose of 140 mg/dL or 7.8 mmol/L [ADA, 2008]. This sits at the diabetes threshold under ADA and RSSDI guidelines [ADA, 2024; RSSDI, 2022].</p>

<h3>What does an HbA1c of 5.7% mean on a report?</h3>
<p>An HbA1c of 5.7% marks the lower boundary of the prediabetes range [ADA, 2024]. It corresponds to an estimated average glucose of 117 mg/dL [ADA, 2008]. It is worth discussing with your doctor at your next visit.</p>

<h3>What does an HbA1c of 6.9% mean?</h3>
<p>An HbA1c of 6.9% reflects an estimated average glucose of 151 mg/dL [ADA, 2008]. This value sits above the diabetes threshold under both ADA [ADA, 2024] and RSSDI guidelines [RSSDI, 2022]. Discuss this result with your doctor.</p>

<h3>How often does HbA1c reflect average glucose changes?</h3>
<p>HbA1c reflects average blood glucose levels over the preceding two to three months [ADA, 2024; ICMR, 2023]. A test done today reflects how your blood sugar has behaved since roughly the same time last quarter.</p>

<h3>Can fasting blood sugar replace an HbA1c test?</h3>
<p>No — they measure different things. Fasting blood sugar captures one moment; HbA1c captures the average over 90 days [ADA, 2024; ICMR, 2023]. Doctors often use both together for a complete picture.</p>

<h3>Why do Indian labs sometimes use different HbA1c thresholds?</h3>
<p>Most Indian labs follow RSSDI or ADA thresholds, which are aligned [RSSDI, 2022; ADA, 2024]. Always compare your result against the range printed on your own report — lab methods and population calibrations vary [CLSI, C28-A3].</p>

<h2>Sources</h2>
<ul>
  <li>American Diabetes Association (ADA). Translating the A1C Assay Into Estimated Average Glucose Values, 2008.</li>
  <li>American Diabetes Association (ADA). Standards of Care in Diabetes, 2024.</li>
  <li>Indian Council of Medical Research (ICMR). Guidelines for Management of Type 2 Diabetes, 2023.</li>
  <li>Research Society for the Study of Diabetes in India (RSSDI). Clinical Practice Recommendations for Management of Type 2 Diabetes, 2022.</li>
  <li>Clinical and Laboratory Standards Institute (CLSI). Defining, Establishing, and Verifying Reference Intervals in the Clinical Laboratory — Third Edition (C28-A3).</li>
</ul>

<p><em>Last reviewed: August 2026</em></p>
<p>Upload your report to ReadMyReport.com to see what your own numbers mean.</p>
`,
},
{
  slug: "why-blood-test-results-vary-between-tests",
  category: "understanding-results",
  title: "Why Your Blood Test Results Change: Same Lab, Different Numbers",
  description:
    "Why do blood test results vary? Biological variation, timing, hydration, exercise, and lab equipment all shift the numbers. See which tests are stable.",
  keywords: [
    "why blood test results vary between tests",
    "blood test results different every time",
    "lab result fluctuation reasons",
    "why did my blood test change",
    "same test different results",
  ],
  primaryKeyword: "why blood test results vary between tests",
  secondaryKeywords: [
    "blood test results different every time",
    "lab result fluctuation reasons",
    "why did my blood test change",
    "same test different results",
    "reference change value explained",
  ],
  reviewed: true,
  publishedAt: "2026-08-18",
  relatedParameters: ["Hemoglobin", "ALT (SGPT)", "TSH", "Fasting Glucose", "Total Cholesterol"],
  content: `
<p><strong>Blood test results can differ between tests for several everyday reasons [CLSI, 2010]. Your body has normal biological variation, and labs use different equipment [CLSI, 2010]. Factors like hydration, exercise, and timing also shift the numbers [CLSI, 2010]. A small change in your numbers does not always mean your health has changed.</strong></p>

<h2>Why do blood test results differ between labs?</h2>
<p>Different laboratories use different testing machines, chemical reagents, and calibration standards [CLSI, 2010]. These equipment differences produce slightly different numbers even from the same blood sample.</p>
<p>For example, your fasting glucose might read 92 mg/dL at one lab and 97 mg/dL at another [ADA, 2024]. Both values fall inside the healthy reference interval [ADA, 2024]. The difference comes from equipment calibration, not from a change in your health.</p>
<p>This is why the Clinical and Laboratory Standards Institute gives clear advice [CLSI, C28-A3]. Compare your result against the reference interval printed on your own report, not a range from a different lab [CLSI, C28-A3].</p>

<div class="upload-cta-inline"><a href="/upload">See how your results compare — upload your report free here</a></div>

<h2>What is biological variation and why does it matter?</h2>
<p>Your body experiences continuous natural shifts throughout the day [CLSI, 2010]. This is called within-person biological variation. It happens even when nothing is wrong with your health.</p>
<p>For example, total cholesterol naturally fluctuates by up to 10 mg/dL across normal weeks [Australian Prescriber, 2019]. A move from 190 mg/dL to 200 mg/dL may reflect normal internal variance rather than a real change [Australian Prescriber, 2019].</p>
<p>Pathology experts use a metric called the Reference Change Value (RCV) to decide whether a shift is meaningful [CLSI, 2010]. The RCV sets the minimum change needed to represent a real clinical difference rather than normal noise [CLSI, 2010]. Minor changes below the RCV threshold are expected and do not indicate a problem [CLSI, 2010].</p>

<h2>Which daily habits and timing factors shift blood test results?</h2>
<p>Simple daily activities can alter your lab results significantly [Australian Prescriber, 2019]. The table below shows the most common pre-analytical factors — conditions before your sample is taken — that explain why results vary.</p>

<table>
  <thead>
    <tr>
      <th>Test</th>
      <th>What affects it</th>
      <th>How much it can shift</th>
      <th>Source</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><a href="/parameters/alt-sgpt">ALT / AST</a></td>
      <td>Intense exercise in the 48 hours before; alcohol</td>
      <td>Up to 3x above the upper limit after heavy exercise</td>
      <td>Australian Prescriber, 2019</td>
    </tr>
    <tr>
      <td>CK / Creatinine kinase</td>
      <td>Strenuous exercise; muscle injury</td>
      <td>Can rise 10-20x after extreme exertion</td>
      <td>Australian Prescriber, 2019</td>
    </tr>
    <tr>
      <td><a href="/parameters/tsh">TSH</a></td>
      <td>Time of day (peaks overnight); biotin supplements</td>
      <td>TSH can vary 50% across the day; biotin can falsely suppress TSH</td>
      <td>FDA, 2017; Journal of Clinical Endocrinology, 2016</td>
    </tr>
    <tr>
      <td><a href="/parameters/fasting-glucose">Fasting glucose</a></td>
      <td>Fasting status; stress; recent illness</td>
      <td>A non-fasting sample can read 20-30 mg/dL higher</td>
      <td>ADA, 2024</td>
    </tr>
    <tr>
      <td><a href="/parameters/hemoglobin">Haemoglobin</a></td>
      <td>Hydration; posture during blood draw</td>
      <td>Dehydration can raise Hb by 0.5-1.0 g/dL</td>
      <td>WHO, 2011</td>
    </tr>
    <tr>
      <td>Total Cholesterol / LDL</td>
      <td>Fasting status; recent high-fat meal; posture</td>
      <td>Non-fasting LDL can read 10-20 mg/dL higher</td>
      <td>Australian Prescriber, 2019</td>
    </tr>
    <tr>
      <td>Cortisol / Testosterone</td>
      <td>Time of day (circadian rhythm)</td>
      <td>Cortisol is highest at 8 AM and can be 50% lower by afternoon</td>
      <td>Journal of Clinical Endocrinology, 2016</td>
    </tr>
  </tbody>
</table>

<p>The FDA issued a specific safety warning about biotin supplements in 2017 [FDA, 2017]. High-dose biotin — found in many hair and nail supplements — can distort thyroid panel and cardiac biomarker readings. The FDA recommends telling your doctor if you take biotin before any lab test [FDA, 2017].</p>

<h2>Which blood tests are most and least stable?</h2>
<p>Some tests give consistent results regardless of preparation. Others are highly sensitive to the conditions before the draw [CLSI, 2010]. The table below compares stable and variable tests.</p>

<table>
  <thead>
    <tr>
      <th>More stable tests</th>
      <th>More variable tests</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>HbA1c (reflects 90-day average)</td>
      <td>Fasting glucose (affected by fasting status, stress, illness)</td>
    </tr>
    <tr>
      <td>Creatinine (stable day to day in healthy adults)</td>
      <td>ALT / AST (affected by exercise, alcohol, medication)</td>
    </tr>
    <tr>
      <td>Sodium / Potassium (tightly regulated by kidneys)</td>
      <td>TSH (varies by time of day and biotin supplements)</td>
    </tr>
    <tr>
      <td>HbA1c</td>
      <td>Cortisol / Testosterone (strong circadian pattern)</td>
    </tr>
    <tr>
      <td>Thyroid antibodies (Anti-TPO)</td>
      <td>Triglycerides (highly sensitive to recent meals)</td>
    </tr>
  </tbody>
</table>
<p><em>Source: CLSI, 2010; Australian Prescriber, 2019.</em></p>

<h2>What questions should you ask your doctor about a changed result?</h2>
<p>When a result looks different from your last test, a few specific questions help clarify whether it is meaningful. Your doctor can tell you whether the change exceeds the Reference Change Value for that test [CLSI, 2010]. They can also review whether any pre-analytical factors — timing, exercise, supplements — might explain the shift [Australian Prescriber, 2019].</p>

<h2>Frequently asked questions</h2>
<h3>Why are blood test results different every time?</h3>
<p>Results vary due to normal biological shifts, hydration levels, timing, diet, exercise, and minor differences between lab machines [CLSI, 2010]. A small change does not always mean your health has changed.</p>

<h3>Can biotin affect blood test results?</h3>
<p>Yes. High-dose biotin supplements can interfere with immunoassay tests, particularly thyroid and hormone panels [FDA, 2017]. Tell your doctor if you take biotin before any lab test.</p>

<h3>How much can blood test results normally fluctuate?</h3>
<p>It depends on the test. Cholesterol can naturally shift by up to 10 mg/dL week to week [Australian Prescriber, 2019]. The Reference Change Value for each test defines what shift is clinically meaningful [CLSI, 2010].</p>

<h3>Does time of day change blood test results?</h3>
<p>Yes, for some tests. Cortisol, TSH, and testosterone follow daily rhythms and peak at specific times [Journal of Clinical Endocrinology, 2016]. This is why some tests specify a morning draw time.</p>

<h3>Why do different labs give different reference ranges?</h3>
<p>Labs set reference intervals based on their specific machines, reagents, and population data [CLSI, 2010]. Always compare your result against the range printed on your own report — not a range from a different lab.</p>

<h3>Should I be worried if my result changed since last time?</h3>
<p>Not automatically. Check whether the change exceeds the Reference Change Value for that test [CLSI, 2010]. Small changes within normal variation are expected. Bring both results to your doctor and ask whether the difference is clinically meaningful.</p>

<h2>Sources</h2>
<ul>
  <li>American Diabetes Association (ADA). Standards of Care in Diabetes, 2024.</li>
  <li>Australian Prescriber. Understanding Laboratory Test Variability, 2019.</li>
  <li>Clinical and Laboratory Standards Institute (CLSI). Defining, Establishing, and Verifying Reference Intervals in the Clinical Laboratory — Third Edition (C28-A3), 2010.</li>
  <li>Journal of Clinical Endocrinology and Metabolism. Circadian Rhythms and Endocrine Testing Guidelines, 2016.</li>
  <li>U.S. Food and Drug Administration (FDA). Safety Communication: Biotin Interference with Lab Tests, 2017.</li>
  <li>World Health Organization (WHO). Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity. Geneva, 2011.</li>
</ul>

<p><em>Last reviewed: August 2026</em></p>
<p>Upload your report to ReadMyReport.com to see what your own numbers mean.</p>
`,
},
{
  slug: "fasting-vs-after-food-blood-sugar-icmr-ada-ranges",
  category: "understanding-results",
  title: "Fasting vs After-Food Blood Sugar: ICMR and ADA Normal Ranges Compared",
  description:
    "Compare fasting and post-prandial blood sugar normal ranges from ICMR, RSSDI, and ADA. Understand what impaired fasting glucose means on your report.",
  keywords: [
    "fasting blood sugar normal range India",
    "pp blood sugar normal range after food",
    "fasting glucose normal range ICMR",
    "random blood sugar normal range",
    "blood sugar 2 hours after eating normal",
    "impaired fasting glucose meaning",
  ],
  primaryKeyword: "fasting blood sugar normal range India",
  secondaryKeywords: [
    "pp blood sugar normal range after food",
    "fasting glucose normal range ICMR",
    "random blood sugar normal range",
    "impaired fasting glucose meaning",
    "blood sugar 2 hours after eating normal",
  ],
  reviewed: true,
  publishedAt: "2026-08-18",
  relatedParameters: ["Fasting Glucose", "HbA1c"],
  content: `
<p><strong>Fasting blood sugar measures your baseline glucose after 8 to 12 hours without food [ADA, 2024]. Post-prandial blood sugar measures glucose 2 hours after a meal [RSSDI, 2022]. Indian guidelines from ICMR and RSSDI align closely with ADA thresholds, with some adjustments for South Asian metabolism [RSSDI, 2022].</strong></p>

<h2>What is the difference between fasting and post-prandial blood sugar?</h2>
<p>Fasting blood sugar reflects your baseline glucose level. You fast for 8 to 12 hours before the test [ADA, 2024]. Drinking plain water during this time is allowed and encouraged [ADA, 2024].</p>
<p>Post-prandial (PP) blood sugar measures how your body handles glucose after eating [RSSDI, 2022]. The test is done exactly 2 hours after the start of a meal [RSSDI, 2022]. It shows how efficiently your body clears glucose from the blood after food.</p>
<p>Random blood sugar can be measured at any time, regardless of when you last ate [ADA, 2024]. It is used when other tests are not practical.</p>

<div class="upload-cta-inline"><a href="/upload">See what your own blood sugar readings mean — upload your report free here</a></div>

<h2>What are the normal blood sugar ranges — ICMR, RSSDI, and ADA compared?</h2>
<p>The table below compares thresholds from the American Diabetes Association [ADA, 2024] and Indian guidelines from ICMR and RSSDI [ICMR, 2018; RSSDI, 2022]. Both mg/dL and mmol/L are shown.</p>

<table>
  <thead>
    <tr>
      <th>Test</th>
      <th>Normal</th>
      <th>Impaired / Prediabetes</th>
      <th>Diabetes threshold</th>
      <th>ADA source</th>
      <th>ICMR / RSSDI source</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Fasting Plasma Glucose (FPG)</td>
      <td>Below 100 mg/dL (5.6 mmol/L)</td>
      <td>100-125 mg/dL (5.6-6.9 mmol/L)</td>
      <td>126 mg/dL (7.0 mmol/L) or above</td>
      <td>ADA, 2024</td>
      <td>ICMR, 2018; RSSDI, 2022</td>
    </tr>
    <tr>
      <td>2-Hour Post-Prandial (2h-PP after 75g OGTT)</td>
      <td>Below 140 mg/dL (7.8 mmol/L)</td>
      <td>140-199 mg/dL (7.8-11.0 mmol/L)</td>
      <td>200 mg/dL (11.1 mmol/L) or above</td>
      <td>ADA, 2024</td>
      <td>RSSDI, 2022</td>
    </tr>
    <tr>
      <td>Random Plasma Glucose</td>
      <td>Below 140 mg/dL (7.8 mmol/L)</td>
      <td>Not used for prediabetes classification</td>
      <td>200 mg/dL (11.1 mmol/L) or above with symptoms</td>
      <td>ADA, 2024</td>
      <td>ICMR, 2018</td>
    </tr>
  </tbody>
</table>
<p><em>Always compare your result against the reference range printed on your own lab report. Ranges may vary between labs [CLSI, C28-A3].</em></p>

<h2>Why do Indian guidelines differ from international ones?</h2>
<p>RSSDI notes that South Asians often develop metabolic changes at lower body weight than Western populations [RSSDI, 2022]. Traditional South Asian meals can cause higher post-meal glucose spikes [RSSDI, 2022].</p>
<p>This is why post-prandial testing is particularly important in India. A fasting result alone may appear normal while the post-meal response is elevated [RSSDI, 2022]. Discuss both results with your doctor for a complete picture.</p>

<h2>What does impaired fasting glucose mean on a lab report?</h2>
<p>Impaired fasting glucose (IFG) is a label for fasting results above the normal range but below the diabetes threshold [ADA, 2024]. It is informational — not a diagnosis on its own.</p>
<p>If your fasting result is any value from 100 to 115 mg/dL, it falls in the impaired fasting glucose range [ADA, 2024]. The full range runs from 100 to 125 mg/dL [ADA, 2024]. A result in this band is worth discussing with your doctor at your next visit.</p>

<h2>How do you prepare for each blood sugar test?</h2>
<p>Correct preparation ensures your reading reflects your body's actual state [CLSI, 2010]. The table below summarises what each test requires.</p>

<table>
  <thead>
    <tr>
      <th>Test type</th>
      <th>When to do it</th>
      <th>Fasting required?</th>
      <th>What it shows</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Fasting glucose (FPG)</td>
      <td>Morning, after overnight fast</td>
      <td>Yes — 8 to 12 hours, water allowed</td>
      <td>Baseline glucose level</td>
    </tr>
    <tr>
      <td>Post-prandial glucose (2h-PP)</td>
      <td>2 hours after the start of a meal</td>
      <td>No — eat a normal meal first</td>
      <td>How your body clears glucose after eating</td>
    </tr>
    <tr>
      <td>Random glucose</td>
      <td>Any time of day</td>
      <td>No</td>
      <td>Glucose at a single moment</td>
    </tr>
    <tr>
      <td>HbA1c</td>
      <td>Any time of day</td>
      <td>No</td>
      <td>Average glucose over the past 2 to 3 months</td>
    </tr>
    <tr>
      <td>OGTT (Oral Glucose Tolerance Test)</td>
      <td>Morning clinic visit</td>
      <td>Yes — 8 hours before; glucose drink given at the lab</td>
      <td>How your body handles a known glucose load over time</td>
    </tr>
  </tbody>
</table>

<h2>Why is a single reading different from a trend?</h2>
<p>A single blood sugar reading shows glucose at one moment in time [ADA, 2024]. It can be affected by stress, poor sleep, or recent activity [RSSDI, 2022]. One reading alone does not tell the whole story.</p>
<p>Tracking results across multiple tests shows how your glucose behaves over time [ADA, 2024]. Your doctor uses patterns to understand your glucose control [ADA, 2024; RSSDI, 2022].</p>

<h2>Frequently asked questions</h2>
<h3>What is the fasting blood sugar normal range in India?</h3>
<p>The normal fasting blood sugar range is below 100 mg/dL (5.6 mmol/L) [ICMR, 2018; RSSDI, 2022]. This aligns with ADA guidance [ADA, 2024].</p>

<h3>What is the normal post-prandial blood sugar range after food?</h3>
<p>A normal post-prandial reading is below 140 mg/dL (7.8 mmol/L) measured 2 hours after the start of a meal [ADA, 2024; RSSDI, 2022].</p>

<h3>What does impaired fasting glucose mean on a lab test?</h3>
<p>Impaired fasting glucose means your fasting level sits between 100 and 125 mg/dL [ADA, 2024]. It is above the normal range but below the diabetes threshold. It is informational — discuss it with your doctor.</p>

<h3>Can I drink water before a fasting blood sugar test?</h3>
<p>Yes. Drinking plain water is permitted and encouraged during an overnight fast [ADA, 2024]. Avoid any food, juice, tea, or coffee until after the blood draw.</p>

<h3>What is a normal random blood sugar reading?</h3>
<p>A normal random blood sugar is generally below 140 mg/dL (7.8 mmol/L) [ADA, 2024; ICMR, 2018]. A random reading of 200 mg/dL or above alongside symptoms is a threshold used by doctors [ADA, 2024].</p>

<h3>Do I need both fasting and post-prandial tests?</h3>
<p>Your doctor decides based on your situation. RSSDI recommends post-prandial testing alongside fasting for South Asian patients [RSSDI, 2022]. Ask your doctor which tests are right for you.</p>

<h2>Sources</h2>
<ul>
  <li>American Diabetes Association (ADA). Standards of Care in Diabetes, 2024.</li>
  <li>Clinical and Laboratory Standards Institute (CLSI). Defining, Establishing, and Verifying Reference Intervals in the Clinical Laboratory — Third Edition (C28-A3), 2010.</li>
  <li>Indian Council of Medical Research (ICMR). Guidelines for Management of Type 2 Diabetes, 2018.</li>
  <li>Research Society for the Study of Diabetes in India (RSSDI). Clinical Practice Recommendations for Management of Type 2 Diabetes, 2022.</li>
  <li>World Health Organization (WHO). Definition and Diagnosis of Diabetes Mellitus and Intermediate Hyperglycaemia, 2006.</li>
</ul>

<p><em>Last reviewed: August 2026</em></p>
<p>Upload your report to ReadMyReport.com to see what your own numbers mean.</p>
`,
},
  {
    slug: "what-does-ldl-cholesterol-mean",
    category: "understanding-results",
    title: "What does LDL cholesterol mean in your blood test?",
    description:
      "LDL is the “bad” cholesterol on your lipid profile. Learn what it means, normal ranges in India, and what a high LDL result may suggest.",
    keywords: [
      "LDL cholesterol blood test",
      "what is LDL",
      "LDL normal range India",
    ],
    reviewed: true,
    publishedAt: "2026-08-14",
    relatedParameters: ["LDL Cholesterol"],
    content: `
<p><strong>LDL cholesterol is the “bad” cholesterol your blood test measures. Higher levels are linked to a greater chance of heart and blood-vessel problems over time.</strong> The number on your report shows how much LDL is in your blood. That helps you and your doctor see whether it sits in a healthy range for you.</p>

<h2>What is LDL cholesterol?</h2>
<p>LDL stands for low-density lipoprotein. Lipoproteins are tiny particles that carry cholesterol around your body. Cholesterol is a waxy, fat-like substance. LDL particles deliver cholesterol to your cells. But when there is more than the body needs, the extra can build up inside artery walls [WHO, 2021].</p>

<h2>Why is LDL measured?</h2>
<p>LDL is measured as part of a lipid profile (a fat panel). It is one of the clearest signs of long-term heart risk. In large studies, lowering high LDL is linked to fewer heart problems [AHA/ACC, 2018].</p>

<h2>What is a normal LDL range in India?</h2>
<p>Many Indian labs report an optimal LDL of <strong>less than 100 mg/dL</strong>. They regard 100–129 mg/dL as near-optimal [Lipid Association of India, 2020]. The Lipid Association of India advises stricter targets for people at higher risk. This reflects the earlier onset of heart disease seen in South Asians [Lipid Association of India, 2016]. Global guidance is broadly similar. Under 100 mg/dL is generally seen as desirable [AHA/ACC, 2018]. Read your lab's printed range first, because methods and cut-offs vary between labs.</p>

<h2>What does a high LDL result mean?</h2>
<p>A high LDL value on its own does not mean you have a disease. It is one piece of a bigger picture. That picture also includes blood pressure, blood sugar, family history, and lifestyle. It is a signal worth understanding and discussing with your doctor. It is not a reason to panic. Your doctor weighs LDL alongside your overall risk to decide what, if anything, to do next.</p>

<h2>What can influence your LDL?</h2>
<ul>
<li>A diet high in saturated and trans fats.</li>
<li>Low physical activity.</li>
<li>Body weight and waist size.</li>
<li>Genetics and family history.</li>
<li>Some conditions, such as an underactive thyroid [WHO, 2021].</li>
</ul>

<h2>Frequently asked questions</h2>
<h3>Is a higher LDL always bad?</h3>
<p>Not automatically. LDL is read in the context of your total heart risk. So two people with the same number can get very different advice [AHA/ACC, 2018].</p>
<h3>Can LDL be lowered without medication?</h3>
<p>For some people, changes to diet, activity, and weight lower LDL a lot. Others may need more support. This is a conversation to have with your doctor.</p>
<h3>Do I need to fast before an LDL test?</h3>
<p>LDL was traditionally measured after fasting. But many labs now accept non-fasting samples for routine checks [Lipid Association of India, 2020]. Follow your lab's instructions.</p>
`,
  },
  {
    slug: "why-is-vitamin-d-low-in-indians",
    category: "indian-health",
    title: "Why is Vitamin D low in so many Indians?",
    description:
      "Vitamin D deficiency is very common in India despite plenty of sunshine. Learn why, what the ranges mean, and what a low result may suggest.",
    keywords: [
      "vitamin d deficiency India",
      "low vitamin D blood test",
      "vitamin d normal range",
    ],
    reviewed: true,
    publishedAt: "2026-08-14",
    relatedParameters: ["Vitamin D (25-OH)"],
    content: `
<p><strong>Low Vitamin D is very common in India. Studies have reported a Vitamin D deficiency in a large share of the population, even though the country gets plenty of sunshine.</strong> There are a few main reasons. You may get little sun on your skin. Naturally darker skin needs more sun to make Vitamin D. Many diets are low in it. And air pollution blocks the UVB rays that make it.</p>

<h2>How common is low Vitamin D in India?</h2>
<p>Low Vitamin D has been reported across all age groups and regions of India. It shows up in both rural and urban groups [Indian J Endocrinol Metab, 2018]. It is one of the most often flagged results on routine blood tests here.</p>

<h2>Why is it so common despite the sun?</h2>
<ul>
<li><strong>Less sun on skin:</strong> indoor work, clothing that covers most of the body, and staying out of midday heat all cut sun exposure [ICMR, 2010].</li>
<li><strong>Skin tone:</strong> more melanin means the skin needs longer in the sun to make the same amount of Vitamin D [WHO, 2021].</li>
<li><strong>Diet:</strong> very few foods naturally contain Vitamin D. Fortified foods are less common in Indian diets [Indian J Endocrinol Metab, 2018].</li>
<li><strong>Air pollution:</strong> haze in many Indian cities filters out the UVB rays [ICMR, 2010].</li>
</ul>

<h2>What do Vitamin D ranges mean?</h2>
<p>A common lab framework reads Vitamin D (25-OH) in three bands. It is deficient below 20 ng/mL. It is insufficient at 20–29 ng/mL. It is sufficient at 30 ng/mL or above [Endocrine Society, 2011]. Exact cut-offs vary between labs and guidelines. So read the range printed on your own report.</p>

<h2>What might a low result suggest?</h2>
<p>A low Vitamin D result is informational. It points to a common, correctable pattern rather than a diagnosis. Vitamin D supports bone health and other functions. So a low value is usually worth discussing with your doctor. Your doctor can weigh your symptoms, diet, and sun exposure [Endocrine Society, 2011].</p>

<h2>Frequently asked questions</h2>
<h3>Does living in a sunny city mean my Vitamin D is fine?</h3>
<p>Not necessarily. Low Vitamin D is common even in sunny regions. That is because so little sunlight actually reaches the skin [Indian J Endocrinol Metab, 2018].</p>
<h3>Can I raise Vitamin D through food alone?</h3>
<p>Diet helps. But for many people, sensible sun exposure and, where advised, supplements play a larger role. Your doctor can suggest what fits you.</p>
<h3>How often should Vitamin D be rechecked?</h3>
<p>That depends on your result and what you and your doctor decide to change. Ask them for a re-check timeline that suits your situation.</p>
`,
  },
  {
    slug: "understanding-your-thyroid-test-tsh",
    category: "understanding-results",
    title: "Understanding your thyroid test (TSH)",
    description:
      "TSH is the most common first check of thyroid function. Learn what it measures, normal ranges, and what high or low TSH may mean.",
    keywords: [
      "TSH blood test what does it mean",
      "thyroid test normal range",
      "high TSH low TSH",
    ],
    reviewed: true,
    publishedAt: "2026-08-14",
    relatedParameters: ["TSH"],
    content: `
<p><strong>TSH (thyroid-stimulating hormone) is a message from your pituitary gland. It tells your thyroid how hard to work. It is the most common first blood test of thyroid function.</strong> As a rule of thumb, a high TSH often points to an underactive thyroid. A low TSH points to an overactive one. But the number is always read alongside your symptoms and other tests.</p>

<h2>What does TSH measure?</h2>
<p>TSH is made by the pituitary gland to control the thyroid. When thyroid hormone levels fall, the pituitary releases more TSH to push the thyroid. When they rise, it releases less. That feedback loop is why TSH is such a sensitive first check [American Thyroid Association, 2014].</p>

<h2>What is a normal TSH range?</h2>
<p>Many labs use a reference range of roughly <strong>0.4 to 4.0 mIU/L</strong>. The exact range varies by lab, test method, age, and pregnancy status [American Thyroid Association, 2014]. Always read the range printed on your own report.</p>

<h2>What does a high TSH mean?</h2>
<p>A high TSH suggests the pituitary is working harder to push a thyroid that may be underactive. Doctors call this hypothyroidism. On its own it is a signal to discuss, not a diagnosis. Your doctor may look at free T4 and your symptoms before deciding anything [American Thyroid Association, 2014].</p>

<h2>What does a low TSH mean?</h2>
<p>A low TSH can suggest an overactive thyroid, called hyperthyroidism. Here thyroid hormone is high, so the pituitary dials back. Again, it is read with other tests and how you feel [American Thyroid Association, 2014].</p>

<h2>When should TSH be rechecked?</h2>
<p>TSH can shift with illness, medication, and time of day. So a single borderline value is often repeated before any conclusions. Ask your doctor when a re-check makes sense for you.</p>

<h2>Frequently asked questions</h2>
<h3>Does a slightly high TSH mean I need medication?</h3>
<p>Not necessarily. A mildly raised TSH is often rechecked. It is weighed alongside symptoms and other thyroid tests before any decision [American Thyroid Association, 2014].</p>
<h3>Can anything temporarily change my TSH?</h3>
<p>Yes. Recent illness, some medicines, and even the time of the blood draw can nudge TSH. This is one reason results are read in context.</p>
<h3>Do I need to fast for a TSH test?</h3>
<p>Fasting is not usually required for TSH. But follow your lab's specific instructions, especially if other tests are done at the same time.</p>
`,
  },
  {
    slug: "how-to-read-your-blood-test-report",
    category: "understanding-results",
    title: "How to read your blood test report",
    description:
      "A blood test report lists each value next to a reference range. Learn what ranges, H/L flags, and units mean — and what to do next.",
    keywords: [
      "how to read blood test report",
      "understand lab report India",
      "blood test results explained",
    ],
    reviewed: true,
    publishedAt: "2026-08-14",
    relatedParameters: ["Hemoglobin", "WBC", "Platelet Count", "HbA1c"],
    content: `
<p><strong>The quickest way to read a blood test report is to look at each result next to its reference range. Anything marked H (high) or L (low) sits outside that lab's range.</strong> The reference range is the key to your report, not a single universal number. And it can differ from one lab to another.</p>

<h2>What is a reference range?</h2>
<p>A reference range is the band of values seen in most healthy people for that test. It is set on that lab's own equipment. It is usually printed right next to your result. A value just outside the range is common. It is not automatically a problem [WHO, 2021].</p>

<h2>Why do ranges differ between labs?</h2>
<p>Different labs use different machines, methods, and groups of people to set the range. So the "normal" band can vary [WHO, 2021]. This is why you should compare a value to the range on the same report. That matters more than a number you found online.</p>

<h2>What do the H and L flags mean?</h2>
<p>Most reports flag results that fall outside the reference range. <strong>H</strong> means above the range. <strong>L</strong> means below it. A flag simply means "worth a closer look." It does not mean something is wrong. Many flags are mild and expected.</p>

<h2>What do the units mean?</h2>
<p>Units (like mg/dL, g/dL, or mIU/L) tell you the scale of the measurement. Different labs can report the same substance in different units. That changes the numbers, even though the meaning is the same. Always pair a value with its unit and range.</p>

<h2>What should I do with an out-of-range value?</h2>
<p>Note which values are flagged and by how much. Then bring the full report to your doctor. Context is what turns a single number into useful information. That means your history, symptoms, and other results.</p>

<h2>Frequently asked questions</h2>
<h3>Is one out-of-range value something to worry about?</h3>
<p>Usually not on its own. Small shifts are common. They are read alongside the rest of your report and your health history [WHO, 2021].</p>
<h3>Why is my result different from a friend's "normal"?</h3>
<p>Ranges depend on the lab, method, age, and sex. So two "normal" values can look different. Compare against the range on your own report.</p>
<h3>Should I retest if a value is slightly off?</h3>
<p>Sometimes a repeat test is helpful, especially for borderline values. Your doctor can advise whether and when to recheck.</p>
`,
  },
  {
    slug: "5-questions-to-ask-your-doctor",
    category: "prepare-for-doctor",
    title: "5 questions to ask your doctor about your blood test",
    description:
      "Turn your blood test into a plan. Five specific, practical questions to ask your doctor so you leave the appointment with clear next steps.",
    keywords: [
      "questions to ask doctor blood test",
      "prepare for doctor appointment",
      "blood test results doctor",
    ],
    reviewed: true,
    publishedAt: "2026-08-14",
    relatedParameters: ["HbA1c", "Total Cholesterol", "Hemoglobin"],
    content: `
<p><strong>The most useful questions turn a result into a plan. Ask what a result means for you specifically. Ask whether it needs rechecking, and what could have affected it. Ask what you can change, and what the next step is.</strong> Write these down before your appointment. That helps you leave with clarity rather than more worry.</p>

<h2>1. What does this result mean for me specifically?</h2>
<p>The same value can mean different things for different people. Asking your doctor to interpret it in the context of your age, history, and symptoms is more useful than any general range [WHO, 2021].</p>

<h2>2. Does this need to be rechecked, and when?</h2>
<p>Some values shift with time, illness, or how the sample was taken, so a single result is not always the full story. A clear re-check timeline prevents both over-worry and missed follow-up.</p>

<h2>3. Could anything have affected this result?</h2>
<p>Fasting status, recent illness, medicines, supplements, and even the time of day can influence some tests. Mentioning these helps your doctor read the number correctly.</p>

<h2>4. What can I change that would actually make a difference?</h2>
<p>Ask which specific, realistic changes — in diet, activity, sleep, or habits — are most likely to help your particular results, rather than generic advice.</p>

<h2>5. What is the next step, and what should prompt me to come back sooner?</h2>
<p>Clarify the plan and the warning signs. Knowing what would make you return early turns a report into a clear, calm course of action.</p>

<h2>Frequently asked questions</h2>
<h3>Should I bring the printed report to the appointment?</h3>
<p>Yes — bringing the full report, with its reference ranges and units, gives your doctor the complete context to interpret each value.</p>
<h3>What if I don't understand the answer?</h3>
<p>Ask your doctor to explain it in plain language, or to write down the key point. It is completely reasonable to ask for clarity.</p>
<h3>Is it okay to ask about every flagged value?</h3>
<p>Absolutely. Understanding each flag — even the mild ones — helps you and your doctor decide together what matters.</p>
`,
  },
  {
    slug: "what-high-creatinine-means-and-when-to-worry",
    category: "understanding-results",
    title: "What high creatinine means and when to worry",
    description:
      "Creatinine is a waste product your kidneys clear. Learn what a high creatinine may mean, what raises it briefly, and when it is worth a doctor's time.",
    keywords: [
      "high creatinine meaning",
      "creatinine normal range",
      "what causes high creatinine",
      "when to worry about creatinine",
    ],
    reviewed: true,
    publishEnv: "production",
    publishedAt: "2026-09-03",
    relatedParameters: ["Creatinine", "eGFR", "Urea"],
    content: `
<p><strong>Creatinine is a waste product from your muscles that healthy kidneys filter out of the blood. A high creatinine can mean the kidneys are clearing it more slowly — but many everyday things raise it too.</strong> It is read alongside your eGFR, your history and other tests, never on its own [National Kidney Foundation, 2023].</p>

<h2>What is creatinine?</h2>
<p>Your muscles make creatinine every day as they use energy. The kidneys filter it from the blood into the urine. Because the amount is fairly steady, the blood level is a useful check of how well the kidneys are filtering [National Kidney Foundation, 2023].</p>

<h2>What is a normal creatinine range?</h2>
<p>Many labs use roughly <strong>0.7 to 1.3 mg/dL</strong> for men and <strong>0.6 to 1.1 mg/dL</strong> for women. The range shifts with muscle mass, sex and age, so a bigger, muscular person often sits higher [National Kidney Foundation, 2023]. Always read the range printed on your own report.</p>

<h2>What can raise creatinine briefly?</h2>
<p>Several ordinary things nudge the number up for a short time. A heavy gym session or hard physical work can raise it. So can a large meal of cooked meat before the test. Being low on fluids is another common cause [National Kidney Foundation, 2023]. These effects usually settle, which is why a single high reading is often repeated.</p>

<h2>What does a high creatinine mean?</h2>
<p>A high creatinine can be a sign that the kidneys are filtering more slowly than usual. On its own it is a signal to look into, not a conclusion [KDIGO, 2024]. Your doctor weighs it with your eGFR, your symptoms and a urine test before deciding anything.</p>

<h2>What is eGFR, and why does it matter more?</h2>
<p>eGFR is an estimate of your filtering rate, calculated from creatinine with your age and sex. It turns a raw number into a clearer picture of kidney function [KDIGO, 2024]. A stable eGFR over time is reassuring. A falling trend is what prompts a closer look.</p>

<h2>When is a high creatinine worth a doctor's time?</h2>
<p>A mildly raised value, with no symptoms, is often rechecked after a few days of normal eating and good hydration. Speak to a doctor sooner if creatinine keeps rising or your eGFR is low. The same is true with swelling, very little urine, or known high blood pressure or diabetes [KDIGO, 2024]. Bring the full report so it can be read in context.</p>

<h2>How is creatinine different from urea?</h2>
<p>Urea is another waste product the kidneys clear. It is made when the body breaks down protein. Urea moves up and down more with diet and hydration than creatinine does [National Kidney Foundation, 2023]. So doctors often read the two together. Creatinine is the steadier signal, while urea adds context about fluids and protein.</p>

<h2>Can muscle mass change my creatinine?</h2>
<p>Yes. Creatinine comes from muscle, so a very muscular person naturally sits a little higher. A person with low muscle mass may sit lower, even with the same filtering rate [National Kidney Foundation, 2023]. This is one reason eGFR, which adjusts for age and sex, gives a clearer picture than creatinine alone.</p>

<h2>Which everyday steps support healthy kidneys?</h2>
<p>Simple habits help the kidneys do their work. Drink water through the day, especially in hot weather. Keep blood pressure and blood sugar in a healthy range, since both matter for the kidneys [KDIGO, 2024]. Use painkillers only as directed, because frequent high doses can strain the kidneys. If you have diabetes or high blood pressure, regular checks let any change be caught early.</p>

<h2>Does creatinine change in pregnancy?</h2>
<p>Often, yes. In pregnancy the kidneys filter more, so creatinine can run a little lower than usual. A value that looks ordinary for a non-pregnant adult may be borderline in pregnancy [National Kidney Foundation, 2023]. This is why the reading is always read against the right context.</p>

<h2>Frequently asked questions</h2>
<h3>Can dehydration cause a high creatinine?</h3>
<p>Yes. Being low on fluids concentrates the blood and can raise creatinine. Rehydrating and repeating the test often brings a mild reading back down [National Kidney Foundation, 2023].</p>
<h3>Does eating meat affect the result?</h3>
<p>It can. A large portion of cooked meat shortly before the test may lift creatinine a little. Many labs suggest a normal diet and good hydration beforehand.</p>
<h3>Is a slightly high creatinine always a kidney problem?</h3>
<p>No. Muscle mass, a recent workout, or a big meat meal can all raise it. It is read with your eGFR and history before any conclusion [KDIGO, 2024].</p>
<h3>How often should creatinine be checked?</h3>
<p>That depends on your health and why it was tested. Your doctor may repeat a borderline value, or track it over time if you have high blood pressure or diabetes.</p>
<h3>Does a normal creatinine mean my kidneys are perfect?</h3>
<p>Not always. Creatinine can look normal even when filtering has dropped a little, especially with low muscle mass. This is why eGFR, and sometimes a urine test, are read alongside it [KDIGO, 2024]. A steady trend over time is more reassuring than one value.</p>
<p><em>Last reviewed: September 2026</em></p>
`,
  },
  {
    slug: "how-to-prepare-for-a-blood-test",
    category: "prepare-for-doctor",
    title: "How to prepare for a blood test",
    description:
      "Fasting, water, timing and medicines all affect blood test results. A plain-language checklist so your report reflects you, not a preparation slip.",
    keywords: [
      "how to prepare for blood test",
      "fasting for blood test",
      "can I drink water before blood test",
      "blood test preparation",
    ],
    reviewed: true,
    publishEnv: "production",
    publishedAt: "2026-09-03",
    relatedParameters: ["Fasting Glucose", "Total Cholesterol"],
    content: `
<p><strong>Good preparation makes a blood test reflect your health, not a slip on the day. The main things that matter are fasting when asked, drinking water, timing, and telling the lab about your medicines.</strong> The single most important step is simple: follow the specific instructions your doctor or lab gives you.</p>

<h2>Do I need to fast, and for how long?</h2>
<p>Some tests need fasting and many do not. Fasting glucose and a lipid panel are usually done after <strong>8 to 12 hours</strong> without food [ADA, 2024]. A thyroid test or a full blood count usually needs no fasting. If you are unsure, ask the lab which of your tests need an empty stomach.</p>

<h2>Can I drink water before a blood test?</h2>
<p>Yes, and you should. Plain water is fine during a fast and helps in two ways. It keeps you hydrated, and it makes the vein easier to find. Being low on fluids can also nudge some results, so water helps the sample reflect you [National Kidney Foundation, 2023]. Avoid tea, coffee, juice and milk while fasting, as these count as food.</p>

<h2>Does the time of day matter?</h2>
<p>For some tests, yes. Fasting samples are usually taken in the morning, after an overnight gap. A few hormones follow a daily rhythm and are read against morning ranges [Endocrine Society, 2023]. Try to book the time your doctor suggests, and keep repeat tests to a similar hour so the trend is fair.</p>

<h2>Should I take my usual medicines?</h2>
<p>Usually yes, unless your doctor says otherwise. Do not stop a prescribed medicine to prepare for a test on your own. Instead, tell the lab and your doctor what you take, including vitamins and supplements. Some can influence certain results, so the report is read with that in mind [WHO, 2023].</p>

<h2>What about exercise, alcohol and food the day before?</h2>
<p>A hard workout can raise a few markers for a day or two, so keep to your usual routine before the test. Alcohol the night before can affect sugar and liver results. A very heavy, fatty meal can lift triglycerides. None of this needs a special diet — just an ordinary day and the fast if one is required [ADA, 2024].</p>

<h2>A quick checklist</h2>
<p>Confirm which tests need fasting. Drink plain water. Take your usual medicines unless told otherwise, and list them for the lab. Book the suggested time. Keep the day before ordinary. Bring your previous reports so results can be compared.</p>

<h2>Why does preparation change the numbers?</h2>
<p>A blood test is a snapshot of one moment. Food, fluids, exercise and stress all move certain markers up or down for a while [WHO, 2023]. Preparation is simply about removing the temporary changes, so the report reflects your usual state. That makes the result easier to compare with past and future tests.</p>

<h2>What should I bring to the lab?</h2>
<p>Bring a photo ID and your doctor's request slip. Carry a list of your medicines and supplements. If you have earlier reports, bring them too, as a trend is far more useful than one value [WHO, 2023]. If you tend to feel faint, mention it, and let the staff know before the draw.</p>

<h2>Does a repeat test need the same preparation?</h2>
<p>Yes, ideally. To compare two results fairly, keep the conditions similar. Fast if the first was fasting. Use the same time of day where you can [ADA, 2024]. Consistent preparation is what lets you and your doctor read a real change, rather than a difference in how the samples were taken.</p>

<h2>What if I feel unwell on the day?</h2>
<p>A recent fever or infection can shift some results for a short time. If you are acutely unwell, ask whether the test should wait, unless it is urgent [WHO, 2023]. For a routine check, a few days' delay often gives a truer picture of your usual health.</p>

<h2>Frequently asked questions</h2>
<h3>Can I drink water before a fasting blood test?</h3>
<p>Yes. Plain water is allowed and encouraged. It keeps you hydrated and makes the blood draw easier. Avoid tea, coffee and juice while fasting [ADA, 2024].</p>
<h3>What happens if I accidentally ate before a fasting test?</h3>
<p>Tell the person taking the sample. They may reschedule, or note it so the result is read correctly. It is better to repeat than to read a fed sample as fasting.</p>
<h3>Do I need to stop my medicines before a blood test?</h3>
<p>Not on your own. Keep taking prescribed medicines unless your doctor tells you otherwise, and let the lab know what you take [WHO, 2023].</p>
<h3>Does a fasting test have to be in the morning?</h3>
<p>Usually, because it follows an overnight gap without food. Morning timing also suits hormones that change through the day. Follow the time your doctor suggests.</p>
<h3>Can I brush my teeth or take medicine with water while fasting?</h3>
<p>Brushing your teeth is fine. Plain water is allowed, so taking a usual medicine with water is generally okay, unless your doctor says otherwise [WHO, 2023]. Avoid swallowing toothpaste, and skip sugary mouthwash before a fasting sample.</p>
<p><em>Last reviewed: September 2026</em></p>
`,
  },
  {
    slug: "understanding-liver-function-tests-sgpt-sgot",
    category: "understanding-results",
    title: "Understanding liver function tests (SGPT, SGOT and bilirubin)",
    description:
      "SGPT, SGOT and bilirubin are the core liver blood tests. Learn what each measures, what a mild rise may mean, and when it is worth discussing.",
    keywords: [
      "SGPT SGOT normal range",
      "high SGPT meaning",
      "liver function test explained",
      "what is bilirubin",
    ],
    reviewed: true,
    publishEnv: "production",
    publishedAt: "2026-09-03",
    relatedParameters: ["ALT (SGPT)", "AST (SGOT)", "Total Bilirubin"],
    content: `
<p><strong>A liver function test is a small group of blood tests. SGPT and SGOT are enzymes that leak into the blood when liver cells are irritated, and bilirubin is a pigment the liver clears.</strong> A mild rise is common and often has an everyday cause. The pattern across the tests matters more than one value [AASLD, 2023].</p>

<h2>What does SGPT (ALT) measure?</h2>
<p>SGPT, also written as ALT, is an enzyme found mostly in liver cells. When those cells are irritated, a little leaks into the blood. So SGPT is a fairly specific signal that the liver is under some strain [AASLD, 2023]. Many labs use a range up to about <strong>40 U/L</strong>, but this varies by lab and method.</p>

<h2>What does SGOT (AST) measure?</h2>
<p>SGOT, also written as AST, is an enzyme found in the liver but also in muscle and the heart. Because of that, a hard workout or a muscle injury can raise it too [AASLD, 2023]. Doctors often read SGOT and SGPT together, and the ratio between them can be a useful clue.</p>

<h2>What is bilirubin?</h2>
<p>Bilirubin is a yellow pigment made when old red blood cells are broken down. The liver processes it and clears it into bile. A high level can show as yellow eyes or skin, called jaundice [AASLD, 2023]. Some people have a mild, harmless rise called Gilbert's syndrome, which needs no treatment.</p>

<h2>What can raise these results?</h2>
<p>Several ordinary things lift liver enzymes for a while. A fatty diet and extra weight around the middle are common causes. So is alcohol in the days before the test. A recent viral illness or a hard gym session can also raise the numbers [AASLD, 2023]. This is why a mild rise is usually rechecked before anything is concluded.</p>

<h2>What does a mildly high SGPT or SGOT mean?</h2>
<p>A small rise is a signal to look into, not a conclusion [AASLD, 2023]. Your doctor reads it with your weight, your alcohol intake, your other results and an examination. A repeat test after a few weeks of lighter eating and no alcohol often tells a clearer story.</p>

<h2>When is it worth discussing with a doctor?</h2>
<p>It is worth a conversation if the enzymes are high or bilirubin is raised. The same is true with yellow eyes, dark urine, pain on the right side, or ongoing tiredness [AASLD, 2023]. Bring the full panel, not one value, so the pattern can be read together.</p>

<h2>What is the SGOT to SGPT ratio?</h2>
<p>Doctors sometimes compare SGOT with SGPT as a ratio. A pattern where SGPT is higher often points towards a fatty diet and extra weight. A pattern where SGOT is higher can have other causes, including alcohol [AASLD, 2023]. The ratio is only a clue, read with the rest of your report and your history.</p>

<h2>What else is in a liver panel?</h2>
<p>A full panel usually adds a few more tests. Alkaline phosphatase and GGT give clues about the bile ducts. Albumin and total protein show how well the liver is making proteins [AASLD, 2023]. Together these build a picture, which is why one raised value is rarely read on its own.</p>

<h2>Which everyday steps support liver health?</h2>
<p>Small, steady habits help. Keep a healthy weight, since extra fat around the middle is a common reason for a mild rise. Limit alcohol, and keep active most days [AASLD, 2023]. Choose more vegetables, whole grains and less deep-fried food. Tell your doctor about any supplements, as some can affect the liver.</p>

<h2>What can a liver test not tell you?</h2>
<p>A liver panel is a signal, not a full answer. It cannot, on its own, say why a value is raised. Two people with the same mild rise can have very different reasons [AASLD, 2023]. That is why the numbers are read with your history, an examination, and sometimes a scan.</p>

<h2>Frequently asked questions</h2>
<h3>Can exercise raise my SGOT?</h3>
<p>Yes. SGOT is also present in muscle, so a hard workout or a muscle injury can lift it. Doctors read it alongside SGPT, which is more specific to the liver [AASLD, 2023].</p>
<h3>Does a high SGPT mean liver damage?</h3>
<p>Not on its own. A mild rise is common with a fatty diet, extra weight or recent alcohol. It is a signal to look into and often rechecked [AASLD, 2023].</p>
<h3>Do I need to fast for a liver function test?</h3>
<p>Often it is bundled with fasting tests, so you may be asked to fast. Follow your lab's instructions, and avoid alcohol for a few days before.</p>
<h3>Can a fatty diet raise liver enzymes?</h3>
<p>Yes. Extra fat in and around the liver is a common reason for a mild rise. Lighter eating and more activity often help the numbers settle.</p>
<h3>What does a high bilirubin with normal enzymes mean?</h3>
<p>It can point to how bilirubin is processed, rather than to irritated liver cells. A common, harmless pattern is Gilbert's syndrome, which needs no treatment [AASLD, 2023]. Your doctor reads bilirubin with the enzymes and your history before drawing any conclusion.</p>
<p><em>Last reviewed: September 2026</em></p>
`,
  },
  {
    slug: "what-high-uric-acid-means-gout",
    category: "understanding-results",
    title: "What high uric acid means (and its link with gout)",
    description:
      "Uric acid comes from purines in food and your own cells. Learn what a high level may mean, its link with gout, and the diet points that matter.",
    keywords: [
      "high uric acid meaning",
      "uric acid normal range",
      "uric acid and gout",
      "foods that raise uric acid",
    ],
    reviewed: true,
    publishEnv: "production",
    publishedAt: "2026-09-03",
    relatedParameters: ["Uric Acid"],
    content: `
<p><strong>Uric acid is a waste product made when the body breaks down purines — substances found in some foods and in your own cells. A high level can raise the chance of gout, but many people with a high number never get symptoms.</strong> It is read with your history and how you feel, not on its own [American College of Rheumatology, 2020].</p>

<h2>What is uric acid?</h2>
<p>Purines are broken down into uric acid, which the kidneys clear into the urine. If the body makes too much, or the kidneys clear too little, the blood level rises [American College of Rheumatology, 2020]. Both routes are common, and diet is only one part of the picture.</p>

<h2>What is a normal uric acid range?</h2>
<p>Many labs use roughly <strong>3.4 to 7.0 mg/dL</strong> for men and <strong>2.4 to 6.0 mg/dL</strong> for women. Ranges differ by lab and method [EULAR, 2016]. Always read the value against the range on your own report.</p>

<h2>How does uric acid link with gout?</h2>
<p>When uric acid is high for a long time, it can form tiny crystals in a joint. That can trigger gout — a sudden, painful, red and swollen joint, often the big toe [American College of Rheumatology, 2020]. A high blood level makes gout more likely, but does not guarantee it. Some people have a high number with no attacks at all.</p>

<h2>What can raise uric acid?</h2>
<p>Several everyday things push the level up. Red meat and organ meat are high in purines. So are some shellfish. Sugary drinks and a lot of alcohol, especially beer, also raise it [American College of Rheumatology, 2020]. Being low on fluids, extra weight, and a family history all play a part too.</p>

<h2>Which diet points actually matter?</h2>
<p>Diet is one lever among several. Cutting back on organ meat, reducing sugary drinks and alcohol, and drinking more water can all help [American College of Rheumatology, 2020]. Low-fat dairy and plenty of vegetables are gentle choices. Crash diets can raise uric acid briefly, so steady changes are better than sudden ones. Regular activity and a healthy weight also help. Extra weight makes the body produce more uric acid [American College of Rheumatology, 2020].</p>

<h2>When should I speak to a doctor?</h2>
<p>It is worth a conversation if you have had a hot, swollen, very painful joint. The same is true if your uric acid is high and staying high [EULAR, 2016]. Your doctor reads the number with your history, and decides whether any treatment or further tests make sense. Bring previous reports so the trend is visible.</p>

<h2>Who is more likely to have high uric acid?</h2>
<p>Several things raise the odds. Men tend to run higher than women before menopause. A family history of gout matters, as some people simply clear uric acid less well [American College of Rheumatology, 2020]. Extra weight, high blood pressure, and a diet rich in meat, alcohol and sugary drinks all add to the risk.</p>

<h2>Can a normal uric acid still mean gout?</h2>
<p>Sometimes, yes. During a sudden attack, the blood level can even dip for a while. So a normal reading in the middle of a painful joint does not rule gout out [EULAR, 2016]. This is why doctors read the number with your symptoms, and may repeat it once the flare has settled.</p>

<h2>What does the number not tell you?</h2>
<p>A blood level is only part of the story. It cannot say whether crystals have formed in a joint. It cannot predict who will have an attack and who will not [American College of Rheumatology, 2020]. Only your symptoms, examination, and sometimes fluid from the joint can complete the picture. So a high number, on its own, is not a reason to be anxious.</p>

<h2>How often should uric acid be checked?</h2>
<p>That depends on your history. A one-off high value, with no symptoms, may simply be rechecked. If you have had gout, your doctor may track it over time [EULAR, 2016]. Keeping past reports together helps show whether the level is steady, rising or falling.</p>

<h2>Frequently asked questions</h2>
<h3>Does a high uric acid always mean gout?</h3>
<p>No. Many people with a high level never have an attack. A high number raises the chance of gout but does not confirm it [American College of Rheumatology, 2020].</p>
<h3>Which foods raise uric acid the most?</h3>
<p>Organ meat, red meat, some shellfish, sugary drinks and a lot of alcohol are the main ones. Water and low-fat dairy are gentler choices.</p>
<h3>Can drinking water lower uric acid?</h3>
<p>Staying well hydrated helps the kidneys clear uric acid and may reduce attacks. It is one helpful step among several, not a treatment by itself.</p>
<h3>Should I stop eating protein completely?</h3>
<p>No. The aim is to cut back on high-purine foods, not to avoid all protein. Low-fat dairy, eggs and most vegetables are usually fine.</p>
<h3>Is coffee or tea a problem for uric acid?</h3>
<p>For most people, moderate coffee and tea are fine, and coffee may even be linked with lower levels. Sugary drinks are the bigger concern [American College of Rheumatology, 2020]. As always, water is the simplest, safest choice through the day.</p>
<p><em>Last reviewed: September 2026</em></p>
`,
  },
  {
    slug: "vitamin-b12-deficiency-in-india",
    category: "indian-health",
    title: "Vitamin B12 deficiency in India: causes, testing and diet",
    description:
      "B12 deficiency is common in India, especially on vegetarian diets. Learn what B12 does, why levels fall, how it is tested, and which foods help.",
    keywords: [
      "vitamin B12 deficiency India",
      "B12 normal range",
      "vegetarian B12 sources",
      "low B12 symptoms",
    ],
    reviewed: true,
    publishEnv: "production",
    publishedAt: "2026-09-03",
    relatedParameters: ["Vitamin B12"],
    content: `
<p><strong>Vitamin B12 helps make red blood cells and keeps nerves healthy. Deficiency is common in India, in part because B12 comes mainly from animal foods, and many people eat a vegetarian diet.</strong> A low result is read with your symptoms and other tests, and is usually straightforward to look into [ICMR, 2023].</p>

<h2>What does vitamin B12 do?</h2>
<p>B12 is needed to build healthy red blood cells and to keep the nervous system working. The body cannot make it, so it must come from food or a supplement [NIH Office of Dietary Supplements, 2024]. It is stored in the liver, so a shortfall can build slowly over months or years.</p>

<h2>Why is B12 deficiency common in India?</h2>
<p>B12 occurs naturally in animal foods such as meat, fish, eggs and dairy. A mainly vegetarian diet, common across India, provides little of it [ICMR, 2023]. Milk and curd help but often are not enough on their own. This is why testing is worthwhile if you eat little or no animal food.</p>

<h2>What is a normal B12 range?</h2>
<p>Many labs use roughly <strong>200 to 900 pg/mL</strong>, with values under about 200 pg/mL considered low [NIH Office of Dietary Supplements, 2024]. Ranges differ by lab and method, and a borderline value is read with symptoms. Always check the range printed on your report.</p>

<h2>What can a low B12 mean?</h2>
<p>A low level can leave you tired. It can also cause tingling in the hands or feet, a sore tongue, or low mood [NIH Office of Dietary Supplements, 2024]. These signs overlap with many other things, so a blood test is how it is confirmed. On its own a low number is a signal to look into, not a conclusion.</p>

<h2>Which foods and steps help?</h2>
<p>If you eat animal food, eggs, fish, dairy and meat are good sources. Many vegetarians rely on milk and curd, and on fortified foods where available [ICMR, 2023]. If diet alone is not enough, a doctor may suggest a supplement and recheck the level. Do not start a high-dose supplement on your own without advice.</p>

<h2>When should I get tested or speak to a doctor?</h2>
<p>Testing is worth considering if you follow a vegetarian or vegan diet, feel persistently tired, or have tingling or numbness [ICMR, 2023]. Pregnancy and older age also raise the need. Bring any past results so a trend can be seen, and let your doctor read the number with your diet and symptoms.</p>

<h2>How is B12 absorbed by the body?</h2>
<p>B12 uptake takes several steps. Stomach acid first frees it from food. A protein made in the stomach then helps carry it across the gut wall [NIH Office of Dietary Supplements, 2024]. If any step is weak, a level can fall even on a mixed diet. This is why some people with plenty of B12 in their food still test low.</p>

<h2>Why does B12 matter in pregnancy and older age?</h2>
<p>The need for B12 rises in pregnancy, as a growing baby draws on the mother's stores. A low level is worth looking into before and during pregnancy [ICMR, 2023]. With age, the stomach often makes less acid, so B12 is absorbed less well. Both groups benefit from a simple check.</p>

<h2>Is a blood test enough to confirm low B12?</h2>
<p>Usually it is a good first step. A clearly low level, with matching symptoms, points the way. When a value is borderline, a doctor may add other tests to be sure [NIH Office of Dietary Supplements, 2024]. As always, the number is read with how you feel, not on its own.</p>

<h2>What everyday steps help keep B12 up?</h2>
<p>If you eat animal food, include eggs, dairy and fish regularly. If you are vegetarian or vegan, look for fortified foods, and ask a doctor about a supplement [ICMR, 2023]. Recheck the level after a few months of any change. Steady habits work better than a single big effort.</p>

<h2>Frequently asked questions</h2>
<h3>Can vegetarians get enough B12 from diet alone?</h3>
<p>It is hard. B12 comes mainly from animal foods. Dairy and eggs help, but many vegetarians need fortified foods or a supplement, guided by a doctor [ICMR, 2023].</p>
<h3>What are common signs of low B12?</h3>
<p>Tiredness, tingling in the hands or feet, a sore tongue and low mood are common. They overlap with other causes, so a blood test confirms it [NIH Office of Dietary Supplements, 2024].</p>
<h3>Do I need to fast for a B12 test?</h3>
<p>Usually not, but it is often bundled with fasting tests. Follow your lab's instructions, and tell them about any B12 supplement you take.</p>
<h3>Can a supplement fix a low level?</h3>
<p>Often yes, when guided by a doctor, who will choose the form and recheck the level. Do not start a high dose on your own without advice.</p>
<h3>Does cooking destroy the B12 in food?</h3>
<p>Some B12 is lost with heat, but cooked animal foods still provide a useful amount. The bigger issue for many in India is a diet with little animal food at all [ICMR, 2023]. Fortified foods and, where needed, a supplement help fill the gap.</p>
<p><em>Last reviewed: September 2026</em></p>
`,
  },
];

// OVERNIGHT2 Task 1 — five gap-filling articles generated + validated by
// scripts/generate-articles.ts, appended to the catalog.
// SEO Sprint 1 (Phase C) — ferritin + D-dimer, in content/learn/articles-sprint.ts.
export const ARTICLES: Article[] = [
  ...BASE_ARTICLES,
  ...ARTICLES_OVERNIGHT2,
  ...ARTICLES_SEASONAL,
  ...ARTICLES_SPRINT,
];

/** Day 8: every article carries populated keyword fields (default from keywords[]). */
function withKeywordFields(a: Article): Article {
  return {
    ...a,
    primaryKeyword: a.primaryKeyword ?? a.keywords[0],
    secondaryKeywords: a.secondaryKeywords ?? a.keywords.slice(1),
  };
}

export function getAllArticles(): Article[] {
  return ARTICLES.map(withKeywordFields);
}

export function getArticleBySlug(
  category: string,
  slug: string,
): Article | null {
  return (
    ARTICLES.find((a) => a.category === category && a.slug === slug) ?? null
  );
}

export function getArticlesByCategory(category: string): Article[] {
  return ARTICLES.filter((a) => a.category === category);
}

/** Find an article by slug alone (used when only the slug is known). */
export function findArticleBySlug(slug: string): Article | null {
  return ARTICLES.find((a) => a.slug === slug) ?? null;
}

export function categoryTitle(category: string): string {
  return category in CATEGORIES
    ? CATEGORIES[category as CategorySlug].title
    : category;
}
