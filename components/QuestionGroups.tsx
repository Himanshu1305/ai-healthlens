import type { QuestionGroup, QuestionGroupKey } from "@/lib/types";
import { Disclosure } from "@/components/Disclosure";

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

function QuestionList({ questions }: { questions: string[] }) {
  return (
    <ul className="space-y-2 pt-2">
      {questions.map((q) => (
        <li
          key={q}
          className="rounded-lg border border-hairline bg-surface p-3 text-sm text-ink"
        >
          {q}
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
}: {
  groups: QuestionGroup[];
  title: string;
  intro?: string;
  testId?: string;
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
          {GROUP_LABEL[first.group]}
        </h3>
        <QuestionList questions={first.questions} />
      </div>

      {/* Remaining groups — accordions on mobile, expanded on desktop. */}
      {rest.map((g) => (
        <Disclosure
          key={g.group}
          level={3}
          title={GROUP_LABEL[g.group]}
          testId={`qgroup-${g.group}`}
        >
          <QuestionList questions={g.questions} />
        </Disclosure>
      ))}
    </section>
  );
}
