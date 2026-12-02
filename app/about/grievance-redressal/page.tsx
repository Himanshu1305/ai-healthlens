import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { medicalWebPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}
const TITLE = "Grievance redressal";
const META =
  "How to raise a grievance with ReadMyReport — the contact address, the expected response time, and the escalation path.";
export const metadata: Metadata = {
  title: `${TITLE} | ${brand.name}`,
  description: META,
  alternates: { canonical: `${baseUrl()}/about/grievance-redressal` },
};
function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-serif text-xl font-semibold text-ink">{heading}</h2>
      <div className="mt-2 space-y-2 leading-relaxed text-muted">{children}</div>
    </section>
  );
}
export default function GrievanceRedressalPage() {
  const base = baseUrl();
  const jsonLd = jsonLdString(
    medicalWebPage({ name: TITLE, description: META, url: `${base}/about/grievance-redressal`, aboutName: "Grievance redressal", aboutType: "WebPage", lastReviewed: "2026-09-13", inLanguage: "en" }),
    breadcrumbList([{ name: "Home", url: `${base}/` }, { name: "Grievance redressal", url: `${base}/about/grievance-redressal` }]),
  );
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav className="text-sm text-muted" aria-label="Breadcrumb"><Link href="/" className="hover:text-ink">Home</Link></nav>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Grievance redressal</h1>
      <p className="mt-4 text-lg leading-relaxed text-ink">
        If you have a concern about our content, your data, or the service, we want to
        hear it and put it right.
      </p>
      <Section heading="How to raise a grievance">
        <p>Email <a className="text-brand hover:underline" href="mailto:hello@readmyreport.com">hello@readmyreport.com</a> with a description of the issue and any relevant page links. Please include how we can reach you.</p>
      </Section>
      <Section heading="Expected response time">
        <p>We aim to acknowledge every grievance within 5 business days, and to resolve or give a clear next step as quickly as we can after that.</p>
      </Section>
      <Section heading="Escalation">
        <p>If our first response does not resolve your concern, reply to the same thread asking for escalation, and a senior member of the team will review it directly.</p>
      </Section>
      <div className="mt-10"><MedicalDisclaimer /></div>
    </div>
  );
}
