/**
 * content/learn/report-formats.ts — lab-report FORMAT guides (Day 8, Phase 5).
 *
 * These describe common report LAYOUTS generically. They are NOT brand pages and
 * NOT booking pages: no lab logos, no branding, no implied affiliation. Each guide
 * carries a non-affiliation disclaimer, a link to the mechanics pillar, and an
 * upload CTA. Same content contract as the mechanics cluster (plain language,
 * answer-first, question-form H2s, FAQ, [CLSI] citations, Sources).
 */
import type { MechanicsPage } from "@/content/learn/report-mechanics";
import type { Source } from "@/content/parameters/types";

const LAST_REVIEWED = "2026-08-16";
const CLSI: Source = {
  body: "CLSI",
  detail: "Clinical and Laboratory Standards Institute (reference intervals and report presentation)",
  year: "2010",
};

/** Format guides reuse the MechanicsPage shape (rendered with a disclaimer). */
export const REPORT_FORMATS: MechanicsPage[] = [
  {
    slug: "reference-range-column",
    title: "Reports With a Reference Range Column",
    h1: "How to read a report with a reference range column",
    metaDescription:
      "In this common layout, the reference range sits in its own column beside each result. Read across the row: result, unit, then the range for that lab.",
    primaryKeyword: "reference range column",
    secondaryKeywords: ["report with reference range", "range column layout", "lab report columns"],
    answer:
      "In this common layout, the reference range sits in its own column beside each result. To read it, go across the row: the result, then the unit, then the range for that lab. Compare your result with the range printed on the same row [CLSI, 2010].",
    sections: [
      {
        h2: "Where does the reference range sit?",
        paragraphs: [
          "The range is usually the column just to the right of your result and unit. It shows the usual band for that test at that lab.",
          "Because it sits on the same row, you can compare your value with its range at a glance.",
        ],
      },
      {
        h2: "How are out-of-range values shown?",
        paragraphs: [
          "Most reports in this layout add an H or L flag, or print the value in bold or red, when it sits outside the range.",
          "The flag is a prompt to look closer, not a sign that something is wrong [CLSI, 2010].",
        ],
      },
      {
        h2: "Does this layout show previous visits?",
        paragraphs: [
          "Often not. This simple layout usually shows one visit at a time.",
          "If you want to see a trend, keep your earlier reports so your doctor can compare them.",
        ],
      },
    ],
    faqs: [
      { q: "Which column is my result?", a: "Usually the first number column, to the left of the unit and range. Check the column headings to be sure." },
      { q: "Why is the range next to every test?", a: "Each test has its own usual band, so the range is printed per test, on the same row as the result." },
      { q: "Is the method shown in this layout?", a: "Sometimes. If a method column is present, it names the technique used. If not, the layout keeps to result, unit and range." },
      { q: "How do I compare two of these reports?", a: "Compare each result with the range on its own report, because a different lab may use a slightly different range [CLSI, 2010]." },
    ],
    sources: [CLSI],
    lastReviewed: LAST_REVIEWED,
    reviewed: true,
  },
  {
    slug: "previous-visit-columns",
    title: "Reports Showing Previous Visits in Columns",
    h1: "How to read a report that shows previous visits in columns",
    metaDescription:
      "Some reports add dated columns for previous visits, so you can see the trend. Read across a row to see how one test has moved between visits over time.",
    primaryKeyword: "previous visit columns",
    secondaryKeywords: ["trend columns report", "past results layout", "dated result columns"],
    answer:
      "Some reports add extra dated columns for your previous visits, so you can see the trend. To read it, follow one test across the row and watch how the value moves between the dated columns. The direction of travel often means more than a single reading [CLSI, 2010].",
    sections: [
      {
        h2: "Which column is my latest result?",
        paragraphs: [
          "Usually the first result column, next to the reference range. The dates at the top of the columns tell you which visit is which.",
          "Older visits sit further to the right, each under its own date.",
        ],
      },
      {
        h2: "Where does the reference range sit here?",
        paragraphs: [
          "The range is often on the far left or far right of the row, shared across all the visit columns.",
          "Each dated value is read against that same range.",
        ],
      },
      {
        h2: "How should I read the trend?",
        paragraphs: [
          "Look at the direction and the size of the change, not just the latest number.",
          "A steady value, a rising value and a falling value can mean very different things [CLSI, 2010].",
        ],
      },
    ],
    faqs: [
      { q: "Why are there several dates across the top?", a: "Each date is one visit. The report lines up the same test across visits so you can see the trend." },
      { q: "Is a small change between visits important?", a: "Often not. Values move a little naturally. A clear direction over several tests usually matters more than one small step." },
      { q: "Can I trust a trend across different labs?", a: "Take care: different labs use different methods and ranges, so a trend is cleanest when the results come from the same lab [CLSI, 2010]." },
      { q: "What if a column is blank?", a: "A blank simply means that test was not done at that visit. Only the tests ordered each time have a value." },
    ],
    sources: [CLSI],
    lastReviewed: LAST_REVIEWED,
    reviewed: true,
  },
  {
    slug: "panel-grouped-multipage",
    title: "Panel-Grouped Multi-Page Reports",
    h1: "How to read a multi-page report grouped by panel",
    metaDescription:
      "Longer reports are grouped by panel across several pages, each with a panel heading. Read each panel as a block, then compare each value with its range.",
    primaryKeyword: "panel-grouped report",
    secondaryKeywords: ["multi-page lab report", "report grouped by panel", "panel headings report"],
    answer:
      "Longer reports group tests by panel across several pages, with a heading for each panel such as the blood count or the lipid profile. Read each panel as a block, then compare each value with the range printed beside it [CLSI, 2010]. The panel headings are your map through a long report.",
    sections: [
      {
        h2: "How is a panel-grouped report organised?",
        paragraphs: [
          "Each section has a panel heading, and the tests for that panel sit underneath it.",
          "A long report may run to several pages, with one or more panels on each page.",
        ],
      },
      {
        h2: "How do I find a single test quickly?",
        paragraphs: [
          "First find the right panel heading, then look down the list of tests underneath it.",
          "The reference range still sits beside each result, just as in a shorter report.",
        ],
      },
      {
        h2: "Why are related tests grouped together?",
        paragraphs: [
          "Tests in a panel are usually read together, so grouping them helps your doctor see the whole picture.",
          "No single value tells the full story; the panel is read as a set [CLSI, 2010].",
        ],
      },
    ],
    faqs: [
      { q: "Why is my report several pages long?", a: "When many tests are ordered, they are grouped into panels across pages so the report stays organised and easy to scan." },
      { q: "Do the pages need to be read in order?", a: "Not strictly. Each panel stands on its own, so you can go straight to the panel you care about using its heading." },
      { q: "Is a summary page included?", a: "Some labs add a summary of flagged values at the front. It points you to the panels that had out-of-range results." },
      { q: "Where is the reference range on these reports?", a: "Beside each result, the same as on a shorter report. Grouping by panel does not change where the range sits [CLSI, 2010]." },
    ],
    sources: [CLSI],
    lastReviewed: LAST_REVIEWED,
    reviewed: true,
  },
  {
    slug: "method-and-flag-columns",
    title: "Reports With Method and Flag Columns",
    h1: "How to read a report with method and flag columns",
    metaDescription:
      "Some reports add method and flag columns. The method names the technique used; the flag marks values outside the range with an H or an L flag.",
    primaryKeyword: "method and flag columns",
    secondaryKeywords: ["method column report", "flag column layout", "H L flag report"],
    answer:
      "Some reports add two extra columns: a method column and a flag column. The method names the technique the lab used, such as an enzymatic method. The flag marks any value outside the range with an H for high or an L for low [CLSI, 2010].",
    sections: [
      {
        h2: "What does the method column tell me?",
        paragraphs: [
          "It names the technique used to measure each test. Different methods can give slightly different numbers for the same sample [CLSI, 2010].",
          "You do not need the detail; it is there so your doctor can compare results correctly.",
        ],
      },
      {
        h2: "How is the flag column used?",
        paragraphs: [
          "It shows H when a value is above the range and L when it is below. Some reports use HH or LL for a very high or very low value.",
          "A flag means worth a closer look, not that something is wrong.",
        ],
      },
      {
        h2: "Does the method change my range?",
        paragraphs: [
          "It can. Because methods differ, each lab sets its range to match its own method [CLSI, 2010].",
          "This is why you compare your result with the range printed on the same report.",
        ],
      },
    ],
    faqs: [
      { q: "Do I need to understand the method names?", a: "No. They are background detail. Focus on the result, its unit, the range and any flag." },
      { q: "Why does one test flag and another not?", a: "Each value is read against its own range, so only the tests outside their range are flagged." },
      { q: "Are HH and LL more serious than H and L?", a: "They mark a larger step outside the range. How much it matters still depends on the test and your overall picture." },
      { q: "Should I use the same method each time?", a: "For tracking a value over time, the same lab and method makes comparison cleaner, though it is not essential [CLSI, 2010]." },
    ],
    sources: [CLSI],
    lastReviewed: LAST_REVIEWED,
    reviewed: true,
  },
];

const NABL: Source = {
  body: "NABL",
  detail:
    "National Accreditation Board for Testing and Calibration Laboratories (India) — report content requirements",
};

/**
 * Review Batch 1 (Phase 3, C4) — the formats PILLAR page. Previously the formats
 * index gave almost no value of its own; it now explains why Indian report
 * layouts vary, what every accredited report has in common, how to read any
 * unfamiliar format, and carries its own doctor questions and sources. Rendered
 * by MechanicsArticle, with the four sub-page links passed as children.
 */
export const REPORT_FORMATS_PILLAR: MechanicsPage = {
  slug: "formats",
  isPillar: true,
  title: "Indian Lab Report Formats Explained",
  h1: "Indian lab report formats, explained",
  metaDescription:
    "Indian lab report formats vary because each lab designs its own template. Every accredited report still shows your result, its range, the unit and the method.",
  primaryKeyword: "lab report formats",
  secondaryKeywords: ["Indian lab report layout", "report format guide", "lab report template"],
  answer:
    "Indian lab report formats vary because each lab designs its own template, and there is no single national layout. What does not change are the four things every accredited report must show: your result, its reference range, the unit, and the method [NABL guidelines].",
  sections: [
    {
      h2: "Why do Indian lab report formats vary?",
      paragraphs: [
        "Each lab designs its own report template, so layouts differ from one lab to the next. There is no single national standard for how a report must look.",
        "NABL accreditation governs the accuracy of the testing, not the page layout [NABL guidelines]. So two accredited labs can present the same results in very different ways.",
      ],
    },
    {
      h2: "What do all lab report formats have in common?",
      paragraphs: [
        "Every NABL-accredited report must include four things: your result, the reference interval for that result, the unit, and the method used [NABL guidelines].",
        "The layout differs, but these four elements are always present. Once you can find them, you can read any format.",
      ],
    },
    {
      h2: "How do I read any unfamiliar format?",
      paragraphs: [
        "Find the column of numbers that holds your results. Then find the nearby column with two numbers separated by a dash, which is the range.",
        "Compare your result with that range. This simple method works on every format [CLSI, 2010].",
      ],
    },
  ],
  faqs: [
    { q: "Why does my new lab's report look so different?", a: "Each lab designs its own template, so the layout changes even when the tests are the same. The result, range, unit and method are still there." },
    { q: "Does a fancier layout mean a better lab?", a: "No. Layout is a design choice. Accreditation covers the accuracy of the testing, not how the page looks [NABL guidelines]." },
    { q: "Which format is the correct one?", a: "There is no single correct format. Any accredited report is valid as long as it shows your result, its range, the unit and the method." },
    { q: "Do all these formats show a reference range?", a: "Yes. Every accredited report shows a reference range next to each result, though where it sits on the page can vary." },
  ],
  questionGroups: [
    {
      group: "about_this_result",
      questions: [
        "My results are spread across several pages — which panel does each set of values belong to?",
        "My report shows a method column — does the method affect how I should read any of my values?",
      ],
    },
    {
      group: "what_to_do_next",
      questions: [
        "I switched labs and the format changed — are my old and new results still comparable?",
        "Which columns on this format should I focus on to understand my results?",
      ],
    },
    {
      group: "about_retesting",
      questions: [
        "If I retest at a different lab with a different format, what should I bring so you can compare?",
      ],
    },
  ],
  sources: [NABL, CLSI],
  lastReviewed: LAST_REVIEWED,
  reviewed: true,
};

export function getFormatGuide(slug: string): MechanicsPage | null {
  return REPORT_FORMATS.find((f) => f.slug === slug) ?? null;
}
