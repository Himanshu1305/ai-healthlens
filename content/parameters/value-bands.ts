/**
 * content/parameters/value-bands.ts — exact-value bands (Day 8, Phase 1).
 *
 * Bands are authored ONLY where a real, named body defines them. Each band names
 * its source (T3). Prose meets the Day-7 plain-language standard (S1–S8): short
 * everyday sentences, calm register, no numbers-with-units inside the prose (the
 * numbers live in the band boundaries + commonValues, rendered with the source).
 *
 * Band semantics: a band covers [low, high) — low inclusive, high exclusive — so
 * a decimal boundary (5.7) belongs to exactly one band. null = open-ended.
 *
 * Parameters WITHOUT an authoritative banding are deliberately absent here and
 * render the honest fallback instead. This is the honest coverage map.
 */
import type { CitationRef, ValueBandSet } from "@/content/parameters/types";

const ADA: CitationRef = { body: "ADA", detail: "American Diabetes Association, Standards of Care", year: "2024" };
const NCEP: CitationRef = { body: "NCEP ATP III", detail: "National Cholesterol Education Program, Adult Treatment Panel III", year: "2002" };
const AHA_ACC: CitationRef = { body: "AHA/ACC", detail: "American Heart Association / American College of Cardiology cholesterol guideline", year: "2018" };
const WHO_HB: CitationRef = { body: "WHO", detail: "Haemoglobin concentrations for the diagnosis of anaemia", year: "2011" };
const WHO_FERR: CitationRef = { body: "WHO", detail: "Serum ferritin concentrations for assessing iron status", year: "2020" };
const KDIGO: CitationRef = { body: "KDIGO", detail: "KDIGO CKD classification (GFR categories G1–G5)", year: "2012" };
const ENDO_D: CitationRef = { body: "Endocrine Society", detail: "Evaluation, treatment and prevention of vitamin D deficiency", year: "2011" };

/**
 * Phase 3 — source-in-title. Only where a named body GENUINELY governs the
 * parameter's thresholds (all of these bodies are already in each page's sources
 * / band citations). Never fabricated authority.
 */
export const SOURCE_IN_TITLE: Record<string, { bodies: string[] }> = {
  HbA1c: { bodies: ["ADA", "RSSDI"] },
  "Fasting Glucose": { bodies: ["ADA"] },
  "LDL Cholesterol": { bodies: ["NCEP ATP III"] },
  "Total Cholesterol": { bodies: ["NCEP ATP III"] },
  Triglycerides: { bodies: ["NCEP ATP III"] },
  "HDL Cholesterol": { bodies: ["NCEP ATP III"] },
  eGFR: { bodies: ["KDIGO"] },
  Hemoglobin: { bodies: ["WHO"] },
  Ferritin: { bodies: ["WHO"] },
  "Vitamin D (25-OH)": { bodies: ["Endocrine Society", "ICMR"] },
};

export const VALUE_BANDS: Record<string, ValueBandSet[]> = {
  HbA1c: [
    {
      bands: [
        {
          label: "Below the prediabetes range",
          low: null, high: 5.7, unit: "%",
          commonValues: ["5.0", "5.2", "5.4", "5.5", "5.6"],
          whatItMeans:
            "This sits in the usual range for someone without diabetes. It suggests your average blood sugar has been steady over the past few months.",
          discussWithDoctor: [
            "Is this result normal for someone with my age and family history?",
            "How often should I check my blood sugar from here?",
          ],
          source: ADA,
        },
        {
          label: "Prediabetes range",
          low: 5.7, high: 6.5, unit: "%",
          commonValues: ["5.7", "5.8", "5.9", "6.0", "6.1", "6.2", "6.3", "6.4"],
          whatItMeans:
            "This is higher than usual but below the diabetes range. It is a common, often reversible signal that your average blood sugar has been creeping up. Many people bring it down with everyday changes.",
          discussWithDoctor: [
            "What does a prediabetes-range result mean for me specifically?",
            "Which changes to food, activity and weight would help most in my case?",
            "When should this be repeated to see if it is moving?",
          ],
          source: ADA,
        },
        {
          label: "Diabetes range",
          low: 6.5, high: null, unit: "%",
          commonValues: ["6.5", "6.6", "6.7", "6.9", "7.0", "7.5", "8.0", "9.0"],
          whatItMeans:
            "This is in the range doctors use to identify diabetes. A single result is usually confirmed with a repeat test before anything is concluded. It is worth discussing with your doctor soon.",
          discussWithDoctor: [
            "Should this be confirmed with a repeat test, and when?",
            "What do we look at next to understand my blood sugar fully?",
            "What day-to-day changes would you suggest for me?",
          ],
          source: ADA,
        },
      ],
    },
  ],

  "Fasting Glucose": [
    {
      bands: [
        {
          label: "Normal fasting range",
          low: null, high: 100, unit: "mg/dL",
          commonValues: ["70", "80", "85", "90", "95", "99"],
          whatItMeans:
            "This is the usual fasting blood-sugar range. It suggests your body handled sugar well overnight before the test.",
          discussWithDoctor: [
            "Is this fasting result reassuring for someone like me?",
            "How often should I have my blood sugar checked?",
          ],
          source: ADA,
        },
        {
          label: "Prediabetes range (impaired fasting glucose)",
          low: 100, high: 126, unit: "mg/dL",
          commonValues: ["100", "105", "110", "115", "120", "125"],
          whatItMeans:
            "This is above the usual fasting range but below the diabetes range. It often points to early changes in how your body handles sugar. These changes can frequently be improved.",
          discussWithDoctor: [
            "What does an impaired fasting glucose result mean for me?",
            "Would an HbA1c or a repeat fasting test help build the picture?",
            "Which everyday changes would you suggest first?",
          ],
          source: ADA,
        },
        {
          label: "Diabetes range",
          low: 126, high: null, unit: "mg/dL",
          commonValues: ["126", "130", "140", "150", "180", "200"],
          whatItMeans:
            "This is in the range doctors use to identify diabetes. It is usually confirmed with a repeat test or an HbA1c before anything is concluded. It is worth discussing with your doctor soon.",
          discussWithDoctor: [
            "Should this be confirmed with another test, and when?",
            "What is the next step to understand my blood sugar?",
            "What changes would help me most right now?",
          ],
          source: ADA,
        },
      ],
    },
  ],

  "LDL Cholesterol": [
    {
      bands: [
        {
          label: "Optimal",
          low: null, high: 100, unit: "mg/dL",
          commonValues: ["60", "70", "80", "90", "99"],
          whatItMeans:
            "This is the level most guidelines regard as best for the heart. Lower LDL is linked to less build-up in the blood vessels over time.",
          discussWithDoctor: [
            "Is this LDL level right for my overall heart risk?",
            "Should I keep doing anything in particular to hold it here?",
          ],
          source: NCEP,
        },
        {
          label: "Near optimal",
          low: 100, high: 130, unit: "mg/dL",
          commonValues: ["100", "110", "120", "129"],
          whatItMeans:
            "This is close to the best range. Whether it matters depends on the rest of your heart risk, not on this number alone.",
          discussWithDoctor: [
            "Given my other results, is this LDL something to act on?",
            "What target would you aim for in my case?",
          ],
          source: NCEP,
        },
        {
          label: "Borderline high",
          low: 130, high: 160, unit: "mg/dL",
          commonValues: ["130", "140", "150", "159"],
          whatItMeans:
            "This is above the ideal range. It is read alongside your blood pressure, blood sugar, family history and habits before deciding anything.",
          discussWithDoctor: [
            "Does this LDL matter for me once my full risk is considered?",
            "Which changes would bring it down most in my case?",
            "When should this be repeated?",
          ],
          source: NCEP,
        },
        {
          label: "High",
          low: 160, high: 190, unit: "mg/dL",
          commonValues: ["160", "170", "180", "189"],
          whatItMeans:
            "This is well above the ideal range. It is worth discussing with your doctor, who weighs it against your overall heart risk.",
          discussWithDoctor: [
            "What does a high LDL mean for my heart risk specifically?",
            "What is the plan to bring it down, and how soon?",
          ],
          source: NCEP,
        },
        {
          label: "Very high",
          low: 190, high: null, unit: "mg/dL",
          commonValues: ["190", "200", "220", "250"],
          whatItMeans:
            "This is a markedly raised level. Very high LDL can sometimes run in families. It is worth discussing with your doctor without long delay.",
          discussWithDoctor: [
            "Could a very high LDL run in my family?",
            "What tests or steps do you suggest next?",
          ],
          source: AHA_ACC,
        },
      ],
    },
  ],

  "HDL Cholesterol": [
    {
      scopeLabel: "Men",
      sex: "male",
      bands: [
        {
          label: "Low (less protective)",
          low: null, high: 40, unit: "mg/dL",
          commonValues: ["25", "30", "35", "39"],
          whatItMeans:
            "For HDL, higher is generally seen as better. A lower level offers less of HDL's helpful effect on the heart.",
          discussWithDoctor: [
            "What can I do to raise my HDL?",
            "How does this fit with the rest of my heart-risk picture?",
          ],
          source: NCEP,
        },
        {
          label: "Acceptable",
          low: 40, high: 60, unit: "mg/dL",
          commonValues: ["40", "45", "50", "55", "59"],
          whatItMeans:
            "This is within the usual range for men. It is read together with your LDL, triglycerides and overall risk.",
          discussWithDoctor: [
            "Is my HDL where you would want it for someone like me?",
          ],
          source: NCEP,
        },
        {
          label: "Protective",
          low: 60, high: null, unit: "mg/dL",
          commonValues: ["60", "70", "80"],
          whatItMeans:
            "A higher HDL is often regarded as a helpful sign for the heart. It is still read alongside your other results.",
          discussWithDoctor: [
            "Does a higher HDL change anything about my overall risk?",
          ],
          source: AHA_ACC,
        },
      ],
    },
    {
      scopeLabel: "Women",
      sex: "female",
      bands: [
        {
          label: "Low (less protective)",
          low: null, high: 50, unit: "mg/dL",
          commonValues: ["30", "40", "45", "49"],
          whatItMeans:
            "For HDL, higher is generally seen as better. Women tend to run a little higher than men, so the low cut-off is set higher too.",
          discussWithDoctor: [
            "What can I do to raise my HDL?",
            "How does this fit with the rest of my heart-risk picture?",
          ],
          source: NCEP,
        },
        {
          label: "Acceptable",
          low: 50, high: 60, unit: "mg/dL",
          commonValues: ["50", "55", "59"],
          whatItMeans:
            "This is within the usual range for women. It is read together with your LDL, triglycerides and overall risk.",
          discussWithDoctor: [
            "Is my HDL where you would want it for someone like me?",
          ],
          source: NCEP,
        },
        {
          label: "Protective",
          low: 60, high: null, unit: "mg/dL",
          commonValues: ["60", "70", "80"],
          whatItMeans:
            "A higher HDL is often regarded as a helpful sign for the heart. It is still read alongside your other results.",
          discussWithDoctor: [
            "Does a higher HDL change anything about my overall risk?",
          ],
          source: AHA_ACC,
        },
      ],
    },
  ],

  Triglycerides: [
    {
      bands: [
        {
          label: "Normal",
          low: null, high: 150, unit: "mg/dL",
          commonValues: ["80", "100", "120", "149"],
          whatItMeans:
            "This is the usual range for the main fat measured in blood. It is a reassuring sign when read with your other lipid results.",
          discussWithDoctor: ["Is this level fine for someone like me?"],
          source: NCEP,
        },
        {
          label: "Borderline high",
          low: 150, high: 200, unit: "mg/dL",
          commonValues: ["150", "160", "180", "199"],
          whatItMeans:
            "This is a little above the usual range. Triglycerides move a lot with recent food, alcohol and weight, so timing of the test matters.",
          discussWithDoctor: [
            "Did I fast correctly before this test?",
            "Which changes would bring my triglycerides down?",
          ],
          source: NCEP,
        },
        {
          label: "High",
          low: 200, high: 500, unit: "mg/dL",
          commonValues: ["200", "250", "300", "400", "499"],
          whatItMeans:
            "This is clearly above the usual range. It is worth discussing with your doctor, alongside your weight, blood sugar and habits.",
          discussWithDoctor: [
            "What is driving my raised triglycerides?",
            "What plan would you suggest, and when should we recheck?",
          ],
          source: NCEP,
        },
        {
          label: "Very high",
          low: 500, high: null, unit: "mg/dL",
          commonValues: ["500", "600", "800"],
          whatItMeans:
            "This is a markedly raised level. Very high triglycerides are worth discussing with your doctor without long delay.",
          discussWithDoctor: [
            "Does a very high level need attention soon?",
            "What tests or steps come next?",
          ],
          source: NCEP,
        },
      ],
    },
  ],

  "Total Cholesterol": [
    {
      bands: [
        {
          label: "Desirable",
          low: null, high: 200, unit: "mg/dL",
          commonValues: ["150", "170", "190", "199"],
          whatItMeans:
            "This is the range most guidelines regard as desirable. Total cholesterol is a starting point; LDL and HDL tell you more.",
          discussWithDoctor: ["Is my total cholesterol fine for my heart risk?"],
          source: NCEP,
        },
        {
          label: "Borderline high",
          low: 200, high: 240, unit: "mg/dL",
          commonValues: ["200", "210", "230", "239"],
          whatItMeans:
            "This is a little above the desirable range. What it means depends on the split between your LDL and HDL.",
          discussWithDoctor: [
            "Should I look at my LDL and HDL rather than the total alone?",
          ],
          source: NCEP,
        },
        {
          label: "High",
          low: 240, high: null, unit: "mg/dL",
          commonValues: ["240", "260", "280", "300"],
          whatItMeans:
            "This is above the desirable range. It is worth discussing with your doctor, who reads it with your other lipid results and overall risk.",
          discussWithDoctor: [
            "What is the plan given my full lipid picture?",
            "When should this be repeated?",
          ],
          source: NCEP,
        },
      ],
    },
  ],

  Hemoglobin: [
    {
      scopeLabel: "Men",
      sex: "male",
      bands: [
        {
          label: "Severe low (severe anaemia)",
          low: null, high: 8, unit: "g/dL",
          commonValues: ["5.0", "6.0", "7.0", "7.9"],
          whatItMeans:
            "This is a markedly low level that leaves little to carry oxygen around your body. It is worth discussing with your doctor promptly.",
          discussWithDoctor: [
            "What could be causing such a low result?",
            "What checks or steps do you suggest soon?",
          ],
          source: WHO_HB,
        },
        {
          label: "Moderate low",
          low: 8, high: 11, unit: "g/dL",
          commonValues: ["8.0", "9.0", "10.0", "10.9"],
          whatItMeans:
            "This is below the usual range for men. That is often why people feel tired or breathless climbing stairs. It is worth looking into with your doctor.",
          discussWithDoctor: [
            "What is the likely reason for my low haemoglobin?",
            "Would iron studies or other tests help find the cause?",
          ],
          source: WHO_HB,
        },
        {
          label: "Mild low",
          low: 11, high: 13, unit: "g/dL",
          commonValues: ["11.0", "11.5", "12.0", "12.9"],
          whatItMeans:
            "This is a little below the usual range for men. Mild dips are common and often have a simple, treatable cause.",
          discussWithDoctor: [
            "Is this mild dip worth looking into for me?",
            "Should it be repeated to see if it is steady?",
          ],
          source: WHO_HB,
        },
        {
          label: "Within the usual range",
          low: 13, high: null, unit: "g/dL",
          commonValues: ["13.0", "14.0", "15.0", "16.0"],
          whatItMeans:
            "This is the usual range for men. It suggests your blood is carrying oxygen well.",
          discussWithDoctor: ["Is my result normal for someone like me?"],
          source: WHO_HB,
        },
      ],
    },
    {
      scopeLabel: "Women (not pregnant)",
      sex: "female",
      bands: [
        {
          label: "Severe low (severe anaemia)",
          low: null, high: 8, unit: "g/dL",
          commonValues: ["5.0", "6.0", "7.0", "7.9"],
          whatItMeans:
            "This is a markedly low level that leaves little to carry oxygen around your body. It is worth discussing with your doctor promptly.",
          discussWithDoctor: [
            "What could be causing such a low result?",
            "What checks or steps do you suggest soon?",
          ],
          source: WHO_HB,
        },
        {
          label: "Moderate low",
          low: 8, high: 11, unit: "g/dL",
          commonValues: ["8.0", "9.0", "10.0", "10.9"],
          whatItMeans:
            "This is below the usual range for women. That is often why people feel tired or breathless climbing stairs. It is worth looking into with your doctor.",
          discussWithDoctor: [
            "What is the likely reason for my low haemoglobin?",
            "Would iron studies or other tests help find the cause?",
          ],
          source: WHO_HB,
        },
        {
          label: "Mild low",
          low: 11, high: 12, unit: "g/dL",
          commonValues: ["11.0", "11.4", "11.9"],
          whatItMeans:
            "This is a little below the usual range for women. Mild dips are common and often have a simple, treatable cause.",
          discussWithDoctor: [
            "Is this mild dip worth looking into for me?",
            "Should it be repeated to see if it is steady?",
          ],
          source: WHO_HB,
        },
        {
          label: "Within the usual range",
          low: 12, high: null, unit: "g/dL",
          commonValues: ["12.0", "13.0", "14.0", "15.0"],
          whatItMeans:
            "This is the usual range for women who are not pregnant. Pregnancy uses different cut-offs, which your obstetrician reads for you.",
          discussWithDoctor: ["Is my result normal for someone like me?"],
          source: WHO_HB,
        },
      ],
    },
  ],

  eGFR: [
    {
      bands: [
        {
          label: "Kidney failure range (G5)",
          low: null, high: 15, unit: "mL/min",
          commonValues: ["5", "10", "14"],
          whatItMeans:
            "This suggests the kidneys are filtering very little. It is worth discussing with your doctor promptly, alongside your other kidney results.",
          discussWithDoctor: [
            "What do these kidney numbers mean together for me?",
            "What are the next steps, and how soon?",
          ],
          source: KDIGO,
        },
        {
          label: "Severely reduced (G4)",
          low: 15, high: 30, unit: "mL/min",
          commonValues: ["15", "20", "25", "29"],
          whatItMeans:
            "This points to a large drop in kidney filtering. It is read with your urine tests and repeated over time before conclusions.",
          discussWithDoctor: [
            "How was this figure worked out for me?",
            "What checks help understand my kidney health?",
          ],
          source: KDIGO,
        },
        {
          label: "Moderate–severe reduction (G3b)",
          low: 30, high: 45, unit: "mL/min",
          commonValues: ["30", "35", "40", "44"],
          whatItMeans:
            "This suggests a moderate drop in filtering. A single value is not a diagnosis; kidney stage needs repeat testing over months.",
          discussWithDoctor: [
            "Should this be repeated before reading too much into it?",
            "What can I do to look after my kidneys?",
          ],
          source: KDIGO,
        },
        {
          label: "Mild–moderate reduction (G3a)",
          low: 45, high: 60, unit: "mL/min",
          commonValues: ["45", "50", "55", "59"],
          whatItMeans:
            "This is somewhat below the usual range. It is common with age and is read alongside your urine tests and blood pressure.",
          discussWithDoctor: [
            "Is this expected for my age, or worth watching?",
            "When should it be checked again?",
          ],
          source: KDIGO,
        },
        {
          label: "Mildly reduced (G2)",
          low: 60, high: 90, unit: "mL/min",
          commonValues: ["60", "70", "80", "89"],
          whatItMeans:
            "This is only slightly below the top range. On its own, without other signs, it is often not a concern.",
          discussWithDoctor: ["Does this need any follow-up for me?"],
          source: KDIGO,
        },
        {
          label: "Normal or high (G1)",
          low: 90, high: null, unit: "mL/min",
          commonValues: ["90", "100", "110", "120"],
          whatItMeans:
            "This suggests the kidneys are filtering well. Kidney health is still read with your urine tests, not this number alone.",
          discussWithDoctor: ["Is my kidney filtering normal for me?"],
          source: KDIGO,
        },
      ],
    },
  ],

  "Vitamin D (25-OH)": [
    {
      bands: [
        {
          label: "Deficiency",
          low: null, high: 20, unit: "ng/mL",
          commonValues: ["5", "10", "15", "19"],
          whatItMeans:
            "This is a low level by the cut-off many labs use. Low vitamin D is very common in India and is usually straightforward to improve. Thresholds are debated between expert groups.",
          discussWithDoctor: [
            "Is my level low enough to act on?",
            "How can I raise my vitamin D through sun, food and, if advised, supplements?",
          ],
          source: ENDO_D,
        },
        {
          label: "Insufficiency",
          low: 20, high: 30, unit: "ng/mL",
          commonValues: ["20", "22", "25", "29"],
          whatItMeans:
            "This is in a middle band that some groups call enough and others call short. What it means for you depends on your bones, symptoms and diet.",
          discussWithDoctor: [
            "Given my situation, is this level fine or worth topping up?",
          ],
          source: ENDO_D,
        },
        {
          label: "Sufficiency",
          low: 30, high: null, unit: "ng/mL",
          commonValues: ["30", "40", "50", "60"],
          whatItMeans:
            "This is regarded as enough by most cut-offs. Very high levels from strong supplements can cause problems, so more is not always better.",
          discussWithDoctor: ["Is my level in a good place, or too high from supplements?"],
          source: ENDO_D,
        },
      ],
    },
  ],

  Ferritin: [
    {
      bands: [
        {
          label: "Depleted iron stores",
          low: null, high: 15, unit: "ng/mL",
          commonValues: ["5", "8", "10", "12", "14"],
          whatItMeans:
            "Ferritin reflects your iron stores. A low value points to empty stores, which is a common and treatable cause of tiredness.",
          discussWithDoctor: [
            "Do my low iron stores explain how I have been feeling?",
            "What is the best way to build my iron back up?",
          ],
          source: WHO_FERR,
        },
        {
          label: "Low iron stores",
          low: 15, high: 30, unit: "ng/mL",
          commonValues: ["15", "20", "25", "29"],
          whatItMeans:
            "This is on the low side, especially if you feel tired or have heavy periods. It is read with the rest of your iron results.",
          discussWithDoctor: [
            "Are my iron stores low enough to act on?",
            "Would the rest of my iron results add to the picture?",
          ],
          source: WHO_FERR,
        },
        {
          label: "Within the usual range",
          low: 30, high: null, unit: "ng/mL",
          commonValues: ["30", "50", "100", "150"],
          whatItMeans:
            "This suggests your iron stores are not depleted. Ferritin also rises with infection or inflammation, so a high value is read carefully. Upper limits vary by lab and sex.",
          discussWithDoctor: ["Are my iron stores in a healthy place for me?"],
          source: WHO_FERR,
        },
      ],
    },
  ],
};
