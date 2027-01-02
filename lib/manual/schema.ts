/**
 * lib/manual/schema.ts — the request schema for POST /api/reports/manual.
 *
 * Strict on purpose (a public write endpoint): unknown keys are rejected, so a
 * client can never send a flag, a reference source or a canonical name. Values
 * and range bounds must be plain numbers; units are free text.
 */
import { z } from "zod";
import {
  MANUAL_MAX_NAME,
  MANUAL_MAX_ROWS,
  MANUAL_MAX_UNIT,
  parseStrictNumber,
} from "@/lib/manual/number";

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();

const numeric = z.union([z.string().max(20), z.number()]).transform((raw, ctx) => {
  const n = parseStrictNumber(raw);
  if (n === null) {
    ctx.addIssue({ code: "custom", message: "not_a_number" });
    return z.NEVER;
  }
  return n;
});

/** A range bound: blank / absent → null. */
const bound = z
  .union([z.literal(""), z.null(), numeric])
  .optional()
  .transform((v) => (typeof v === "number" ? v : null));

const row = z
  .strictObject({
    name: z
      .string()
      .max(MANUAL_MAX_NAME)
      .transform(clean)
      .refine((s) => /\p{L}/u.test(s), "name_required"),
    value: numeric,
    unit: z.string().max(MANUAL_MAX_UNIT).transform(clean).optional(),
    low: bound,
    high: bound,
  })
  .refine((r) => r.low === null || r.high === null || r.low <= r.high, "range_reversed");

export const manualReportSchema = z.strictObject({
  rows: z.array(row).min(1).max(MANUAL_MAX_ROWS),
  memberId: z.uuid().optional(),
  permissionGranted: z.boolean().optional(),
  minorGuardian: z.boolean().optional(),
  signature: z.string().max(MANUAL_MAX_NAME).optional(),
  /** Guests only: the explicit consent tick (lib/consent/upload-gate). */
  guestConsent: z.boolean().optional(),
});

export type ManualReportInput = z.infer<typeof manualReportSchema>;
export type ManualRow = ManualReportInput["rows"][number];
