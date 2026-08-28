import { TrendingUp, TrendingDown, Scale } from "lucide-react";
import type { Direction } from "@/lib/types";
import { DIRECTION_LABELS } from "@/lib/content/direction";

export { DIRECTION_LABELS };

/**
 * Day 7 direction chip. Colour + icon + text label — NEVER red (red is reserved
 * for critical medical values), and it NEVER replaces the flag chip. It is
 * educational context, not a verdict: a high HDL still shows whatever flag the
 * lab's range produces.
 */
const MAP: Record<Direction, { Icon: typeof TrendingUp; cls: string }> = {
  higher_is_better: {
    Icon: TrendingUp,
    cls: "border-brand/30 bg-brand/5 text-brand",
  },
  lower_is_better: {
    Icon: TrendingDown,
    cls: "border-brand/30 bg-brand/5 text-brand",
  },
  balance: {
    Icon: Scale,
    cls: "border-hairline bg-surface text-muted",
  },
};

export function DirectionChip({
  direction,
  className,
  labels = DIRECTION_LABELS,
}: {
  direction: Direction;
  className?: string;
  labels?: Record<Direction, string>;
}) {
  const c = MAP[direction] ?? MAP.balance;
  const Icon = c.Icon;
  const label = labels[direction] ?? DIRECTION_LABELS[direction] ?? DIRECTION_LABELS.balance;
  return (
    <span
      data-testid="direction-chip"
      data-direction={direction}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${c.cls} ${className ?? ""}`}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span>{label}</span>
    </span>
  );
}
