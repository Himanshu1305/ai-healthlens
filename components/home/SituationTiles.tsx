"use client";

import { useRouter } from "next/navigation";
import {
  BarChart3,
  TriangleAlert,
  RefreshCw,
  Users,
  Ribbon,
  Globe,
  type LucideIcon,
} from "lucide-react";
import { writePersonaContext, type PersonaContext } from "@/lib/context/persona";
import { Reveal } from "@/components/home/Reveal";

/**
 * SituationTiles — the homepage "what brings you here" grid (6 cards). Tapping a
 * card records the SAME session-only, non-identifying context hint the existing
 * persona tiles use (lib/context/persona → writePersonaContext, sessionStorage,
 * cleared on tab close, no PII) and sends the visitor to /upload. The six
 * situations map onto the fixed 5-value persona enum (no new context values, no
 * change to the flag logic). Design-system lucide icons — never emoji.
 */
interface Situation {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  context: PersonaContext;
}

const SITUATIONS: Situation[] = [
  {
    icon: BarChart3,
    title: "Got my annual checkup results",
    subtitle: "I want to understand what these numbers mean",
    context: "routine",
  },
  {
    icon: TriangleAlert,
    title: "A specific test came back abnormal",
    subtitle: "I need to know what to watch for and what to ask",
    context: "firsttime",
  },
  {
    icon: RefreshCw,
    title: "Managing a long-term condition",
    subtitle: "I get tested regularly and want to track changes",
    context: "managing",
  },
  {
    icon: Users,
    title: "Understanding a family member's report",
    subtitle: "I'm helping someone else make sense of their results",
    context: "caregiver",
  },
  {
    icon: Ribbon,
    title: "Cancer monitoring or treatment",
    subtitle: "My reports have tumour markers or complex panels",
    context: "managing",
  },
  {
    icon: Globe,
    title: "Got a report in another language",
    subtitle: "I want an explanation I can actually understand",
    context: "firsttime",
  },
];

export function SituationTiles() {
  const router = useRouter();

  function choose(ctx: PersonaContext) {
    writePersonaContext(ctx);
    router.push("/upload");
  }

  return (
    <ul
      className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 md:grid-cols-3"
      data-testid="situation-tiles"
    >
      {SITUATIONS.map((s, i) => {
        const Icon = s.icon;
        return (
          <Reveal as="li" key={s.title} delayMs={i * 100} testId="situation-tile">
            <button
              type="button"
              onClick={() => choose(s.context)}
              data-persona={s.context}
              className="group flex h-full w-full flex-col items-start gap-3 rounded-xl border border-hairline bg-surface p-5 text-left transition hover:-translate-y-1 hover:border-brand/40 hover:bg-brand/5"
            >
              <span className="flex size-11 items-center justify-center rounded-md bg-brand text-brand-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="font-semibold text-ink">{s.title}</span>
              <span className="text-sm text-muted">{s.subtitle}</span>
            </button>
          </Reveal>
        );
      })}
    </ul>
  );
}
