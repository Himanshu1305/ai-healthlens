"use client";

import { useRouter } from "next/navigation";
import { HeartPulse, Activity, Baby, Users, BookOpen } from "lucide-react";
import {
  PERSONA_CONTEXTS,
  writePersonaContext,
  type PersonaContext,
} from "@/lib/context/persona";

/**
 * components/PersonaTiles.tsx — NIGHT23 Task 34.
 *
 * Five entry tiles. Tapping one records a session-only, non-identifying context
 * hint (see lib/context/persona.ts) and sends the visitor to /upload. The hint
 * never leaves the device and is cleared when the tab closes. No PII is ever
 * collected — the tiles are a fixed enum, not a free-text field.
 */

const ICONS = {
  routine: HeartPulse,
  managing: Activity,
  pregnancy: Baby,
  caregiver: Users,
  firsttime: BookOpen,
} satisfies Record<PersonaContext, typeof HeartPulse>;

export function PersonaTiles({ labels }: { labels: Record<PersonaContext, string> }) {
  const router = useRouter();

  function choose(ctx: PersonaContext) {
    writePersonaContext(ctx);
    router.push("/upload");
  }

  return (
    <ul
      className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-5"
      data-testid="persona-tiles"
    >
      {PERSONA_CONTEXTS.map((ctx) => {
        const Icon = ICONS[ctx];
        return (
          <li key={ctx}>
            <button
              type="button"
              onClick={() => choose(ctx)}
              data-persona={ctx}
              className="flex h-full w-full flex-col items-start gap-3 rounded-lg border border-hairline bg-surface p-4 text-left transition hover:border-brand/40 hover:bg-brand/5"
            >
              <span className="flex size-9 items-center justify-center rounded-full bg-brand/10 text-brand">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="text-sm font-medium text-ink">{labels[ctx]}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
