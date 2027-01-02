/**
 * lib/app-api/files.ts — remove the uploaded originals kept in the intake bucket.
 * They normally go as soon as a report is read; a failed or abandoned report can
 * leave some behind, so deleting a report or account clears them too.
 * Keys are `{userId}/{reportId}/{file}`.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

const PAGE = 100;

async function names(service: SupabaseClient, folder: string): Promise<string[]> {
  const all: string[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await service.storage.from("intake").list(folder, { limit: PAGE, offset });
    if (error) throw new Error("file list failed");
    all.push(...(data ?? []).map((f) => f.name));
    if ((data ?? []).length < PAGE) return all;
  }
}

/** Throws when a file could not be removed: the caller must not say "deleted". */
export async function removeReportFiles(service: SupabaseClient, userId: string, reportId: string): Promise<void> {
  const folder = `${userId}/${reportId}`;
  const files = await names(service, folder);
  if (!files.length) return;
  const { error } = await service.storage.from("intake").remove(files.map((f) => `${folder}/${f}`));
  if (error) throw new Error("file removal failed");
}

export async function removeAllUserFiles(service: SupabaseClient, userId: string): Promise<void> {
  for (const reportId of await names(service, userId)) await removeReportFiles(service, userId, reportId);
}
