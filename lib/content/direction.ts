/**
 * lib/content/direction.ts — the direction-chip labels as PURE data so both the
 * DirectionChip component and vitest (which cannot import a .tsx under the
 * Next.js jsx:"preserve" tsconfig) share one source of truth.
 *
 * The canonical, translatable copy lives in locales/en.json
 * (parameters.direction*). These constants are the English fallback the chip
 * uses when a call site does not pass translated labels.
 */
import type { Direction } from "@/lib/types";

/**
 * Content V2 (Phase 1): the founder replaced the old one-word balance label —
 * which carried no meaning without the sentence beneath it — with a
 * self-explanatory one.
 */
export const DIRECTION_LABELS: Record<Direction, string> = {
  higher_is_better: "Higher is generally better",
  lower_is_better: "Lower is generally better",
  balance: "Best within range, not higher or lower",
};
