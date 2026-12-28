import { ClipboardList, MessageSquare, HelpCircle, Stethoscope } from "lucide-react";
import type { AppointmentGuide as Guide } from "@/lib/results/appointment-guide";

/**
 * AppointmentGuide — Session 4 Task 3. "Prepare for your appointment": four calm,
 * deterministic sections a reader can take to a consultation. Educational (shown
 * to free users too), print-friendly, never prescriptive. Section C's questions
 * are the report's own patient-perspective questions.
 */
const EN_LABELS = {
  heading: "Prepare for your appointment",
  bring: "What to bring",
  tell: "What to tell your doctor",
  questions: "Your questions",
  questionsNote: "These questions relate to your specific results.",
  next: "What your doctor may check next",
};

export function AppointmentGuide({ guide, labels = EN_LABELS }: { guide: Guide; labels?: typeof EN_LABELS }) {
  return (
    <section data-testid="appointment-guide" className="space-y-6 rounded-xl border border-hairline bg-surface p-card">
      <h2 className="font-serif text-xl font-semibold text-ink">{labels.heading}</h2>

      <div data-testid="appt-what-to-bring">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
          <ClipboardList className="size-4 text-brand" aria-hidden /> {labels.bring}
        </p>
        <ul className="list-disc space-y-1 pl-5 text-ink/85">
          {guide.whatToBring.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </div>

      <div data-testid="appt-what-to-tell">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
          <MessageSquare className="size-4 text-brand" aria-hidden /> {labels.tell}
        </p>
        <ul className="list-disc space-y-1 pl-5 text-ink/85">
          {guide.whatToTell.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </div>

      {guide.questions.length > 0 && (
        <div data-testid="appt-questions">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
            <HelpCircle className="size-4 text-brand" aria-hidden /> {labels.questions}
          </p>
          <p className="mb-2 text-sm text-muted">{labels.questionsNote}</p>
          <ol className="list-decimal space-y-1 pl-5 text-ink/85">
            {guide.questions.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ol>
        </div>
      )}

      <div data-testid="appt-next-checks">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
          <Stethoscope className="size-4 text-brand" aria-hidden /> {labels.next}
        </p>
        <ul className="list-disc space-y-1 pl-5 text-ink/85">
          {guide.nextChecks.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
