import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { FeedbackForm } from "@/components/FeedbackForm";
import { MESSAGE_LOCALES, localeDir } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `Feedback | ${brand.name}`,
  description: "Tell the ReadMyReport team what worked, what didn't, or what you want next.",
  robots: { index: false, follow: true },
};

export default async function FeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const { from } = await searchParams;
  const pref = (await cookies()).get("rmr_lang_pref")?.value;
  const locale = pref && MESSAGE_LOCALES.has(pref) ? pref : "en";
  const t = await getTranslations({ locale, namespace: "feedback" });
  return (
    <div dir={localeDir(locale)} className="mx-auto max-w-xl space-y-6 px-4 py-10 sm:px-6 sm:py-14">
      <div className="space-y-2">
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink">{t("pageTitle")}</h1>
        <p className="text-muted">{t("pageIntro")}</p>
      </div>
      <FeedbackForm from={typeof from === "string" ? from.slice(0, 300) : null} />
    </div>
  );
}
