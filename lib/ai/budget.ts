/**
 * Daily AI spending cap. Every new report is checked against the money the
 * pipeline has already spent today (India day, from reports.cost_usd). Over
 * the cap → new reports are paused until midnight IST with a friendly
 * "busy today" message; reports already running are never stopped.
 *
 * DAILY_AI_BUDGET_USD sets the cap (default 5 US$ ≈ 150 typical reports).
 * Fails OPEN: if the spend query errors, the upload goes ahead (a DB hiccup
 * must not block real users; the cap is a cost guard, not a security gate).
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const DEFAULT_DAILY_AI_BUDGET_USD = 5;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function dailyBudgetUsd(env: Record<string, string | undefined> = process.env): number {
  const n = Number.parseFloat(env.DAILY_AI_BUDGET_USD ?? "");
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_DAILY_AI_BUDGET_USD;
}

/** Start of the current India day, as a UTC ISO string. */
export function istDayStartIso(now: Date = new Date()): string {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  ist.setUTCHours(0, 0, 0, 0);
  return new Date(ist.getTime() - IST_OFFSET_MS).toISOString();
}

export function sumCosts(rows: ReadonlyArray<{ cost_usd: number | string | null }>): number {
  return rows.reduce((acc, r) => acc + (Number(r.cost_usd) || 0), 0);
}

export async function spentTodayUsd(service: SupabaseClient, now: Date = new Date()): Promise<number | null> {
  try {
    const since = istDayStartIso(now);
    const { data, error } = await service
      .from("reports")
      .select("cost_usd")
      .gte("created_at", since)
      .not("cost_usd", "is", null)
      .limit(5000);
    if (error || !Array.isArray(data)) return null;
    // 31 Dec 2026 — other-language versions cost money too (migration 0039).
    // Missing column / table error → count reports only, as before.
    let langSpend = 0;
    try {
      const loc = await service
        .from("analysis_localizations")
        .select("cost_usd")
        .gte("created_at", since)
        .not("cost_usd", "is", null)
        .limit(5000);
      if (!loc.error && Array.isArray(loc.data)) langSpend = sumCosts(loc.data as Array<{ cost_usd: number | null }>);
    } catch {
      /* reports only */
    }
    return sumCosts(data as Array<{ cost_usd: number | null }>) + langSpend;
  } catch {
    return null; // fail open
  }
}

export interface BudgetCheck {
  over: boolean;
  spentUsd: number | null;
  budgetUsd: number;
}

export async function checkDailyBudget(service: SupabaseClient, now: Date = new Date()): Promise<BudgetCheck> {
  const budgetUsd = dailyBudgetUsd();
  const spentUsd = await spentTodayUsd(service, now);
  return { over: spentUsd !== null && spentUsd >= budgetUsd, spentUsd, budgetUsd };
}

export const BUSY_BODY = { error: "daily_limit_reached" } as const;
