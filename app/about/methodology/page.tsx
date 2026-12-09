import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const TITLE = "Editorial methodology";
const META =
  "How ReadMyReport selects sources, chooses reference ranges, uses AI with human oversight, handles conflicting guidelines, updates pages, and the line it never crosses — it explains values, it does not name conditions.";

export const metadata: Metadata = {
  title: `${TITLE} | ${brand.name}`,
  description: META,
  alternates: { canonical: `${baseUrl()}/about/methodology` },
};

function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-serif text-xl font-semibold text-ink">{heading}</h2>
      <div className="mt-2 space-y-2 leading-relaxed text-muted">{children}</div>
    </section>
  );
}

export default function MethodologyPage() {
  const base = baseUrl();
  const jsonLd = jsonLdString(
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Editorial methodology", url: `${base}/about/methodology` },
    ]),
  );
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14" data-testid="methodology-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
      </nav>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Editorial methodology
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink">
        {brand.name} explains laboratory values in plain language. This page describes how we build
        and maintain that content, and the limits we hold ourselves to.
      </p>

      <Section heading="How we select sources">
        <p>
          Every reference range and threshold we publish is traced to a named authority, in this
          order of preference: ICMR-NIN (India-specific intervals) first, then WHO, then condition
          bodies such as ADA, RSSDI, KDIGO, AASLD, NCEP ATP III, the Lipid Association of India and
          the AHA/CDC, and finally peer-reviewed literature where no guideline applies. The citing body is shown on the page.
        </p>
      </Section>

      <Section heading="How reference ranges are chosen">
        <p>
          We prefer an India-specific interval where a national body publishes one, and otherwise a
          widely used international range, stated honestly as such. We always note that the range
          printed on your own report — set by your laboratory&rsquo;s method and equipment — is the one
          that applies to your result.
        </p>
      </Section>

      <Section heading="What our AI does and does not do">
        <p>
          AI helps read the text of a report and phrase plain-language explanations of anonymous
          numbers. It never selects which values matter, never invents a figure, and never decides
          what a result means clinically. Which parameters are named and how they are read together
          is decided in code, with a citation behind every pairing.
        </p>
      </Section>

      <Section heading="Where human oversight applies">
        <p>
          The medical facts, reference ranges and cited sources are authored and reviewed by our
          content team before publication. Pages show a last-reviewed or published date, and any AI-phrased
          explanation is constrained to the reviewed, cited content it is allowed to rephrase.
        </p>
      </Section>

      <Section heading="How we handle conflicting guidelines">
        <p>
          Where authorities differ, we follow the source hierarchy above, name the body we are
          citing, and — where it matters to a reader in India — show both the Indian and the
          international range rather than silently choosing one.
        </p>
      </Section>

      <Section heading="How pages are updated">
        <p>
          Content is reviewed on a rolling basis. Each page shows a last-reviewed or published date so you can
          see how current it is. When a guideline changes, the affected pages and their dates are
          updated.
        </p>
      </Section>

      <Section heading="How to report an error">
        <p>
          If you spot something that looks wrong, please tell us at{" "}
          <a className="font-medium text-brand underline underline-offset-4" href={`mailto:${brand.supportEmail}`}>
            {brand.supportEmail}
          </a>
          . We review every report and correct genuine errors promptly.
        </p>
      </Section>

      <Section heading="The line we never cross">
        <p>
          We explain what a value is, what range it sits against, and which values a doctor reads
          together — and why. We never state what a pattern means as a diagnosis, never predict what
          will happen to you, and never recommend a medicine or dose. Interpretation belongs with
          your doctor, who has your symptoms, history and examination.
        </p>
      </Section>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
