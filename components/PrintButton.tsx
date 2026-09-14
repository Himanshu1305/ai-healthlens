"use client";

import { Printer } from "lucide-react";

/**
 * PrintButton — NIGHT5 Task 22. Triggers the browser print dialog (or "Save as
 * PDF"). The @media print CSS hides site chrome + account/promo controls and prints
 * the deterministic results content. No new medical strings.
 */
export function PrintButton() {
  return (
    <button
      type="button"
      data-testid="print-results-button"
      data-print-hide
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-md border border-hairline px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface"
    >
      <Printer className="size-4" aria-hidden />
      Print
    </button>
  );
}
