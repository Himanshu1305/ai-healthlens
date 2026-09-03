import Link from "next/link";
import type { FoodRow, NutrientHub } from "@/content/foods/types";

/**
 * FoodSummaryCard — the prominent, botanical-tinted food card on a PARAMETER page
 * (FOODS Phase 6). It is a SUMMARY, not a duplicate: 3–5 foods with their already-
 * cited figures and a link to the full hub. It states what foods CONTAIN — it never
 * tells the reader what to eat (6.4). All figures come from the hub's cited
 * FoodRows, so the card can never introduce an uncited number.
 */
function citationLabel(rows: FoodRow[]): string {
  const bodies = Array.from(new Set(rows.map((r) => r.source.body).filter(Boolean)));
  // Show ICMR-NIN first when both appear (India-first framing).
  bodies.sort((a, b) => (a === "ICMR-NIN" ? -1 : b === "ICMR-NIN" ? 1 : 0));
  return bodies.join(", ");
}

/** "Sesame seeds (14.6 mg per 100 g), pumpkin seeds (8.8 mg) and spinach (2.7 mg)". */
function foodPhrase(rows: FoodRow[]): string {
  const parts = rows.map((r, i) => {
    const basis = i === 0 ? ` per 100 g` : "";
    return `${r.food.toLowerCase()} (${r.per100g} ${r.unit}${basis})`;
  });
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

export function FoodSummaryCard({
  hub,
  rows,
  note,
}: {
  hub: NutrientHub;
  rows: FoodRow[];
  note: string;
}) {
  return (
    <section data-testid="parameter-food-card">
      <div className="space-y-3 rounded-xl border-2 border-brand/30 bg-brand/5 p-4 sm:p-5">
        <h2 className="font-serif text-xl font-semibold text-brand">
          Foods that provide {hub.nutrient.toLowerCase()}
        </h2>
        <p className="leading-relaxed text-ink">
          <span className="capitalize">{foodPhrase(rows)}</span> are among the richest
          sources <span className="text-muted">[{citationLabel(rows)}]</span>. {note}
        </p>
        <p>
          <Link
            href={`/foods/${hub.slug}`}
            className="font-medium text-brand underline underline-offset-4"
            data-testid="parameter-food-hub-link"
          >
            See the full list and what affects absorption →
          </Link>
        </p>
      </div>
    </section>
  );
}
