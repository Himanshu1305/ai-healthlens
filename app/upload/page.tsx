import { getTranslations } from "next-intl/server";
import { UploadForm } from "@/components/UploadForm";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";

export default async function UploadPage() {
  const t = await getTranslations("upload");
  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink">
        {t("title")}
      </h1>
      <div className="mt-8">
        <UploadForm />
      </div>
      <div className="mt-10">
        <MedicalDisclaimer variant="inline" />
      </div>
    </div>
  );
}
