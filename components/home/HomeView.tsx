import Link from "next/link";
import { Lock, Ban, Scale } from "lucide-react";
import { brand } from "@/lib/brand";
import { HomeHero } from "@/components/home/HomeHero";
import { BloodAgeMini } from "@/components/home/BloodAgeMini";
import { PricingStrip } from "@/components/home/PricingStrip";
import { ExploreLinks } from "@/components/home/ExploreLinks";
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { BODY_SYSTEMS, type SystemSlug } from "@/content/systems/taxonomy";
import { parametersForSystem } from "@/content/systems/data";
import { ORBIT_TOPICS } from "@/content/home/orbit";
import { HOME_DICTS } from "@/content/home/i18n";
import { CALCULATORS } from "@/lib/calculators/registry";
import { homeGuides } from "@/lib/i18n/home-guides";
import { guideHref } from "@/lib/i18n/home-format";
import type { HomeLang } from "@/lib/i18n/home-lang";

/**
 * HomeView — the homepage body, shared by "/" (English) and /hi /bn /te /ta /kn
 * /ml /es /pt /ar. Words come from content/home/i18n/<lang>.ts; links, numbers
 * and sample values are the same everywhere. Test links go to the guide in the
 * page's language when one exists, else English.
 */

/** Thin ticker under the header — real guide pages only. */
const TICKER_SLUGS = [
  "hemoglobin", "hba1c", "tsh", "ldl-cholesterol", "vitamin-d-25-oh", "vitamin-b12", "ferritin", "egfr", "crp",
  "esr", "uric-acid", "free-t4-ft4", "creatinine", "platelet-count", "homa-ir", "psa", "calcium", "serum-iron",
  "alt-sgpt", "ast-sgot", "hdl-cholesterol", "triglycerides", "albumin", "total-bilirubin", "rdw", "mcv",
  "sodium", "potassium", "fasting-glucose", "ggt",
];

const TRUST_ICONS = [Lock, Ban, Scale];

/** "More you can do" targets, in the same order as the dictionary's items. */
const MORE = [
  { href: "/upload" },
  { href: "/enter-results" },
  { href: "/calculators/biological-age" },
  { href: "/dashboard/compare" },
  { href: "/parents-health" },
  { href: "/dashboard/questions" },
  { href: "/meera" },
  { href: "/foods" },
  { href: "/parameters" },
];

/** Calculators, most-searched first (BMI, A1C, eGFR … ). */
const CALC_ORDER = ["bmi", "a1c", "egfr", "cholesterol-ratio", "biological-age", "homa-ir", "corrected-calcium", "anion-gap"];

/** Common questions: the guide each card opens. */
const QUESTION_SLUGS = ["hemoglobin", "tsh", "hba1c", "vitamin-b12", "egfr", "ldl-cholesterol"] as const;

export function HomeView({ lang }: { lang: "en" | HomeLang }) {
  const d = HOME_DICTS[lang];
  const guides = homeGuides(lang);
  const testsHref = lang === "en" ? "/parameters" : `/${lang}/parameters`;
  const bySlug = new Map(PARAMETER_PAGES.map((p) => [p.slug, p]));
  const ticker = TICKER_SLUGS.map((s) => bySlug.get(s)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const searchItems = PARAMETER_PAGES.map((p) => ({
    n: p.canonical,
    slug: p.slug,
    g: d.library.systems[p.primarySystem] ?? BODY_SYSTEMS[p.primarySystem as SystemSlug]?.name ?? "",
  }));
  const counts = Object.fromEntries(
    ORBIT_TOPICS.map((t) => [t.system, parametersForSystem(t.system as SystemSlug).length]),
  );
  const calcs = CALC_ORDER.map((s) => CALCULATORS.find((c) => c.slug === s)).filter(
    (c): c is NonNullable<typeof c> => Boolean(c),
  );
  // Each island gets only the words it shows.
  const heroDict = { hero: d.hero, flags: d.flags, topics: d.topics, search: d.search, sample: d.sample };

  return (
    <div className="bg-paper">
      {/* Ticker — real guide links, paused on hover, static under reduced motion */}
      <div dir="ltr" className="overflow-hidden border-b border-ink/20 bg-brand" data-testid="home-ticker">
        <div className="home-ticker flex w-max gap-6 py-1.5 text-[13px] font-semibold text-brand-wash">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex gap-6" aria-hidden={copy === 1 ? true : undefined}>
              {ticker.map((p) => (
                <Link key={`${copy}-${p.slug}`} href={guideHref(guides, p.slug)} tabIndex={copy === 1 ? -1 : undefined} className="whitespace-nowrap hover:underline">
                  {p.canonical} <span className="opacity-60">·</span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>

      <HomeHero lang={lang} dict={heroDict} guides={guides} searchItems={searchItems} counts={counts} />

      <div className="mx-auto flex max-w-[1560px] flex-col gap-4 px-5 pb-5 pt-3">
        {/* Numbers + privacy */}
        <section className="grid gap-2.5 lg:grid-cols-[4fr_3fr]" data-testid="privacy-trust-strip" aria-label={d.trustSection.aria}>
          <div className="grid grid-cols-2 items-center gap-3 rounded-2xl bg-brand px-4 py-2.5 text-brand-foreground sm:grid-cols-4">
            {d.trustSection.stats.map((s) => (
              <div key={s.l}>
                <strong className="font-serif text-[28px] leading-none">{/^[0-9]/.test(s.n) ? <bdi dir="ltr">{s.n}</bdi> : s.n}</strong>
                <p className="text-[13px] text-brand-foreground/85">{s.l}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {d.trustSection.trust.map(({ t: title, b: text }, i) => {
              const Icon = TRUST_ICONS[i];
              return (
              <Link
                key={title}
                href="/privacy-first"
                data-testid="trust-item"
                className="flex items-center gap-2.5 rounded-2xl border border-hairline bg-surface px-3 py-2.5 text-ink hover:border-brand"
              >
                <Icon className="size-[22px] shrink-0 text-brand" aria-hidden />
                <span className="text-[13px] leading-tight">
                  <strong className="block text-sm">{title}</strong>
                  <span className="text-muted">{text}</span>
                </span>
              </Link>
              );
            })}
          </div>
          <p className="text-[13px] lg:col-span-2" data-testid="privacy-first-link">
            <Link href="/privacy-first" className="text-brand hover:underline">
              {d.trustSection.privacyLink}
            </Link>
            <span className="px-2 text-muted">·</span>
            <Link href="/why-readmyreport" data-testid="why-link" className="text-brand hover:underline">
              {d.trustSection.whyLink}
            </Link>
            <span className="px-2 text-muted">·</span>
            <span className="text-muted">{d.trustSection.anyLab}</span>
          </p>
        </section>

        {/* More you can do */}
        <section aria-labelledby="home-more" data-testid="home-more">
          <div className="flex items-baseline justify-between gap-2 pb-2.5">
            <h2 id="home-more" className="font-serif text-[28px] font-bold text-ink">{d.more.title}</h2>
            <Link href="/calculators" className="text-[15px] font-bold text-brand hover:underline">{d.more.all}</Link>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {d.more.items.map((m, i) => (
              <li key={m.t}>
                <Link href={MORE[i].href === "/parameters" ? testsHref : MORE[i].href} className="flex min-h-[64px] items-center gap-3 rounded-2xl border border-hairline bg-surface px-3 py-2.5 text-ink transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md">
                  <span className="grid size-[38px] shrink-0 place-items-center rounded-xl bg-brand-wash text-xs font-extrabold text-brand">{m.k}</span>
                  <span className="flex min-w-0 flex-col">
                    <strong className="flex items-center gap-1.5 text-base">
                      {m.t}
                      {m.tag && (
                        <span className={`rounded-full px-1.5 text-[10px] font-bold ${m.tag === "new" ? "bg-brand text-brand-foreground" : "bg-brand-wash text-brand"}`}>{m.tag === "new" ? d.more.tagNew : d.more.tagPro}</span>
                      )}
                    </strong>
                    <span className="text-[13px] text-muted">{m.b}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Calculators + blood-age try-it */}
        <section aria-labelledby="home-calc" data-testid="home-calculators">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5">
            <h2 id="home-calc" className="font-serif text-[28px] font-bold text-ink">
              {d.calculators.title} <span className="font-sans text-[15px] font-semibold text-muted">{d.calculators.sub}</span>
            </h2>
            <Link href="/calculators" className="text-[15px] font-bold text-brand hover:underline">{d.calculators.all}</Link>
          </div>
          <div className="grid gap-2.5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,2fr)]">
            <BloodAgeMini t={d.bloodAge} />
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {calcs.map((c) => (
                <li key={c.slug}>
                  <Link href={`/calculators/${c.slug}`} className="flex h-full flex-col gap-0.5 rounded-2xl border border-hairline bg-surface px-3 py-2.5 text-ink transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md">
                    <span className="font-serif text-[22px] font-bold leading-tight text-brand">{d.calculators.items[c.slug]?.[0]}</span>
                    <strong className="text-sm leading-snug">{d.calculators.items[c.slug]?.[1] ?? c.short}</strong>
                    <span className="text-xs text-muted">{d.calculators.items[c.slug]?.[2]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Common questions */}
        <section aria-labelledby="home-questions" data-testid="home-questions">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5">
            <div>
              <h2 id="home-questions" className="font-serif text-[28px] font-bold text-ink">{d.questions.title}</h2>
              <p className="text-sm text-muted">{lang === "en" ? <>{brand.tagline}</> : d.questions.sub}</p>
            </div>
            <Link href={testsHref} className="text-[15px] font-bold text-brand hover:underline">{d.questions.browse}</Link>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {QUESTION_SLUGS.map((slug) => {
              const [tag, q, text] = d.questions.items[slug];
              return (
                <li key={slug}>
                  <Link href={guideHref(guides, slug)} className="flex flex-col gap-0.5 rounded-2xl border border-hairline bg-surface px-3.5 py-2.5 text-ink transition hover:border-brand hover:shadow-md">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-brand">{tag}</span>
                    <strong className="text-base leading-snug">{q}</strong>
                    <span className="text-[13px] text-muted">{text}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <PricingStrip cta={d.hero.cta} t={d.pricing} />
      </div>

      <ExploreLinks t={d.library} lang={lang} guides={guides} />
    </div>
  );
}
