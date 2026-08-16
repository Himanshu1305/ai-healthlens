import { TrendingUp, TrendingDown, Scale } from "lucide-react";
import type { Direction } from "@/lib/types";

/**
 * Day 7 direction chip. Colour + icon + text label — NEVER red (red is reserved
 * for critical medical values), and it NEVER replaces the flag chip. It is
 * educational context, not a verdict: a high HDL still shows whatever flag the
 * lab's range produces.
 */
const MAP: Record<
  Direction,
  { Icon: typeof TrendingUp; label: string; cls: string }
> = {
  higher_is_better: {
    Icon: TrendingUp,
    label: "Higher is generally better",
    cls: "border-brand/30 bg-brand/5 text-brand",
  },
  lower_is_better: {
    Icon: TrendingDown,
    label: "Lower is generally better",
    cls: "border-brand/30 bg-brand/5 text-brand",
  },
  balance: {
    Icon: Scale,
    label: "Kept in balance",
    cls: "border-hairline bg-surface text-muted",
  },
};

export function DirectionChip({
  direction,
  className,
}: {
  direction: Direction;
  className?: string;
}) {
  const c = MAP[direction] ?? MAP.balance;
  const Icon = c.Icon;
  return (
    <span
      data-testid="direction-chip"
      data-direction={direction}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${c.cls} ${className ?? ""}`}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span>{c.label}</span>
    </span>
  );
}
