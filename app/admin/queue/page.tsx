import { getTranslations } from "next-intl/server";

export default async function AdminQueuePage() {
  const t = await getTranslations("admin");
  return (
    <div data-testid="admin-queue">
      <h1 className="font-serif text-2xl font-semibold text-ink">{t("queueTitle")}</h1>
      <div className="mt-6 rounded-lg border border-hairline bg-surface p-5 text-muted">
        {t("queueEmpty")}
      </div>
    </div>
  );
}
