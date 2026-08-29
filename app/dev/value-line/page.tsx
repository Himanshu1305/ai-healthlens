import { notFound } from "next/navigation";
import { ValueLine } from "@/components/ValueLine";

/**
 * A test harness for the ValueLine component (Phase 1). Renders each state so
 * e2e/redesign-valueline.spec.ts can assert real on-screen visibility at 390 and
 * 1280. Not a product page: 404 in production (never in the sitemap either).
 */
export const dynamic = "force-static";

const STATES: Array<{ key: string; title: string; props: React.ComponentProps<typeof ValueLine> }> = [
  {
    key: "in-range",
    title: "In range",
    props: { parameterName: "Hemoglobin", value: 13.5, unit: "g/dL", refLow: 12, refHigh: 15, flag: "normal", statusLabel: "Within range" },
  },
  {
    key: "below",
    title: "Below range",
    props: { parameterName: "Hemoglobin", value: 11.4, unit: "g/dL", refLow: 12, refHigh: 15, flag: "borderline_low", statusLabel: "Slightly outside typical range" },
  },
  {
    key: "above",
    title: "Above range",
    props: { parameterName: "Eosinophils", value: 6.4, unit: "%", refLow: 1, refHigh: 6, flag: "high", statusLabel: "Above your lab's range" },
  },
  {
    key: "critical",
    title: "Critical high",
    props: { parameterName: "Potassium", value: 6.9, unit: "mmol/L", refLow: 3.5, refHigh: 5.1, flag: "critical_high", statusLabel: "Critically high — seek urgent medical attention" },
  },
  {
    key: "no-range",
    title: "No range printed",
    props: { parameterName: "Creatinine", value: 0.9, unit: "mg/dL", refLow: null, refHigh: null, flag: "unparsed" },
  },
  {
    key: "one-sided-high",
    title: "One-sided (high only)",
    props: { parameterName: "LDL Cholesterol", value: 148, unit: "mg/dL", refLow: null, refHigh: 100, flag: "borderline_high", statusLabel: "Slightly outside typical range" },
  },
  {
    key: "far-outside",
    title: "Far outside (10×)",
    props: { parameterName: "Ferritin", value: 1000, unit: "ng/mL", refLow: 30, refHigh: 100, flag: "high", statusLabel: "Above your lab's range" },
  },
];

export default function ValueLineHarness() {
  if (process.env.NEXT_PUBLIC_PUBLISH_ENV === "production") notFound();
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 font-serif text-2xl font-semibold text-ink">ValueLine harness</h1>
      <div className="space-y-6">
        {STATES.map((s) => (
          <div key={s.key} data-testid={`vl-${s.key}`} className="rounded-lg border border-hairline p-4">
            <p className="mb-2 text-sm font-medium text-ink">{s.title}</p>
            <ValueLine {...s.props} />
          </div>
        ))}
      </div>
    </div>
  );
}
