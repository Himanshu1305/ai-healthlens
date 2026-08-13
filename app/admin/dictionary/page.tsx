import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { setParameterVerified } from "@/app/admin/actions";

interface ParamRow {
  id: string;
  canonical_name: string;
  category: string | null;
  canonical_unit: string | null;
  verified: boolean;
}

export default async function AdminDictionaryPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const sp = await searchParams;
  const filter = sp.filter === "verified" || sp.filter === "unverified" ? sp.filter : "all";
  const t = await getTranslations("admin");
  const supabase = await createClient();

  const { data: paramsData } = await supabase
    .from("parameters")
    .select("id, canonical_name, category, canonical_unit, verified")
    .order("canonical_name", { ascending: true });
  const { data: synData } = await supabase
    .from("parameter_synonyms")
    .select("parameter_id");

  const synCount = new Map<string, number>();
  for (const s of synData ?? []) {
    synCount.set(s.parameter_id, (synCount.get(s.parameter_id) ?? 0) + 1);
  }

  let rows = (paramsData ?? []) as ParamRow[];
  if (filter === "verified") rows = rows.filter((r) => r.verified);
  if (filter === "unverified") rows = rows.filter((r) => !r.verified);

  const filters: Array<{ key: string; label: string }> = [
    { key: "all", label: t("filterAll") },
    { key: "verified", label: t("filterVerified") },
    { key: "unverified", label: t("filterUnverified") },
  ];

  return (
    <div data-testid="admin-dictionary">
      <h1 className="font-serif text-2xl font-semibold text-ink">
        {t("dictionaryTitle")}
      </h1>

      <div className="mt-4 flex gap-2 text-sm">
        {filters.map((f) => (
          <Link
            key={f.key}
            href={f.key === "all" ? "/admin/dictionary" : `/admin/dictionary?filter=${f.key}`}
            className={
              "rounded-md px-3 py-1.5 " +
              (filter === f.key ? "bg-brand text-brand-foreground" : "text-muted hover:text-ink")
            }
          >
            {f.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="mt-8 text-muted">{t("emptyParams")}</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="py-2 pr-4">{t("colCanonical")}</th>
                <th className="py-2 pr-4">{t("colCategory")}</th>
                <th className="py-2 pr-4">{t("colUnit")}</th>
                <th className="py-2 pr-4">{t("colSynonyms")}</th>
                <th className="py-2 pr-4">{t("colVerified")}</th>
                <th className="py-2 pr-4" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className={
                    "border-t border-hairline " + (!r.verified ? "bg-status-warn/5" : "")
                  }
                >
                  <td className="py-2 pr-4 font-medium text-ink">{r.canonical_name}</td>
                  <td className="py-2 pr-4 text-muted">{r.category ?? "—"}</td>
                  <td className="py-2 pr-4 text-muted">{r.canonical_unit ?? "—"}</td>
                  <td className="py-2 pr-4 tabular-nums text-muted">
                    {synCount.get(r.id) ?? 0}
                  </td>
                  <td className="py-2 pr-4">
                    <span className={r.verified ? "text-status-good" : "text-status-warn"}>
                      {r.verified ? t("verifiedLabel") : t("unverifiedLabel")}
                    </span>
                  </td>
                  <td className="py-2 pr-4">
                    <form action={setParameterVerified}>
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
