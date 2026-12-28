/**
 * content/home/i18n/types.ts — every word the homepage shows, in one shape.
 * One dictionary per language (en + 9), each written natively. Numbers, sample
 * values, units, prices and links are NOT here. `*text*` marks the part of a
 * sentence that is emphasised; `{name}` style tokens are filled in by the page.
 */
export type TopicKey = "heart" | "diabetes" | "kidney" | "liver" | "thyroid" | "anaemia" | "bones";

/** [name shown on the card, why it matters, question for the doctor] */
export type MarkerText = readonly [name: string, why: string, ask: string];

export interface TopicText {
  label: string;
  /** "What your report says about your *heart*" */
  headline: string;
  eyebrow: string;
  intro: string;
  /** "All {n} heart guides →" */
  allGuides: string;
  markersAria: string;
  /** Keyed by parameter slug (same slugs as content/home/orbit.ts). */
  markers: Record<string, MarkerText>;
}

export interface Card {
  t: string;
  b: string;
}

export interface HomeDict {
  meta: { title: string; description: string; ogDescription: string };
  hero: {
    tagline: readonly [string, string];
    cta: string;
    /** Link to this language's test guides ("" for English). */
    guides: string;
    topicsAria: string;
    playTour: string;
    pauseTour: string;
    trySample: string;
    sampleNote: string;
    /** "of *{n} markers* sit outside the sample lab’s range." */
    flagged: string;
    sample: string;
    whyTitle: string;
    askTitle: string;
    /** "Read the {name} guide →" */
    readGuide: string;
    unitsAria: string;
    usUnits: string;
    siUnits: string;
  };
  flags: { Low: string; High: string; Borderline: string; Normal: string };
  topics: Record<TopicKey, TopicText>;
  search: {
    /** "Search {n}+ test guides" */
    label: string;
    /** "Search {n} tests, e.g." */
    placeholder: string;
    examples: readonly string[];
    /** "{n} guides" */
    count: string;
    /** "What is *{name}*?" */
    whatIs: string;
    /** "{n} guide match “{q}”" */
    matchOne: string;
    matchMany: string;
    noMatch: string;
    seeAll: string;
  };
  sample: {
    title: string;
    subtitle: string;
    close: string;
    /** Keyed by parameter slug. */
    rows: Record<string, string>;
    range: string;
    plainTitle: string;
    plainBody: string;
    bloodAge: string;
    questionsTitle: string;
    questions: readonly string[];
    note: string;
  };
  trustSection: {
    aria: string;
    stats: readonly { n: string; l: string }[];
    trust: readonly Card[];
    privacyLink: string;
    whyLink: string;
    anyLab: string;
  };
  more: {
    title: string;
    all: string;
    items: readonly (Card & { k: string; tag: "" | "new" | "pro" })[];
    tagNew: string;
    tagPro: string;
  };
  calculators: {
    title: string;
    sub: string;
    all: string;
    /** Keyed by calculator slug: [badge, name, blurb]. */
    items: Record<string, readonly [string, string, string]>;
  };
  bloodAge: {
    age: string;
    glucose: string;
    years: string;
    caption: string;
    tryIt: string;
    younger: string;
    older: string;
    similar: string;
    lower: string;
    raise: string;
    held: string;
    useAll: string;
  };
  questions: {
    title: string;
    sub: string;
    browse: string;
    /** Keyed by parameter slug: [topic tag, question, what you will learn]. */
    items: Record<string, readonly [string, string, string]>;
  };
  pricing: {
    free: string;
    /** "Pro *{price} a month*" */
    monthly: string;
    /** "or {price} a year" */
    annual: string;
    lifetime: string;
    compare: string;
    noAds: string;
  };
  library: {
    title: string;
    /** "· {n} guides, {m} body systems, 10 languages" */
    sub: string;
    browseAll: string;
    more: string;
    /** Keyed by body-system slug. */
    systems: Record<string, string>;
    browseRow: string;
    popularRow: string;
    guidesRow: string;
    blogRow: string;
    /** Keyed by href. */
    hubs: Record<string, string>;
    popular: Record<string, string>;
    guides: Record<string, string>;
    /** Keyed by blog slug. */
    blog: Record<string, string>;
    disclaimer: string;
  };
}
