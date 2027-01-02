/**
 * lib/storage/intake-files.ts — remove uploaded report files from the private
 * `intake` bucket.
 *
 * Jan 2027: the privacy policy says files are deleted within seconds, but 132
 * remained (files of failed/stuck reports, and of deleted reports/accounts).
 * Files live at  <owner_id|"anon">/<report_id>/<file>.  Every helper here is
 * best-effort: a storage error is logged, never thrown, so it can't break the
 * delete or the pipeline that calls it. The hourly sweep (api/cron/intake-sweep)
 * catches anything these miss.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "intake";

async function removeFolder(service: SupabaseClient, folder: string): Promise<number> {
  try {
    const { data: files } = await service.storage.from(BUCKET).list(folder, { limit: 1000 });
    const paths = (files ?? []).filter((f) => f.name).map((f) => `${folder}/${f.name}`);
    if (!paths.length) return 0;
    await service.storage.from(BUCKET).remove(paths);
    return paths.length;
  } catch (err) {
    console.error(`[intake] remove ${folder} failed: ${(err as Error)?.message}`);
    return 0;
  }
}

/** Remove every uploaded file of one report. */
export async function removeReportFiles(
  service: SupabaseClient,
  ownerId: string | null,
  reportId: string,
): Promise<number> {
  return removeFolder(service, `${ownerId ?? "anon"}/${reportId}`);
}

/** Remove every uploaded file of every report an account owns. */
export async function removeAccountFiles(service: SupabaseClient, userId: string): Promise<number> {
  let removed = 0;
  try {
    const { data: entries } = await service.storage.from(BUCKET).list(userId, { limit: 1000 });
    for (const e of entries ?? []) {
      if (!e.name) continue;
      // A sub-folder has no id; a stray file directly under the user folder does.
      if (e.id) {
        await service.storage.from(BUCKET).remove([`${userId}/${e.name}`]);
        removed++;
      } else {
        removed += await removeFolder(service, `${userId}/${e.name}`);
      }
    }
  } catch (err) {
    console.error(`[intake] remove account files failed: ${(err as Error)?.message}`);
  }
  return removed;
}

/** Stale-file sweep: remove the given paths in batches of 100. */
export async function removePaths(service: SupabaseClient, paths: string[]): Promise<number> {
  let removed = 0;
  for (let i = 0; i < paths.length; i += 100) {
    const batch = paths.slice(i, i + 100);
    try {
      const { data, error } = await service.storage.from(BUCKET).remove(batch);
      if (error) throw error;
      removed += data?.length ?? 0;
    } catch (err) {
      console.error(`[intake] sweep batch failed: ${(err as Error)?.message}`);
    }
  }
  return removed;
}
