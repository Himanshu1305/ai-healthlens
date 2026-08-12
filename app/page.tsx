import Link from "next/link";
import { getTranslations } from "next-intl/server";

/**
 * Phase 1 styled shell. The full landing page (app/(marketing)) is built in
 * Phase 4 and will supersede this route.
 */
export default async function Home() {
  const t = await getTranslations("nav");

  return (
    <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
      <p className="text-sm font-medium uppercase tracking-wide text-brand">
        Early access
      </p>
      <h1 className="mt-4 max-w-2xl font-serif text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
        Your lab report shouldn&rsquo;t require a medical degree to understand.
      </h1>
      <p className="mt-5 max-w-xl text-lg text-muted">
        Understand your results, track your health over time, and prepare better
        questions for your doctor.
      </p>
      <div className="mt-8">
        <Link
          href="/"
          className="inline-flex items-center rounded-md bg-brand px-5 py-3 text-base font-medium text-brand-foreground hover:opacity-95"
        >
          {t("analyzeCta")}
        </Link>
      </div>
    </section>
  );
}
