/**
 * content/learn/report-mechanics.ts — the "how to read a lab report" cluster
 * (Day 8, Phase 4). A pillar page plus seven sub-pages that explain the physical
 * anatomy of an Indian lab report: the reference-interval column, H/L flags, red
 * values, the method column, why ranges differ, sample type, and previous-visit
 * columns.
 *
 * Content is authored as trusted in-repo strings (Workers rule: no filesystem).
 * Every page meets the plain-language standard (S1–S8), is answer-first, has
 * question-form H2s, an FAQ block, inline [Body] citations, and a Sources list.
 */
import type { Source, Faq } from "@/content/parameters/types";
import type { QuestionGroup } from "@/lib/types";

export interface MechanicsSection {
  /** Question-form where possible (SEO/AEO). */
  h2: string;
  /** Short plain-language paragraphs (each ≤4 sentences, ≤25-word sentences). */
  paragraphs: string[];
  /** Optional bullet list. */
  bullets?: string[];
}

export interface MechanicsPage {
  slug: string;
  isPillar?: boolean;
  title: string; // ≤60 chars, primary keyword in natural language
  h1: string;
  metaDescription: string; // 120–155, answer-first
  primaryKeyword: string;
  secondaryKeywords: string[];
  /** Answer-first opening — the direct answer in the first 2–3 sentences. */
  answer: string;
  sections: MechanicsSection[];
  faqs: Faq[];
  sources: Source[];
  lastReviewed: string;
  reviewed: boolean;
  // --- Review Batch 1 (Phase 3) optional enrichments ------------------------
  /** Small styled letter chips (e.g. the actual "H" and "L" a lab prints). */
  letterChips?: string[];
  /** A prominent "What the science says" note, rendered above the sections. */
  scienceNote?: string;
  /** A real, responsive HTML table (rendered inside an overflow-x-auto wrapper). */
  tableHtml?: string;
  /** Grouped, specific doctor questions (same model as parameter pages). */
  questionGroups?: QuestionGroup[];
}

const LAST_REVIEWED = "2026-08-16";
const CLSI: Source = {
  body: "CLSI",
  detail: "Clinical and Laboratory Standards Institute (reference intervals, methods, specimen handling)",
  year: "2010",
};
const WHO: Source = { body: "WHO", detail: "WHO guidance on laboratory testing", year: "2011" };

export const REPORT_MECHANICS_PILLAR: MechanicsPage = {
  slug: "reading-your-report",
  isPillar: true,
  title: "How to Read a Blood Test Report",
  h1: "How to read a blood test report",
  metaDescription:
    "Read your blood test report column by column: the result, its unit, the reference interval, the method, and the H or L flag. A plain-language guide.",
  primaryKeyword: "read a blood test report",
  secondaryKeywords: [
    "how to read blood test report",
    "what does H mean on blood test",
    "lab report columns explained",
    "understand lab report",
    "blood test report columns explained",
    "lab report anatomy",
    "reference interval meaning",
  ],
  answer:
    "To read a blood test report, look at each row across its columns, where each row is one test. The columns tell you the result, its unit, the range for that lab, and the method used. A flag marks anything that sits outside the range. The reference interval is the key to the whole report, not a single universal number.",
  sections: [
    {
      h2: "What are the columns on a lab report?",
      paragraphs: [
        "A report is a table. Each row is one test, such as haemoglobin or blood sugar.",
        "Reading left to right, you usually see the test name, your result, the unit, the reference interval, and sometimes the method. A flag column marks anything outside the range.",
      ],
      bullets: [
        "Test name — what was measured.",
        "Result — your value for that test.",
        "Unit — the scale of the value, such as grams per decilitre.",
        "Biological reference interval — the usual range for that lab.",
        "Method — the technique the lab used.",
        "Flag — H for high or L for low, when outside the range.",
      ],
    },
    {
      h2: "Which column matters most?",
      paragraphs: [
        "The reference interval matters most. It is the band of values seen in most healthy people, set on that lab's own machines.",
        "Always compare your result with the range printed next to it, not with a number you found online [CLSI, 2010]. Ranges differ between labs.",
      ],
    },
    {
      h2: "What should you do with an out-of-range value?",
      paragraphs: [
        "Note which values are flagged and by how much. A flag means worth a closer look, not that something is wrong.",
        "Bring the full report to your doctor. Your history, symptoms and other results turn a single number into useful information.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is a value just outside the range a problem?",
      a: "Usually not on its own. Small shifts are common and are read alongside your other results and your health history [WHO, 2011].",
    },
    {
      q: "Why is my result different from a friend's normal?",
      a: "Ranges depend on the lab, method, age and sex, so two normal values can look different. Compare against the range on your own report.",
    },
    {
      q: "Do I need to understand every column?",
      a: "No. Focus on the result, its unit, the reference interval, and any flag. The method and sample-type columns are background detail.",
    },
    {
      q: "Should I bring the printed report to my doctor?",
      a: "Yes. The full report, with its reference ranges and units, gives your doctor the complete context to read each value.",
    },
  ],
  sources: [CLSI, WHO],
  lastReviewed: LAST_REVIEWED,
  reviewed: true,
};

export const REPORT_MECHANICS_PAGES: MechanicsPage[] = [
  {
    slug: "biological-reference-interval",
    title: "Biological Reference Interval Explained",
    h1: "What does the biological reference interval mean?",
    metaDescription:
      "The biological reference interval is the range of values seen in most healthy people for a test, set on that lab's own equipment. Here is what it means.",
    primaryKeyword: "biological reference interval",
    secondaryKeywords: [
      "reference range meaning",
      "reference interval lab report",
      "what is a normal range",
    ],
    answer:
      "The biological reference interval is the range of results seen in most healthy people for a test. Labs usually set it as the middle band that covers about 95 in every 100 healthy people [CLSI, 2010]. It is printed next to your result so you can compare the two.",
    sections: [
      {
        h2: "How is a reference interval set?",
        paragraphs: [
          "A lab measures a test in a large group of healthy people. It then takes the central band that most of them fall into [CLSI, 2010].",
          "Because a few healthy people always sit just outside, a result a little beyond the range can still be normal for you.",
        ],
      },
      {
        h2: "Why does the interval depend on the lab?",
        paragraphs: [
          "Each lab uses its own machines, methods and local population to set the range. So the same test can have a slightly different interval at another lab.",
          "This is why you should read the interval printed on your own report first.",
        ],
      },
      {
        h2: "Is a value outside the interval always a concern?",
        paragraphs: [
          "No. The interval is a guide, not a hard line between healthy and unwell.",
          "Your doctor reads a value outside it alongside your symptoms, history and other results before drawing any conclusion.",
        ],
      },
    ],
    faqs: [
      { q: "Is the reference interval the same as a target?", a: "Not always. It is the usual range for healthy people. For some conditions your doctor may set a different personal target." },
      { q: "Why do age and sex change the interval?", a: "Many values naturally differ by age and sex, so labs print separate ranges where that matters, such as for haemoglobin." },
      { q: "Can my own normal sit outside the interval?", a: "Yes. A few healthy people always fall just outside the band, so a small step beyond it is often not a problem [CLSI, 2010]." },
      { q: "Should I compare to an online range instead?", a: "No. Compare with the interval on your own report, because it matches the lab and method that produced your result." },
    ],
    sources: [CLSI],
    lastReviewed: LAST_REVIEWED,
    reviewed: true,
  },
  {
    slug: "h-and-l-flags",
    title: "What Do H and L Markers Mean on a Report?",
    h1: "What do the H and L markers mean on a lab report?",
    metaDescription:
      "The H and L markers on a lab report mark a result above or below the reference range. They are worth a closer look, not a warning about your health.",
    primaryKeyword: "H and L markers",
    secondaryKeywords: ["what does H mean on blood test", "L marker blood test", "high low marker meaning"],
    answer:
      "An H marker means your result sits above the lab's reference range, and an L marker means it sits below. These markers are the actual letters H and L that the lab prints next to a value outside its range. A marker is worth a closer look, and it does not mean something is wrong.",
    letterChips: ["H", "L"],
    scienceNote:
      "What the science says: the CLSI defines a reference interval as the central 95% of healthy people. This means about 5% of perfectly healthy people fall outside the range by chance alone [CLSI, C28-A3].",
    sections: [
      {
        h2: "How does the lab decide to add an H or L marker?",
        paragraphs: [
          "A machine makes this decision automatically. It compares your result with the reference interval for that test [CLSI, 2010].",
          "This is a purely mathematical comparison, not a human judgement. If your value is above the top of the range, it prints H. If it is below the bottom, it prints L.",
          "These are simply the H and L letters the lab prints, not a warning symbol. Some reports add HH or LL, which means the value is far outside the range, not just slightly outside.",
        ],
      },
      {
        h2: "Does an H or L marker mean I am unwell?",
        paragraphs: [
          "Not by itself. Many markers are mild and expected, especially just outside the range.",
          "A marker is a prompt to read the value in context, with your symptoms, history and other results.",
        ],
      },
      {
        h2: "What should I do about a marked value?",
        paragraphs: [
          "Note the marked tests and how far they sit outside the range. Then discuss the full report with your doctor.",
          "Ask which markers matter for you and which are minor. This turns the report into a clear plan.",
        ],
      },
    ],
    faqs: [
      { q: "Is an H marker worse than an L marker?", a: "Neither is automatically worse. Whether high or low matters depends on the test and your overall picture." },
      { q: "Why do I have several markers?", a: "Related tests often move together, so one change can mark a few values at once. Your doctor reads them as a group." },
      { q: "Can an H or L marker appear when nothing is wrong?", a: "Yes. Pre-analytical factors — the conditions before your sample was taken — can push a value outside the range with no change in your health. For example, being dehydrated can raise your haemoglobin, and intense exercise can raise a liver enzyme called ALT [CLSI, 2010]. Our guide on why ranges differ between labs explains this in more detail." },
      { q: "Do all labs use H and L?", a: "Most do, though the exact letters vary. The idea is the same: your value sits outside that lab's range." },
    ],
    questionGroups: [
      {
        group: "about_this_result",
        questions: [
          "My result shows an H marker — is this likely a pre-analytical variation or does it need a closer look?",
          "My result shows an L marker just below the range — how far outside is far enough to matter for me?",
        ],
      },
      {
        group: "what_to_do_next",
        questions: [
          "Given that about 5% of healthy people fall outside the range by chance, does my single H marker need any action now?",
          "Could being dehydrated or exercising hard before my test explain this H marker, and should I retest under normal conditions?",
        ],
      },
      {
        group: "about_retesting",
        questions: [
          "If this marker may be pre-analytical, when should I repeat the test to confirm the value?",
        ],
      },
    ],
    sources: [CLSI],
    lastReviewed: LAST_REVIEWED,
    reviewed: true,
  },
  {
    slug: "values-printed-in-red",
    title: "Why Are Some Values Printed in Red?",
    h1: "Why are some values printed in red on my report?",
    metaDescription:
      "Values are printed in red to draw the eye to results outside the range, and sometimes to mark a critical value the lab flags for urgent attention.",
    primaryKeyword: "values printed in red",
    secondaryKeywords: ["red values blood test", "critical value lab report", "why is my result red"],
    answer:
      "Red usually marks a result that sits outside the reference range, so it stands out at a glance. Some labs also use red for a critical value. That is a result far enough outside the range that the lab flags it for urgent attention [CLSI, 2010]. Red is a visual cue, not a diagnosis.",
    sections: [
      {
        h2: "What does a red value usually mean?",
        paragraphs: [
          "Most often, red simply means the value is outside the range, the same idea as an H or L flag.",
          "It helps you and your doctor find the out-of-range results quickly on a busy page.",
        ],
      },
      {
        h2: "What is a critical value?",
        paragraphs: [
          "A critical value is a result so far outside the range that it may need prompt action. Labs keep a list of these and often call the doctor directly [CLSI, 2010].",
          "If a value is critical, it is worth contacting your doctor without delay.",
        ],
      },
      {
        h2: "Does red always mean something serious?",
        paragraphs: [
          "No. Many red values are only mildly outside the range and are not urgent.",
          "The colour tells you where to look. Your doctor tells you what it means for you.",
        ],
      },
    ],
    faqs: [
      { q: "Is every red value a critical value?", a: "No. Red often just marks any out-of-range result. Only a small set of far-out values are true critical values." },
      { q: "Should I panic if I see red?", a: "No. Note the red values and discuss them with your doctor. Context decides what, if anything, to do next." },
      { q: "Why is one red value worse than another?", a: "How far a value sits outside the range, and which test it is, both matter. Your doctor weighs these together." },
      { q: "Do all labs print in red?", a: "No. Some use bold, an asterisk or a separate column instead. The purpose is the same: to highlight out-of-range results." },
    ],
    sources: [CLSI],
    lastReviewed: LAST_REVIEWED,
    reviewed: true,
  },
  {
    slug: "the-method-column",
    title: "What Does the Method Column Mean?",
    h1: "What does the method column mean on a lab report?",
    metaDescription:
      "The method column names the technique the lab used, such as HPLC, ELISA or an enzymatic method. Different methods can give slightly different numbers.",
    primaryKeyword: "method column",
    secondaryKeywords: ["HPLC ELISA enzymatic meaning", "lab test method", "test methodology column"],
    answer:
      "The method column names the technique the lab used, such as HPLC, ELISA or an enzymatic method. The number your lab reports depends on which method its machine uses, so compare your result against your own lab's range [CLSI, C28-A3]. That is one reason each lab prints its own range.",
    sections: [
      {
        h2: "Why does the method change my number?",
        paragraphs: [
          "Different methods measure the same substance in different ways. So the number on your report depends on which method the lab used [CLSI, C28-A3].",
          "This is why the reference range is set for that method. Compare your result against your lab's range, not one from a different source.",
        ],
      },
      {
        h2: "What do HPLC, ELISA and enzymatic methods mean for my result?",
        paragraphs: [
          "HPLC is used for HbA1c, a sugar-control test. Different HPLC machines can give slightly different HbA1c values [CLSI, 2010]. The same blood sample sent to two labs might read 6.8% at one and 7.0% at another.",
          "ELISA is used for hormone tests like TSH and Vitamin D. Different ELISA kits use different antibodies. That is why TSH reference ranges vary between 3.5 and 5.0 mIU/L across labs [ATA, 2012].",
          "Enzymatic methods are used for cholesterol and glucose. Results from enzymatic methods are highly consistent across labs [CLSI, 2010].",
        ],
      },
      {
        h2: "What should I do about the method column?",
        paragraphs: [
          "If you always test at the same lab, your trend comparisons are reliable. The method stays the same, so a change in your number is more likely to be real.",
          "If you switch labs, tell your doctor. They may want to read any change cautiously, because the method may differ [CLSI, 2010].",
        ],
      },
    ],
    faqs: [
      { q: "Should I always use the same lab?", a: "For tracking a value over time, using the same lab and method makes comparison cleaner, though it is not essential." },
      { q: "Is one method better than another?", a: "Methods are chosen to suit each test. The lab picks a validated method, so no single one is best for everything." },
      { q: "Why does HbA1c list a method?", a: "HbA1c can be measured a few ways. Naming the method helps compare results, especially across different labs [CLSI, 2010]." },
      { q: "Does the method change my reference range?", a: "It can. Because methods differ, each lab sets its range to match its own method, which is why you read the printed range." },
    ],
    sources: [
      CLSI,
      { body: "ATA", detail: "American Thyroid Association guidelines on thyroid function testing and assay variation", year: "2012" },
    ],
    lastReviewed: LAST_REVIEWED,
    reviewed: true,
  },
  {
    slug: "why-ranges-differ-between-labs",
    title: "Why Do Reference Ranges Differ Between Labs?",
    h1: "Why do reference ranges differ between labs?",
    metaDescription:
      "Reference ranges differ between labs because each lab uses its own machines, methods and population to set them. Always read the range on your report.",
    primaryKeyword: "reference ranges differ between labs",
    secondaryKeywords: ["different normal range labs", "lab range variation", "reference range differences"],
    answer:
      "Reference ranges differ between labs because each lab sets its own range using its own machines, methods and local population [CLSI, 2010]. So the same test can have a slightly different normal band at two labs. This is why you compare your result with the range printed on your own report.",
    sections: [
      {
        h2: "What makes one lab's range different?",
        paragraphs: [
          "Three things mostly. The machine and method a lab uses, and the group of people it studied to set the range [CLSI, 2010].",
          "Change any of these and the usual band can shift a little.",
        ],
      },
      {
        h2: "Does a different range mean one lab is wrong?",
        paragraphs: [
          "No. Each range is correct for that lab's own setup. Neither is wrong; they are simply matched to different methods.",
          "That is why a value should be read against the range on the same report.",
        ],
      },
      {
        h2: "How should I compare results from two labs?",
        paragraphs: [
          "Compare each result with its own lab's range, rather than the raw numbers alone.",
          "Where possible, use the same lab over time so the method and range stay the same.",
        ],
      },
    ],
    faqs: [
      { q: "My value changed labs but the flag did not. Why?", a: "Each lab reads your value against its own range, so a similar value can flag the same way even if the numbers differ slightly." },
      { q: "Can I convert one lab's result to another?", a: "For units you can convert the number, but the ranges still differ by method, so compare each result with its own printed range." },
      { q: "Which range should I trust?", a: "Trust the range printed next to the result you are reading. It matches the method that produced that number [CLSI, 2010]." },
      { q: "Do national bodies set one range for all?", a: "For most tests, no single national range exists, so labs set their own. Where a body does publish thresholds, the test page names it." },
    ],
    sources: [CLSI],
    lastReviewed: LAST_REVIEWED,
    reviewed: true,
  },
  {
    slug: "sample-type",
    title: "What Does Sample Type Mean on a Report?",
    h1: "What does sample type mean on a lab report?",
    metaDescription:
      "Sample type tells you what was tested, such as EDTA whole blood, serum or plasma. The right sample matters because it can change what a test measures.",
    primaryKeyword: "sample type",
    secondaryKeywords: ["EDTA whole blood serum plasma", "specimen type meaning", "blood sample type"],
    answer:
      "Sample type tells you how your blood or urine was prepared for testing. Different tests need blood prepared in different ways, like needing different ingredients for different recipes. The lab picks the right sample for each test, so seeing this column is a good sign [CLSI, 2010].",
    tableHtml:
      "<table><thead><tr><th scope=\"col\">Sample type</th><th scope=\"col\">How it is prepared</th><th scope=\"col\">Common tests that use it</th></tr></thead><tbody><tr><td>EDTA whole blood</td><td>An additive prevents clotting</td><td>Blood count (CBC), HbA1c</td></tr><tr><td>Serum</td><td>Clotting allowed, then the fluid is separated</td><td>Cholesterol, liver tests</td></tr><tr><td>Plasma</td><td>An additive prevents clotting, then the fluid is separated</td><td>Coagulation tests</td></tr><tr><td>Urine</td><td>A midstream catch</td><td>Urine routine, microalbumin</td></tr></tbody></table>",
    sections: [
      {
        h2: "What do EDTA, serum and plasma actually mean?",
        paragraphs: [
          "EDTA whole blood is collected in a tube with an additive that stops it clotting. It is used for a blood count.",
          "Serum is the liquid left after blood clots. Plasma is the liquid kept when clotting is prevented. Many chemistry tests use serum or plasma [CLSI, 2010].",
        ],
      },
      {
        h2: "Why does the sample type matter for my result?",
        paragraphs: [
          "Some substances differ between whole blood, serum and plasma. If the wrong tube is used, the result can be affected [CLSI, 2010].",
          "Your lab's collection staff know which tube each test needs. This column confirms they used the right one.",
        ],
      },
      {
        h2: "Is seeing the sample type a good sign?",
        paragraphs: [
          "Yes. Showing the sample type is a quality signal. It means the lab is being open about how your test was run.",
          "You do not need to act on this column. It is there for the lab's checks and for your doctor.",
        ],
      },
    ],
    faqs: [
      { q: "Why was my blood taken in different tubes?", a: "Different tests need different samples, so several tubes are drawn at once, each with the right additive for its tests." },
      { q: "Does fasting change the sample type?", a: "No. Fasting affects some values, not which tube is used. The same tube is drawn whether you fasted or not." },
      { q: "Why did the lab ask for a repeat sample?", a: "Sometimes a sample clots or is not suitable for a test, so a fresh sample of the right type is needed." },
      { q: "Is a urine test a sample type too?", a: "Yes. Urine is its own kind of sample, used for urine tests. The report names it just like blood samples." },
    ],
    sources: [CLSI],
    lastReviewed: LAST_REVIEWED,
    reviewed: true,
  },
  {
    slug: "previous-results-columns",
    title: "Why Are Previous Results Shown in Columns?",
    h1: "Why did my lab print two columns of previous results?",
    metaDescription:
      "Labs print previous results in extra columns so you and your doctor can see the trend over time. A direction of travel often means more than one value.",
    primaryKeyword: "previous results columns",
    secondaryKeywords: ["past results on report", "trend columns blood test", "previous visit results"],
    answer:
      "Labs print previous results in extra columns so you can see how a value has changed over time. The trend, or direction of travel, often tells you more than a single reading [CLSI, 2010]. Each column is usually dated, with the most recent result first.",
    sections: [
      {
        h2: "What are the extra columns showing?",
        paragraphs: [
          "Each extra column is your result for the same test on an earlier date. The dates are printed at the top of the columns.",
          "Reading across a row shows how one test has moved between visits.",
        ],
      },
      {
        h2: "Why is the trend useful?",
        paragraphs: [
          "A steady value, a rising value and a falling value can mean very different things. The trend adds meaning a single number cannot [CLSI, 2010].",
          "Labs sometimes run a delta check, which flags a surprisingly large change between visits.",
        ],
      },
      {
        h2: "How should I read the trend?",
        paragraphs: [
          "Look at the direction and the size of the change, not just the latest number.",
          "Bring the dated columns to your doctor, who reads the trend with your history and any change in treatment.",
        ],
      },
    ],
    faqs: [
      { q: "Which column is my latest result?", a: "Usually the first result column, next to the reference range. Check the dates at the top to be sure." },
      { q: "Is a small change between visits important?", a: "Often not. Values move a little naturally. A clear direction over several tests usually matters more than one small step." },
      { q: "What is a delta check?", a: "A delta check flags a large change from your previous result, prompting the lab to confirm the value before it is reported [CLSI, 2010]." },
      { q: "Can I compare columns from different labs?", a: "Take care: different labs use different methods and ranges, so a trend is cleanest when the results come from the same lab." },
    ],
    sources: [CLSI],
    lastReviewed: LAST_REVIEWED,
    reviewed: true,
  },
];

export const ALL_MECHANICS_PAGES: MechanicsPage[] = [
  REPORT_MECHANICS_PILLAR,
  ...REPORT_MECHANICS_PAGES,
];

export function getMechanicsPage(slug: string): MechanicsPage | null {
  return ALL_MECHANICS_PAGES.find((p) => p.slug === slug) ?? null;
}
