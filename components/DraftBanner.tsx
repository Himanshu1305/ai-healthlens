/**
 * components/DraftBanner.tsx — small amber "Draft — pending review" banner shown
 * on YMYL content pages until the founder marks the page reviewed:true. Uses the
 * status-warn token (amber), never red.
 *
 * Batch 2, Phase 2 — production hard backstop: the banner NEVER renders in a
 * production build, regardless of the `reviewed` field or the call site. Call
 * sites additionally gate on `shouldShowDraftBanner(reviewed)` (lib/publish) so
 * a draft still surfaces in dev/staging; this component-level guard guarantees a
 * stray call site can never leak a draft banner to the public site.
 */
import { IS_PRODUCTION_BUILD } from "@/lib/publish";

export function DraftBanner({ label }: { label: string }) {
  if (IS_PRODUCTION_BUILD) return null;
  return (
    <div className="pt-4">
      <p
        data-testid="draft-banner"
        className="inline-flex items-center gap-2 rounded-md border border-status-warn/40 bg-status-warn/10 px-3 py-1.5 text-xs font-medium text-status-warn"
      >
        <span aria-hidden>●</span>
        {label}
      </p>
    </div>
  );
}
