import { NextResponse, type NextRequest } from "next/server";
import { brand } from "@/lib/brand";
import { send } from "@/lib/email/send";
import * as welcome from "@/lib/email/templates/welcome";
import * as analysisReady from "@/lib/email/templates/analysis-ready";
import * as reportSaved from "@/lib/email/templates/report-saved";
import * as planUpgraded from "@/lib/email/templates/plan-upgraded";
import * as planCancelled from "@/lib/email/templates/plan-cancelled";
import * as retestReminder from "@/lib/email/templates/retest-reminder";
import * as accountDeleted from "@/lib/email/templates/account-deleted";
import * as passwordReset from "@/lib/email/templates/password-reset";

type Renderer = (data: Record<string, unknown>) => { subject: string; html: string };

const asRenderer = (fn: unknown) => fn as Renderer;

const TEMPLATES: Record<string, Renderer> = {
  welcome: asRenderer(welcome.render),
  "analysis-ready": asRenderer(analysisReady.render),
  "report-saved": asRenderer(reportSaved.render),
  "plan-upgraded": asRenderer(planUpgraded.render),
  "plan-cancelled": asRenderer(planCancelled.render),
  "retest-reminder": asRenderer(retestReminder.render),
  "account-deleted": asRenderer(accountDeleted.render),
  "password-reset": asRenderer(passwordReset.render),
};

// Simple in-memory rate limit: max 10/min per recipient.
// TODO: move to Redis/KV in production.
const RATE_MAX = 10;
const RATE_WINDOW_MS = 60_000;
const hits = new Map<string, number[]>();

function isRateLimited(to: string): boolean {
  const now = Date.now();
  const recent = (hits.get(to) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    hits.set(to, recent);
    return true;
  }
  recent.push(now);
  hits.set(to, recent);
  return false;
}

export async function POST(request: NextRequest) {
  const secret = request.headers.get("x-internal-secret");
  if (!secret || secret !== process.env.INTERNAL_API_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: { template?: string; to?: string; data?: Record<string, unknown> };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const { template, to, data } = payload;
  if (!template || !to || !(template in TEMPLATES)) {
    return NextResponse.json({ error: "Unknown template" }, { status: 400 });
  }

  if (isRateLimited(to)) {
    return NextResponse.json({ error: "Rate limited" }, { status: 429 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  const merged: Record<string, unknown> = {
    ...(data ?? {}),
    brand: brand.name, // brand always from lib/brand
    appUrl: (data?.appUrl as string) ?? appUrl,
  };

  const { subject, html } = TEMPLATES[template](merged);
  const result = await send({ to, subject, html, template });
  return NextResponse.json({ success: result.success });
}
