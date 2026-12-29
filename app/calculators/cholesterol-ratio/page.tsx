import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { CholesterolRatioCalculator } from "@/components/CholesterolRatioCalculator";
import {
  faqPage,
  breadcrumbList,
  medicalWebPage,
  medicalDevice,
  jsonLdString,
} from "@/lib/seo/jsonld";
import { ReadingLayout } from "@/components/ReadingLayout";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/calculators/cholesterol-ratio";
const NAME = "Cholesterol Ratio Calculator";
const DESCRIPTION =
  "Free cholesterol ratio calculator. Work out your total cholesterol to HDL ratio, LDL to HDL ratio and non-HDL cholesterol from your lipid panel, in mg/dL or mmol/L.";
const LAST_REVIEWED = "2026-11-15";

export function generateMetadata(): Metadata {
  const url = `${baseUrl()}${PATH}`;
  return {
    title: `Cholesterol Ratio Calculator — TC/HDL & LDL/HDL | ${brand.name}`,
    description: DESCRIPTION,
    keywords: [
      "cholesterol ratio calculator",
      "ldl hdl ratio calculator",
      "total cholesterol hdl ratio meaning",
    ],
    alternates: { canonical: url },
    openGraph: {
      title: NAME,
      description: DESCRIPTION,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

const faqs = [
  {
    q: "What is the total cholesterol to HDL ratio?",
    a: "It is your total cholesterol divided by your HDL cholesterol. A lower ratio usually means more of your cholesterol is the HDL type. A ratio below 3.5 is generally described as optimal, and above 5.0 as high.",
  },
  {
    q: "What is a good LDL to HDL ratio?",
    a: "A ratio below 2.0 is generally described as optimal. A ratio between 2.0 and 3.0 is borderline, and above 3.0 is high. These are reference cut-offs, not a personal target.",
  },
  {
    q: "What is non-HDL cholesterol?",
    a: "Non-HDL cholesterol is your total cholesterol minus your HDL. It counts all the cholesterol carried in particles other than HDL, including LDL. It does not need a fasting sample, which makes it handy for routine checks.",
  },
  {
    q: "Do I need to convert my units first?",
    a: "No. Choose mg/dL or mmol/L, then enter all your values in that same unit. The ratios come out the same either way, because both values are divided by each other.",
  },
  {
    q: "Is a ratio more important than my individual numbers?",
    a: "Not necessarily. A ratio is one extra way to look at a lipid panel. Your doctor reads it alongside each number, your age, your family history and your other health results.",
  },
];

export default function CholesterolRatioCalculatorPage() {
  const base = baseUrl();
  const url = `${base}${PATH}`;

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: NAME,
      description: DESCRIPTION,
      url,
      aboutName: "Lipid panel (cholesterol ratios)",
      aboutType: "MedicalTest",
      lastReviewed: LAST_REVIEWED,
      citation: [
        "National Cholesterol Education Program. Third Report of the Expert Panel on Detection, Evaluation, and Treatment of High Blood Cholesterol in Adults (ATP III). NIH Publication No. 02-5215. 2002.",
      ],
    }),
    medicalDevice({
      name: NAME,
      description: DESCRIPTION,
      url,
      purpose: "Helps a person understand a lipid panel by calculating cholesterol ratios and non-HDL cholesterol.",
    }),
    faqPage(faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Calculators", url: `${base}/calculators` },
      { name: "Cholesterol Ratio Calculator", url },
    ]),
  );

  const bands = [
    ["Total cholesterol / HDL", "Below 3.5", "3.5–5.0", "Above 5.0"],
    ["LDL / HDL", "Below 2.0", "2.0–3.0", "Above 3.0"],
  ];

  return (
    <ReadingLayout className="py-10 sm:py-14" related={[{ label: "Total cholesterol", href: "/parameters/total-cholesterol" }, { label: "LDL cholesterol", href: "/parameters/ldl-cholesterol" }, { label: "HDL cholesterol", href: "/parameters/hdl-cholesterol" }, { label: "Lipid profile guide", href: "/blog/lipid-profile-test" }]}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/calculators" className="hover:text-ink">Calculators</Link>
      </nav>

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        Cholesterol Ratio Calculator
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        Enter the numbers from your lipid panel to see your total cholesterol to HDL ratio, your LDL
        to HDL ratio and your non-HDL cholesterol. Use mg/dL or mmol/L.
      </p>

      <div className="mt-8">
        <CholesterolRatioCalculator />
      </div>

      <p className="mt-4 text-sm text-muted" data-testid="calculator-disclaimer">
        These ratios are reference tools. Your doctor considers your full history alongside any
        single marker.
      </p>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Cholesterol ratio reference table</h2>
        <p className="mt-2 text-sm text-muted">
          The total cholesterol to HDL bands follow the NCEP ATP III convention. The LDL to HDL bands
          are commonly used reference cut-offs.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-muted">
                <th className="py-2 pr-4 font-medium">Ratio</th>
                <th className="py-2 pr-4 font-medium">Optimal</th>
                <th className="py-2 pr-4 font-medium">Borderline</th>
                <th className="py-2 font-medium">High</th>
              </tr>
            </thead>
            <tbody>
              {bands.map(([name, opt, bord, high]) => (
                <tr key={name} className="border-b border-hairline">
                  <td className="py-2 pr-4 font-medium text-ink">{name}</td>
                  <td className="py-2 pr-4 text-muted">{opt}</td>
                  <td className="py-2 pr-4 text-muted">{bord}</td>
                  <td className="py-2 text-muted">{high}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-12 rounded-xl border border-brand border-l-4 border-l-brand bg-brand-wash p-5 sm:p-6" data-testid="calculator-cta">
        <h2 className="font-serif text-xl font-semibold text-ink">Get your whole lipid panel explained</h2>
        <p className="mt-1.5 text-sm text-muted">
          Upload your lipid panel report to see every cholesterol value explained in plain language,
          against your own lab&rsquo;s range.
        </p>
        <Link
          href="/upload"
          className="mt-3 inline-flex min-h-11 items-center rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          Upload your lipid panel report →
        </Link>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Related cholesterol tests</h2>
        <ul className="mt-4 space-y-2 text-muted">
          <li>
            <Link href="/parameters/total-cholesterol" className="font-medium text-brand hover:underline">
              Total cholesterol
            </Link>{" "}
            — all the cholesterol in your blood.
          </li>
          <li>
            <Link href="/parameters/ldl-cholesterol" className="font-medium text-brand hover:underline">
              LDL cholesterol
            </Link>{" "}
            — the type that carries cholesterol out to your blood vessels.
          </li>
          <li>
            <Link href="/parameters/hdl-cholesterol" className="font-medium text-brand hover:underline">
              HDL cholesterol
            </Link>{" "}
            — the type that carries cholesterol back to the liver.
          </li>
          <li>
            <Link href="/understand/ldl-vs-hdl" className="font-medium text-brand hover:underline">
              LDL vs HDL
            </Link>{" "}
            — how the two differ and why both are measured.
          </li>
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Frequently asked questions</h2>
        <dl className="mt-6 space-y-6">
          {faqs.map(({ q, a }) => (
            <div key={q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{q}</dt>
              <dd className="mt-2 leading-relaxed text-muted">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10">
        <p className="text-sm text-muted">
          Source: National Cholesterol Education Program. Third Report of the Expert Panel on
          Detection, Evaluation, and Treatment of High Blood Cholesterol in Adults (ATP III), 2002.
        </p>
      </div>

      <MedicalDisclaimer className="mt-10 max-w-2xl" />
    </ReadingLayout>
  );
}
