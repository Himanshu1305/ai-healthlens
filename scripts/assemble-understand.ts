/**
 * scripts/assemble-understand.ts — GROWTH Tasks 8-16. Read reviewed Gemini prose
 * (content/understand/_pipeline/index.json — VERSION-CONTROLLED since task-1) +
 * derive titles/meta/keywords, and emit the committed content/understand/landings.ts
 * and content/understand/conditions.ts. No numbers are authored here — the built
 * page derives every figure from cited parameter data.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { REPO_ROOT } from "./_env";
import { getParameterPage } from "@/content/parameters/data";

const LAST_REVIEWED = "2026-09-06";

interface Faq { q: string; a: string }
// A landing entry in content/understand/_pipeline/index.json. The curated 28 carry only prose;
// pipeline-added pages ALSO embed their metadata (paramSlug, optional hub) so the
// assembler needs no hardcoded array entry for them.
interface LandingGen { intro: string; affects: string; faqs: Faq[]; paramSlug?: string; hub?: string }
// The curated 9 carry only prose; pipeline-added conditions ALSO embed metadata
// (title, members, extraParamLinks, hubs) so the assembler needs no CONDITIONS entry.
interface ConditionGen {
  intro: string;
  faqs: Faq[];
  title?: string;
  members?: string[];
  extraParamLinks?: { label: string; paramSlug: string }[];
  hubs?: string[];
  externalLinks?: { label: string; href: string }[];
}

// slug → paramSlug + optional food hub (landings).
const LANDINGS: { slug: string; paramSlug: string; hub?: string }[] = [
  { slug: "hemoglobin", paramSlug: "hemoglobin", hub: "iron-rich-foods" },
  { slug: "wbc", paramSlug: "wbc" },
  { slug: "platelets", paramSlug: "platelet-count" },
  { slug: "hematocrit", paramSlug: "hematocrit-pcv" },
  { slug: "rbc", paramSlug: "rbc" },
  { slug: "hba1c", paramSlug: "hba1c", hub: "fibre-rich-foods" },
  { slug: "fasting-glucose", paramSlug: "fasting-glucose", hub: "fibre-rich-foods" },
  { slug: "insulin", paramSlug: "fasting-insulin" },
  { slug: "c-peptide", paramSlug: "c-peptide" },
  { slug: "tsh", paramSlug: "tsh", hub: "selenium-rich-foods" },
  { slug: "t3", paramSlug: "total-t3", hub: "selenium-rich-foods" },
  { slug: "t4", paramSlug: "total-t4", hub: "selenium-rich-foods" },
  { slug: "anti-tpo", paramSlug: "anti-tpo-antibody", hub: "selenium-rich-foods" },
  { slug: "alt", paramSlug: "alt-sgpt" },
  { slug: "ast", paramSlug: "ast-sgot" },
  { slug: "bilirubin", paramSlug: "total-bilirubin" },
  { slug: "albumin", paramSlug: "albumin" },
  { slug: "creatinine", paramSlug: "creatinine", hub: "protein-rich-foods" },
  { slug: "urea", paramSlug: "urea", hub: "protein-rich-foods" },
  { slug: "uric-acid", paramSlug: "uric-acid" },
  { slug: "egfr", paramSlug: "egfr" },
  { slug: "total-cholesterol", paramSlug: "total-cholesterol", hub: "fibre-rich-foods" },
  { slug: "ldl", paramSlug: "ldl-cholesterol", hub: "fibre-rich-foods" },
  { slug: "hdl", paramSlug: "hdl-cholesterol", hub: "omega-3-rich-foods" },
  { slug: "triglycerides", paramSlug: "triglycerides", hub: "omega-3-rich-foods" },
  { slug: "vitamin-d", paramSlug: "vitamin-d-25-oh", hub: "vitamin-d-rich-foods" },
  { slug: "vitamin-b12", paramSlug: "vitamin-b12", hub: "vitamin-b12-rich-foods" },
  { slug: "ferritin", paramSlug: "ferritin", hub: "iron-rich-foods" },
];

interface CondDef {
  slug: string;
  title: string; // "diabetes blood tests"
  members: string[]; // landing slugs
  extraParamLinks?: { label: string; paramSlug: string }[];
  hubs: string[];
  externalLinks?: { label: string; href: string }[];
}
const CONDITIONS: CondDef[] = [
  { slug: "diabetes-tests", title: "diabetes blood tests", members: ["hba1c", "fasting-glucose", "insulin", "c-peptide"], hubs: ["fibre-rich-foods"] },
  { slug: "thyroid-tests", title: "thyroid blood tests", members: ["tsh", "t3", "t4", "anti-tpo"], hubs: ["selenium-rich-foods"] },
  { slug: "liver-tests", title: "liver function tests", members: ["alt", "ast", "bilirubin", "albumin"], hubs: ["protein-rich-foods"] },
  { slug: "kidney-tests", title: "kidney function tests", members: ["creatinine", "urea", "uric-acid", "egfr"], hubs: ["protein-rich-foods"] },
  { slug: "heart-health-tests", title: "heart-health blood tests", members: ["total-cholesterol", "ldl", "hdl", "triglycerides"], hubs: ["fibre-rich-foods", "omega-3-rich-foods"] },
  {
    slug: "anaemia-tests", title: "anaemia blood tests",
    members: ["hemoglobin", "ferritin", "vitamin-b12"],
    extraParamLinks: [{ label: "Serum Iron", paramSlug: "serum-iron" }, { label: "TIBC", paramSlug: "tibc" }, { label: "Folate", paramSlug: "folate" }],
    hubs: ["iron-rich-foods", "vitamin-b12-rich-foods", "folate-rich-foods"],
  },
  {
    slug: "vitamin-deficiency-tests", title: "vitamin deficiency blood tests",
    members: ["vitamin-b12", "vitamin-d", "ferritin"],
    extraParamLinks: [{ label: "Folate", paramSlug: "folate" }, { label: "Calcium", paramSlug: "calcium" }],
    hubs: ["vitamin-b12-rich-foods", "vitamin-d-rich-foods", "iron-rich-foods", "folate-rich-foods", "calcium-rich-foods"],
  },
  {
    slug: "pregnancy-tests", title: "pregnancy blood tests",
    members: ["hemoglobin", "vitamin-d"],
    extraParamLinks: [{ label: "Ferritin", paramSlug: "ferritin" }, { label: "Folate", paramSlug: "folate" }, { label: "Calcium", paramSlug: "calcium" }, { label: "TSH", paramSlug: "tsh" }],
    hubs: ["iron-rich-foods", "folate-rich-foods", "calcium-rich-foods"],
    externalLinks: [{ label: "Pregnancy blood tests, by trimester", href: "/pregnancy" }],
  },
  {
    slug: "annual-health-checkup", title: "full body checkup blood tests",
    members: ["hemoglobin", "rbc", "wbc", "platelets", "hba1c", "fasting-glucose", "total-cholesterol", "ldl", "hdl", "triglycerides", "creatinine", "urea", "alt", "tsh", "vitamin-d", "vitamin-b12"],
    hubs: ["fibre-rich-foods", "iron-rich-foods"],
  },
];

// The version-controlled pipeline index (task-1). A MISSING file is CREATED empty
// rather than crashing — the pipeline then re-populates it on its next run.
const INDEX_PATH = join(REPO_ROOT, "content/understand/_pipeline/index.json");
function readIndex(): { landings: Record<string, LandingGen>; conditions: Record<string, ConditionGen> } {
  if (!existsSync(INDEX_PATH)) {
    mkdirSync(dirname(INDEX_PATH), { recursive: true });
    const empty = { landings: {}, conditions: {} };
    writeFileSync(INDEX_PATH, JSON.stringify(empty, null, 2));
    process.stderr.write(`created empty ${INDEX_PATH}\n`);
    return empty;
  }
  return JSON.parse(readFileSync(INDEX_PATH, "utf8"));
}
const raw = readIndex();

// Per-task cumulative publish set (GROWTH ships /understand task-by-task). Unset =
// all. LANDING_SLUGS / CONDITION_SLUGS are comma-separated slug lists.
const landingFilter = process.env.LANDING_SLUGS?.split(",").map((s) => s.trim()).filter(Boolean);
const conditionFilter = process.env.CONDITION_SLUGS?.split(",").map((s) => s.trim()).filter(Boolean);

// Landings are driven by the KEYS present in content/understand/_pipeline/index.json — every
// slug there becomes a page (so pipeline-added pages appear immediately). The
// curated LANDINGS array is now only a METADATA LOOKUP (paramSlug + hub); a slug
// not in it derives its metadata from the JSON entry (paramSlug ?? slug, hub).
const LANDING_META = new Map(LANDINGS.map((l) => [l.slug, l]));
const pickLandingSlugs = Object.keys(raw.landings).filter(
  (slug) => !landingFilter || landingFilter.includes(slug),
);
// Conditions, like landings, are driven by the KEYS present in the JSON. The
// curated CONDITIONS array is only a metadata lookup; a slug not in it derives its
// metadata (title, members, hubs…) from the JSON entry the pipeline wrote.
const CONDITION_META = new Map(CONDITIONS.map((c) => [c.slug, c]));
const pickConditionSlugs = Object.keys(raw.conditions).filter(
  (slug) => !conditionFilter || conditionFilter.includes(slug),
);

const q = (s: string) => JSON.stringify(s);

/** Clamp a meta description to 120–155 chars, appending/ trimming safely. */
function clampMeta(base: string, pad: string): string {
  let m = base.trim();
  while (m.length < 120) m = (m + " " + pad).trim();
  if (m.length > 155) m = m.slice(0, 152).replace(/\s+\S*$/, "") + "…";
  return m;
}

// ---- Landings ----
const landingEntries: string[] = [];
for (const slug of pickLandingSlugs) {
  const gen = raw.landings[slug];
  const known = LANDING_META.get(slug);
  // A well-formed landing entry has the prose shape. A foreign/legacy entry (e.g.
  // a food-page slug that leaked into the landings dict) is skipped, not crashed on.
  if (!gen || typeof gen.intro !== "string" || typeof gen.affects !== "string" || !Array.isArray(gen.faqs)) {
    if (known) throw new Error(`curated landing "${slug}" has malformed content in the JSON`);
    process.stderr.write(`  skip "${slug}": not a well-formed landing entry\n`);
    continue;
  }
  const paramSlug = known?.paramSlug ?? gen.paramSlug ?? slug;
  const hub = known?.hub ?? gen.hub;
  const p = getParameterPage(paramSlug);
  if (!p) {
    // Curated slugs must resolve (real data error); unknown slugs (a food-page slug,
    // a typo) are skipped so a contaminated scratch file never breaks the assemble.
    if (known) throw new Error(`curated landing "${slug}" → no parameter "${paramSlug}"`);
    process.stderr.write(`  skip "${slug}": no parameter page "${paramSlug}" to derive cited facts\n`);
    continue;
  }
  const canon = p.canonical;
  const h1 = `Understanding your ${canon} results`;
  const title = h1.length <= 60 ? h1 : `Understanding ${canon} results`;
  const primaryKeyword = `${canon} results`;
  const meta = clampMeta(
    `${canon} results explained: the normal range, what a high or low value can mean, and what your doctor will consider.`,
    "A plain-language guide for Indian lab reports.",
  );
  const faqs = gen.faqs.map((f) => `      { q: ${q(f.q)}, a: ${q(f.a)} },`).join("\n");
  const hubLine = hub ? `    foodHubSlug: ${q(hub)},\n` : "";
  landingEntries.push(`  {
    kind: "landing",
    slug: ${q(slug)},
    paramSlug: ${q(paramSlug)},
    h1: ${q(h1)},
    title: ${q(title)},
    metaDescription: ${q(meta)},
    primaryKeyword: ${q(primaryKeyword)},
    intro: ${q(gen.intro)},
    affects: ${q(gen.affects)},
${hubLine}    extraFaqs: [
${faqs}
    ],
    lastReviewed: ${q(LAST_REVIEWED)},
  },`);
}

// ---- Conditions ----
const conditionEntries: string[] = [];
for (const slug of pickConditionSlugs) {
  const gen = raw.conditions[slug];
  const known = CONDITION_META.get(slug);
  if (!gen || typeof gen.intro !== "string" || !Array.isArray(gen.faqs)) {
    if (known) throw new Error(`curated condition "${slug}" has malformed content in the JSON`);
    process.stderr.write(`  skip condition "${slug}": not a well-formed entry\n`);
    continue;
  }
  const titleRaw = known?.title ?? gen.title;
  if (!titleRaw) {
    if (known) throw new Error(`curated condition "${slug}" has no title`);
    process.stderr.write(`  skip condition "${slug}": no title\n`);
    continue;
  }
  const members = known?.members ?? gen.members ?? [];
  const extraParamLinks = known?.extraParamLinks ?? gen.extraParamLinks;
  const hubs = known?.hubs ?? gen.hubs ?? [];
  const externalLinks = known?.externalLinks ?? gen.externalLinks;
  const h1 = `Understanding your ${titleRaw}`;
  const title = h1.length <= 60 ? h1 : titleRaw.replace(/^./, (m) => m.toUpperCase());
  const primaryKeyword = titleRaw;
  const meta = clampMeta(
    `Understanding your ${titleRaw}: what each test measures, what a high or low result can mean, and what your doctor will consider — in plain words.`,
    "A guide for Indian lab reports.",
  );
  const faqs = gen.faqs.map((f) => `      { q: ${q(f.q)}, a: ${q(f.a)} },`).join("\n");
  const membersStr = `[${members.map(q).join(", ")}]`;
  const extra = extraParamLinks && extraParamLinks.length
    ? `\n    extraParamLinks: [${extraParamLinks.map((e) => `{ label: ${q(e.label)}, paramSlug: ${q(e.paramSlug)} }`).join(", ")}],`
    : "";
  const ext = externalLinks && externalLinks.length
    ? `\n    externalLinks: [${externalLinks.map((e) => `{ label: ${q(e.label)}, href: ${q(e.href)} }`).join(", ")}],`
    : "";
  conditionEntries.push(`  {
    kind: "condition",
    slug: ${q(slug)},
    h1: ${q(h1)},
    title: ${q(title)},
    metaDescription: ${q(meta)},
    primaryKeyword: ${q(primaryKeyword)},
    intro: ${q(gen.intro)},
    memberLandingSlugs: ${membersStr},${extra}
    foodHubSlugs: [${hubs.map(q).join(", ")}],${ext}
    faqs: [
${faqs}
    ],
    lastReviewed: ${q(LAST_REVIEWED)},
  },`);
}

writeFileSync(
  "content/understand/landings.ts",
  `/**
 * content/understand/landings.ts — single-parameter "results explained" landing
 * pages (GROWTH Tasks 8-12). AUTO-ASSEMBLED by scripts/assemble-understand.ts.
 * Prose is Gemini-authored and carries NO numbers; every figure on the built page
 * is derived from the cited parameter data (content/understand/data.ts).
 */
import type { UnderstandLanding } from "@/content/understand/types";

export const UNDERSTAND_LANDINGS: UnderstandLanding[] = [
${landingEntries.join("\n")}
];
`,
);

writeFileSync(
  "content/understand/conditions.ts",
  `/**
 * content/understand/conditions.ts — condition overview pages (GROWTH Tasks 13-16).
 * AUTO-ASSEMBLED by scripts/assemble-understand.ts. Prose carries NO numbers.
 */
import type { UnderstandCondition } from "@/content/understand/types";

export const UNDERSTAND_CONDITIONS: UnderstandCondition[] = [
${conditionEntries.join("\n")}
];
`,
);

process.stderr.write(`wrote landings (${landingEntries.length}) + conditions (${conditionEntries.length})\n`);
