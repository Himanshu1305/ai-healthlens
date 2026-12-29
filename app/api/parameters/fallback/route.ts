import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getCachedFallback, setCachedFallback } from "@/lib/parameters/fallback-cache";
import { generateParameterFallback } from "@/lib/parameters/generate-fallback";
import { curatedOneLinerFor } from "@/content/parameters/curated-one-liners";

/**
 * GET /api/parameters/fallback?name=… — NIGHT23 Task 6. A curated sentence is
 * returned as is (no database, no model). Otherwise the Tier-2 async path:
 * return a cached fallback, else generate one via Gemini, cache it, and return.
 * Everything is dormant-safe — a missing cache table or Gemini key yields
 * { description: null } (the card stays on Tier 3); it never throws.
 */
export async function GET(req: Request) {
  const name = new URL(req.url).searchParams.get("name")?.trim();
  if (!name || name.length > 120) return NextResponse.json({ description: null });

  const curated = curatedOneLinerFor(name);
  if (curated) return NextResponse.json({ description: curated });

  let supabase: ReturnType<typeof createServiceClient> | null = null;
  try {
    supabase = createServiceClient();
  } catch {
    supabase = null;
  }

  if (supabase) {
    const cached = await getCachedFallback(supabase, name);
    if (cached) return NextResponse.json({ description: cached });
  }

  let description: string | null = null;
  try {
    description = await generateParameterFallback(name);
  } catch {
    description = null;
  }
  if (description && supabase) await setCachedFallback(supabase, name, description);

  return NextResponse.json({ description });
}
