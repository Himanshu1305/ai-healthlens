import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { medicalWebPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}
const TITLE = "Editorial policy";
const META =
  "How ReadMyReport writes, sources, and reviews its content — the answer-first structure, the safety line we never cross, the named bodies we cite, and how to report an error.";
export const metadata: Metadata = {
  title: `${TITLE} | ${brand.name}`,
  description: META,
  alternates: { canonical: `${baseUrl()}/about/editorial-policy` },
};
function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-serif text-xl font-semibold text-ink">{heading}</h2>
      <div className="mt-2 space-y-2 leading-relaxed text-muted">{children}</div>
    </section>
  );
}
export default function EditorialPolicyPage() {
  const base = baseUrl();
  const jsonLd = jsonLdString(
    medicalWebPage({ name: TITLE, description: META, url: `${base}/about/editorial-policy`, aboutName: "Editorial policy", aboutType: "WebPage", lastReviewed: "2026-09-13", inLanguage: "en" }),
    breadcrumbList([{ name: "Home", url: `${base}/` }, { name: "Editorial policy", url: `${base}/about/editorial-policy` }]),
  );
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav className="text-sm text-muted" aria-label="Breadcrumb"><Link href="/" className="hover:text-ink">Home</Link></nav>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Editorial policy</h1>
      <p className="mt-4 text-lg leading-relaxed text-ink">
        Everything we publish is written to help you understand a lab result — never to
        give a diagnosis, predict an outcome, or sell you anything.
      </p>
      <Section heading="How our content is written">
        <p>Every parameter page opens with a direct, plain-language answer, then explains what the test measures and why a doctor orders it. We hold a strict safety line: we explain values, we never tell you what condition you have, and we never predict what will happen to you.</p>
      </Section>
      <Section heading="What sources we use">
        <p>We cite named, recognised bodies adjacent to the claim they support — including ICMR-NIN, WHO, the ADA, RSSDI, KDIGO, AASLD, NCEP ATP III, the Lipid Association of India, and the AHA/CDC — the same set listed on our methodology page. Where guidelines differ, we say so rather than picking one silently.</p>
      </Section>
      <Section heading="How content is reviewed">
        <p>Our content is reviewed by the ReadMyReport content team against the clinical guidelines listed above. Named clinical reviewers will be listed here, and credited on each page they review, as they join our advisory panel.</p>
      </Section>
      <Section heading="How often it is reviewed">
        <p>Every page shows a last-reviewed or published date. Pages are revisited when the guidelines they cite are updated.</p>
      </Section>
      <Section heading="How to report an error">
        <p>If something looks wrong, email <a className="text-brand hover:underline" href="mailto:hello@readmyreport.com">hello@readmyreport.com</a> with the page and the concern. See also our <Link href="/about/grievance-redressal" className="text-brand hover:underline">grievance redressal</Link> process.</p>
      </Section>
      <div className="mt-10"><MedicalDisclaimer /></div>
    </div>
  );
}
