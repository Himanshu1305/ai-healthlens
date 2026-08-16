/**
 * components/DraftBanner.tsx — small amber "Draft — pending review" banner shown
 * on YMYL content pages until the founder marks the page reviewed:true. Uses the
 * status-warn token (amber), never red.
 */
export function DraftBanner({ label }: { label: string }) {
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
