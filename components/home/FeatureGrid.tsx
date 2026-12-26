import Link from "next/link";
import {
  FileSearch,
  Hourglass,
  Calculator,
  Users,
  GitCompareArrows,
  ListChecks,
  MessageCircle,
  Apple,
  BookOpen,
  Languages,
  CalendarCheck,
  Baby,
} from "lucide-react";
import { Reveal } from "@/components/home/Reveal";

/**
 * FeatureGrid — homepage "Everything you can do" boxes (Dec 2026). Menus and
 * dropdowns hide features; visible, clickable cards make people explore, return
 * and upgrade. Every card links to something that exists today. Cards that need
 * an account say so, so nobody clicks into a surprise login.
 */
export interface FeatureCard {
  href: string;
  title: string;
  body: string;
  icon: typeof FileSearch;
  tag?: "New" | "Sign in" | "Pro";
}

export const FEATURE_CARDS: FeatureCard[] = [
  {
    href: "/analyze",
    title: "Read my report",
    body: "Upload a PDF or phone photo. Every value is checked against your own lab's range and explained simply.",
    icon: FileSearch,
  },
  {
    href: "/calculators/biological-age",
    title: "Biological age calculator",
    body: "Find your blood test age from 9 routine values, using the published PhenoAge formula.",
    icon: Hourglass,
    tag: "New",
  },
  {
    href: "/parents-health",
    title: "For families",
    body: "Keep your parents' and family's reports in one place, even from another country.",
    icon: Users,
    tag: "New",
  },
  {
    href: "/calculators",
    title: "Health calculators",
    body: "eGFR, A1C, HOMA-IR, BMI, cholesterol ratio and more — free, with the formula shown.",
    icon: Calculator,
  },
  {
    href: "/dashboard/compare",
    title: "Compare your reports",
    body: "See what changed since your last test, side by side, one row per value.",
    icon: GitCompareArrows,
    tag: "Sign in",
  },
  {
    href: "/dashboard/questions",
    title: "Questions for your doctor",
    body: "Save the questions that matter and tick them off at your appointment.",
    icon: ListChecks,
    tag: "New",
  },
  {
    href: "/meera",
    title: "Ask Meera",
    body: "Our AI health guide answers questions about your results in plain language.",
    icon: MessageCircle,
  },
  {
    href: "/foods",
    title: "Foods by nutrient",
    body: "Iron, B12, vitamin D, calcium and more: which everyday foods contain them.",
    icon: Apple,
  },
  {
    href: "/parameters",
    title: "180+ blood test guides",
    body: "What each test measures, what high or low can mean, and what to ask.",
    icon: BookOpen,
  },
  {
    href: "/annual-blood-test-review",
    title: "Your yearly review",
    body: "Look back at a year of reports and see which values moved.",
    icon: CalendarCheck,
  },
  {
    href: "/pregnancy",
    title: "Pregnancy tests",
    body: "Trimester by trimester: the tests you will be offered and what they mean.",
    icon: Baby,
  },
  {
    href: "/languages",
    title: "Read in your language",
    body: "Guides in 10 languages, including Hindi, Tamil, Telugu, Kannada, Malayalam and Bengali.",
    icon: Languages,
  },
];

export function FeatureGrid() {
  return (
    <section className="w-full bg-surface border-b border-hairline" data-testid="feature-grid">
      <div className="space-y-8 px-6 py-16 sm:py-8">
        <div className="space-y-2">
        <h2 className="font-serif text-2xl font-bold text-ink sm:text-3xl">Everything you can do here</h2>
        <p className="max-w-xl text-muted">
          More than a report reader: tools to understand your results, track them and talk to your doctor.
        </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURE_CARDS.map((c, i) => (
            <Reveal as="li" key={c.href} delayMs={(i % 3) * 80} testId="feature-card" className="h-full">
              <Link
                href={c.href}
                className="group flex h-full flex-col gap-1 rounded-xl border border-hairline bg-paper p-5 transition hover:border-brand/50 hover:shadow-sm"
              >
                <span className="flex items-center justify-between gap-3">
                  <c.icon className="size-6 text-brand" aria-hidden />
                  {c.tag && (
                    <span
                      className={
                        c.tag === "New"
                          ? "rounded-full bg-brand px-2 py-0.5 text-xs font-medium text-brand-foreground"
                          : "rounded-full border border-hairline px-2 py-0.5 text-xs text-muted"
                      }
                    >
                      {c.tag}
                    </span>
                  )}
                </span>
                <span className="pt-2 font-semibold text-ink group-hover:text-brand">{c.title}</span>
                <span className="text-sm text-muted">{c.body}</span>
                <span className="flex-1" aria-hidden />
                <span className="pt-2 text-sm font-medium text-brand">Open →</span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
