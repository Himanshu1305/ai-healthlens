/**
 * GET /api/share/card/[token] — Dec 2026. The shareable summary card (PNG,
 * 1080×1350) for a report, addressed by an unexpired share token.
 *
 * The card never carries the patient name, a test value or a date: the patient
 * name is not even selected, and the renderer only receives CardData.
 * Text language comes from `?lang=` (the language the report is viewed in).
 */
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { MESSAGE_LOCALES } from "@/lib/i18n";
import { decideSharedLink, isValidShareToken } from "@/lib/share/token";
import { buildResultsView, type DbReportParameter } from "@/lib/results/build";
import { buildGlance } from "@/lib/results/glance";
import { cardDataFromGlance } from "@/lib/share/card-data";
import { cardImageResponse } from "@/lib/share/card-response";

const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404 });

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isValidShareToken(token)) return notFound();

  const service = createServiceClient();
  const { data: link } = await service
    .from("shared_links")
    .select("report_id, expires_at")
    .eq("token", token)
    .maybeSingle();
  const verdict = decideSharedLink({
    found: !!link,
    expiresAtISO: link?.expires_at as string | undefined,
    nowISO: new Date().toISOString(),
  });
  if (verdict !== "valid" || !link) return notFound();
  const reportId = link.report_id as string;

  const { data: report } = await service.from("reports").select("id, status").eq("id", reportId).maybeSingle();
  if (!report || report.status !== "complete") return notFound();

  const BASE_COLS =
    "parameter_id, raw_name, value, canonical_value, unit, ref_low, ref_high, ref_source, ref_text, flag, quality_flags, parameters(display_name, canonical_unit, category)";
  const ext = await service
    .from("report_parameters")
    .select(`${BASE_COLS}, value_text, value_operator`)
    .eq("report_id", reportId);
  const rows = (ext.error
    ? (await service.from("report_parameters").select(BASE_COLS).eq("report_id", reportId)).data
    : ext.data) as unknown as DbReportParameter[] | null;
  if (!rows?.length) return notFound();

  const categories = new Map<string, string>();
  for (const r of rows as unknown as Array<{
    raw_name?: string | null;
    parameters?: { display_name?: string | null; category?: string | null } | null;
  }>) {
    const name = r.parameters?.display_name || r.raw_name || "";
    if (name && r.parameters?.category) categories.set(name, r.parameters.category);
  }
  const glance = buildGlance(
    buildResultsView(rows, null).params.map((p) => ({
      canonical: p.canonical,
      flag: p.flag,
      hasRange: p.hasRange,
      isQualitative: p.isQualitative,
    })),
    (c) => categories.get(c),
  );
  const data = cardDataFromGlance(glance);

  const lang = req.nextUrl.searchParams.get("lang") ?? "en";
  const locale = MESSAGE_LOCALES.has(lang) ? lang : "en";
  return cardImageResponse(data, locale, req.nextUrl.origin);
}
