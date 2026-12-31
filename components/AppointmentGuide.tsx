import {
  ClipboardList,
  MessageSquare,
  HelpCircle,
  Stethoscope,
} from "lucide-react";
import type { AppointmentGuide as Guide } from "@/lib/results/appointment-guide";
import { QuestionsActions } from "@/components/QuestionsActions";

/**
 * AppointmentGuide — Session 4 Task 3. "Prepare for your appointment": four calm,
 * deterministic sections a reader can take to a consultation. Educational (shown
 * to free users too), print-friendly, never prescriptive. Section C's questions
 * are the report's own patient-perspective questions.
 */
const EN_LABELS = {
  heading: "Prepare for your appointment",
  bring: "What to carry",
  tell: "What to tell your doctor",
  questions: "Your questions",
  questionsNote: "These questions relate to your specific results.",
  next: "What your doctor may check next",
  copy: "Copy questions",
  copied: "Copied",
  print: "Print",
};

export function AppointmentGuide({
  guide,
  labels = EN_LABELS,
}: {
  guide: Guide;
  labels?: Partial<typeof EN_LABELS>;
}) {
  const L = { ...EN_LABELS, ...labels };
  return (
    <section
      data-testid="appointment-guide"
      className="space-y-6 rounded-xl border border-hairline bg-surface p-card"
    >
      <h2 className="font-serif text-xl font-semibold text-ink">{L.heading}</h2>

      {guide.questions.length > 0 && (
        <div
          data-testid="appt-questions"
          className="rounded-lg border border-brand/20 bg-brand/5 p-4"
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-base font-semibold text-ink">
              <HelpCircle className="size-5 text-brand" aria-hidden />{" "}
              {L.questions}
            </p>
            <QuestionsActions
              questions={guide.questions}
              labels={{ copy: L.copy, copied: L.copied, print: L.print }}
            />
          </div>
          <p className="mb-3 text-sm text-muted">{L.questionsNote}</p>
          <ol className="space-y-2">
            {guide.questions.map((q, i) => (
              <li key={i} className="flex gap-3 text-ink/90">
                <span className="flex size-6 translate-y-0.5 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">
                  {i + 1}
                </span>
                <span>{q}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div data-testid="appt-what-to-bring">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
          <ClipboardList className="size-4 text-brand" aria-hidden /> {L.bring}
        </p>
        <ul className="list-disc space-y-1 pl-5 text-ink/85">
          {guide.whatToBring.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </div>

      <div data-testid="appt-what-to-tell">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
          <MessageSquare className="size-4 text-brand" aria-hidden /> {L.tell}
        </p>
        <ul className="list-disc space-y-1 pl-5 text-ink/85">
          {guide.whatToTell.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </div>

      {guide.nextChecks.length > 0 && (
        <div data-testid="appt-next-checks">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
            <Stethoscope className="size-4 text-brand" aria-hidden /> {L.next}
          </p>
          <ul className="list-disc space-y-1 pl-5 text-ink/85">
            {guide.nextChecks.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
