import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { setRangeVerified } from "@/app/admin/actions";

interface RangeRow {
  id: string;
  source: string;
  sex: string | null;
  age_min: number | null;
  age_max: number | null;
  low: number | null;
  high: number | null;
  critical_low: number | null;
  critical_high: number | null;
  citation: string | null;
  verified: boolean;
  parameters: { canonical_name: string } | { canonical_name: string }[] | null;
}

function paramName(p: RangeRow["parameters"]): string {
  if (!p) return "—";
  return Array.isArray(p) ? (p[0]?.canonical_name ?? "—") : p.canonical_name;
}

export default async function AdminRangesPage() {
  const t = await getTranslations("admin");
  const supabase = await createClient();

  const { data } = await supabase
    .from("reference_ranges")
    .select(
      "id, source, sex, age_min, age_max, low, high, critical_low, critical_high, citation, verified, parameters(canonical_name)",
    )
    .order("source", { ascending: true });

  const rows = (data ?? []) as unknown as RangeRow[];

  return (
    <div data-testid="admin-ranges">
      <h1 className="font-serif text-2xl font-semibold text-ink">{t("rangesTitle")}</h1>

      {rows.length === 0 ? (
        <p className="mt-8 text-muted">{t("emptyRanges")}</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="py-2 pr-4">{t("colParameter")}</th>
                <th className="py-2 pr-4">{t("colSource")}</th>
                <th className="py-2 pr-4">{t("colSex")}</th>
                <th className="py-2 pr-4">{t("colAge")}</th>
                <th className="py-2 pr-4">{t("colLow")}</th>
                <th className="py-2 pr-4">{t("colHigh")}</th>
                <th className="py-2 pr-4">{t("colCritical")}</th>
                <th className="py-2 pr-4">{t("colCitation")}</th>
                <th className="py-2 pr-4">{t("colVerified")}</th>
                <th className="py-2 pr-4" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={"border-t border-hairline " + (!r.verified ? "bg-status-warn/5" : "")}>
                  <td className="py-2 pr-4 font-medium text-ink">{paramName(r.parameters)}</td>
                  <td className="py-2 pr-4 text-muted">{r.source}</td>
                  <td className="py-2 pr-4 text-muted">{r.sex ?? "any"}</td>
                  <td className="py-2 pr-4 tabular-nums text-muted">
                    {r.age_min ?? "—"}–{r.age_max ?? "—"}
                  </td>
                  <td className="py-2 pr-4 tabular-nums text-muted">{r.low ?? "—"}</td>
                  <td className="py-2 pr-4 tabular-nums text-muted">{r.high ?? "—"}</td>
                  <td className="py-2 pr-4 tabular-nums text-muted">
                    {(r.critical_low ?? "—") + " / " + (r.critical_high ?? "—")}
                  </td>
                  <td className="py-2 pr-4">
                    {r.citation ? (
                      <a
                        href={r.citation}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand hover:underline"
                      >
                        {t("citationLink")}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-2 pr-4">
                    <span className={r.verified ? "text-status-good" : "text-status-warn"}>
                      {r.verified ? t("verifiedLabel") : t("unverifiedLabel")}
                    </span>
                  </td>
                  <td className="py-2 pr-4">
                    <form action={setRangeVerified}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="verified" value={(!r.verified).toString()} />
                      <button className="text-brand hover:underline">
                        {r.verified ? t("unverifiedLabel") : t("verify")}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
