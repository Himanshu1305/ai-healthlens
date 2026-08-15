/**
 * components/ObstetricianNotice.tsx — prominent, calm (amber, never red) safety
 * line shown at the top of every pregnancy page: antenatal results should always
 * be discussed with an obstetrician. Non-alarming by design.
 */
export function ObstetricianNotice({ text }: { text: string }) {
  return (
    <p
      data-testid="obstetrician-line"
      className="mt-6 flex items-start gap-2 rounded-lg border border-status-warn/40 bg-status-warn/10 px-4 py-3 text-sm text-status-warn"
    >
      <span aria-hidden className="mt-0.5">
        ⚑
      </span>
      <span>{text}</span>
    </p>
  );
}
