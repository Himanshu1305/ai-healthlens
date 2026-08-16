/**
 * components/ObstetricianNotice.tsx — prominent, calm (amber, never red) safety
 * line shown at the top of every pregnancy page: antenatal results should always
 * be discussed with an obstetrician. Non-alarming by design.
 */
export function ObstetricianNotice({ text }: { text: string }) {
  return (
    <div className="pt-6">
      <p
        data-testid="obstetrician-line"
        className="flex items-start gap-2 rounded-lg border border-status-warn/40 bg-status-warn/10 px-4 py-3 text-sm text-status-warn"
      >
        <span aria-hidden className="translate-y-0.5">
          ⚑
        </span>
        <span>{text}</span>
      </p>
    </div>
  );
}
