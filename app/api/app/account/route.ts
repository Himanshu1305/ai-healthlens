/**
 * DELETE /api/app/account { confirm: "DELETE" } — files first, then the account
 * (which cascades to every report, result, consent and question). If a file
 * can not be removed nothing else is touched and the app says so.
 */
import { NextResponse } from "next/server";
import { appError, appOptions, appRoute } from "@/lib/app-api/route";
import { removeAllUserFiles } from "@/lib/app-api/files";
import { deleteAccount, isDeleteConfirmed, sendAccountDeletedEmail } from "@/lib/settings/account";

export const OPTIONS = appOptions;

export const DELETE = appRoute(async (request, { user, service }) => {
  const body = (await request.json().catch(() => null)) as { confirm?: unknown } | null;
  if (typeof body?.confirm !== "string" || !isDeleteConfirmed(body.confirm)) return appError("confirm", 400);
  await removeAllUserFiles(service, user.id);
  await deleteAccount(service, user.id);
  await sendAccountDeletedEmail(user.email ?? "");
  return NextResponse.json({ deleted: true });
});
