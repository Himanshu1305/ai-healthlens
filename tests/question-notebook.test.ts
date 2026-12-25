import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { normaliseQuestion, isUuid, sortNotebook, MAX_QUESTION_LENGTH } from "@/lib/questions/notebook";

describe("question notebook", () => {
  it("normalises and rejects bad questions", () => {
    expect(normaliseQuestion("  Is my   ferritin low?  ")).toBe("Is my ferritin low?");
    expect(normaliseQuestion("")).toBeNull();
    expect(normaliseQuestion(42)).toBeNull();
    expect(normaliseQuestion("x".repeat(MAX_QUESTION_LENGTH + 1))).toBeNull();
  });
  it("validates ids", () => {
    expect(isUuid("3f2504e0-4f89-11d3-9a0c-0305e82c3301")).toBe(true);
    expect(isUuid("1; drop table")).toBe(false);
  });
  it("sorts open first newest-first, done by tick time", () => {
    const r = sortNotebook([
      { id: "a", question: "a", done: false, report_id: null, created_at: "2026-01-01", done_at: null },
      { id: "b", question: "b", done: false, report_id: null, created_at: "2026-02-01", done_at: null },
      { id: "c", question: "c", done: true, report_id: null, created_at: "2026-01-01", done_at: "2026-03-01" },
    ]);
    expect(r.open.map((x) => x.id)).toEqual(["b", "a"]);
    expect(r.done.map((x) => x.id)).toEqual(["c"]);
  });
  it("migration is owner-only under RLS", () => {
    const sql = readFileSync("supabase/migrations/0029_saved_questions.sql", "utf8");
    expect(sql).toMatch(/enable row level security/);
    for (const op of ["select", "insert", "update", "delete"]) expect(sql).toMatch(new RegExp(`for ${op}`));
    expect(sql).toMatch(/owner_id = auth\.uid\(\)/);
  });
  it("server actions always scope writes to the signed-in owner", () => {
    const src = readFileSync("lib/questions/notebook-actions.ts", "utf8");
    expect((src.match(/\.eq\("owner_id", user\.id\)/g) ?? []).length).toBe(2);
  });
});
