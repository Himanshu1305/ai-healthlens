/** POST /api/app/consent — record the three consent choices (same rows as the site). */
import { NextResponse } from "next/server";
import { appError, appOptions, appRoute } from "@/lib/app-api/route";
import { isConsentValid, recordConsents } from "@/lib/consent/write";

export const OPTIONS = appOptions;

export const POST = appRoute(async (request, { user, service }) => {
  const b = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const choices = {
    analysis: b?.analysis === true,
    longitudinal_storage: b?.longitudinal_storage === true,
    email: b?.email === true,
  };
  // The required one may be withdrawn later in Settings, never skipped at the start.
  if (!isConsentValid(choices) && b?.withdraw !== true) return appError("consent_required", 400);
  await recordConsents(service, user.id, choices);
  return NextResponse.json({ consents: choices });
});
