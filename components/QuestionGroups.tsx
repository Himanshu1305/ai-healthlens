import type { QuestionGroup, QuestionGroupKey } from "@/lib/types";
import { Disclosure } from "@/components/Disclosure";
import { SaveQuestionButton } from "@/components/SaveQuestionButton";

/**
 * Day 7 grouped doctor questions. No cap: as many genuinely useful questions as
 * the topic warrants, ordered most-important-first. The first group is always
 * visible; on mobile the remaining groups collapse into accordions (content
 * stays in the HTML for crawlers/AI engines).
 */
const GROUP_LABEL: Record<QuestionGroupKey, string> = {
  about_this_result: "About this result",
  what_to_do_next: "What to do next",
  about_retesting: "About retesting",
  about_changes: "Changes since your last report",
  about_the_bigger_picture: "The bigger picture",
};

/** When set, each question gets a "Save" button for the signed-in user's notebook. */
export interface QuestionSaveTarget {
  reportId: string | null;
}

function QuestionList({
  questions,
  save,
  display,
}: {
  questions: string[];
  save?: QuestionSaveTarget;
  display?: (q: string) => string;
}) {
  return (
    <ul className="space-y-2 pt-2">
      {questions.map((q) => (
        <li
          key={q}
          className="flex items-start justify-between gap-3 rounded-lg border border-hairline bg-surface p-3 text-sm text-ink"
        >
          <span>{display ? display(q) : q}</span>
          {save && <SaveQuestionButton question={q} reportId={save.reportId} />}
        </li>
      ))}
    </ul>
  );
}

export function QuestionGroups({
  groups,
  title,
  intro,
  testId,
  save,
  display,
  groupLabels = GROUP_LABEL,
}: {
  groups: QuestionGroup[];
  title: string;
  intro?: string;
  testId?: string;
  save?: QuestionSaveTarget;
  /** How a question is shown; the saved text stays the English original. */
  display?: (q: string) => string;
  groupLabels?: Record<QuestionGroupKey, string>;
}) {
  const nonEmpty = groups.filter((g) => g.questions.length > 0);
  if (nonEmpty.length === 0) return null;
  const [first, ...rest] = nonEmpty;

  return (
    <section data-testid={testId} data-question-groups>
      <h2 className="mb-2 font-serif text-xl font-semibold text-ink">{title}</h2>
      {intro && <p className="mb-block text-sm text-muted">{intro}</p>}

      {/* First group — always visible. */}
      <div className="mb-section" data-question-group={first.group}>
        <h3 className="mb-2 font-serif text-base font-semibold text-ink">
          {groupLabels[first.group]}
        </h3>
        <QuestionList questions={first.questions} save={save} display={display} />
      </div>

      {/* Remaining groups — accordions on mobile, expanded on desktop. */}
      {rest.map((g) => (
        <Disclosure
          key={g.group}
          level={3}
          title={groupLabels[g.group]}
          testId={`qgroup-${g.group}`}
        >
          <QuestionList questions={g.questions} save={save} display={display} />
        </Disclosure>
      ))}
    </section>
  );
}
