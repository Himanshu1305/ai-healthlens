import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";
import { ReadingLayout } from "@/components/ReadingLayout";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const TITLE = "About ReadMyReport";
const META =
  "What ReadMyReport is, how it reads and explains lab reports, the clinical sources it relies on, how content is reviewed, and how to raise a concern.";

export const metadata: Metadata = {
  title: `${TITLE} | ${brand.name}`,
  description: META,
  alternates: { canonical: `${baseUrl()}/about` },
};

const PAGES = [
  {
    href: "/about/methodology",
    title: "Methodology",
    body: "How a report is read, how each value is checked against your lab's own printed range, and the clinical guidelines behind the explanations.",
  },
  {
    href: "/about/medical-safety",
    title: "Medical safety",
    body: "What ReadMyReport does and does not do, and when to put it aside and seek care straight away.",
  },
  {
    href: "/about/editorial-policy",
    title: "Editorial policy",
    body: "How our health content is written, sourced and reviewed, and how corrections are handled.",
  },
  {
    href: "/about/grievance-redressal",
    title: "Grievance redressal",
    body: "How to raise a concern or complaint, and how quickly we respond.",
  },
] as const;

export default function AboutPage() {
  const base = baseUrl();
  const jsonLd = jsonLdString(
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "About", url: `${base}/about` },
    ]),
  );
  return (
    <ReadingLayout className="py-10 sm:py-14" data-testid="about-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
      </nav>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {TITLE}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink">
        {brand.name} helps you understand your lab results and prepare better questions for your
        doctor. It is an educational tool, not a diagnosis. The pages below explain how it works and
        the standards we hold it to.
      </p>

      <ul className="mt-8 space-y-4">
        {PAGES.map((p) => (
          <li key={p.href} className="rounded-lg border border-hairline p-4">
            <Link href={p.href} className="font-serif text-xl font-semibold text-ink hover:text-brand">
              {p.title}
            </Link>
            <p className="mt-1 leading-relaxed text-muted">{p.body}</p>
          </li>
        ))}
      </ul>

      <p className="mt-8 leading-relaxed text-muted">
        Questions? Email{" "}
        <a className="text-brand hover:underline" href={`mailto:${brand.supportEmail}`}>
          {brand.supportEmail}
        </a>
        .
      </p>

      <MedicalDisclaimer className="mt-10" />
    </ReadingLayout>
  );
}
