import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const TITLE = "Medical safety";
const META =
  "What ReadMyReport does and does not do, a carefully worded note on when to seek immediate care, and how your data is handled — so you always know the limits of an educational tool.";

export const metadata: Metadata = {
  title: `${TITLE} | ${brand.name}`,
  description: META,
  alternates: { canonical: `${baseUrl()}/about/medical-safety` },
};

function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-serif text-xl font-semibold text-ink">{heading}</h2>
      <div className="mt-2 space-y-2 leading-relaxed text-muted">{children}</div>
    </section>
  );
}

export default function MedicalSafetyPage() {
  const base = baseUrl();
  const jsonLd = jsonLdString(
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Medical safety", url: `${base}/about/medical-safety` },
    ]),
  );
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14" data-testid="medical-safety-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
      </nav>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Medical safety
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink">
        {brand.name} is an educational tool. This page sets out clearly what it does, what it does
        not do, and when to put it aside and seek care.
      </p>

      <Section heading="What ReadMyReport does">
        <p>
          It reads your report, checks each value against the reference range printed on it, and
          explains what the value is in plain language. It surfaces which values a doctor reads
          together and suggests questions worth asking. It helps you prepare for a consultation.
        </p>
      </Section>

      <Section heading="What ReadMyReport does not do">
        <p>
          It does not identify or confirm a medical condition, does not recommend medicines or treatments, and
          does not replace a clinician&rsquo;s judgement. It cannot account for your symptoms, history or
          examination — only your doctor can bring those together.
        </p>
      </Section>

      <Section heading="When to seek immediate care">
        <p>
          Lab results are not an emergency tool. Do not wait on any explanation here if you feel
          unwell. Seek emergency care now — call your local emergency number or go to the nearest
          emergency department — if you or someone with you has any of the following:
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>severe chest pain or pressure, or pain spreading to the arm, jaw or back;</li>
          <li>sudden difficulty breathing or severe breathlessness;</li>
          <li>sudden weakness, numbness, drooping of the face, or trouble speaking;</li>
          <li>heavy or uncontrolled bleeding;</li>
          <li>a seizure, fainting, or unresponsiveness;</li>
          <li>thoughts of harming yourself.</li>
        </ul>
        <p>
          This short list is not a diagnosis and is not triggered by anything you upload — it is
          general safety guidance. When in doubt, contact a doctor.
        </p>
      </Section>

      <Section heading="Privacy and data handling">
        <p>
          For a PDF, identifying details never reach the AI (a photo is read whole to copy the numbers),
          identifying details are removed before your results are explained, the original file is deleted within
          seconds by default, and stored values are encrypted. No online service can promise perfect
          security, and we make no absolute security claims. For the full picture, see our{" "}
          <Link className="font-medium text-brand underline underline-offset-4" href="/privacy-first">
            privacy summary
          </Link>{" "}
          and the{" "}
          <Link className="font-medium text-brand underline underline-offset-4" href="/legal/privacy">
            privacy policy
          </Link>
          .
        </p>
      </Section>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
