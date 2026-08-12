/**
 * lib/pricing.ts — pricing tiers as constants (single source of truth).
 *
 * INR + USD, honest feature lists, no dark patterns. Prices are indicative
 * during early access (see the pricing page copy). Safety information is never
 * paywalled — that is a product rule, not a tier feature.
 */
export interface PricingTier {
  id: "free" | "pro" | "unlimited";
  name: string;
  priceINR: number;
  priceUSD: number;
  tagline: string;
  features: string[];
  highlight?: boolean;
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "free",
    name: "Free",
    priceINR: 0,
    priceUSD: 0,
    tagline: "Understand a report, at no cost.",
    features: [
      "1 report per month",
      "Your first report analyzed in full depth",
      "Plain-language explanations",
      "Questions to bring to your doctor",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    priceINR: 299,
    priceUSD: 4.99,
    tagline: "For keeping track over time.",
    highlight: true,
    features: [
      "10 reports per month",
      "Family profiles",
      "Timeline & trends across reports",
      "Downloadable PDF summaries",
      "Everything in Free",
    ],
  },
  {
    id: "unlimited",
    name: "Unlimited",
    priceINR: 799,
    priceUSD: 12.99,
    tagline: "For deeper, ongoing questions.",
    features: [
      "Unlimited reports",
      "Grounded chat about your results",
      "Everything in Pro",
    ],
  },
];

export function formatINR(amount: number): string {
  return amount === 0 ? "Free" : `₹${amount}`;
}

export function formatUSD(amount: number): string {
  return amount === 0 ? "Free" : `$${amount.toFixed(2)}`;
}
