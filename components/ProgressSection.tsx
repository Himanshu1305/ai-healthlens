import { TrendingUp, ArrowRight, Eye, Check } from "lucide-react";
import type { ProgressSummary, ParameterProgress } from "@/lib/results/progress";

/**
 * ProgressSection — Session 4 Task 6. The plain-language progress narrative for a
 * reader with 3+ reports, shown at the top of the annual review. Calm palette
 * ONLY: "worth keeping an eye on" (needsAttention) uses the amber status-warn at
 * most — NEVER red. Renders nothing without content.
 */
function Group({
  title,
  testId,
  Icon,
  tone,
  items,
}: {
  title: string;
  testId: string;
  Icon: typeof Check;
  tone: string;
  items: ParameterProgress[];
}) {
  if (items.length === 0) return null;
  return (
    <div data-testid={testId}>
      <p className={`mb-2 flex items-center gap-2 text-sm font-semibold ${tone}`}>
        <Icon className="size-4" aria-hidden /> {title}
      </p>
      <ul className="space-y-1 text-ink/85">
        {items.map((p) => (
          <li key={p.canonical} data-testid="progress-item">
            {p.trendSentence}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProgressSection({ progress }: { progress: ProgressSummary }) {
  if (!progress.hasContent) return null;
  return (
    <section data-testid="progress-section" className="space-y-5 rounded-xl border border-hairline bg-surface p-5">
      <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
        <TrendingUp className="size-5 text-brand" aria-hidden /> Progress
      </h2>
      <Group title="What has improved" testId="progress-improved" Icon={Check} tone="text-status-good" items={progress.improved} />
      <Group title="Moving in the right direction" testId="progress-improving" Icon={ArrowRight} tone="text-brand" items={progress.improving} />
      <Group title="Worth keeping an eye on" testId="progress-attention" Icon={Eye} tone="text-status-warn" items={progress.needsAttention} />
      <Group title="Staying steady" testId="progress-stable" Icon={Check} tone="text-ink/70" items={progress.stable} />
    </section>
  );
}
