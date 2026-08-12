import {
  Trash2,
  EyeOff,
  ShieldCheck,
  Lock,
  Server,
  UserX,
  HelpCircle,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";

export default async function SecurityPage() {
  const t = await getTranslations("security");

  const sections = [
    { icon: Trash2, title: t("s1Title"), body: t("s1Body") },
    { icon: EyeOff, title: t("s2Title"), body: t("s2Body") },
    { icon: UserX, title: t("s3Title"), body: t("s3Body") },
    { icon: Lock, title: t("s4Title"), body: t("s4Body") },
    { icon: Server, title: t("s5Title"), body: t("s5Body") },
    { icon: ShieldCheck, title: t("s6Title"), body: t("s6Body") },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {t("title")}
      </h1>
      <p className="mt-3 text-lg text-muted">{t("subtitle")}</p>

      <div className="mt-10 space-y-6">
        {sections.map(({ icon: Icon, title, body }) => (
          <section key={title} className="flex gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
              <Icon className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-ink">{title}</h2>
              <p className="mt-1 text-muted">{body}</p>
            </div>
          </section>
        ))}

        {/* The honest "can you see my data?" answer */}
        <section className="flex gap-4 rounded-lg border border-hairline bg-surface p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
            <HelpCircle className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-ink">{t("s7Title")}</h2>
            <p className="mt-1 text-muted">{t("s7Body")}</p>
          </div>
        </section>
      </div>

      <MedicalDisclaimer className="mt-10" />
    </div>
  );
}
