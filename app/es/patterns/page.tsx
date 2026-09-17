import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { ES_PATTERN_PAGES } from "@/content/es/patterns";

export function generateMetadata(): Metadata {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  return { title: `Patrones de resultados en español | ${brand.name}`, description: 'Lo que significan juntos los patrones más comunes de análisis de sangre, en lenguaje sencillo.', alternates: { canonical: `${base}/${"es"}/patterns` } };
}

export default function ESPatternsIndex() {
  return (
    <div lang="es" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl" data-testid="es-patterns-h1">Patrones de resultados en español</h1>
      <p className="mt-3 leading-relaxed text-muted">Lo que significan juntos los patrones más comunes de análisis de sangre, en lenguaje sencillo.</p>
      <ul className="mt-8 space-y-3">
        {ES_PATTERN_PAGES.map((p) => (
          <li key={p.slug}>
            <Link href={`/es/patterns/${p.slug}`} data-testid="es-patterns-card" className="block rounded-xl border border-hairline bg-surface p-4 hover:border-brand/40">
              <span className="font-medium text-ink">{p.h1}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
