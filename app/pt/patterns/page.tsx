import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { PT_PATTERN_PAGES } from "@/content/pt/patterns";

export function generateMetadata(): Metadata {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  return { title: `Padrões de resultados em português | ${brand.name}`, description: 'O que os padrões mais comuns de exames de sangue significam juntos, em linguagem simples.', alternates: { canonical: `${base}/${"pt"}/patterns` } };
}

export default function PTPatternsIndex() {
  return (
    <div lang="pt" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl" data-testid="pt-patterns-h1">Padrões de resultados em português</h1>
      <p className="mt-3 leading-relaxed text-muted">O que os padrões mais comuns de exames de sangue significam juntos, em linguagem simples.</p>
      <ul className="mt-8 space-y-3">
        {PT_PATTERN_PAGES.map((p) => (
          <li key={p.slug}>
            <Link href={`/pt/patterns/${p.slug}`} data-testid="pt-patterns-card" className="block rounded-xl border border-hairline bg-surface p-4 hover:border-brand/40">
              <span className="font-medium text-ink">{p.h1}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
