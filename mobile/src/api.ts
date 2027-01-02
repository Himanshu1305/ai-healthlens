import { API } from "./config";
import { supabase } from "./auth";
import type { Lang } from "./i18n";

export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
  }
}

let lang: Lang = "en";
export const setApiLang = (l: Lang) => (lang = l);

async function call(path: string, init: RequestInit = {}, timeout = 30_000): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new ApiError("unauthenticated", 401);
  const headers: Record<string, string> = { Authorization: `Bearer ${data.session.access_token}`, "x-app-lang": lang };
  if (typeof init.body === "string") headers["content-type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(`${API}/api/app${path}`, { ...init, headers, credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(timeout) });
  } catch {
    throw new ApiError("offline", 0);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: unknown; status?: unknown };
    throw new ApiError(typeof body.error === "string" ? body.error : typeof body.status === "string" ? body.status : "server_error", res.status);
  }
  return res;
}
const json = async <T>(path: string, init?: RequestInit, timeout?: number) => (await (await call(path, init, timeout)).json()) as T;
const body = (method: string, b: unknown): RequestInit => ({ method, body: JSON.stringify(b) });

export interface Consents { analysis: boolean; longitudinal_storage: boolean; email: boolean }
export interface Me { email: string; consents: Consents }
export interface ReportItem {
  id: string; status: string; failureStage: string | null; labName: string | null; date: string; isDocument: boolean;
  counts: { total: number; within: number; outside: number } | null;
}
export interface ReviewValue { index: number; name: string; value: string; unit: string; low: number | null; high: number | null; page: number; unsure: boolean }
export interface Result {
  name: string; plainName: string | null; value: string | null; unit: string; low: number | null; high: number | null;
  flag: string; tone: "good" | "warn" | "critical" | "muted"; reason: "no_range" | "calculated" | "unreadable" | "word" | null;
  expected: string | null; system: string; page: number | null; about: string; meaning: string; limits: string; note: string; labNote: string;
}
export interface FullReport {
  id: string; status: "complete"; labName: string | null; date: string; urgent: boolean;
  counts: { total: number; within: number; outside: number; uncomparable: number };
  results: Result[]; questions: string[]; language: Lang; needsLocalizing: boolean;
}
export type ReportState =
  | FullReport
  | { id: string; status: "review"; values: ReviewValue[] }
  | { id: string; status: "document" }
  | { id: string; status: "failed"; failureStage: string | null }
  | { id: string; status: "queued" | "ocr" | "extracting" | "analyzing"; failureStage: string | null };
export interface SavedQuestion { id: string; question: string; done: boolean; reportId: string | null }

export const api = {
  me: () => json<Me>("/me"),
  consent: (c: Consents, withdraw = false) => json<{ consents: Consents }>("/consent", body("POST", { ...c, withdraw })),
  reports: () => json<{ reports: ReportItem[] }>("/reports"),
  report: (id: string) => json<ReportState>(`/reports/${id}`),
  upload: (files: File[]) => {
    const form = new FormData();
    for (const f of files) form.append("file", f, f.name);
    return json<{ reportId: string }>("/reports", { method: "POST", body: form }, 180_000);
  },
  confirm: (id: string, corrections: { index: number; value: string }[]) => json<{ status: string }>(`/reports/${id}/confirm`, body("POST", { corrections }), 60_000),
  localize: (id: string, l: Lang) => json<{ status: string }>(`/reports/${id}/localize`, body("POST", { lang: l }), 240_000),
  pdf: async (id: string) => (await call(`/reports/${id}/pdf`, {}, 60_000)).blob(),
  remove: (id: string) => json<{ deleted: true }>(`/reports/${id}`, { method: "DELETE" }),
  questions: () => json<{ questions: SavedQuestion[] }>("/questions"),
  addQuestion: (question: string, reportId: string | null) => json("/questions", body("POST", { question, reportId })),
  tick: (id: string, done: boolean) => json(`/questions/${id}`, body("PATCH", { done })),
  removeQuestion: (id: string) => json(`/questions/${id}`, { method: "DELETE" }),
  feedback: (message: string, reportId: string | null, rating: "down" | null) =>
    json("/feedback", body("POST", { kind: reportId ? "report" : "general", rating, message, reportId, page: "/app", locale: lang })),
  deleteAccount: () => json<{ deleted: true }>("/account", body("DELETE", { confirm: "DELETE" }), 60_000),
};
