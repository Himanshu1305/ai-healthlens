"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Users } from "lucide-react";
import type { Person } from "@/lib/dashboard/person-selector";

/**
 * PersonSelector — the family person dropdown on the dashboard (Phase 4). A
 * DROPDOWN, not tabs (see lib/dashboard/person-selector for the reasoning).
 *
 * Selecting a person navigates to /dashboard?person=<id>, so the choice lives in
 * the URL — a reload holds it (testing standard: state must persist). The
 * selected person's name is ALSO shown as a heading beside this control, so it
 * is unmistakable outside the closed dropdown (S4).
 */
export function PersonSelector({
  persons,
  selectedId,
}: {
  persons: Person[];
  selectedId: string;
}) {
  const router = useRouter();
  const t = useTranslations("dashboard");

  return (
    <div className="flex items-center gap-2" data-testid="person-selector">
      <Users className="size-4 shrink-0 text-muted" aria-hidden />
      <label htmlFor="person-select" className="sr-only">
        {t("personSelectorLabel")}
      </label>
      <select
        id="person-select"
        data-testid="person-select"
        value={selectedId}
        onChange={(e) => {
          const id = e.target.value;
          router.push(id === "self" ? "/dashboard" : `/dashboard?person=${id}`);
        }}
        className="min-h-11 rounded-md border border-hairline bg-surface px-3 py-2 text-sm font-medium text-ink outline-none focus:ring-2 focus:ring-brand"
      >
        {persons.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </div>
  );
}
