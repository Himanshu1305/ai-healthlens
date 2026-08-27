/**
 * lib/invoices/fx.ts — the USD→INR rate stored on an EXPORT invoice.
 *
 * BornClock bug #5: NO hardcoded FX rate presented as current. We fetch a live
 * rate; the rate actually used is STORED on the invoice row. If no live rate is
 * available we fall back to a clearly-labelled value and report `isFallback`
 * true so the caller can state plainly on the invoice/report that a fallback was
 * used and log it as an open item — never a stale rate presented as current.
 *
 * The fallback is intentionally conservative and versioned in code so it is
 * auditable; it is only ever used when the live source is unreachable.
 */

export interface FxRate {
  rate: number; // INR per 1 USD
  isFallback: boolean;
  source: string;
  asOf: string | null;
}

/** A labelled fallback — used ONLY when the live source is unreachable. */
export const USD_INR_FALLBACK = 83.0;

const FX_TIMEOUT_MS = 4000;

/**
 * Fetch the current USD→INR rate. `fetchImpl` and `nowIso` are injectable for
 * tests. Never throws — on any failure it returns the labelled fallback.
 */
export async function fetchUsdInrRate(
  fetchImpl: typeof fetch = fetch,
  nowIso: string | null = null,
): Promise<FxRate> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FX_TIMEOUT_MS);
  try {
    // exchangerate.host is a free, keyless FX source.
    const res = await fetchImpl(
      "https://api.exchangerate.host/latest?base=USD&symbols=INR",
      { signal: controller.signal },
    );
    if (!res.ok) throw new Error(`fx_http_${res.status}`);
    const json = (await res.json()) as { rates?: { INR?: number }; date?: string };
    const rate = json?.rates?.INR;
    if (typeof rate === "number" && rate > 0) {
      return { rate, isFallback: false, source: "exchangerate.host", asOf: json.date ?? nowIso };
    }
    throw new Error("fx_no_rate");
  } catch {
    return {
      rate: USD_INR_FALLBACK,
      isFallback: true,
      source: "fallback",
      asOf: nowIso,
    };
  } finally {
    clearTimeout(timer);
  }
}
