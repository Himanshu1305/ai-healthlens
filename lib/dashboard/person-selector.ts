/**
 * lib/dashboard/person-selector.ts — the family person selector (Phase 4).
 *
 * The decision, made in discussion and recorded so it is not revisited: a
 * DROPDOWN person selector, NOT tabs. Tabs suit a fixed, small, known set; the
 * family list is user-defined and variable, and at 390px five tabs compete for
 * width. More importantly tabs imply parallel views of the same thing, while a
 * person selector implies you are looking at ONE person's record — the more
 * accurate, less misreadable framing (S4).
 *
 * Pure + unit-tested. Reports are matched to a person by `member_id`: a report
 * for a family member carries that member's id; the account holder's own reports
 * (and any whose extracted name matched nobody) carry null, so they stay visible
 * under the account holder rather than disappearing (Phase 4.4).
 */

export interface Person {
  /** "self" for the account holder, else the family member's id. */
  id: string;
  /** Display name — the holder's name (or "You"), or the member's label. */
  name: string;
  isSelf: boolean;
}

export interface SelectorReport {
  member_id?: string | null;
}

export interface SelectorMember {
  id: string;
  label: string;
}

export const SELF_ID = "self";

/**
 * The person list for the selector: the account holder first, then each family
 * member in the given order. The holder's name falls back to "You" when no
 * display name is set — never blank.
 */
export function buildPersonList(
  accountName: string | null | undefined,
  members: readonly SelectorMember[],
): Person[] {
  const selfName = (accountName ?? "").trim() || "You";
  return [
    { id: SELF_ID, name: selfName, isSelf: true },
    ...members.map((m) => ({
      id: m.id,
      name: (m.label ?? "").trim() || "Family member",
      isSelf: false,
    })),
  ];
}

/**
 * Resolve the selected person from a URL param. An unknown / missing param
 * (including a member that was just removed) falls back to the account holder —
 * a sensible default, never an empty selection.
 */
export function resolveSelectedPerson(
  persons: readonly Person[],
  param: string | null | undefined,
): Person {
  const match = param ? persons.find((p) => p.id === param) : undefined;
  return match ?? persons[0];
}

/**
 * Filter reports to the selected person. The account holder sees every report
 * with a null member_id (their own + any unmatched name); a family member sees
 * only reports carrying their id. A report is NEVER hidden from everyone — an
 * unmatched one always remains under the account holder (Phase 4.4).
 */
export function filterReportsForPerson<T extends SelectorReport>(
  reports: readonly T[],
  person: Person,
): T[] {
  if (person.isSelf) return reports.filter((r) => !r.member_id);
  return reports.filter((r) => r.member_id === person.id);
}

/**
 * Show the selector at all? Only when there is at least one family member — a
 * dropdown with a single option ("You") is noise, so it is hidden entirely
 * (Phase 4.2).
 */
export function shouldShowSelector(members: readonly SelectorMember[]): boolean {
  return members.length > 0;
}

/** The list heading naming the selected person (S4 — visible outside the dropdown). */
export function personHeading(person: Person): string {
  return person.isSelf ? "Your reports" : `${person.name}'s reports`;
}
