/**
 * DocumentExplanation — the results view for a discharge summary, prescription or
 * scan report. Labels are translated; the content is the validated explanation
 * (English, with the document's own quoted words). Everything is rendered as
 * plain text — the document and the model output are untrusted.
 */
import type { DocumentExplanationData, DocumentType } from "@/lib/documents/types";

export interface DocumentLabels {
  type: string;
  intro: string;
  englishNote: string | null;
  summaryHeading: string;
  findingsHeading: string;
  meaningLabel: string;
  termsHeading: string;
  medicinesHeading: string;
  medicineName: string;
  medicineUse: string;
  medicineNoUse: string;
  medicineSafety: string;
  doseNote: string;
  followUpHeading: string;
  followUpNote: string;
  questionsHeading: string;
}

export const DOCUMENT_TYPE_KEY = {
  discharge_summary: "typeDischarge",
  prescription: "typePrescription",
  radiology_report: "typeRadiology",
} as const satisfies Record<DocumentType, string>;

const card = "rounded-xl border border-hairline bg-surface p-card break-inside-avoid";
const heading = "font-serif text-xl font-semibold text-ink";

export function DocumentExplanation({
  docType,
  explanation: e,
  labels: l,
}: {
  docType: DocumentType;
  explanation: DocumentExplanationData;
  labels: DocumentLabels;
}) {
  const medicineDoc = docType !== "radiology_report";
  return (
    <div className="space-y-block" data-testid="document-explanation" data-doc-type={docType}>
      <header className="space-y-1">
        <h1 className="font-serif text-2xl font-semibold text-ink">{l.type}</h1>
        <p className="text-muted">{l.intro}</p>
        {l.englishNote && <p className="text-sm text-muted">{l.englishNote}</p>}
      </header>

      {e.summary.length > 0 && (
        <section className={card} data-testid="document-summary">
          <h2 className={heading}>{l.summaryHeading}</h2>
          <p className="pt-2 leading-relaxed text-ink" dir="auto">{e.summary.join(" ")}</p>
        </section>
      )}

      {e.keyFindings.length > 0 && (
        <section className={card} data-testid="document-findings">
          <h2 className={heading}>{l.findingsHeading}</h2>
          <ul className="space-y-3 pt-2">
            {e.keyFindings.map((f, i) => (
              <li key={i} className="border-s-2 border-hairline ps-3">
                <blockquote className="font-medium text-ink" dir="auto">“{f.quote}”</blockquote>
                {f.meaning && (
                  <p className="text-sm text-muted" dir="auto">
                    {l.meaningLabel}: {f.meaning}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {medicineDoc && e.medicines.length > 0 && (
        <section className={card} data-testid="document-medicines">
          <h2 className={heading}>{l.medicinesHeading}</h2>
          <p className="pt-2 text-sm font-semibold text-ink" data-testid="medicine-safety">
            {l.medicineSafety}
          </p>
          <table className="w-full table-fixed text-start text-sm">
            <thead>
              <tr className="text-muted">
                <th className="w-2/5 py-2 pe-3 text-start font-medium">{l.medicineName}</th>
                <th className="py-2 text-start font-medium">{l.medicineUse}</th>
              </tr>
            </thead>
            <tbody>
              {e.medicines.map((m, i) => (
                <tr key={i} className="border-t border-hairline align-top">
                  <td className="break-words py-2 pe-3 font-medium text-ink" dir="auto">{m.name}</td>
                  <td className="break-words py-2 text-muted" dir="auto">{m.usedFor ?? l.medicineNoUse}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="pt-2 text-sm text-muted">{l.doseNote}</p>
        </section>
      )}

      {e.terms.length > 0 && (
        <section className={card} data-testid="document-terms">
          <h2 className={heading}>{l.termsHeading}</h2>
          <dl className="space-y-2 pt-2">
            {e.terms.map((t, i) => (
              <div key={i}>
                <dt className="font-medium text-ink" dir="auto">{t.term}</dt>
                <dd className="text-sm text-muted" dir="auto">{t.explanation}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {e.followUp.length > 0 && (
        <section className={card} data-testid="document-follow-up">
          <h2 className={heading}>{l.followUpHeading}</h2>
          <p className="pt-1 text-sm text-muted">{l.followUpNote}</p>
          <ul className="list-disc space-y-1 ps-5 pt-2 text-ink">
            {e.followUp.map((f, i) => (
              <li key={i} dir="auto">{f}</li>
            ))}
          </ul>
        </section>
      )}

      {/* A dose line is never repeated, so say so even with no medicines table. */}
      {medicineDoc && e.medicines.length === 0 && (
        <p className="text-sm text-muted" data-testid="medicine-safety">
          {l.medicineSafety} {l.doseNote}
        </p>
      )}

      {e.questions.length > 0 && (
        <section className={card} data-testid="document-questions">
          <h2 className={heading}>{l.questionsHeading}</h2>
          <ol className="list-decimal space-y-1 ps-5 pt-2 text-ink">
            {e.questions.map((q, i) => (
              <li key={i} dir="auto">{q}</li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
