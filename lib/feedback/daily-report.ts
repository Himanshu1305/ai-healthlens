/**
 * Daily founder email: last 24 h of reports (every failure with its reason),
 * feedback, AI spend and sign-ups. Built from plain rows so it is unit-tested
 * without a database.
 */
import { escapeHtml } from "@/lib/email/util";

export interface DailyReportRow {
  id: string;
  status: string;
  failure_stage: string | null;
  input_kind: string | null;
  cost_usd: number | string | null;
  created_at: string;
  owner_id: string | null;
}

export interface DailyFeedbackRow {
  created_at: string;
  kind: string;
  rating: string | null;
  message: string | null;
  report_id: string | null;
  page: string | null;
  email: string | null;
}

export interface DailyReportData {
  reports: DailyReportRow[];
  feedback: DailyFeedbackRow[];
  signups: number;
  budgetUsd: number;
  /** 31 Dec 2026 — spend on other-language versions in the same window. */
  languageSpendUsd?: number;
}

/** Plain-words reason for each pipeline failure stage. */
export const FAILURE_REASON: Record<string, string> = {
  document_type: "Not a lab report, or could not tell it was one",
  ocr: "Could not read the text (photo or scan quality)",
  extraction: "Read the text but found no test values",
  analysis: "AI explanation step failed",
  pipeline: "Unexpected error in the report pipeline",
};

export function failureReason(stage: string | null): string {
  if (!stage) return "No reason recorded";
  return FAILURE_REASON[stage] ?? stage;
}

const SITE = "https://readmyreport.com";
const usd = (n: number) => `$${n.toFixed(2)}`;
const inr = (n: number) => `₹${Math.round(n * 85)}`;
const ist = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function summarise(d: DailyReportData) {
  const total = d.reports.length;
  // 31 Dec 2026 — the stored status is "complete" (not "completed"): every
  // finished report used to be listed as stuck.
  const done = (st: string) => st === "complete" || st === "completed";
  const completed = d.reports.filter((r) => done(r.status)).length;
  const failed = d.reports.filter((r) => r.status === "failed");
  const stuck = d.reports.filter(
    (r) => !done(r.status) && r.status !== "failed" && r.status !== "review" && Date.now() - Date.parse(r.created_at) > 30 * 60 * 1000,
  );
  const spend =
    d.reports.reduce((a, r) => a + (Number(r.cost_usd) || 0), 0) +
    (d.languageSpendUsd ?? 0);
  const ups = d.feedback.filter((f) => f.rating === "up").length;
  const downs = d.feedback.filter((f) => f.rating === "down").length;
  return { total, completed, failed, stuck, spend, ups, downs };
}

export function dailyReportSubject(d: DailyReportData): string {
  const s = summarise(d);
  const warn = s.failed.length + s.stuck.length > 0 || s.downs > 0 ? "⚠️ " : "";
  return `${warn}ReadMyReport daily: ${s.total} reports, ${s.failed.length} failed, ${d.feedback.length} feedback, ${usd(s.spend)}`;
}

export function dailyReportHtml(d: DailyReportData): string {
  const s = summarise(d);
  const cell = 'style="padding:4px 10px 4px 0;vertical-align:top;border-bottom:1px solid #eee"';
  const failedRows = [...s.failed, ...s.stuck]
    .map(
      (r) =>
        `<tr><td ${cell}>${escapeHtml(ist(r.created_at))}</td><td ${cell}>${escapeHtml(
          r.status === "failed" ? failureReason(r.failure_stage) : `Stuck in "${r.status}"`,
        )}</td><td ${cell}>${escapeHtml(r.input_kind ?? "upload")}${r.owner_id ? "" : " (guest)"}</td><td ${cell}><a href="${SITE}/results/${r.id}">${r.id.slice(0, 8)}</a></td></tr>`,
    )
    .join("");
  const fbRows = d.feedback
    .map(
      (f) =>
        `<tr><td ${cell}>${escapeHtml(ist(f.created_at))}</td><td ${cell}>${f.rating === "up" ? "👍" : f.rating === "down" ? "👎" : "💬"}</td><td ${cell} style="white-space:pre-wrap">${escapeHtml(
          f.message ?? "",
        )}</td><td ${cell}>${f.report_id ? `<a href="${SITE}/results/${f.report_id}">report</a>` : escapeHtml(f.page ?? "")}${f.email ? `<br>${escapeHtml(f.email)}` : ""}</td></tr>`,
    )
    .join("");
  return `<div style="font-family:system-ui,sans-serif;font-size:14px;color:#222">
<h2 style="font-size:17px">ReadMyReport — last 24 hours</h2>
<p><b>${s.total}</b> reports · <b>${s.completed}</b> done · <b>${s.failed.length}</b> failed${s.stuck.length ? ` · <b>${s.stuck.length}</b> stuck` : ""}<br>
<b>${d.signups}</b> new sign-ups · feedback <b>${d.feedback.length}</b> (👍 ${s.ups} · 👎 ${s.downs})<br>
AI spend <b>${usd(s.spend)}</b> (about ${inr(s.spend)}) · daily cap ${usd(d.budgetUsd)}</p>
<h3 style="font-size:15px">Failed reports</h3>
${failedRows ? `<table style="border-collapse:collapse">${failedRows}</table>` : "<p>None 🎉</p>"}
<h3 style="font-size:15px">Feedback</h3>
${fbRows ? `<table style="border-collapse:collapse">${fbRows}</table>` : "<p>No feedback yet.</p>"}
</div>`;
}
